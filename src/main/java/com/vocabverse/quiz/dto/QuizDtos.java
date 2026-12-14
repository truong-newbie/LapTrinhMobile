package com.vocabverse.quiz.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.vocabverse.quiz.entity.QuizOptionDto;
import com.vocabverse.quiz.entity.QuizQuestionEntity;
import com.vocabverse.quiz.entity.QuizQuestionType;
import com.vocabverse.quiz.entity.QuizSessionSource;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;

public final class QuizDtos {

    private QuizDtos() {
    }

    public record CreateQuizSessionRequest(
            String collectionId,
            @NotNull QuizSessionSource source,
            Integer questionCount
    ) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record QuizQuestionDto(
            String id,
            QuizQuestionType type,
            String prompt,
            String promptHint,
            List<QuizOptionDto> options,
            String correctOptionId,
            String selectedOptionId
    ) {
        public static QuizQuestionDto forLive(QuizQuestionEntity entity) {
            return new QuizQuestionDto(
                    entity.getId(),
                    entity.getType(),
                    entity.getPrompt(),
                    entity.getPromptHint(),
                    entity.getOptions(),
                    null,
                    entity.getSelectedOptionId()
            );
        }

        public static QuizQuestionDto forResult(QuizQuestionEntity entity) {
            return new QuizQuestionDto(
                    entity.getId(),
                    entity.getType(),
                    entity.getPrompt(),
                    entity.getPromptHint(),
                    entity.getOptions(),
                    entity.getCorrectOptionId(),
                    entity.getSelectedOptionId()
            );
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record QuizSessionDto(
            String id,
            String collectionId,
            QuizSessionSource source,
            List<QuizQuestionDto> questions,
            int totalQuestions,
            Instant createdAt
    ) {
    }

    public record QuizAnswerRequest(
            @NotBlank String sessionId,
            @NotBlank String questionId,
            @NotBlank String selectedOptionId,
            long elapsedMs
    ) {
    }

    public record QuizAnswerResponse(
            String questionId,
            boolean isCorrect,
            String correctOptionId,
            int answeredCount,
            int correctCount
    ) {
    }

    public record QuizCompleteRequest(
            @NotBlank String sessionId,
            int totalAnswered,
            int correctCount,
            int durationSeconds
    ) {
    }

    public record QuizCompleteResponse(
            String sessionId,
            double accuracy,
            boolean streakExtended,
            int newStreak
    ) {
    }

    public record QuizResultResponse(
            String sessionId,
            int totalAnswered,
            int correctCount,
            double accuracy,
            int durationSeconds,
            List<QuizQuestionDto> questions
    ) {
    }
}
