package com.vocabverse.review.repository;

import com.vocabverse.review.entity.ReviewHistoryEntity;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewHistoryRepository extends JpaRepository<ReviewHistoryEntity, String> {

    List<ReviewHistoryEntity> findByUserIdOrderByReviewedAtAsc(String userId);

    List<ReviewHistoryEntity> findByUserIdAndReviewedAtAfter(String userId, Instant after);

    long countByUserId(String userId);

    long countByUserIdAndReviewDate(String userId, String reviewDate);
}
