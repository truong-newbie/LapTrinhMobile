import { dbExecute, dbQueryAll, dbQueryOne } from '@/db/sqlite';
import { createApiError, requireCurrentUserId } from '@/db/session';
import { computeUserStreaks } from '@/db/stats';
import { generateId, nowIso, safeJsonParse, todayDateKey } from '@/db/utils';
import { applySm2, nextDueAt } from '@/lib/sm2';
import type {
  LearningStatus,
  ReviewAnswerRequest,
  ReviewAnswerResponse,
  ReviewCard,
  ReviewCompleteRequest,
  ReviewCompleteResponse,
  ReviewHistoryEntry,
  ReviewHistoryResponse,
  ReviewQueueResponse,
  ReviewResult,
  ReviewStatsResponse,
  VocabularyExample,
  VocabularyResponse,
  VocabularySource,
} from '@/types';

interface VocabJoinRow {
  id: string;
  owner_id: string | null;
  collection_id: string | null;
  word: string;
  normalized_word: string;
  phonetic: string | null;
  audio_url: string | null;
  part_of_speech: string | null;
  meaning_vi: string | null;
  meaning_en: string | null;
  synonyms_json: string;
  antonyms_json: string;
  examples_json: string;
  source: VocabularySource;
  created_at: string;
  updated_at: string;
  due_at: string | null;
  repetitions: number | null;
  ease_factor: number | null;
  last_interval_days: number | null;
  last_reviewed_at: string | null;
  progress_status: LearningStatus | null;
}

