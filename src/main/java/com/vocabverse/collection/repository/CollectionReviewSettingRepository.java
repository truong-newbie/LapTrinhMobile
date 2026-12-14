package com.vocabverse.collection.repository;

import com.vocabverse.collection.entity.CollectionReviewSettingEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CollectionReviewSettingRepository
        extends JpaRepository<CollectionReviewSettingEntity, String> {

    Optional<CollectionReviewSettingEntity> findByCollectionId(String collectionId);

    void deleteByCollectionId(String collectionId);
}
