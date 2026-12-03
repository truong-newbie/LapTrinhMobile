import { reviewApi } from '@/api/review.api';
import { dbExecute, dbQueryAll, dbQueryOne } from '@/db/sqlite';
import { createApiError, requireCurrentUserId } from '@/db/session';
import { computeUserStreaks } from '@/db/stats';
import { generateId, levenshteinSimilarity, normalizeText, nowIso } from '@/db/utils';
import type {
  CreateTypingSessionRequest,
  TypingAnswerRequest,
  TypingAnswerResponse,
  TypingCompleteRequest,
  TypingCompleteResponse,
  TypingPrompt,
  TypingResultResponse,
  TypingSession,
} from '@/types';

interface VocabCandidate {
  id: string;
  word: string;
  audio_url: string | null;
  phonetic: string | null;
  meaning_vi: string | null;
  meaning_en: string | null;
}

interface TypingQuestionRow {
  id: string;
  session_id: string;
  vocabulary_id: string;
  expected: string;
  audio_url: string | null;
  hint: string | null;
  meaning: string | null;
  typed: string | null;
  is_correct: number | null;
  similarity: number | null;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const typingApi = {
  async createSession(req: CreateTypingSessionRequest): Promise<TypingSession> {
    const userId = await requireCurrentUserId();
    const limit = Math.max(1, Math.min(req.promptCount ?? 10, 50));

    let candidates: VocabCandidate[] = [];
    if (req.source === 'COLLECTION' && req.collectionId) {
      candidates = await dbQueryAll<VocabCandidate & Record<string, string | null>>(
        `SELECT v.id, v.word, v.audio_url, v.phonetic, v.meaning_vi, v.meaning_en
         FROM collection_vocabularies cv
         JOIN vocabularies v ON v.id = cv.vocabulary_id
         WHERE cv.collection_id = ? AND v.deleted_at IS NULL`,
        [req.collectionId],
      );
    } else if (req.source === 'REVIEW') {
      const now = nowIso();
      candidates = await dbQueryAll<VocabCandidate & Record<string, string | null>>(
        `SELECT v.id, v.word, v.audio_url, v.phonetic, v.meaning_vi, v.meaning_en
         FROM vocabularies v
         LEFT JOIN learning_progress lp ON lp.vocabulary_id = v.id AND lp.user_id = ?
         WHERE v.owner_id = ? AND v.deleted_at IS NULL
           AND (lp.id IS NULL OR lp.status = 'NEW' OR (lp.due_at IS NOT NULL AND lp.due_at <= ?))`,
        [userId, userId, now],
      );
    }

    if (candidates.length === 0) {
      candidates = await dbQueryAll<VocabCandidate & Record<string, string | null>>(
        `SELECT id, word, audio_url, phonetic, meaning_vi, meaning_en
         FROM vocabularies
         WHERE owner_id = ? AND deleted_at IS NULL`,
        [userId],
      );
    }

    if (candidates.length === 0) {
      throw createApiError(
        'Chưa có từ vựng để luyện gõ. Hãy thêm từ hoặc sao chép bộ sưu tập mẫu.',
        'EMPTY_VOCABULARY',
      );
    }

    const picked = shuffle(candidates).slice(0, limit);
    const sessionId = generateId();
    const now = nowIso();

    await dbExecute(
      `INSERT INTO typing_sessions
        (id, user_id, collection_id, source, status, total_prompts, correct_answers, completed_prompts, duration_seconds, created_at)
       VALUES (?, ?, ?, ?, 'IN_PROGRESS', ?, 0, 0, 0, ?)`,
      [sessionId, userId, req.collectionId ?? null, req.source, picked.length, now],
    );

    const prompts: TypingPrompt[] = [];
    for (let i = 0; i < picked.length; i++) {
      const target = picked[i];
      const promptId = generateId();
      const meaning = target.meaning_vi || target.meaning_en || undefined;
      const hint = target.phonetic || meaning;

      await dbExecute(
        `INSERT INTO typing_questions
          (id, session_id, vocabulary_id, expected, audio_url, hint, meaning, position)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          promptId,
          sessionId,
          target.id,
          target.word,
          target.audio_url,
          hint ?? null,
          meaning ?? null,
          i,
        ],
      );

      prompts.push({
        id: promptId,
        expected: target.word,
        audioUrl: target.audio_url ?? undefined,
        hint,
        meaning,
      });
    }

    return {
      id: sessionId,
      collectionId: req.collectionId,
      source: req.source,
      prompts,
      totalPrompts: prompts.length,
      createdAt: now,
    };
  },

  async submitAnswer(req: TypingAnswerRequest): Promise<TypingAnswerResponse> {
    const q = await dbQueryOne<TypingQuestionRow & Record<string, string | number | null>>(
      'SELECT * FROM typing_questions WHERE id = ? AND session_id = ?',
      [req.promptId, req.sessionId],
    );
    if (!q) {
      throw createApiError('Không tìm thấy câu luyện gõ', 'TYPING_QUESTION_NOT_FOUND');
    }

    const isCorrect = normalizeText(req.typed) === normalizeText(q.expected);
    const similarity = levenshteinSimilarity(req.typed, q.expected);

    await dbExecute(
      'UPDATE typing_questions SET typed = ?, is_correct = ?, similarity = ? WHERE id = ?',
      [req.typed, isCorrect ? 1 : 0, similarity, req.promptId],
    );

    const counts = await dbQueryOne<{ answered: number; correct: number }>(
      `SELECT
         COUNT(CASE WHEN typed IS NOT NULL THEN 1 END) AS answered,
         COUNT(CASE WHEN is_correct = 1 THEN 1 END) AS correct
       FROM typing_questions WHERE session_id = ?`,
      [req.sessionId],
    );

    const answeredCount = Number(counts?.answered ?? 1);
    const correctCount = Number(counts?.correct ?? (isCorrect ? 1 : 0));

    await dbExecute(
      'UPDATE typing_sessions SET completed_prompts = ?, correct_answers = ? WHERE id = ?',
      [answeredCount, correctCount, req.sessionId],
    );

    try {
      await reviewApi.submitAnswer({
        vocabularyId: q.vocabulary_id,
        quality: isCorrect ? 4 : 1,
        elapsedMs: req.elapsedMs,
      });
    } catch {
      // ignore if vocabulary removed
    }

    return {
      promptId: req.promptId,
      isCorrect,
      similarity,
      answeredCount,
      correctCount,
    };
  },

  async completeSession(
    req: TypingCompleteRequest,
  ): Promise<TypingCompleteResponse> {
    const userId = await requireCurrentUserId();
    const rows = await dbQueryAll<TypingQuestionRow & Record<string, string | number | null>>(
      'SELECT * FROM typing_questions WHERE session_id = ?',
      [req.sessionId],
    );

    const answered = rows.filter(r => r.typed !== null);
    const totalAnswered = answered.length || req.totalAnswered;
    const correctCount = answered.filter(r => Number(r.is_correct) === 1).length;
    const avgSim =
      answered.length === 0
        ? 0
        : answered.reduce((acc, r) => acc + Number(r.similarity ?? 0), 0) /
          answered.length;

    await dbExecute(
      "UPDATE typing_sessions SET status = 'COMPLETED', duration_seconds = ? WHERE id = ?",
      [req.durationSeconds, req.sessionId],
    );

    const { currentStreak } = await computeUserStreaks(userId);

    return {
      sessionId: req.sessionId,
      accuracy: totalAnswered === 0 ? 0 : correctCount / totalAnswered,
      averageSimilarity: avgSim,
      streakExtended: totalAnswered > 0,
      newStreak: currentStreak,
    };
  },

  async getResult(sessionId: string): Promise<TypingResultResponse> {
    const session = await dbQueryOne<{
      id: string;
      completed_prompts: number;
      correct_answers: number;
      duration_seconds: number;
    }>('SELECT * FROM typing_sessions WHERE id = ?', [sessionId]);
    if (!session) {
      throw createApiError('Không tìm thấy phiên luyện gõ', 'TYPING_SESSION_NOT_FOUND');
    }

    const rows = await dbQueryAll<TypingQuestionRow & Record<string, string | number | null>>(
      'SELECT * FROM typing_questions WHERE session_id = ? ORDER BY position ASC',
      [sessionId],
    );

    const totalAnswered = Number(session.completed_prompts ?? rows.length);
    const correctCount = Number(session.correct_answers ?? 0);
    const answered = rows.filter(r => r.typed !== null);
    const avgSim =
      answered.length === 0
        ? 0
        : answered.reduce((acc, r) => acc + Number(r.similarity ?? 0), 0) /
          answered.length;

    return {
      sessionId,
      totalAnswered,
      correctCount,
      accuracy: totalAnswered === 0 ? 0 : correctCount / totalAnswered,
      averageSimilarity: avgSim,
      durationSeconds: Number(session.duration_seconds ?? 0),
      prompts: rows.map(r => ({
        id: r.id,
        expected: r.expected,
        audioUrl: r.audio_url ?? undefined,
        hint: r.hint ?? undefined,
        meaning: r.meaning ?? undefined,
      })),
      perPrompt: rows.map(r => ({
        promptId: r.id,
        typed: r.typed ?? '',
        isCorrect: Number(r.is_correct) === 1,
        similarity: Number(r.similarity ?? 0),
      })),
    };
  },
};
