package com.vocabverse.vocabulary.repository;

import com.vocabverse.vocabulary.entity.CollectionVocabularyEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CollectionVocabularyRepository extends JpaRepository<CollectionVocabularyEntity, String> {

    Optional<CollectionVocabularyEntity> findByCollectionIdAndVocabularyId(String collectionId, String vocabularyId);

    List<CollectionVocabularyEntity> findByCollectionId(String collectionId);

    List<CollectionVocabularyEntity> findByVocabularyId(String vocabularyId);

    int countByCollectionId(String collectionId);

    void deleteByCollectionId(String collectionId);

    void deleteByVocabularyId(String vocabularyId);

    void deleteByCollectionIdAndVocabularyId(String collectionId, String vocabularyId);
}
