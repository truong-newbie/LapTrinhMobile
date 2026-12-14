package com.vocabverse.quiz.entity;

import com.fasterxml.jackson.core.type.TypeReference;
import com.vocabverse.common.JsonConverters;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Converter;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "quiz_questions")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuizQuestionEntity {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "session_id", nullable = false, length = 36)
    private String sessionId;

    @Column(name = "order_index", nullable = false)
    private int orderIndex;

    @Column(name = "vocabulary_id", nullable = false, length = 36)
    private String vocabularyId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private QuizQuestionType type;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String prompt;

    @Column(name = "prompt_hint", length = 255)
    private String promptHint;

    @Convert(converter = OptionsConverter.class)
    @Column(name = "options_json", columnDefinition = "TEXT", nullable = false)
    private List<QuizOptionDto> options;

    @Column(name = "correct_option_id", nullable = false, length = 64)
    private String correctOptionId;

    @Column(name = "selected_option_id", length = 64)
    private String selectedOptionId;

    @Column(name = "is_correct")
    private Boolean correct;

    @PrePersist
    public void prePersist() {
        if (id == null || id.isBlank()) {
            id = UUID.randomUUID().toString();
        }
    }

    @Converter
    public static class OptionsConverter implements AttributeConverter<List<QuizOptionDto>, String> {
        @Override
        public String convertToDatabaseColumn(List<QuizOptionDto> attribute) {
            return JsonConverters.toJson(attribute == null ? Collections.emptyList() : attribute);
        }

        @Override
        public List<QuizOptionDto> convertToEntityAttribute(String dbData) {
            return JsonConverters.fromJson(dbData, new TypeReference<>() {}, Collections.emptyList());
        }
    }
}
