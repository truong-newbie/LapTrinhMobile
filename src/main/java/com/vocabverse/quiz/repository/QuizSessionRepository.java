package com.vocabverse.quiz.repository;

import com.vocabverse.quiz.entity.QuizSessionEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizSessionRepository extends JpaRepository<QuizSessionEntity, String> {

    Optional<QuizSessionEntity> findByIdAndUserId(String id, String userId);

    long countByUserIdAndCompletedTrue(String userId);
}
