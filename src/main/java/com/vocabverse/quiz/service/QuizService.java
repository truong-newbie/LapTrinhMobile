package com.vocabverse.quiz.service;

import com.vocabverse.collection.service.CollectionService;
import com.vocabverse.common.BusinessException;
import com.vocabverse.common.ErrorCode;
import com.vocabverse.config.AuthPrincipal;
import com.vocabverse.quiz.dto.QuizDtos.CreateQuizSessionRequest;
import com.vocabverse.quiz.dto.QuizDtos.QuizAnswerRequest;
import com.vocabverse.quiz.dto.QuizDtos.QuizAnswerResponse;
import com.vocabverse.quiz.dto.QuizDtos.QuizCompleteRequest;
import com.vocabverse.quiz.dto.QuizDtos.QuizCompleteResponse;
import com.vocabverse.quiz.dto.QuizDtos.QuizQuestionDto;
import com.vocabverse.quiz.dto.QuizDtos.QuizResultResponse;
import com.vocabverse.quiz.dto.QuizDtos.QuizSessionDto;
import com.vocabverse.quiz.entity.QuizOptionDto;
import com.vocabverse.quiz.entity.QuizQuestionEntity;
import com.vocabverse.quiz.entity.QuizQuestionType;
import com.vocabverse.quiz.entity.QuizSessionEntity;
import com.vocabverse.quiz.entity.QuizSessionSource;
import com.vocabverse.quiz.repository.QuizQuestionRepository;
import com.vocabverse.quiz.repository.QuizSessionRepository;
import com.vocabverse.review.entity.LearningProgressEntity;
import com.vocabverse.review.repository.LearningProgressRepository;
import com.vocabverse.user.service.UserService;
import com.vocabverse.vocabulary.entity.VocabularyEntity;
import com.vocabverse.vocabulary.repository.VocabularyRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class QuizService {

    private static final List<String> FALLBACK_MEANINGS = List.of(
            "Kiên trì, bền bỉ",
            "Nhanh nhẹn, linh hoạt",
            "Sáng tạo, đổi mới",
            "Phân tích chi tiết"
    );

    private static final List<String> FALLBACK_WORDS = List.of(
            "resilient",
            "agile",
            "innovative",
            "analytical"
    );

    private final QuizSessionRepository sessionRepository;
    private final QuizQuestionRepository questionRepository;
    private final VocabularyRepository vocabularyRepository;
    private final LearningProgressRepository progressRepository;
    private final CollectionService collectionService;
    private final UserService userService;

    @Transactional
    public QuizSessionDto createSession(CreateQuizSessionRequest request) {
        String userId = AuthPrincipal.requireCurrentUserId();
        List<VocabularyEntity> pool = loadSourcePool(userId, request.source(), request.collectionId());
        if (pool.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "Không có từ vựng để tạo bài Quiz");
        }

        List<VocabularyEntity> distractorPool = new ArrayList<>(vocabularyRepository.findAll());
        Collections.shuffle(pool);

        int count = request.questionCount() != null && request.questionCount() > 0
                ? Math.min(request.questionCount(), pool.size())
                : Math.min(10, pool.size());

        QuizSessionEntity session = sessionRepository.save(QuizSessionEntity.builder()
                .userId(userId)
                .collectionId(request.collectionId())
                .source(request.source())
                .totalQuestions(count)
                .build());

        List<QuizQuestionEntity> savedQuestions = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            VocabularyEntity target = pool.get(i);
            QuizQuestionType type = (i % 2 == 0)
                    ? QuizQuestionType.TERM_TO_MEANING
                    : QuizQuestionType.MEANING_TO_TERM;

            QuizQuestionEntity question = buildQuestion(session.getId(), i, target, type, distractorPool);
            savedQuestions.add(questionRepository.save(question));
        }

        List<QuizQuestionDto> dtos = savedQuestions.stream()
                .map(QuizQuestionDto::forLive)
                .toList();

        return new QuizSessionDto(
                session.getId(),
                session.getCollectionId(),
                session.getSource(),
                dtos,
                session.getTotalQuestions(),
                session.getCreatedAt()
        );
    }

    public List<QuizQuestionDto> getSessionQuestions(String sessionId) {
        QuizSessionEntity session = requireOwnedSession(sessionId);
        return questionRepository.findBySessionIdOrderByOrderIndexAsc(session.getId()).stream()
                .map(session.isCompleted() ? QuizQuestionDto::forResult : QuizQuestionDto::forLive)
                .toList();
    }

    @Transactional
    public QuizAnswerResponse submitAnswer(QuizAnswerRequest request) {
        QuizSessionEntity session = requireOwnedSession(request.sessionId());
        if (session.isCompleted()) {
            throw new BusinessException(ErrorCode.QUIZ_SESSION_COMPLETED);
        }

        QuizQuestionEntity question = questionRepository
                .findByIdAndSessionId(request.questionId(), session.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.QUIZ_QUESTION_NOT_FOUND));

        boolean isCorrect = question.getCorrectOptionId().equals(request.selectedOptionId());
        question.setSelectedOptionId(request.selectedOptionId());
        question.setCorrect(isCorrect);
        questionRepository.save(question);

        List<QuizQuestionEntity> allQuestions = questionRepository.findBySessionIdOrderByOrderIndexAsc(session.getId());
        int answered = (int) allQuestions.stream().filter(q -> q.getSelectedOptionId() != null).count();
        int correct = (int) allQuestions.stream().filter(q -> Boolean.TRUE.equals(q.getCorrect())).count();

        session.setAnsweredCount(answered);
        session.setCorrectCount(correct);
        sessionRepository.save(session);

        return new QuizAnswerResponse(
                question.getId(),
                isCorrect,
                question.getCorrectOptionId(),
                answered,
                correct
        );
    }

    @Transactional
    public QuizCompleteResponse completeSession(QuizCompleteRequest request) {
        QuizSessionEntity session = requireOwnedSession(request.sessionId());
        List<QuizQuestionEntity> allQuestions = questionRepository.findBySessionIdOrderByOrderIndexAsc(session.getId());

        int answered = request.totalAnswered() > 0
                ? request.totalAnswered()
                : (int) allQuestions.stream().filter(q -> q.getSelectedOptionId() != null).count();
        int correct = (int) allQuestions.stream().filter(q -> Boolean.TRUE.equals(q.getCorrect())).count();
        if (answered == 0 && request.correctCount() > 0) {
            correct = request.correctCount();
        } else if (correct == 0 && request.correctCount() > 0 && allQuestions.stream().noneMatch(q -> q.getSelectedOptionId() != null)) {
            correct = request.correctCount();
        }

        int totalBase = Math.max(1, Math.max(answered, session.getTotalQuestions()));
        double accuracy = Math.min(1.0, (double) correct / totalBase);

        session.setAnsweredCount(answered > 0 ? answered : session.getTotalQuestions());
        session.setCorrectCount(correct);
        session.setDurationSeconds(Math.max(0, request.durationSeconds()));
        session.setCompleted(true);
        session.setCompletedAt(Instant.now());
        sessionRepository.save(session);

        UserService.StreakOutcome streak = userService.recordStudyActivity(session.getUserId());
        return new QuizCompleteResponse(
                session.getId(),
                accuracy,
                streak.extended(),
                streak.currentStreak()
        );
    }

    public QuizResultResponse getResult(String sessionId) {
        QuizSessionEntity session = requireOwnedSession(sessionId);
        List<QuizQuestionDto> questions = questionRepository
                .findBySessionIdOrderByOrderIndexAsc(session.getId())
                .stream()
                .map(QuizQuestionDto::forResult)
                .toList();

        int totalAnswered = session.getAnsweredCount() > 0
                ? session.getAnsweredCount()
                : (int) questions.stream().filter(q -> q.selectedOptionId() != null).count();
        int correctCount = session.getCorrectCount();
        int denominator = Math.max(1, Math.max(totalAnswered, session.getTotalQuestions()));
        double accuracy = Math.min(1.0, (double) correctCount / denominator);

        return new QuizResultResponse(
                session.getId(),
                totalAnswered,
                correctCount,
                accuracy,
                session.getDurationSeconds(),
                questions
        );
    }

    private QuizSessionEntity requireOwnedSession(String sessionId) {
        String userId = AuthPrincipal.requireCurrentUserId();
        return sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.QUIZ_SESSION_NOT_FOUND));
    }

    private List<VocabularyEntity> loadSourcePool(
            String userId,
            QuizSessionSource source,
            String collectionId
    ) {
        if (source == QuizSessionSource.COLLECTION && collectionId != null && !collectionId.isBlank()) {
            collectionService.requireReadableCollection(collectionId);
            return new ArrayList<>(vocabularyRepository.findAllInCollection(collectionId));
        }

        List<VocabularyEntity> myVocabs = new ArrayList<>(vocabularyRepository.findByOwnerId(userId));
        if (source == QuizSessionSource.REVIEW) {
            Instant now = Instant.now();
            Set<String> dueVocabIds = progressRepository.findByUserId(userId).stream()
                    .filter(p -> p.getDueAt() == null || !p.getDueAt().isAfter(now))
                    .map(LearningProgressEntity::getVocabularyId)
                    .collect(Collectors.toSet());
            List<VocabularyEntity> dueOnly = myVocabs.stream()
                    .filter(v -> dueVocabIds.contains(v.getId()))
                    .collect(Collectors.toCollection(ArrayList::new));
            if (!dueOnly.isEmpty()) {
                return dueOnly;
            }
        }
        return myVocabs;
    }

    private QuizQuestionEntity buildQuestion(
            String sessionId,
            int orderIndex,
            VocabularyEntity target,
            QuizQuestionType type,
            List<VocabularyEntity> distractorPool
    ) {
        boolean termToMeaning = type == QuizQuestionType.TERM_TO_MEANING;
        String correctLabel = termToMeaning ? bestMeaning(target) : target.getWord();
        String prompt = termToMeaning ? target.getWord() : bestMeaning(target);
        String promptHint = termToMeaning
                ? (target.getPhonetic() != null ? target.getPhonetic() : target.getPartOfSpeech())
                : target.getPartOfSpeech();

        Set<String> usedLabels = new LinkedHashSet<>();
        usedLabels.add(correctLabel.toLowerCase());

        String correctOptionId = UUID.randomUUID().toString();
        List<QuizOptionDto> options = new ArrayList<>();
        options.add(new QuizOptionDto(correctOptionId, correctLabel, null));

        List<VocabularyEntity> shuffled = new ArrayList<>(distractorPool);
        Collections.shuffle(shuffled);

        for (VocabularyEntity candidate : shuffled) {
            if (options.size() >= 4) {
                break;
            }
            if (candidate.getId().equals(target.getId())) {
                continue;
            }
            String label = termToMeaning ? bestMeaning(candidate) : candidate.getWord();
            if (label != null && !label.isBlank() && usedLabels.add(label.toLowerCase())) {
                options.add(new QuizOptionDto(UUID.randomUUID().toString(), label, null));
            }
        }

        List<String> fallbacks = termToMeaning ? FALLBACK_MEANINGS : FALLBACK_WORDS;
        for (String fb : fallbacks) {
            if (options.size() >= 4) {
                break;
            }
            if (usedLabels.add(fb.toLowerCase())) {
                options.add(new QuizOptionDto(UUID.randomUUID().toString(), fb, null));
            }
        }

        Collections.shuffle(options);
        return QuizQuestionEntity.builder()
                .sessionId(sessionId)
                .orderIndex(orderIndex)
                .vocabularyId(target.getId())
                .type(type)
                .prompt(prompt)
                .promptHint(promptHint)
                .options(options)
                .correctOptionId(correctOptionId)
                .build();
    }

    private static String bestMeaning(VocabularyEntity v) {
        if (v.getMeaningVi() != null && !v.getMeaningVi().isBlank()) {
            return v.getMeaningVi().trim();
        }
        if (v.getMeaningEn() != null && !v.getMeaningEn().isBlank()) {
            return v.getMeaningEn().trim();
        }
        return v.getWord();
    }
}
