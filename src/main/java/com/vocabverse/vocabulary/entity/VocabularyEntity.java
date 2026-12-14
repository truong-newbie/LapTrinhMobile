package com.vocabverse.vocabulary.entity;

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
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "vocabularies")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VocabularyEntity {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "owner_id", length = 36)
    private String ownerId;

    @Column(name = "collection_id", length = 36)
    private String collectionId;

    @Column(nullable = false, length = 150)
    private String word;

    @Column(name = "normalized_word", nullable = false, length = 150)
    private String normalizedWord;

    @Column(length = 120)
    private String phonetic;

    @Column(name = "audio_url", length = 500)
    private String audioUrl;

    @Column(name = "part_of_speech", length = 60)
    private String partOfSpeech;

    @Column(name = "meaning_vi", columnDefinition = "TEXT")
    private String meaningVi;

    @Column(name = "meaning_en", columnDefinition = "TEXT")
    private String meaningEn;

    @Convert(converter = JsonConverters.StringListConverter.class)
    @Column(columnDefinition = "TEXT", nullable = false)
    @Builder.Default
    private List<String> synonyms = new ArrayList<>();

    @Convert(converter = JsonConverters.StringListConverter.class)
    @Column(columnDefinition = "TEXT", nullable = false)
    @Builder.Default
    private List<String> antonyms = new ArrayList<>();

    @Convert(converter = ExamplesConverter.class)
    @Column(columnDefinition = "TEXT", nullable = false)
    @Builder.Default
    private List<VocabularyExample> examples = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private VocabularySource source = VocabularySource.MANUAL;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    public void prePersist() {
        if (id == null || id.isBlank()) {
            id = UUID.randomUUID().toString();
        }
        if (normalizedWord == null && word != null) {
            normalizedWord = word.trim().toLowerCase();
        }
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() {
        if (word != null) {
            normalizedWord = word.trim().toLowerCase();
        }
        updatedAt = Instant.now();
    }

    @Converter
    public static class ExamplesConverter implements AttributeConverter<List<VocabularyExample>, String> {
        @Override
        public String convertToDatabaseColumn(List<VocabularyExample> attribute) {
            return JsonConverters.toJson(attribute == null ? Collections.emptyList() : attribute);
        }

        @Override
        public List<VocabularyExample> convertToEntityAttribute(String dbData) {
            return JsonConverters.fromJson(dbData, new TypeReference<>() {}, Collections.emptyList());
        }
    }
}
