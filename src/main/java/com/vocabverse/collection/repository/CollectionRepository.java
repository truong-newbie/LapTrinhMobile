package com.vocabverse.collection.repository;

import com.vocabverse.collection.entity.CollectionEntity;
import com.vocabverse.collection.entity.CollectionVisibility;
import java.util.Collection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CollectionRepository extends JpaRepository<CollectionEntity, String> {

    @Query("""
            SELECT c FROM CollectionEntity c
            WHERE c.ownerId = :ownerId
              AND (:q IS NULL OR :q = '' OR LOWER(c.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(c.description, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY c.updatedAt DESC
            """)
    Page<CollectionEntity> findMine(@Param("ownerId") String ownerId, @Param("q") String q, Pageable pageable);

    @Query("""
            SELECT c FROM CollectionEntity c
            WHERE c.visibility IN :visibilities
              AND (:q IS NULL OR :q = '' OR LOWER(c.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(c.description, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY c.featured DESC, c.updatedAt DESC
            """)
    Page<CollectionEntity> findPublicCollections(
            @Param("visibilities") Collection<CollectionVisibility> visibilities,
            @Param("q") String q,
            Pageable pageable
    );

    long countByOwnerId(String ownerId);
}
