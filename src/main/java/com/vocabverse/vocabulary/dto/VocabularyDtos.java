package com.vocabverse.vocabulary.dto;

import com.vocabverse.vocabulary.entity.VocabularyEntity;
import com.vocabverse.vocabulary.entity.VocabularyExample;
import com.vocabverse.vocabulary.entity.VocabularySource;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class VocabularyDtos {

    private VocabularyDtos() {
    }

    public record VocabularyResponse(
            String id,
            String ownerId,
            String collectionId,
            String word,
            String normalizedWord,
            String phonetic,
            String audioUrl,
            String partOfSpeech,
            String meaningVi,
            String meaningEn,
            List<String> synonyms,
            List<String> antonyms,
            List<VocabularyExample> examples,
            VocabularySource source,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static VocabularyResponse from(VocabularyEntity entity) {
            return from(entity, entity.getCollectionId());
        }

        public static VocabularyResponse from(VocabularyEntity entity, String scopedCollectionId) {
            return new VocabularyResponse(
                    entity.getId(),
                    entity.getOwnerId(),
                    scopedCollectionId != null ? scopedCollectionId : entity.getCollectionId(),
                    entity.getWord(),
                    entity.getNormalizedWord(),
                    entity.getPhonetic(),
                    entity.getAudioUrl(),
                    entity.getPartOfSpeech(),
                    entity.getMeaningVi(),
                    entity.getMeaningEn(),
                    entity.getSynonyms(),
                    entity.getAntonyms(),
                    entity.getExamples(),
                    entity.getSource(),
                    entity.getCreatedAt(),
                    entity.getUpdatedAt()
            );
        }
    }

    public record CreateVocabularyRequest(
            @NotBlank @Size(max = 150) String word,
            String phonetic,
            String audioUrl,
            String partOfSpeech,
            String meaningVi,
            String meaningEn,
            List<String> synonyms,
            List<String> antonyms,
            List<VocabularyExample> examples,
            List<String> collectionIds,
            VocabularySource source
    ) {
    }

    public record UpdateVocabularyRequest(
            @Size(min = 1, max = 150) String word,
            String phonetic,
            String audioUrl,
            String partOfSpeech,
            String meaningVi,
            String meaningEn,
            List<String> synonyms,
            List<String> antonyms,
            List<VocabularyExample> examples,
            List<String> collectionIds
    ) {
    }
}
