package com.vocabverse.auth.dto;

import com.vocabverse.user.entity.UserEntity;
import com.vocabverse.user.entity.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {
    }

    public record RegisterRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Size(min = 2, max = 120) String fullName
    ) {
    }

    public record RefreshTokenRequest(
            @NotBlank String refreshToken
    ) {
    }

    public record LogoutRequest(
            String refreshToken
    ) {
    }

    public record UserInfo(
            String id,
            String email,
            String fullName,
            UserRole role
    ) {
        public static UserInfo from(UserEntity user) {
            return new UserInfo(user.getId(), user.getEmail(), user.getFullName(), user.getRole());
        }
    }

    public record RegisterResponse(
            String id,
            String email,
            String fullName,
            UserRole role
    ) {
        public static RegisterResponse from(UserEntity user) {
            return new RegisterResponse(user.getId(), user.getEmail(), user.getFullName(), user.getRole());
        }
    }

    public record LoginResponse(
            String accessToken,
            String tokenType,
            long expiresIn,
            String refreshToken,
            UserInfo user
    ) {
    }

    public record RefreshTokenResponse(
            String accessToken,
            String tokenType,
            long expiresIn,
            String refreshToken
    ) {
    }
}
