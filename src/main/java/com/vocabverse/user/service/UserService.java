package com.vocabverse.user.service;

import com.vocabverse.collection.repository.CollectionRepository;
import com.vocabverse.common.BusinessException;
import com.vocabverse.common.ErrorCode;
import com.vocabverse.config.AuthPrincipal;
import com.vocabverse.quiz.repository.QuizSessionRepository;
import com.vocabverse.review.repository.ReviewHistoryRepository;
import com.vocabverse.user.dto.UserDtos.ChangePasswordRequest;
import com.vocabverse.user.dto.UserDtos.NotificationSettingsDto;
import com.vocabverse.user.dto.UserDtos.RegisterPushTokenRequest;
import com.vocabverse.user.dto.UserDtos.UpdateProfileRequest;
import com.vocabverse.user.dto.UserDtos.UserResponse;
import com.vocabverse.user.dto.UserDtos.UserStatsResponse;
import com.vocabverse.user.entity.UserEntity;
import com.vocabverse.user.entity.UserNotificationSettingEntity;
import com.vocabverse.user.repository.UserNotificationSettingRepository;
import com.vocabverse.user.repository.UserRepository;
import com.vocabverse.vocabulary.repository.VocabularyRepository;
import java.time.LocalDate;
import java.time.ZoneOffset;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserNotificationSettingRepository notificationSettingRepository;
    private final CollectionRepository collectionRepository;
    private final VocabularyRepository vocabularyRepository;
    private final ReviewHistoryRepository reviewHistoryRepository;
    private final QuizSessionRepository quizSessionRepository;
    private final PasswordEncoder passwordEncoder;

    public UserEntity requireCurrentUser() {
        String userId = AuthPrincipal.requireCurrentUserId();
        return userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
    }

    public UserResponse getMe() {
        return UserResponse.from(requireCurrentUser());
    }

    @Transactional
    public UserResponse updateMe(UpdateProfileRequest request) {
        UserEntity user = requireCurrentUser();
        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.avatarUrl() != null) {
            user.setAvatarUrl(request.avatarUrl().isBlank() ? null : request.avatarUrl().trim());
        }
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        UserEntity user = requireCurrentUser();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new BusinessException(ErrorCode.AUTH_INVALID_CREDENTIAL, "Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional
    public NotificationSettingsDto getNotificationSettings() {
        String userId = AuthPrincipal.requireCurrentUserId();
        return NotificationSettingsDto.from(getOrCreateSettings(userId));
    }

    @Transactional
    public NotificationSettingsDto updateNotificationSettings(NotificationSettingsDto request) {
        String userId = AuthPrincipal.requireCurrentUserId();
        UserNotificationSettingEntity settings = getOrCreateSettings(userId);
        settings.setReviewReminders(request.reviewReminders());
        settings.setStreakReminders(request.streakReminders());
        settings.setRoleplayReminders(request.roleplayReminders());
        settings.setQuietHoursStart(request.quietHoursStart());
        settings.setQuietHoursEnd(request.quietHoursEnd());
        if (request.pushToken() != null) {
            settings.setPushToken(request.pushToken());
        }
        return NotificationSettingsDto.from(notificationSettingRepository.save(settings));
    }

    @Transactional
    public void registerPushToken(RegisterPushTokenRequest request) {
        String userId = AuthPrincipal.requireCurrentUserId();
        UserNotificationSettingEntity settings = getOrCreateSettings(userId);
        settings.setPushToken(request.token());
        settings.setPushPlatform(request.platform());
        notificationSettingRepository.save(settings);
    }

    @Transactional
    public void unregisterPushToken(String token) {
        String userId = AuthPrincipal.requireCurrentUserId();
        UserNotificationSettingEntity settings = getOrCreateSettings(userId);
        if (token != null && token.equals(settings.getPushToken())) {
            settings.setPushToken(null);
            settings.setPushPlatform(null);
            notificationSettingRepository.save(settings);
        }
    }

    public UserStatsResponse getStats() {
        UserEntity user = requireCurrentUser();
        String userId = user.getId();
        return new UserStatsResponse(
                userId,
                collectionRepository.countByOwnerId(userId),
                vocabularyRepository.countByOwnerId(userId),
                reviewHistoryRepository.countByUserId(userId),
                quizSessionRepository.countByUserIdAndCompletedTrue(userId),
                0L,
                0L,
                user.getCurrentStreak(),
                user.getLongestStreak(),
                user.getCreatedAt()
        );
    }

    @Transactional
    public StreakOutcome recordStudyActivity(String userId) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        String todayStr = today.toString();
        String yesterdayStr = today.minusDays(1).toString();

        boolean extended = false;
        if (todayStr.equals(user.getLastStudyDate())) {
            extended = false;
        } else {
            if (yesterdayStr.equals(user.getLastStudyDate())) {
                user.setCurrentStreak(user.getCurrentStreak() + 1);
            } else {
                user.setCurrentStreak(1);
            }
            if (user.getCurrentStreak() > user.getLongestStreak()) {
                user.setLongestStreak(user.getCurrentStreak());
            }
            user.setLastStudyDate(todayStr);
            userRepository.save(user);
            extended = true;
        }
        return new StreakOutcome(extended, user.getCurrentStreak(), user.getLongestStreak());
    }

    public record StreakOutcome(boolean extended, int currentStreak, int longestStreak) {
    }

    private UserNotificationSettingEntity getOrCreateSettings(String userId) {
        return notificationSettingRepository.findById(userId)
                .orElseGet(() -> notificationSettingRepository.save(
                        UserNotificationSettingEntity.builder()
                                .userId(userId)
                                .reviewReminders(true)
                                .streakReminders(true)
                                .roleplayReminders(false)
                                .build()
                ));
    }
}
