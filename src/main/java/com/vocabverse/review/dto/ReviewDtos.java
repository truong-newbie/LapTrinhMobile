package com.vocabverse.review.dto;

import com.vocabverse.review.entity.ReviewResult;
import com.vocabverse.vocabulary.dto.VocabularyDtos.VocabularyResponse;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.List;

public final class ReviewDtos {

    private ReviewDtos() {
    }

    public record ReviewCardDto(
            VocabularyResponse vocabulary,
            Instant dueAt,
            int repetitions,
            double easeFactor,
            int intervalDays,
            Instant lastReviewedAt
    ) {
    }

    public record ReviewQueueResponse(
            List<ReviewCardDto> due,
            List<ReviewCardDto> newCards,
            int totalScheduled,
            Instant serverTime
    ) {
    }

    public record ReviewAnswerRequest(
            @NotBlank String vocabularyId,
            @Min(0) @Max(5) int quality,
            @Min(0) long elapsedMs
    ) {
    }

    public record ReviewAnswerResponse(
            String vocabularyId,
            Instant nextDueAt,
            int newIntervalDays,
            double newEaseFactor,
            int newRepetitions,
            ReviewResult result
    ) {
    }

    public record ReviewCompleteRequest(
            int totalReviewed,
            int againCount,
            int hardCount,
            int goodCount,
            int easyCount,
            int durationSeconds
    ) {
    }

    public record ReviewCompleteResponse(
            boolean streakExtended,
            int newStreak,
            long reviewedToday
    ) {
    }

    public record ReviewHistoryEntry(
            String date,
            long reviewedCount,
            long againCount,
            double accuracy
    ) {
    }

    public record DailyCountPoint(
            String date,
            long count
    ) {
    }

    public record ReviewStatsResponse(
            int currentStreak,
            int longestStreak,
            int dueToday,
            int newCards,
            long reviewedThisWeek,
            double accuracyThisWeek,
            List<DailyCountPoint> weeklyHistogram
    ) {
    }

    public record DueCountResponse(
            int due,
            int newCards
    ) {
    }
}
