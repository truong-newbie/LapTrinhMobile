package com.vocabverse.vocabulary.service;

import com.vocabverse.collection.service.CollectionService;
import com.vocabverse.common.BusinessException;
import com.vocabverse.common.ErrorCode;
import com.vocabverse.common.PageResponse;
import com.vocabverse.config.AuthPrincipal;
import com.vocabverse.review.repository.LearningProgressRepository;
import com.vocabverse.vocabulary.dto.VocabularyDtos.CreateVocabularyRequest;
import com.vocabverse.vocabulary.dto.VocabularyDtos.UpdateVocabularyRequest;
import com.vocabverse.vocabulary.dto.VocabularyDtos.VocabularyResponse;
import com.vocabverse.vocabulary.entity.CollectionVocabularyEntity;
import com.vocabverse.vocabulary.entity.VocabularyEntity;
import com.vocabverse.vocabulary.entity.VocabularySource;
import com.vocabverse.vocabulary.repository.CollectionVocabularyRepository;
import com.vocabverse.vocabulary.repository.VocabularyRepository;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class VocabularyService {

    private final VocabularyRepository vocabularyRepository;
    private final CollectionVocabularyRepository collectionVocabularyRepository;
    private final CollectionService collectionService;
    private final LearningProgressRepository learningProgressRepository;

    public PageResponse<VocabularyResponse> listMine(Pageable pageable, String q, VocabularySource source) {
        String userId = AuthPrincipal.requireCurrentUserId();
        Page<VocabularyResponse> page = vocabularyRepository
                .searchMine(userId, q, source, pageable)
                .map(VocabularyResponse::from);
        return PageResponse.from(page);
    }

    public PageResponse<VocabularyResponse> listByCollection(
            String collectionId,
            Pageable pageable,
            String q,
            VocabularySource source
    ) {
        collectionService.requireReadableCollection(collectionId);
        Page<VocabularyResponse> page = vocabularyRepository
                .findInCollection(collectionId, q, source, pageable)
                .map(entity -> VocabularyResponse.from(entity, collectionId));
        return PageResponse.from(page);
    }

    public VocabularyResponse getDetail(String vocabularyId) {
        VocabularyEntity entity = requireReadableVocabulary(vocabularyId);
        return VocabularyResponse.from(entity);
    }

    @Transactional
    public VocabularyResponse create(CreateVocabularyRequest request) {
        String userId = AuthPrincipal.requireCurrentUserId();
        String trimmedWord = request.word().trim();
        String normalized = trimmedWord.toLowerCase();

        List<String> targetCollectionIds = request.collectionIds() == null
                ? List.of()
                : request.collectionIds().stream().distinct().toList();

        for (String collectionId : targetCollectionIds) {
            collectionService.requireOwnedCollection(collectionId);
            boolean duplicate = vocabularyRepository.findAllInCollection(collectionId).stream()
                    .anyMatch(v -> normalized.equals(v.getNormalizedWord()));
            if (duplicate) {
                throw new BusinessException(ErrorCode.DUPLICATE_WORD);
            }
        }

        VocabularyEntity entity = VocabularyEntity.builder()
                .ownerId(userId)
                .collectionId(targetCollectionIds.isEmpty() ? null : targetCollectionIds.get(0))
                .word(trimmedWord)
                .normalizedWord(normalized)
                .phonetic(trimOrNull(request.phonetic()))
                .audioUrl(trimOrNull(request.audioUrl()))
                .partOfSpeech(trimOrNull(request.partOfSpeech()))
                .meaningVi(trimOrNull(request.meaningVi()))
                .meaningEn(trimOrNull(request.meaningEn()))
                .synonyms(cleanStringList(request.synonyms()))
                .antonyms(cleanStringList(request.antonyms()))
                .examples(request.examples() == null ? new ArrayList<>() : new ArrayList<>(request.examples()))
                .source(request.source() != null ? request.source() : VocabularySource.MANUAL)
                .build();

        VocabularyEntity saved = vocabularyRepository.save(entity);
        for (String collectionId : targetCollectionIds) {
            collectionVocabularyRepository.save(CollectionVocabularyEntity.builder()
                    .collectionId(collectionId)
                    .vocabularyId(saved.getId())
                    .build());
            collectionService.syncTotalWords(collectionId);
        }

        return VocabularyResponse.from(saved);
    }

    @Transactional
    public VocabularyResponse update(String vocabularyId, UpdateVocabularyRequest request) {
        VocabularyEntity entity = requireOwnedVocabulary(vocabularyId);

        if (request.word() != null && !request.word().isBlank()) {
            String trimmed = request.word().trim();
            entity.setWord(trimmed);
            entity.setNormalizedWord(trimmed.toLowerCase());
        }
        if (request.phonetic() != null) {
            entity.setPhonetic(trimOrNull(request.phonetic()));
        }
        if (request.audioUrl() != null) {
            entity.setAudioUrl(trimOrNull(request.audioUrl()));
        }
        if (request.partOfSpeech() != null) {
            entity.setPartOfSpeech(trimOrNull(request.partOfSpeech()));
        }
        if (request.meaningVi() != null) {
            entity.setMeaningVi(trimOrNull(request.meaningVi()));
        }
        if (request.meaningEn() != null) {
            entity.setMeaningEn(trimOrNull(request.meaningEn()));
        }
        if (request.synonyms() != null) {
            entity.setSynonyms(cleanStringList(request.synonyms()));
        }
        if (request.antonyms() != null) {
            entity.setAntonyms(cleanStringList(request.antonyms()));
        }
        if (request.examples() != null) {
            entity.setExamples(new ArrayList<>(request.examples()));
        }

        Set<String> affectedCollectionIds = new LinkedHashSet<>();
        if (request.collectionIds() != null) {
            List<CollectionVocabularyEntity> currentLinks = collectionVocabularyRepository.findByVocabularyId(vocabularyId);
            for (CollectionVocabularyEntity link : currentLinks) {
                affectedCollectionIds.add(link.getCollectionId());
            }
            collectionVocabularyRepository.deleteByVocabularyId(vocabularyId);
            List<String> nextIds = request.collectionIds().stream().distinct().toList();
            entity.setCollectionId(nextIds.isEmpty() ? null : nextIds.get(0));
            for (String collectionId : nextIds) {
                collectionService.requireOwnedCollection(collectionId);
                collectionVocabularyRepository.save(CollectionVocabularyEntity.builder()
                        .collectionId(collectionId)
                        .vocabularyId(vocabularyId)
                        .build());
                affectedCollectionIds.add(collectionId);
            }
        }

        VocabularyEntity saved = vocabularyRepository.save(entity);
        for (String collectionId : affectedCollectionIds) {
            collectionService.syncTotalWords(collectionId);
        }
        return VocabularyResponse.from(saved);
    }

    @Transactional
    public void delete(String vocabularyId) {
        VocabularyEntity entity = requireOwnedVocabulary(vocabularyId);
        List<CollectionVocabularyEntity> links = collectionVocabularyRepository.findByVocabularyId(vocabularyId);
        List<String> collectionIds = links.stream().map(CollectionVocabularyEntity::getCollectionId).toList();

        collectionVocabularyRepository.deleteByVocabularyId(vocabularyId);
        learningProgressRepository.deleteByVocabularyId(vocabularyId);
        vocabularyRepository.delete(entity);

        for (String collectionId : collectionIds) {
            collectionService.syncTotalWords(collectionId);
        }
    }

    @Transactional
    public VocabularyResponse addToCollection(String collectionId, String vocabularyId) {
        collectionService.requireOwnedCollection(collectionId);
        VocabularyEntity vocab = requireReadableVocabulary(vocabularyId);

        boolean duplicate = vocabularyRepository.findAllInCollection(collectionId).stream()
                .anyMatch(v -> !v.getId().equals(vocabularyId)
                        && vocab.getNormalizedWord().equals(v.getNormalizedWord()));
        if (duplicate) {
            throw new BusinessException(ErrorCode.DUPLICATE_WORD);
        }

        if (collectionVocabularyRepository.findByCollectionIdAndVocabularyId(collectionId, vocabularyId).isEmpty()) {
            collectionVocabularyRepository.save(CollectionVocabularyEntity.builder()
                    .collectionId(collectionId)
                    .vocabularyId(vocabularyId)
                    .build());
            if (vocab.getCollectionId() == null) {
                vocab.setCollectionId(collectionId);
                vocabularyRepository.save(vocab);
            }
            collectionService.syncTotalWords(collectionId);
        }
        return VocabularyResponse.from(vocab, collectionId);
    }

    @Transactional
    public void removeFromCollection(String collectionId, String vocabularyId) {
        collectionService.requireOwnedCollection(collectionId);
        collectionVocabularyRepository.deleteByCollectionIdAndVocabularyId(collectionId, vocabularyId);
        collectionService.syncTotalWords(collectionId);
    }

    public VocabularyEntity requireOwnedVocabulary(String vocabularyId) {
        String userId = AuthPrincipal.requireCurrentUserId();
        VocabularyEntity entity = vocabularyRepository.findById(vocabularyId)
                .orElseThrow(() -> new BusinessException(ErrorCode.VOCABULARY_NOT_FOUND));
        if (!userId.equals(entity.getOwnerId())) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED);
        }
        return entity;
    }

    public VocabularyEntity requireReadableVocabulary(String vocabularyId) {
        VocabularyEntity entity = vocabularyRepository.findById(vocabularyId)
                .orElseThrow(() -> new BusinessException(ErrorCode.VOCABULARY_NOT_FOUND));
        String userId = AuthPrincipal.requireCurrentUserId();
        if (entity.getOwnerId() == null || userId.equals(entity.getOwnerId())) {
            return entity;
        }
        throw new BusinessException(ErrorCode.ACCESS_DENIED);
    }

    private static String trimOrNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private static List<String> cleanStringList(List<String> input) {
        if (input == null) {
            return new ArrayList<>();
        }
        return input.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .distinct()
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);
    }
}
