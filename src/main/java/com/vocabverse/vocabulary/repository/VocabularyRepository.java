package com.vocabverse.vocabulary.repository;

import com.vocabverse.vocabulary.entity.VocabularyEntity;
import com.vocabverse.vocabulary.entity.VocabularySource;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VocabularyRepository extends JpaRepository<VocabularyEntity, String> {

    @Query("""
            SELECT v FROM VocabularyEntity v
            WHERE v.ownerId = :ownerId
              AND (:q IS NULL OR :q = '' OR LOWER(v.word) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(v.meaningVi, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(v.meaningEn, '')) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:source IS NULL OR v.source = :source)
            ORDER BY v.updatedAt DESC
            """)
    Page<VocabularyEntity> searchMine(
            @Param("ownerId") String ownerId,
            @Param("q") String q,
            @Param("source") VocabularySource source,
            Pageable pageable
    );

    @Query("""
            SELECT v FROM VocabularyEntity v
            JOIN CollectionVocabularyEntity cv ON cv.vocabularyId = v.id
            WHERE cv.collectionId = :collectionId
              AND (:q IS NULL OR :q = '' OR LOWER(v.word) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(v.meaningVi, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(v.meaningEn, '')) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:source IS NULL OR v.source = :source)
            ORDER BY cv.addedAt DESC
            """)
    Page<VocabularyEntity> findInCollection(
            @Param("collectionId") String collectionId,
            @Param("q") String q,
            @Param("source") VocabularySource source,
            Pageable pageable
    );

    @Query("""
            SELECT v FROM VocabularyEntity v
            JOIN CollectionVocabularyEntity cv ON cv.vocabularyId = v.id
            WHERE cv.collectionId = :collectionId
            ORDER BY cv.addedAt ASC
            """)
    List<VocabularyEntity> findAllInCollection(@Param("collectionId") String collectionId);

    List<VocabularyEntity> findByOwnerId(String ownerId);

    Optional<VocabularyEntity> findFirstByNormalizedWordOrderByUpdatedAtDesc(String normalizedWord);

    long countByOwnerId(String ownerId);
}
