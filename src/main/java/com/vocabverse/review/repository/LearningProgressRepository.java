package com.vocabverse.review.repository;

import com.vocabverse.review.entity.LearningProgressEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LearningProgressRepository extends JpaRepository<LearningProgressEntity, String> {

    Optional<LearningProgressEntity> findByUserIdAndVocabularyId(String userId, String vocabularyId);

    List<LearningProgressEntity> findByUserId(String userId);

    void deleteByVocabularyId(String vocabularyId);

    void deleteByUserIdAndVocabularyId(String userId, String vocabularyId);
}
