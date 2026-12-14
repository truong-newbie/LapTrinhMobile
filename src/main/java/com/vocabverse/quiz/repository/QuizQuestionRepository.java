package com.vocabverse.quiz.repository;

import com.vocabverse.quiz.entity.QuizQuestionEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizQuestionRepository extends JpaRepository<QuizQuestionEntity, String> {

    List<QuizQuestionEntity> findBySessionIdOrderByOrderIndexAsc(String sessionId);

    Optional<QuizQuestionEntity> findByIdAndSessionId(String id, String sessionId);
}
