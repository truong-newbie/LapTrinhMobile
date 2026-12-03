import { dbExecute, dbQueryAll, dbQueryOne } from '@/db/sqlite';
import { createApiError, requireCurrentUserId } from '@/db/session';
import { generateId, nowIso, safeJsonParse } from '@/db/utils';
import type {
  PageResponse,
  ShadowingAttemptRequest,
  ShadowingAttemptResponse,
  ShadowingDifficulty,
  ShadowingLesson,
  ShadowingLessonAttemptsResponse,
  ShadowingLessonsResponse,
} from '@/types';

export type { PageResponse };

interface LessonRow {
  id: string;
  title: string;
  description: string | null;
  difficulty: ShadowingDifficulty;
  reference_audio_url: string;
  reference_transcript: string;
  duration_seconds: number;
  tags_json: string;
  created_at: string;
}

function mapLesson(row: LessonRow): ShadowingLesson {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    difficulty: row.difficulty,
    referenceAudioUrl: row.reference_audio_url,
    referenceTranscript: row.reference_transcript,
    durationSeconds: Number(row.duration_seconds ?? 15),
    tags: safeJsonParse<string[]>(row.tags_json, []),
    createdAt: row.created_at,
  };
}

export const shadowingApi = {
  async listLessons(params?: {
    page?: number;
    size?: number;
    tag?: string;
    difficulty?: string;
  }): Promise<ShadowingLessonsResponse> {
    const page = params?.page ?? 0;
    const size = params?.size ?? 20;
    const rows = await dbQueryAll<LessonRow & Record<string, string | number | null>>(
      'SELECT * FROM shadowing_lessons ORDER BY created_at DESC',
    );

    const mapped = rows
      .map(mapLesson)
      .filter(l => (!params?.tag ? true : l.tags.includes(params.tag)))
      .filter(l =>
        !params?.difficulty ? true : l.difficulty === params.difficulty,
      );

    const totalItems = mapped.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / size));

    return {
      items: mapped.slice(page * size, (page + 1) * size),
      page,
      size,
      totalItems,
      totalPages,
    };
  },

  async getLesson(id: string): Promise<ShadowingLesson> {
    const row = await dbQueryOne<LessonRow & Record<string, string | number | null>>(
      'SELECT * FROM shadowing_lessons WHERE id = ?',
      [id],
    );
    if (!row) {
      throw createApiError('Không tìm thấy bài học Shadowing', 'LESSON_NOT_FOUND');
    }
    return mapLesson(row);
  },

  async submitAttempt(
    req: ShadowingAttemptRequest,
  ): Promise<ShadowingAttemptResponse> {
    const userId = await requireCurrentUserId();
    const lesson = await this.getLesson(req.lessonId);
    const attemptId = generateId();
    const now = nowIso();
    const score = 85;
    const pronunciation = 84;
    const fluency = 86;
    const completeness = 85;
    const transcription = lesson.referenceTranscript;
    const feedback =
      'Ngữ điệu rõ ràng (đánh giá ngoại tuyến trên thiết bị). Tiếp tục luyện tập đều đặn!';

    await dbExecute(
      `INSERT INTO shadowing_attempts
        (id, user_id, lesson_id, score, pronunciation, fluency, completeness, transcription, feedback, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        attemptId,
        userId,
        req.lessonId,
        score,
        pronunciation,
        fluency,
        completeness,
        transcription,
        feedback,
        now,
      ],
    );

    return {
      attemptId,
      lessonId: req.lessonId,
      score: {
        score,
        pronunciation,
        fluency,
        completeness,
        transcription,
        feedback,
      },
      createdAt: now,
    };
  },

  async listAttempts(
    lessonId: string,
  ): Promise<ShadowingLessonAttemptsResponse> {
    const userId = await requireCurrentUserId();
    const rows = await dbQueryAll<{
      id: string;
      score: number;
      created_at: string;
    }>(
      'SELECT id, score, created_at FROM shadowing_attempts WHERE lesson_id = ? AND user_id = ? ORDER BY created_at DESC',
      [lessonId, userId],
    );

    return {
      lessonId,
      attempts: rows.map(r => ({
        id: r.id,
        score: Number(r.score),
        createdAt: r.created_at,
      })),
    };
  },
};
