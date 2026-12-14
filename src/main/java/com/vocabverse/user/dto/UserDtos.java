package com.vocabverse.user.dto;

import com.vocabverse.user.entity.UserEntity;
import com.vocabverse.user.entity.UserNotificationSettingEntity;
import com.vocabverse.user.entity.UserRole;
import com.vocabverse.user.entity.UserStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class UserDtos {

    private UserDtos() {
    }

    public record UserResponse(
            String id,
            String email,
            String fullName,
            String avatarUrl,
            UserRole role,
            UserStatus status
    ) {
        public static UserResponse from(UserEntity user) {
            return new UserResponse(
                    user.getId(),
                    user.getEmail(),
                    user.getFullName(),
                    user.getAvatarUrl(),
                    user.getRole(),
                    user.getStatus()
            );
        }
    }

    public record UpdateProfileRequest(
            @Size(min = 2, max = 120) String fullName,
            @Size(max = 500) String avatarUrl
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 6, max = 100) String newPassword
    ) {
    }

    public record NotificationSettingsDto(
            boolean reviewReminders,
            boolean streakReminders,
            boolean roleplayReminders,
            String quietHoursStart,
            String quietHoursEnd,
            String pushToken
    ) {
        public static NotificationSettingsDto from(UserNotificationSettingEntity entity) {
            return new NotificationSettingsDto(
                    entity.isReviewReminders(),
                    entity.isStreakReminders(),
                    entity.isRoleplayReminders(),
                    entity.getQuietHoursStart(),
                    entity.getQuietHoursEnd(),
                    entity.getPushToken()
            );
        }
    }

    public record RegisterPushTokenRequest(
            @NotBlank String token,
            @NotBlank String platform
    ) {
    }

    public record OkResponse(boolean ok) {
        public static OkResponse yes() {
            return new OkResponse(true);
        }
    }

    public record UserStatsResponse(
            String userId,
            long totalCollections,
            long totalVocabulary,
            long totalReviews,
            long totalQuizzes,
            long totalTyping,
            long totalRoleplay,
            int currentStreak,
            int longestStreak,
            Instant joinedAt
    ) {
    }
}
