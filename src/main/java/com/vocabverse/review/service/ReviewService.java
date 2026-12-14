package com.vocabverse.review.service;

import com.vocabverse.collection.service.CollectionService;
import com.vocabverse.common.PageResponse;
import com.vocabverse.config.AuthPrincipal;
import com.vocabverse.review.dto.ReviewDtos.DailyCountPoint;
import com.vocabverse.review.dto.ReviewDtos.DueCountResponse;
import com.vocabverse.review.dto.ReviewDtos.ReviewAnswerRequest;
import com.vocabverse.review.dto.ReviewDtos.ReviewAnswerResponse;
import com.vocabverse.review.dto.ReviewDtos.ReviewCardDto;
import com.vocabverse.review.dto.ReviewDtos.ReviewCompleteRequest;
import com.vocabverse.review.dto.ReviewDtos.ReviewCompleteResponse;
import com.vocabverse.review.dto.ReviewDtos.ReviewHistoryEntry;
import com.vocabverse.review.dto.ReviewDtos.ReviewQueueResponse;
import com.vocabverse.review.dto.ReviewDtos.ReviewStatsResponse;
import com.vocabverse.review.entity.LearningProgressEntity;
import com.vocabverse.review.entity.ReviewHistoryEntity;
import com.vocabverse.review.entity.ReviewResult;
import com.vocabverse.review.repository.LearningProgressRepository;
import com.vocabverse.review.repository.ReviewHistoryRepository;
import com.vocabverse.review.service.Sm2Calculator.Sm2Outcome;
import com.vocabverse.user.entity.UserEntity;
import com.vocabverse.user.service.UserService;
import com.vocabverse.vocabulary.dto.VocabularyDtos.VocabularyResponse;
import com.vocabverse.vocabulary.entity.VocabularyEntity;
import com.vocabverse.vocabulary.repository.VocabularyRepository;
import com.vocabverse.vocabulary.service.VocabularyService;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final VocabularyRepository vocabularyRepository;
    private final LearningProgressRepository progressRepository;
    private final ReviewHistoryRepository historyRepository;
    private final CollectionService collectionService;
    private final VocabularyService vocabularyService;
    private final UserService userService;
    private final Sm2Calculator sm2Calculator;

    public ReviewQueueResponse getQueue(String collectionId, int limit) {
        String userId = AuthPrincipal.requireCurrentUserId();
        int cap = limit > 0 ? limit : 20;
        Instant now = Instant.now();

        List<VocabularyEntity> vocabPool = loadVocabPool(userId, collectionId);
        Map<String, LearningProgressEntity> progressByVocabId = progressRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(LearningProgressEntity::getVocabularyId, Function.identity(), (a, b) -> a));

        List<ReviewCardDto> dueCards = new ArrayList<>();
        List<ReviewCardDto> newCards = new ArrayList<>();

        for (VocabularyEntity vocab : vocabPool) {
            if (dueCards.size() + newCards.size() >= cap) {
                break;
            }
            LearningProgressEntity progress = progressByVocabId.get(vocab.getId());
            if (progress == null) {
                newCards.add(new ReviewCardDto(
                        VocabularyResponse.from(vocab, collectionId),
                        null,
                        0,
                        2.5,
                        0,
                        null
                ));
            } else if (progress.getDueAt() == null || !progress.getDueAt().isAfter(now)) {
                dueCards.add(new ReviewCardDto(
                        VocabularyResponse.from(vocab, collectionId),
                        progress.getDueAt(),
                        progress.getRepetitions(),
                        progress.getEaseFactor(),
                        progress.getIntervalDays(),
                        progress.getLastReviewedAt()
                ));
            }
        }

        return new ReviewQueueResponse(dueCards, newCards, dueCards.size() + newCards.size(), now);
    }

    @Transactional
    public ReviewAnswerResponse submitAnswer(ReviewAnswerRequest request) {
        String userId = AuthPrincipal.requireCurrentUserId();
        VocabularyEntity vocab = vocabularyService.requireReadableVocabulary(request.vocabularyId());

        LearningProgressEntity progress = progressRepository
                .findByUserIdAndVocabularyId(userId, vocab.getId())
                .orElseGet(() -> LearningProgressEntity.builder()
                        .userId(userId)
                        .vocabularyId(vocab.getId())
                        .repetitions(0)
                        .easeFactor(2.5)
                        .intervalDays(0)
                        .build());

        Sm2Outcome outcome = sm2Calculator.calculate(
                request.quality(),
                progress.getRepetitions(),
                progress.getEaseFactor(),
                progress.getIntervalDays()
        );

        Instant now = Instant.now();
        progress.setRepetitions(outcome.repetitions());
        progress.setEaseFactor(outcome.easeFactor());
        progress.setIntervalDays(outcome.intervalDays());
        progress.setDueAt(outcome.nextDueAt());
        progress.setLastReviewedAt(now);
        progressRepository.save(progress);

        String todayStr = LocalDate.now(ZoneOffset.UTC).toString();
        historyRepository.save(ReviewHistoryEntity.builder()
                .userId(userId)
                .vocabularyId(vocab.getId())
                .result(outcome.result())
                .quality(request.quality())
                .elapsedMs(request.elapsedMs())
                .reviewedAt(now)
                .reviewDate(todayStr)
                .build());

        return new ReviewAnswerResponse(
                vocab.getId(),
                outcome.nextDueAt(),
                outcome.intervalDays(),
                outcome.easeFactor(),
                outcome.repetitions(),
                outcome.result()
        );
    }

    @Transactional
    public ReviewCompleteResponse completeSession(ReviewCompleteRequest request) {
        String userId = AuthPrincipal.requireCurrentUserId();
        UserService.StreakOutcome streak = userService.recordStudyActivity(userId);
        String todayStr = LocalDate.now(ZoneOffset.UTC).toString();
        long reviewedToday = historyRepository.countByUserIdAndReviewDate(userId, todayStr);
        return new ReviewCompleteResponse(streak.extended(), streak.currentStreak(), reviewedToday);
    }

    public ReviewStatsResponse getStats() {
        UserEntity user = userService.requireCurrentUser();
        String userId = user.getId();
        DueCountResponse counts = getDueCount();

        Instant sevenDaysAgo = Instant.now().minus(6, ChronoUnit.DAYS).truncatedTo(ChronoUnit.DAYS);
        List<ReviewHistoryEntity> weekEvents = historyRepository.findByUserIdAndReviewedAtAfter(userId, sevenDaysAgo);

        long reviewedWeek = weekEvents.size();
        long passCount = weekEvents.stream().filter(e -> e.getResult() != ReviewResult.AGAIN).count();
        double accuracyWeek = reviewedWeek == 0 ? 0.0 : (double) passCount / reviewedWeek;

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Map<String, Long> byDate = new LinkedHashMap<>();
        for (int i = 6; i >= 0; i--) {
            byDate.put(today.minusDays(i).toString(), 0L);
        }
        for (ReviewHistoryEntity ev : weekEvents) {
            if (byDate.containsKey(ev.getReviewDate())) {
                byDate.put(ev.getReviewDate(), byDate.get(ev.getReviewDate()) + 1);
            }
        }
        List<DailyCountPoint> histogram = byDate.entrySet().stream()
                .map(e -> new DailyCountPoint(e.getKey(), e.getValue()))
                .toList();

        return new ReviewStatsResponse(
                user.getCurrentStreak(),
                user.getLongestStreak(),
                counts.due(),
                counts.newCards(),
                reviewedWeek,
                accuracyWeek,
                histogram
        );
    }

    public PageResponse<ReviewHistoryEntry> getHistory(int page, int size) {
        String userId = AuthPrincipal.requireCurrentUserId();
        List<ReviewHistoryEntity> allEvents = historyRepository.findByUserIdOrderByReviewedAtAsc(userId);

        Map<String, long[]> dailyAgg = new LinkedHashMap<>();
        for (ReviewHistoryEntity ev : allEvents) {
            long[] counts = dailyAgg.computeIfAbsent(ev.getReviewDate(), k -> new long[2]);
            counts[0]++;
            if (ev.getResult() == ReviewResult.AGAIN) {
                counts[1]++;
            }
        }

        List<ReviewHistoryEntry> entries = dailyAgg.entrySet().stream()
                .map(e -> {
                    long total = e.getValue()[0];
                    long again = e.getValue()[1];
                    double acc = total == 0 ? 0.0 : (double) (total - again) / total;
                    return new ReviewHistoryEntry(e.getKey(), total, again, acc);
                })
                .toList();

        int safeSize = Math.max(1, size);
        int fromIndex = Math.min(page * safeSize, entries.size());
        int toIndex = Math.min(fromIndex + safeSize, entries.size());
        int totalPages = (int) Math.ceil((double) entries.size() / safeSize);

        return new PageResponse<>(
                entries.subList(fromIndex, toIndex),
                page,
                safeSize,
                entries.size(),
                totalPages
        );
    }

    public DueCountResponse getDueCount() {
        String userId = AuthPrincipal.requireCurrentUserId();
        Instant now = Instant.now();
        List<VocabularyEntity> myVocabs = vocabularyRepository.findByOwnerId(userId);
        Map<String, LearningProgressEntity> progressByVocabId = progressRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(LearningProgressEntity::getVocabularyId, Function.identity(), (a, b) -> a));

        int due = 0;
        int newCards = 0;
        for (VocabularyEntity vocab : myVocabs) {
            LearningProgressEntity progress = progressByVocabId.get(vocab.getId());
            if (progress == null) {
                newCards++;
            } else if (progress.getDueAt() == null || !progress.getDueAt().isAfter(now)) {
                due++;
            }
        }
        return new DueCountResponse(due, newCards);
    }

    private List<VocabularyEntity> loadVocabPool(String userId, String collectionId) {
        if (collectionId != null && !collectionId.isBlank()) {
            collectionService.requireReadableCollection(collectionId);
            return vocabularyRepository.findAllInCollection(collectionId);
        }
        return vocabularyRepository.findByOwnerId(userId);
    }
}
