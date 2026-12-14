package com.vocabverse.quiz.entity;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record QuizOptionDto(
        String id,
        String label,
        String hint
) {
}
