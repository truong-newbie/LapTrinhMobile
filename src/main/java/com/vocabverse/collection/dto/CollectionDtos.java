package com.vocabverse.collection.dto;

import com.vocabverse.collection.entity.CollectionEntity;
import com.vocabverse.collection.entity.CollectionReviewSettingEntity;
import com.vocabverse.collection.entity.CollectionVisibility;
import com.vocabverse.collection.entity.SchedulerType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class CollectionDtos {

    private CollectionDtos() {
    }

    public record CollectionResponse(
            String id,
            String ownerId,
            String title,
            String description,
            CollectionVisibility visibility,
            String thumbnailUrl,
            int totalWords,
            boolean featured,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static CollectionResponse from(CollectionEntity entity) {
            return new CollectionResponse(
                    entity.getId(),
                    entity.getOwnerId(),
                    entity.getTitle(),
                    entity.getDescription(),
                    entity.getVisibility(),
                    entity.getThumbnailUrl(),
                    entity.getTotalWords(),
                    entity.isFeatured(),
                    entity.getCreatedAt(),
                    entity.getUpdatedAt()
            );
        }
    }

    public record CreateCollectionRequest(
            @NotBlank @Size(max = 150) String title,
            @Size(max = 1000) String description,
            CollectionVisibility visibility
    ) {
    }

    public record UpdateCollectionRequest(
            @Size(min = 1, max = 150) String title,
            @Size(max = 1000) String description,
            CollectionVisibility visibility
    ) {
    }

    public record CollectionReviewSettingResponse(
            String id,
            String collectionId,
            boolean enabled,
            boolean emailEnabled,
            SchedulerType schedulerType,
            List<Integer> intervals,
            String reminderTime,
            String timezone,
            Double fsrsDesiredRetention,
            Integer fsrsMaxIntervalDays,
            Instant lastResetAt,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static CollectionReviewSettingResponse from(CollectionReviewSettingEntity entity) {
            return new CollectionReviewSettingResponse(
                    entity.getId(),
                    entity.getCollectionId(),
                    entity.isEnabled(),
                    entity.isEmailEnabled(),
                    entity.getSchedulerType(),
                    entity.getIntervals(),
                    entity.getReminderTime(),
                    entity.getTimezone(),
                    entity.getFsrsDesiredRetention(),
                    entity.getFsrsMaxIntervalDays(),
                    entity.getLastResetAt(),
                    entity.getCreatedAt(),
                    entity.getUpdatedAt()
            );
        }
    }

    public record UpdateCollectionReviewSettingRequest(
            Boolean enabled,
            Boolean emailEnabled,
            SchedulerType schedulerType,
            List<Integer> intervals,
            String reminderTime,
            String timezone,
            Double fsrsDesiredRetention,
            Integer fsrsMaxIntervalDays
    ) {
    }
}
