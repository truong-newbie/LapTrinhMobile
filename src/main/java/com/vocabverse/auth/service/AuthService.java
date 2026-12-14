package com.vocabverse.auth.service;

import com.vocabverse.auth.dto.AuthDtos.LoginRequest;
import com.vocabverse.auth.dto.AuthDtos.LoginResponse;
import com.vocabverse.auth.dto.AuthDtos.RefreshTokenRequest;
import com.vocabverse.auth.dto.AuthDtos.RefreshTokenResponse;
import com.vocabverse.auth.dto.AuthDtos.RegisterRequest;
import com.vocabverse.auth.dto.AuthDtos.RegisterResponse;
import com.vocabverse.auth.dto.AuthDtos.UserInfo;
import com.vocabverse.auth.entity.RefreshTokenEntity;
import com.vocabverse.auth.repository.RefreshTokenRepository;
import com.vocabverse.common.BusinessException;
import com.vocabverse.common.ErrorCode;
import com.vocabverse.config.JwtService;
import com.vocabverse.user.entity.UserEntity;
import com.vocabverse.user.entity.UserNotificationSettingEntity;
import com.vocabverse.user.entity.UserRole;
import com.vocabverse.user.entity.UserStatus;
import com.vocabverse.user.repository.UserNotificationSettingRepository;
import com.vocabverse.user.repository.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final UserNotificationSettingRepository notificationSettingRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Value("${jwt.refresh-token-expiration-days:30}")
    private long refreshTokenExpirationDays;

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new BusinessException(ErrorCode.AUTH_EMAIL_ALREADY_EXISTS);
        }
        UserEntity user = UserEntity.builder()
                .email(normalizedEmail)
                .password(passwordEncoder.encode(request.password()))
                .fullName(request.fullName().trim())
                .role(UserRole.USER)
                .status(UserStatus.ACTIVE)
                .build();
        UserEntity saved = userRepository.save(user);

        notificationSettingRepository.save(UserNotificationSettingEntity.builder()
                .userId(saved.getId())
                .reviewReminders(true)
                .streakReminders(true)
                .roleplayReminders(false)
                .build());

        return RegisterResponse.from(saved);
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {
        UserEntity user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new BusinessException(ErrorCode.AUTH_INVALID_CREDENTIAL));

        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new BusinessException(ErrorCode.AUTH_INVALID_CREDENTIAL);
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Account is not active");
        }

        String accessToken = jwtService.generateAccessToken(
                user.getId(),
                user.getEmail(),
                user.getRole().name()
        );
        RefreshTokenEntity refreshToken = issueRefreshToken(user.getId());

        return new LoginResponse(
                accessToken,
                "Bearer",
                jwtService.getAccessTokenExpirationSeconds(),
                refreshToken.getToken(),
                UserInfo.from(user)
        );
    }

    @Transactional
    public RefreshTokenResponse refresh(RefreshTokenRequest request) {
        RefreshTokenEntity existing = refreshTokenRepository.findByToken(request.refreshToken())
                .orElseThrow(() -> new BusinessException(ErrorCode.REFRESH_TOKEN_INVALID));

        if (existing.isRevoked()) {
            throw new BusinessException(ErrorCode.REFRESH_TOKEN_REVOKED);
        }
        if (existing.getExpiresAt().isBefore(Instant.now())) {
            throw new BusinessException(ErrorCode.REFRESH_TOKEN_EXPIRED);
        }

        UserEntity user = userRepository.findById(existing.getUserId())
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        existing.setRevoked(true);
        refreshTokenRepository.save(existing);

        RefreshTokenEntity rotated = issueRefreshToken(user.getId());
        String accessToken = jwtService.generateAccessToken(
                user.getId(),
                user.getEmail(),
                user.getRole().name()
        );
        return new RefreshTokenResponse(
                accessToken,
                "Bearer",
                jwtService.getAccessTokenExpirationSeconds(),
                rotated.getToken()
        );
    }

    @Transactional
    public void logout(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByToken(refreshToken).ifPresent(entity -> {
            entity.setRevoked(true);
            refreshTokenRepository.save(entity);
        });
    }

    private RefreshTokenEntity issueRefreshToken(String userId) {
        RefreshTokenEntity token = RefreshTokenEntity.builder()
                .userId(userId)
                .token(UUID.randomUUID().toString() + "." + UUID.randomUUID())
                .expiresAt(Instant.now().plus(refreshTokenExpirationDays, ChronoUnit.DAYS))
                .revoked(false)
                .build();
        return refreshTokenRepository.save(token);
    }
}
