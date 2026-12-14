package com.vocabverse.collection.service;

import com.vocabverse.collection.dto.CollectionDtos.CollectionResponse;
import com.vocabverse.collection.dto.CollectionDtos.CollectionReviewSettingResponse;
import com.vocabverse.collection.dto.CollectionDtos.CreateCollectionRequest;
import com.vocabverse.collection.dto.CollectionDtos.UpdateCollectionRequest;
import com.vocabverse.collection.dto.CollectionDtos.UpdateCollectionReviewSettingRequest;
import com.vocabverse.collection.entity.CollectionEntity;
import com.vocabverse.collection.entity.CollectionReviewSettingEntity;
import com.vocabverse.collection.entity.CollectionVisibility;
import com.vocabverse.collection.entity.SchedulerType;
import com.vocabverse.collection.repository.CollectionRepository;
import com.vocabverse.collection.repository.CollectionReviewSettingRepository;
import com.vocabverse.common.BusinessException;
import com.vocabverse.common.ErrorCode;
import com.vocabverse.common.PageResponse;
import com.vocabverse.config.AuthPrincipal;
import com.vocabverse.vocabulary.entity.CollectionVocabularyEntity;
import com.vocabverse.vocabulary.entity.VocabularyEntity;
import com.vocabverse.vocabulary.repository.CollectionVocabularyRepository;
import com.vocabverse.vocabulary.repository.VocabularyRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CollectionService {

    private static final List<Integer> DEFAULT_INTERVALS = List.of(1, 3, 7, 14, 30);

    private final CollectionRepository collectionRepository;
    private final CollectionReviewSettingRepository reviewSettingRepository;
    private final CollectionVocabularyRepository collectionVocabularyRepository;
    private final VocabularyRepository vocabularyRepository;

    public PageResponse<CollectionResponse> getMyCollections(Pageable pageable, String q) {
        String userId = AuthPrincipal.requireCurrentUserId();
        Page<CollectionResponse> page = collectionRepository
                .findMine(userId, q, pageable)
                .map(CollectionResponse::from);
        return PageResponse.from(page);
    }

    public PageResponse<CollectionResponse> getPublicCollections(Pageable pageable, String q) {
        Page<CollectionResponse> page = collectionRepository
                .findPublicCollections(
                        List.of(CollectionVisibility.PUBLIC, CollectionVisibility.SYSTEM),
                        q,
                        pageable
                )
                .map(CollectionResponse::from);
        return PageResponse.from(page);
    }

    public CollectionResponse getCollectionDetail(String collectionId) {
        CollectionEntity entity = collectionRepository.findById(collectionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.COLLECTION_NOT_FOUND));
        if (entity.getVisibility() == CollectionVisibility.PRIVATE) {
            String userId = AuthPrincipal.requireCurrentUserId();
            if (!userId.equals(entity.getOwnerId())) {
                throw new BusinessException(ErrorCode.ACCESS_DENIED);
            }
        }
        return CollectionResponse.from(entity);
    }

    public CollectionResponse getPublicCollectionDetail(String collectionId) {
        CollectionEntity entity = collectionRepository.findById(collectionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.PUBLIC_COLLECTION_NOT_FOUND));
        if (entity.getVisibility() == CollectionVisibility.PRIVATE) {
            throw new BusinessException(ErrorCode.COLLECTION_NOT_PUBLIC);
        }
        return CollectionResponse.from(entity);
    }

    @Transactional
    public CollectionResponse createCollection(CreateCollectionRequest request) {
        String userId = AuthPrincipal.requireCurrentUserId();
        CollectionVisibility visibility = request.visibility() == CollectionVisibility.PUBLIC
                ? CollectionVisibility.PUBLIC
                : CollectionVisibility.PRIVATE;

        CollectionEntity entity = CollectionEntity.builder()
                .ownerId(userId)
                .title(request.title().trim())
                .description(request.description() == null ? null : request.description().trim())
                .visibility(visibility)
                .totalWords(0)
                .featured(false)
                .build();
        CollectionEntity saved = collectionRepository.save(entity);
        getOrCreateReviewSetting(saved.getId());
        return CollectionResponse.from(saved);
    }

    @Transactional
    public CollectionResponse updateCollection(String collectionId, UpdateCollectionRequest request) {
        CollectionEntity entity = requireOwnedCollection(collectionId);
        if (request.title() != null && !request.title().isBlank()) {
            entity.setTitle(request.title().trim());
        }
        if (request.description() != null) {
            entity.setDescription(request.description().trim());
        }
        if (request.visibility() != null && request.visibility() != CollectionVisibility.SYSTEM) {
            entity.setVisibility(request.visibility());
        }
        return CollectionResponse.from(collectionRepository.save(entity));
    }

    @Transactional
    public void deleteCollection(String collectionId) {
        CollectionEntity entity = requireOwnedCollection(collectionId);
        collectionVocabularyRepository.deleteByCollectionId(entity.getId());
        reviewSettingRepository.deleteByCollectionId(entity.getId());
        collectionRepository.delete(entity);
    }

    @Transactional
    public CollectionResponse clonePublicCollection(String sourceCollectionId) {
        String userId = AuthPrincipal.requireCurrentUserId();
        CollectionEntity source = collectionRepository.findById(sourceCollectionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.PUBLIC_COLLECTION_NOT_FOUND));
        if (source.getVisibility() == CollectionVisibility.PRIVATE) {
            throw new BusinessException(ErrorCode.COLLECTION_NOT_PUBLIC);
        }

        CollectionEntity cloned = collectionRepository.save(CollectionEntity.builder()
                .ownerId(userId)
                .title(source.getTitle())
                .description(source.getDescription())
                .visibility(CollectionVisibility.PRIVATE)
                .thumbnailUrl(source.getThumbnailUrl())
                .totalWords(0)
                .featured(false)
                .build());

        List<VocabularyEntity> sourceVocabs = vocabularyRepository.findAllInCollection(source.getId());
        int copiedCount = 0;
        for (VocabularyEntity srcVocab : sourceVocabs) {
            VocabularyEntity copiedVocab = vocabularyRepository.save(VocabularyEntity.builder()
                    .ownerId(userId)
                    .collectionId(cloned.getId())
                    .word(srcVocab.getWord())
                    .normalizedWord(srcVocab.getNormalizedWord())
                    .phonetic(srcVocab.getPhonetic())
                    .audioUrl(srcVocab.getAudioUrl())
                    .partOfSpeech(srcVocab.getPartOfSpeech())
                    .meaningVi(srcVocab.getMeaningVi())
                    .meaningEn(srcVocab.getMeaningEn())
                    .synonyms(new ArrayList<>(srcVocab.getSynonyms()))
                    .antonyms(new ArrayList<>(srcVocab.getAntonyms()))
                    .examples(new ArrayList<>(srcVocab.getExamples()))
                    .source(srcVocab.getSource())
                    .build());

            collectionVocabularyRepository.save(CollectionVocabularyEntity.builder()
                    .collectionId(cloned.getId())
                    .vocabularyId(copiedVocab.getId())
                    .build());
            copiedCount++;
        }

        cloned.setTotalWords(copiedCount);
        collectionRepository.save(cloned);
        getOrCreateReviewSetting(cloned.getId());
        return CollectionResponse.from(cloned);
    }

    @Transactional
    public CollectionReviewSettingResponse getReviewSettings(String collectionId) {
        requireReadableCollection(collectionId);
        return CollectionReviewSettingResponse.from(getOrCreateReviewSetting(collectionId));
    }

    @Transactional
    public CollectionReviewSettingResponse updateReviewSettings(
            String collectionId,
            UpdateCollectionReviewSettingRequest request
    ) {
        requireOwnedCollection(collectionId);
        CollectionReviewSettingEntity setting = getOrCreateReviewSetting(collectionId);

        if (request.enabled() != null) {
            setting.setEnabled(request.enabled());
        }
        if (request.emailEnabled() != null) {
            setting.setEmailEnabled(request.emailEnabled());
        }
        if (request.schedulerType() != null) {
            setting.setSchedulerType(request.schedulerType());
        }
        if (request.intervals() != null) {
            if (request.intervals().isEmpty() || request.intervals().stream().anyMatch(i -> i == null || i <= 0)) {
                throw new BusinessException(ErrorCode.INVALID_REVIEW_INTERVALS);
            }
            setting.setIntervals(new ArrayList<>(request.intervals()));
        }
        if (request.reminderTime() != null) {
            setting.setReminderTime(request.reminderTime());
        }
        if (request.timezone() != null) {
            setting.setTimezone(request.timezone());
        }
        if (request.fsrsDesiredRetention() != null) {
            setting.setFsrsDesiredRetention(request.fsrsDesiredRetention());
        }
        if (request.fsrsMaxIntervalDays() != null) {
            setting.setFsrsMaxIntervalDays(request.fsrsMaxIntervalDays());
        }
        return CollectionReviewSettingResponse.from(reviewSettingRepository.save(setting));
    }

    @Transactional
    public CollectionReviewSettingResponse disableReviewSettings(String collectionId) {
        requireOwnedCollection(collectionId);
        CollectionReviewSettingEntity setting = getOrCreateReviewSetting(collectionId);
        setting.setEnabled(false);
        return CollectionReviewSettingResponse.from(reviewSettingRepository.save(setting));
    }

    @Transactional
    public CollectionReviewSettingResponse resetReviewSettings(String collectionId) {
        requireOwnedCollection(collectionId);
        CollectionReviewSettingEntity setting = getOrCreateReviewSetting(collectionId);
        setting.setEnabled(true);
        setting.setEmailEnabled(false);
        setting.setSchedulerType(SchedulerType.SM2);
        setting.setIntervals(new ArrayList<>(DEFAULT_INTERVALS));
        setting.setLastResetAt(Instant.now());
        return CollectionReviewSettingResponse.from(reviewSettingRepository.save(setting));
    }

    @Transactional
    public void syncTotalWords(String collectionId) {
        collectionRepository.findById(collectionId).ifPresent(collection -> {
            collection.setTotalWords(collectionVocabularyRepository.countByCollectionId(collectionId));
            collectionRepository.save(collection);
        });
    }

    public CollectionEntity requireOwnedCollection(String collectionId) {
        String userId = AuthPrincipal.requireCurrentUserId();
        CollectionEntity entity = collectionRepository.findById(collectionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.COLLECTION_NOT_FOUND));
        if (!userId.equals(entity.getOwnerId())) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED);
        }
        return entity;
    }

    public CollectionEntity requireReadableCollection(String collectionId) {
        CollectionEntity entity = collectionRepository.findById(collectionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.COLLECTION_NOT_FOUND));
        if (entity.getVisibility() == CollectionVisibility.PRIVATE) {
            String userId = AuthPrincipal.requireCurrentUserId();
            if (!userId.equals(entity.getOwnerId())) {
                throw new BusinessException(ErrorCode.ACCESS_DENIED);
            }
        }
        return entity;
    }

    private CollectionReviewSettingEntity getOrCreateReviewSetting(String collectionId) {
        return reviewSettingRepository.findByCollectionId(collectionId)
                .orElseGet(() -> reviewSettingRepository.save(
                        CollectionReviewSettingEntity.builder()
                                .collectionId(collectionId)
                                .enabled(true)
                                .emailEnabled(false)
                                .schedulerType(SchedulerType.SM2)
                                .intervals(new ArrayList<>(DEFAULT_INTERVALS))
                                .reminderTime("09:00")
                                .timezone("Asia/Ho_Chi_Minh")
                                .fsrsDesiredRetention(0.9)
                                .fsrsMaxIntervalDays(365)
                                .build()
                ));
    }
}
