package com.vocabverse.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "user_notification_settings")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserNotificationSettingEntity {

    @Id
    @Column(name = "user_id", length = 36)
    private String userId;

    @Column(name = "review_reminders", nullable = false)
    @Builder.Default
    private boolean reviewReminders = true;

    @Column(name = "streak_reminders", nullable = false)
    @Builder.Default
    private boolean streakReminders = true;

    @Column(name = "roleplay_reminders", nullable = false)
    @Builder.Default
    private boolean roleplayReminders = false;

    @Column(name = "quiet_hours_start", length = 10)
    private String quietHoursStart;

    @Column(name = "quiet_hours_end", length = 10)
    private String quietHoursEnd;

    @Column(name = "push_token", length = 500)
    private String pushToken;

    @Column(name = "push_platform", length = 20)
    private String pushPlatform;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    public void touch() {
        updatedAt = Instant.now();
    }
}
