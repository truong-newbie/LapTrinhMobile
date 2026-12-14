package com.vocabverse.collection.entity;

import com.vocabverse.common.JsonConverters;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "collection_review_settings")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CollectionReviewSettingEntity {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "collection_id", nullable = false, unique = true, length = 36)
    private String collectionId;

    @Column(nullable = false)
    @Builder.Default
    private boolean enabled = true;

    @Column(name = "email_enabled", nullable = false)
    @Builder.Default
    private boolean emailEnabled = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "scheduler_type", nullable = false, length = 20)
    @Builder.Default
    private SchedulerType schedulerType = SchedulerType.SM2;

    @Convert(converter = JsonConverters.IntegerListConverter.class)
    @Column(columnDefinition = "TEXT", nullable = false)
    @Builder.Default
    private List<Integer> intervals = new ArrayList<>(List.of(1, 3, 7, 14, 30));

    @Column(name = "reminder_time", length = 10)
    private String reminderTime;

    @Column(length = 64)
    private String timezone;

    @Column(name = "fsrs_desired_retention")
    private Double fsrsDesiredRetention;

    @Column(name = "fsrs_max_interval_days")
    private Integer fsrsMaxIntervalDays;

    @Column(name = "last_reset_at")
    private Instant lastResetAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    public void prePersist() {
        if (id == null || id.isBlank()) {
            id = UUID.randomUUID().toString();
        }
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = Instant.now();
    }
}
