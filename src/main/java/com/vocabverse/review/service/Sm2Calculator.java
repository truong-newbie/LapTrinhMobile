package com.vocabverse.review.service;

import com.vocabverse.review.entity.ReviewResult;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.stereotype.Component;

@Component
public class Sm2Calculator {

    public Sm2Outcome calculate(int quality, int currentRepetitions, double currentEase, int currentIntervalDays) {
        int clampedQuality = Math.max(0, Math.min(5, quality));
        ReviewResult result = mapQualityToResult(clampedQuality);

        int nextRepetitions;
        int nextInterval;
        if (clampedQuality < 3) {
            nextRepetitions = 0;
            nextInterval = 1;
        } else {
            nextRepetitions = currentRepetitions + 1;
            if (nextRepetitions == 1) {
                nextInterval = 1;
            } else if (nextRepetitions == 2) {
                nextInterval = 6;
            } else {
                nextInterval = Math.max(1, (int) Math.round(currentIntervalDays * currentEase));
            }
        }

        double diff = 5 - clampedQuality;
        double nextEase = currentEase + (0.1 - diff * (0.08 + diff * 0.02));
        if (nextEase < 1.3) {
            nextEase = 1.3;
        }
        nextEase = Math.round(nextEase * 100.0) / 100.0;

        Instant nextDueAt = clampedQuality <= 1
                ? Instant.now().plus(10, ChronoUnit.MINUTES)
                : Instant.now().plus(nextInterval, ChronoUnit.DAYS);

        return new Sm2Outcome(result, nextRepetitions, nextInterval, nextEase, nextDueAt);
    }

    private ReviewResult mapQualityToResult(int quality) {
        if (quality <= 1) {
            return ReviewResult.AGAIN;
        }
        if (quality == 2) {
            return ReviewResult.HARD;
        }
        if (quality <= 4) {
            return ReviewResult.GOOD;
        }
        return ReviewResult.EASY;
    }

    public record Sm2Outcome(
            ReviewResult result,
            int repetitions,
            int intervalDays,
            double easeFactor,
            Instant nextDueAt
    ) {
    }
}