function mapVocabulary(row: VocabJoinRow): VocabularyResponse {
  return {
    id: row.id,
    ownerId: row.owner_id,
    collectionId: row.collection_id ?? undefined,
    word: row.word,
    normalizedWord: row.normalized_word,
    phonetic: row.phonetic,
    audioUrl: row.audio_url,
    partOfSpeech: row.part_of_speech,
    meaningVi: row.meaning_vi,
    meaningEn: row.meaning_en,
    synonyms: safeJsonParse<string[]>(row.synonyms_json, []),
    antonyms: safeJsonParse<string[]>(row.antonyms_json, []),
    examples: safeJsonParse<VocabularyExample[]>(row.examples_json, []),
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapReviewCard(row: VocabJoinRow): ReviewCard {
  return {
    vocabulary: mapVocabulary(row),
    dueAt: row.due_at ?? null,
    repetitions: Number(row.repetitions ?? 0),
    easeFactor: Number(row.ease_factor ?? 2.5),
    intervalDays: Number(row.last_interval_days ?? 0),
    lastReviewedAt: row.last_reviewed_at ?? null,
  };
}

function qualityToReviewResult(quality: number): ReviewResult {
  if (quality <= 1) {
    return 'AGAIN';
  }
  if (quality === 2 || quality === 3) {
    return quality === 2 ? 'HARD' : 'GOOD';
  }
  if (quality === 4) {
    return 'GOOD';
  }
  return 'EASY';
}

export const reviewApi = {
  async getQueue(params?: {
    collectionId?: string;
    limit?: number;
  }): Promise<ReviewQueueResponse> {
    const userId = await requireCurrentUserId();
    const now = nowIso();
    const limit = Math.max(1, Math.min(params?.limit ?? 20, 100));
    const collectionId = params?.collectionId;

    const filterClause = collectionId
      ? `AND EXISTS (
           SELECT 1 FROM collection_vocabularies cvf
           WHERE cvf.vocabulary_id = v.id AND cvf.collection_id = ?
         )`
      : '';
    const filterParams = collectionId ? [collectionId] : [];

    const rows = await dbQueryAll<VocabJoinRow & Record<string, string | number | null>>(
      `SELECT v.*,
         COALESCE(?, (
           SELECT cv.collection_id
           FROM collection_vocabularies cv
           JOIN collections c ON c.id = cv.collection_id
           WHERE cv.vocabulary_id = v.id AND c.owner_id = ? AND c.deleted_at IS NULL
           LIMIT 1
         )) AS collection_id,
         lp.due_at,
         lp.repetition_count AS repetitions,
         lp.ease_factor,
         lp.last_interval_days,
         lp.last_reviewed_at,
         lp.status AS progress_status
       FROM vocabularies v
       LEFT JOIN learning_progress lp
         ON lp.vocabulary_id = v.id AND lp.user_id = ?
       WHERE v.owner_id = ?
         AND v.deleted_at IS NULL
         ${filterClause}
       ORDER BY COALESCE(lp.due_at, v.created_at) ASC`,
      [collectionId ?? null, userId, userId, userId, ...filterParams],
    );

    const due: ReviewCard[] = [];
    const newCards: ReviewCard[] = [];

    for (const row of rows) {
      if (due.length + newCards.length >= limit) {
        break;
      }
      if (row.due_at && row.due_at <= now) {
        due.push(mapReviewCard(row));
      } else if (!row.progress_status || row.progress_status === 'NEW') {
        newCards.push(mapReviewCard(row));
      }
    }

    return {
      due,
      newCards,
      totalScheduled: due.length + newCards.length,
      serverTime: now,
    };
  },

  async submitAnswer(req: ReviewAnswerRequest): Promise<ReviewAnswerResponse> {
    const userId = await requireCurrentUserId();
    const vocab = await dbQueryOne<{ id: string }>(
      'SELECT id FROM vocabularies WHERE id = ? AND deleted_at IS NULL',
      [req.vocabularyId],
    );
    if (!vocab) {
      throw createApiError('Không tìm thấy từ vựng', 'VOCABULARY_NOT_FOUND');
    }

    const existing = await dbQueryOne<{
      id: string;
      status: LearningStatus;
      repetition_count: number;
      ease_factor: number;
      last_interval_days: number;
      lapse_count: number;
      review_count: number;
    }>(
      'SELECT * FROM learning_progress WHERE user_id = ? AND vocabulary_id = ?',
      [userId, req.vocabularyId],
    );

    const sm2 = applySm2(
      {
        repetitions: Number(existing?.repetition_count ?? 0),
        easeFactor: Number(existing?.ease_factor ?? 2.5),
        intervalDays: Number(existing?.last_interval_days ?? 0),
      },
      req.quality,
    );

    const now = nowIso();
    const dueIso = nextDueAt(sm2.intervalDays);
    const result = qualityToReviewResult(req.quality);
    const nextStatus: LearningStatus =
      result === 'AGAIN'
        ? 'LEARNING'
        : sm2.repetitions >= 3
          ? 'MASTERED'
          : 'REVIEWING';
    const nextLapses =
      Number(existing?.lapse_count ?? 0) + (result === 'AGAIN' ? 1 : 0);
    const nextReviews = Number(existing?.review_count ?? 0) + 1;

    await dbExecute(
      `INSERT INTO learning_progress
        (id, user_id, vocabulary_id, status, repetition_count, ease_factor,
         last_interval_days, lapse_count, review_count, due_at, last_reviewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, vocabulary_id) DO UPDATE SET
         status = excluded.status,
         repetition_count = excluded.repetition_count,
         ease_factor = excluded.ease_factor,
         last_interval_days = excluded.last_interval_days,
         lapse_count = excluded.lapse_count,
         review_count = excluded.review_count,
         due_at = excluded.due_at,
         last_reviewed_at = excluded.last_reviewed_at`,
      [
        existing?.id ?? generateId(),
        userId,
        req.vocabularyId,
        nextStatus,
        sm2.repetitions,
        sm2.easeFactor,
        sm2.intervalDays,
        nextLapses,
        nextReviews,
        dueIso,
        now,
      ],
    );

    await dbExecute(
      `INSERT INTO review_history
        (id, user_id, vocabulary_id, result, reviewed_at, next_due_at, elapsed_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        generateId(),
        userId,
        req.vocabularyId,
        result,
        now,
        dueIso,
        req.elapsedMs ?? 0,
      ],
    );

    return {
      vocabularyId: req.vocabularyId,
      nextDueAt: dueIso,
      newIntervalDays: sm2.intervalDays,
      newEaseFactor: sm2.easeFactor,
      newRepetitions: sm2.repetitions,
      result: result.toLowerCase() as ReviewResult,
    };
  },

  async completeSession(
    _req: ReviewCompleteRequest,
  ): Promise<ReviewCompleteResponse> {
    const userId = await requireCurrentUserId();
    const todayKey = todayDateKey();
    const todayRows = await dbQueryAll<{ reviewed_at: string }>(
      'SELECT reviewed_at FROM review_history WHERE user_id = ?',
      [userId],
    );
    const reviewedToday = todayRows.filter(
      r => todayDateKey(new Date(String(r.reviewed_at))) === todayKey,
    ).length;
    const { currentStreak } = await computeUserStreaks(userId);

    return {
      streakExtended: reviewedToday > 0,
      newStreak: currentStreak,
      reviewedToday,
    };
  },

  async getStats(): Promise<ReviewStatsResponse> {
    const userId = await requireCurrentUserId();
    const now = nowIso();
    const { currentStreak, longestStreak } = await computeUserStreaks(userId);

    const dueRow = await dbQueryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt
       FROM learning_progress lp
       JOIN vocabularies v ON v.id = lp.vocabulary_id
       WHERE lp.user_id = ? AND v.deleted_at IS NULL
         AND lp.due_at IS NOT NULL AND lp.due_at <= ?`,
      [userId, now],
    );
    const newRow = await dbQueryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt
       FROM vocabularies v
       LEFT JOIN learning_progress lp
         ON lp.vocabulary_id = v.id AND lp.user_id = ?
       WHERE v.owner_id = ? AND v.deleted_at IS NULL
         AND (lp.id IS NULL OR lp.status = 'NEW')`,
      [userId, userId],
    );

    const allHistory = await dbQueryAll<{ reviewed_at: string; result: string }>(
      'SELECT reviewed_at, result FROM review_history WHERE user_id = ?',
      [userId],
    );

    const dailyMap = new Map<string, number>();
    const today = new Date();
    const weekStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - 6,
    );
    const weekKeys = new Set<string>();
    const histogram: { date: string; count: number }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - i,
      );
      const key = todayDateKey(d);
      weekKeys.add(key);
      dailyMap.set(key, 0);
    }

    let reviewedThisWeek = 0;
    let passedThisWeek = 0;

    for (const h of allHistory) {
      const dt = new Date(String(h.reviewed_at));
      if (dt < weekStart) {
        continue;
      }
      const key = todayDateKey(dt);
      if (weekKeys.has(key)) {
        dailyMap.set(key, (dailyMap.get(key) ?? 0) + 1);
        reviewedThisWeek += 1;
        if (String(h.result).toUpperCase() !== 'AGAIN') {
          passedThisWeek += 1;
        }
      }
    }

    for (const [date, count] of dailyMap.entries()) {
      histogram.push({ date, count });
    }

    return {
      currentStreak,
      longestStreak,
      dueToday: Number(dueRow?.cnt ?? 0),
      newCards: Number(newRow?.cnt ?? 0),
      reviewedThisWeek,
      accuracyThisWeek:
        reviewedThisWeek === 0 ? 0 : passedThisWeek / reviewedThisWeek,
      weeklyHistogram: histogram,
    };
  },

  async getHistory(page = 0, size = 30): Promise<ReviewHistoryResponse> {
    const userId = await requireCurrentUserId();
    const rows = await dbQueryAll<{ reviewed_at: string; result: string }>(
      'SELECT reviewed_at, result FROM review_history WHERE user_id = ? ORDER BY reviewed_at DESC',
      [userId],
    );

    const grouped = new Map<string, { reviewedCount: number; againCount: number }>();
    for (const r of rows) {
      const key = todayDateKey(new Date(String(r.reviewed_at)));
      const entry = grouped.get(key) ?? { reviewedCount: 0, againCount: 0 };
      entry.reviewedCount += 1;
      if (String(r.result).toUpperCase() === 'AGAIN') {
        entry.againCount += 1;
      }
      grouped.set(key, entry);
    }

    const allEntries: ReviewHistoryEntry[] = Array.from(grouped.entries()).map(
      ([date, s]) => ({
        date,
        reviewedCount: s.reviewedCount,
        againCount: s.againCount,
        accuracy:
          s.reviewedCount === 0
            ? 0
            : (s.reviewedCount - s.againCount) / s.reviewedCount,
      }),
    );

    const totalItems = allEntries.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / size));
    const items = allEntries.slice(page * size, (page + 1) * size);

    return {
      items,
      page,
      size,
      totalItems,
      totalPages,
    };
  },

  async getDueCount(): Promise<{ due: number; newCards: number }> {
    const userId = await requireCurrentUserId();
    const now = nowIso();
    const dueRow = await dbQueryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt
       FROM learning_progress lp
       JOIN vocabularies v ON v.id = lp.vocabulary_id
       WHERE lp.user_id = ? AND v.deleted_at IS NULL
         AND lp.due_at IS NOT NULL AND lp.due_at <= ?`,
      [userId, now],
    );
    const newRow = await dbQueryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt
       FROM vocabularies v
       LEFT JOIN learning_progress lp
         ON lp.vocabulary_id = v.id AND lp.user_id = ?
       WHERE v.owner_id = ? AND v.deleted_at IS NULL
         AND (lp.id IS NULL OR lp.status = 'NEW')`,
      [userId, userId],
    );

    return {
      due: Number(dueRow?.cnt ?? 0),
      newCards: Number(newRow?.cnt ?? 0),
    };
  },
};
