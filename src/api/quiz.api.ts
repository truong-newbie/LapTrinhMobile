import { reviewApi } from '@/api/review.api';
import { dbExecute, dbQueryAll, dbQueryOne } from '@/db/sqlite';
import { createApiError, requireCurrentUserId } from '@/db/session';
import { computeUserStreaks } from '@/db/stats';
import { OFFLINE_DICTIONARY_ENTRIES } from '@/db/seedData';
import { generateId, nowIso, safeJsonParse } from '@/db/utils';
import type {
  CreateQuizSessionRequest,
  QuizAnswerRequest,
  QuizAnswerResponse,
  QuizCompleteRequest,
  QuizCompleteResponse,
  QuizOption,
  QuizQuestion,
  QuizQuestionType,
  QuizResultResponse,
  QuizSession,
} from '@/types';

interface VocabCandidate {
  id: string;
  word: string;
  phonetic: string | null;
  part_of_speech: string | null;
  meaning_vi: string | null;
  meaning_en: string | null;
}

interface QuizQuestionRow {
  id: string;
  session_id: string;
  vocabulary_id: string;
  question_type: QuizQuestionType;
  prompt: string;
  prompt_hint: string | null;
  options_json: string;
  correct_option_id: string;
  selected_option_id: string | null;
  is_correct: number | null;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getMeaning(v: VocabCandidate): string {
  return (v.meaning_vi || v.meaning_en || v.word).trim();
}

export const quizApi = {
  async createSession(req: CreateQuizSessionRequest): Promise<QuizSession> {
    const userId = await requireCurrentUserId();
    const limit = Math.max(1, Math.min(req.questionCount ?? 10, 50));

    let candidates: VocabCandidate[] = [];
    if (req.source === 'COLLECTION' && req.collectionId) {
      candidates = await dbQueryAll<VocabCandidate & Record<string, string | null>>(
        `SELECT v.id, v.word, v.phonetic, v.part_of_speech, v.meaning_vi, v.meaning_en
         FROM collection_vocabularies cv
         JOIN vocabularies v ON v.id = cv.vocabulary_id
         WHERE cv.collection_id = ? AND v.deleted_at IS NULL`,
        [req.collectionId],
      );
    } else if (req.source === 'REVIEW') {
      const now = nowIso();
      candidates = await dbQueryAll<VocabCandidate & Record<string, string | null>>(
        `SELECT v.id, v.word, v.phonetic, v.part_of_speech, v.meaning_vi, v.meaning_en
         FROM vocabularies v
         LEFT JOIN learning_progress lp ON lp.vocabulary_id = v.id AND lp.user_id = ?
         WHERE v.owner_id = ? AND v.deleted_at IS NULL
           AND (lp.id IS NULL OR lp.status = 'NEW' OR (lp.due_at IS NOT NULL AND lp.due_at <= ?))`,
        [userId, userId, now],
      );
    }

    if (candidates.length === 0) {
      candidates = await dbQueryAll<VocabCandidate & Record<string, string | null>>(
        `SELECT id, word, phonetic, part_of_speech, meaning_vi, meaning_en
         FROM vocabularies
         WHERE owner_id = ? AND deleted_at IS NULL`,
        [userId],
      );
    }

    if (candidates.length === 0) {
      throw createApiError(
        'Chưa có từ vựng để tạo bài Quiz. Hãy thêm từ hoặc sao chép bộ sưu tập mẫu.',
        'EMPTY_VOCABULARY',
      );
    }

    const poolRows = await dbQueryAll<VocabCandidate & Record<string, string | null>>(
      'SELECT id, word, phonetic, part_of_speech, meaning_vi, meaning_en FROM vocabularies WHERE deleted_at IS NULL LIMIT 50',
    );
    const distractorPool: VocabCandidate[] = [
      ...poolRows,
      ...OFFLINE_DICTIONARY_ENTRIES.map(d => ({
        id: d.id,
        word: d.word,
        phonetic: d.phonetic,
        part_of_speech: d.partOfSpeech,
        meaning_vi: d.meaningVi,
        meaning_en: d.meaningEn,
      })),
    ];

    const picked = shuffle(candidates).slice(0, limit);
    const sessionId = generateId();
    const now = nowIso();

    await dbExecute(
      `INSERT INTO quiz_sessions
        (id, user_id, collection_id, source, status, total_questions, correct_answers, completed_questions, duration_seconds, created_at)
       VALUES (?, ?, ?, ?, 'IN_PROGRESS', ?, 0, 0, 0, ?)`,
      [sessionId, userId, req.collectionId ?? null, req.source, picked.length, now],
    );

    const questions: QuizQuestion[] = [];
    for (let i = 0; i < picked.length; i++) {
      const target = picked[i];
      const qType: QuizQuestionType =
        i % 2 === 0 ? 'TERM_TO_MEANING' : 'MEANING_TO_TERM';
      const prompt = qType === 'TERM_TO_MEANING' ? target.word : getMeaning(target);
      const promptHint =
        qType === 'TERM_TO_MEANING'
          ? target.phonetic ?? undefined
          : target.part_of_speech ?? undefined;
      const correctLabel =
        qType === 'TERM_TO_MEANING' ? getMeaning(target) : target.word;

      const optionSet = new Map<string, QuizOption>();
      optionSet.set(correctLabel, { id: correctLabel, label: correctLabel });

      for (const candidate of shuffle(distractorPool)) {
        if (optionSet.size >= 4) {
          break;
        }
        if (candidate.id === target.id) {
          continue;
        }
        const label =
          qType === 'TERM_TO_MEANING' ? getMeaning(candidate) : candidate.word;
        if (label && !optionSet.has(label)) {
          optionSet.set(label, { id: label, label });
        }
      }

      const options = shuffle(Array.from(optionSet.values()));
      const questionId = generateId();

      await dbExecute(
        `INSERT INTO quiz_questions
          (id, session_id, vocabulary_id, question_type, prompt, prompt_hint, options_json, correct_option_id, position)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          questionId,
          sessionId,
          target.id,
          qType,
          prompt,
          promptHint ?? null,
          JSON.stringify(options),
          correctLabel,
          i,
        ],
      );

      questions.push({
        id: questionId,
        type: qType,
        prompt,
        promptHint,
        options,
      });
    }

    return {
      id: sessionId,
      collectionId: req.collectionId,
      source: req.source,
      questions,
      totalQuestions: questions.length,
      createdAt: now,
    };
  },

  async submitAnswer(req: QuizAnswerRequest): Promise<QuizAnswerResponse> {
    const q = await dbQueryOne<QuizQuestionRow & Record<string, string | number | null>>(
      'SELECT * FROM quiz_questions WHERE id = ? AND session_id = ?',
      [req.questionId, req.sessionId],
    );
    if (!q) {
      throw createApiError('Không tìm thấy câu hỏi Quiz', 'QUIZ_QUESTION_NOT_FOUND');
    }

    const isCorrect =
      req.selectedOptionId.trim().toLowerCase() ===
      q.correct_option_id.trim().toLowerCase();

    await dbExecute(
      'UPDATE quiz_questions SET selected_option_id = ?, is_correct = ? WHERE id = ?',
      [req.selectedOptionId, isCorrect ? 1 : 0, req.questionId],
    );

    const counts = await dbQueryOne<{ answered: number; correct: number }>(
      `SELECT
         COUNT(CASE WHEN selected_option_id IS NOT NULL THEN 1 END) AS answered,
         COUNT(CASE WHEN is_correct = 1 THEN 1 END) AS correct
       FROM quiz_questions WHERE session_id = ?`,
      [req.sessionId],
    );

    const answeredCount = Number(counts?.answered ?? 1);
    const correctCount = Number(counts?.correct ?? (isCorrect ? 1 : 0));

    await dbExecute(
      'UPDATE quiz_sessions SET completed_questions = ?, correct_answers = ? WHERE id = ?',
      [answeredCount, correctCount, req.sessionId],
    );

    try {
      await reviewApi.submitAnswer({
        vocabularyId: q.vocabulary_id,
        quality: isCorrect ? 4 : 1,
        elapsedMs: req.elapsedMs,
      });
    } catch {
      // ignore if vocabulary was deleted mid-session
    }

    return {
      questionId: req.questionId,
      isCorrect,
      correctOptionId: q.correct_option_id,
      answeredCount,
      correctCount,
    };
  },

  async completeSession(
    req: QuizCompleteRequest,
  ): Promise<QuizCompleteResponse> {
    const userId = await requireCurrentUserId();
    const session = await dbQueryOne<{
      completed_questions: number;
      correct_answers: number;
    }>('SELECT completed_questions, correct_answers FROM quiz_sessions WHERE id = ?', [
      req.sessionId,
    ]);

    const totalAnswered = Number(session?.completed_questions ?? req.totalAnswered);
    const correctCount = Number(session?.correct_answers ?? req.correctCount);
    const accuracy = totalAnswered === 0 ? 0 : correctCount / totalAnswered;

    await dbExecute(
      "UPDATE quiz_sessions SET status = 'COMPLETED', duration_seconds = ? WHERE id = ?",
      [req.durationSeconds, req.sessionId],
    );

    const { currentStreak } = await computeUserStreaks(userId);
    return {
      sessionId: req.sessionId,
      accuracy,
      streakExtended: totalAnswered > 0,
      newStreak: currentStreak,
    };
  },

  async getResult(sessionId: string): Promise<QuizResultResponse> {
    const session = await dbQueryOne<{
      id: string;
      completed_questions: number;
      correct_answers: number;
      duration_seconds: number;
    }>('SELECT * FROM quiz_sessions WHERE id = ?', [sessionId]);
    if (!session) {
      throw createApiError('Không tìm thấy phiên Quiz', 'QUIZ_SESSION_NOT_FOUND');
    }

    const qRows = await dbQueryAll<QuizQuestionRow & Record<string, string | number | null>>(
      'SELECT * FROM quiz_questions WHERE session_id = ? ORDER BY position ASC',
      [sessionId],
    );

    const totalAnswered = Number(session.completed_questions ?? qRows.length);
    const correctCount = Number(session.correct_answers ?? 0);

    return {
      sessionId,
      totalAnswered,
      correctCount,
      accuracy: totalAnswered === 0 ? 0 : correctCount / totalAnswered,
      durationSeconds: Number(session.duration_seconds ?? 0),
      questions: qRows.map(q => ({
        id: q.id,
        type: q.question_type,
        prompt: q.prompt,
        promptHint: q.prompt_hint ?? undefined,
        options: safeJsonParse<QuizOption[]>(q.options_json, []),
        correctOptionId: q.correct_option_id,
        selectedOptionId: q.selected_option_id ?? undefined,
      })),
    };
  },
};
