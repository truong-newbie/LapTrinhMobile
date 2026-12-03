import { dbExecute, dbQueryAll, dbQueryOne, dbTransaction } from '@/db/sqlite';
import { createApiError, requireCurrentUserId } from '@/db/session';
import { generateId, nowIso, safeJsonParse } from '@/db/utils';
import type {
  ApiResponse,
  CollectionPageResponse,
  CollectionResponse,
  CollectionReviewSettingResponse,
  CollectionVisibility,
  CreateCollectionRequest,
  SchedulerType,
  UpdateCollectionRequest,
  UpdateCollectionReviewSettingRequest,
  VocabularyExample,
  VocabularyPageResponse,
  VocabularyResponse,
  VocabularySource,
} from '@/types';

export type { CreateCollectionRequest, UpdateCollectionRequest };

interface CollectionRow {
  id: string;
  owner_id: string | null;
  title: string;
  description: string | null;
  visibility: CollectionVisibility;
  thumbnail_url: string | null;
  total_words: number;
  featured: number;
  created_at: string;
  updated_at: string;
}

interface VocabRow {
  id: string;
  owner_id: string | null;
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
}

interface ReviewSettingRow {
  id: string;
  collection_id: string;
  enabled: number;
  email_enabled: number;
  scheduler_type: SchedulerType;
  intervals_json: string;
  reminder_time: string | null;
  timezone: string | null;
  fsrs_desired_retention: number | null;
  fsrs_max_interval_days: number | null;
  last_reset_at: string | null;
  created_at: string;
  updated_at: string;
}

function mapCollection(row: CollectionRow): CollectionResponse {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description,
    visibility: row.visibility,
    thumbnailUrl: row.thumbnail_url,
    totalWords: Number(row.total_words ?? 0),
    featured: Boolean(row.featured),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapVocabulary(row: VocabRow, collectionId?: string): VocabularyResponse {
  return {
    id: row.id,
    ownerId: row.owner_id,
    collectionId,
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

function mapReviewSetting(row: ReviewSettingRow): CollectionReviewSettingResponse {
  return {
    id: row.id,
    collectionId: row.collection_id,
    enabled: Boolean(row.enabled),
    emailEnabled: Boolean(row.email_enabled),
    schedulerType: row.scheduler_type,
    intervals: safeJsonParse<number[]>(row.intervals_json, [1, 3, 7, 14, 30]),
    reminderTime: row.reminder_time,
    timezone: row.timezone,
    fsrsDesiredRetention: row.fsrs_desired_retention,
    fsrsMaxIntervalDays: row.fsrs_max_interval_days,
    lastResetAt: row.last_reset_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function queryCollectionPage(
  whereClause: string,
  params: Array<string | number>,
  page: number,
  size: number,
): Promise<CollectionPageResponse> {
  const countRow = await dbQueryOne<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM collections c WHERE ${whereClause}`,
    params,
  );
  const totalItems = Number(countRow?.cnt ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalItems / size));

  const rows = await dbQueryAll<CollectionRow & Record<string, string | number | null>>(
    `SELECT c.*,
       (SELECT COUNT(*)
        FROM collection_vocabularies cv
        JOIN vocabularies v ON v.id = cv.vocabulary_id
        WHERE cv.collection_id = c.id AND v.deleted_at IS NULL) AS total_words
     FROM collections c
     WHERE ${whereClause}
     ORDER BY c.updated_at DESC
     LIMIT ? OFFSET ?`,
    [...params, size, page * size],
  );

  return {
    items: rows.map(mapCollection),
    page,
    size,
    totalItems,
    totalPages,
  };
}

export const collectionApi = {
  async list(page = 0, size = 20, q?: string): Promise<CollectionPageResponse> {
    return this.listMine(page, size, q);
  },

  async listMine(page = 0, size = 20, q?: string): Promise<CollectionPageResponse> {
    const userId = await requireCurrentUserId();
    const search = q?.trim();
    if (search) {
      return queryCollectionPage(
        'c.owner_id = ? AND c.deleted_at IS NULL AND LOWER(c.title) LIKE ?',
        [userId, `%${search.toLowerCase()}%`],
        page,
        size,
      );
    }
    return queryCollectionPage(
      'c.owner_id = ? AND c.deleted_at IS NULL',
      [userId],
      page,
      size,
    );
  },

  async listPublic(page = 0, size = 20, q?: string): Promise<CollectionPageResponse> {
    const search = q?.trim();
    if (search) {
      return queryCollectionPage(
        "c.visibility = 'PUBLIC' AND c.deleted_at IS NULL AND LOWER(c.title) LIKE ?",
        [`%${search.toLowerCase()}%`],
        page,
        size,
      );
    }
    return queryCollectionPage(
      "c.visibility = 'PUBLIC' AND c.deleted_at IS NULL",
      [],
      page,
      size,
    );
  },

  async clonePublic(collectionId: string): Promise<CollectionResponse> {
    const userId = await requireCurrentUserId();
    const source = await dbQueryOne<CollectionRow & Record<string, string | number | null>>(
      "SELECT *, 0 as total_words FROM collections WHERE id = ? AND visibility = 'PUBLIC' AND deleted_at IS NULL",
      [collectionId],
    );
    if (!source) {
      throw createApiError('Không tìm thấy bộ sưu tập công khai', 'PUBLIC_COLLECTION_NOT_FOUND');
    }

    const newColId = generateId();
    const now = nowIso();

    const sourceVocabs = await dbQueryAll<VocabRow & Record<string, string | null>>(
      `SELECT v.*
       FROM collection_vocabularies cv
       JOIN vocabularies v ON v.id = cv.vocabulary_id
       WHERE cv.collection_id = ? AND v.deleted_at IS NULL
       ORDER BY cv.position ASC, cv.created_at ASC`,
      [collectionId],
    );

    await dbTransaction(async () => {
      await dbExecute(
        `INSERT INTO collections
          (id, owner_id, title, description, visibility, thumbnail_url, featured, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, 'PRIVATE', ?, 0, ?, ?, NULL)`,
        [
          newColId,
          userId,
          source.title,
          source.description,
          source.thumbnail_url,
          now,
          now,
        ],
      );

      for (let i = 0; i < sourceVocabs.length; i++) {
        const v = sourceVocabs[i];
        const newVocabId = generateId();
        await dbExecute(
          `INSERT INTO vocabularies
            (id, owner_id, word, normalized_word, phonetic, audio_url, part_of_speech,
             meaning_vi, meaning_en, synonyms_json, antonyms_json, examples_json,
             source, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
          [
            newVocabId,
            userId,
            v.word,
            v.normalized_word,
            v.phonetic,
            v.audio_url,
            v.part_of_speech,
            v.meaning_vi ?? v.word,
            v.meaning_en,
            v.synonyms_json,
            v.antonyms_json,
            v.examples_json,
            v.source,
            now,
            now,
          ],
        );
        await dbExecute(
          `INSERT INTO collection_vocabularies (id, collection_id, vocabulary_id, position, created_at)
           VALUES (?, ?, ?, ?, ?)`,
          [generateId(), newColId, newVocabId, i, now],
        );
      }
    });

    return this.getDetail(newColId);
  },

  async getDetail(id: string): Promise<CollectionResponse> {
    const row = await dbQueryOne<CollectionRow & Record<string, string | number | null>>(
      `SELECT c.*,
         (SELECT COUNT(*)
          FROM collection_vocabularies cv
          JOIN vocabularies v ON v.id = cv.vocabulary_id
          WHERE cv.collection_id = c.id AND v.deleted_at IS NULL) AS total_words
       FROM collections c
       WHERE c.id = ? AND c.deleted_at IS NULL`,
      [id],
    );
    if (!row) {
      throw createApiError('Không tìm thấy bộ sưu tập', 'COLLECTION_NOT_FOUND');
    }
    return mapCollection(row);
  },

  async create(data: CreateCollectionRequest): Promise<CollectionResponse> {
    const userId = await requireCurrentUserId();
    const id = generateId();
    const now = nowIso();
    const visibility = data.visibility ?? 'PRIVATE';

    await dbExecute(
      `INSERT INTO collections
        (id, owner_id, title, description, visibility, thumbnail_url, featured, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, NULL, 0, ?, ?, NULL)`,
      [id, userId, data.title.trim(), data.description?.trim() ?? null, visibility, now, now],
    );

    return this.getDetail(id);
  },

  async update(id: string, data: UpdateCollectionRequest): Promise<CollectionResponse> {
    const userId = await requireCurrentUserId();
    const existing = await this.getDetail(id);
    if (existing.ownerId !== userId) {
      throw createApiError('Không có quyền sửa bộ sưu tập này', 'ACCESS_DENIED');
    }
    const now = nowIso();
    await dbExecute(
      `UPDATE collections
       SET title = ?, description = ?, visibility = ?, updated_at = ?
       WHERE id = ? AND owner_id = ? AND deleted_at IS NULL`,
      [
        data.title?.trim() ?? existing.title,
        data.description !== undefined ? data.description.trim() : existing.description,
        data.visibility ?? existing.visibility,
        now,
        id,
        userId,
      ],
    );
    return this.getDetail(id);
  },

  async remove(id: string): Promise<ApiResponse<void>> {
    const userId = await requireCurrentUserId();
    await dbExecute(
      'UPDATE collections SET deleted_at = ?, updated_at = ? WHERE id = ? AND owner_id = ?',
      [nowIso(), nowIso(), id, userId],
    );
    return { success: true, data: undefined as unknown as void };
  },

  async listVocabularies(
    collectionId: string,
    page = 0,
    size = 20,
    options?: { q?: string; source?: VocabularySource },
  ): Promise<VocabularyPageResponse> {
    const conditions = ['cv.collection_id = ?', 'v.deleted_at IS NULL'];
    const params: Array<string | number> = [collectionId];

    const search = options?.q?.trim().toLowerCase();
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        "(LOWER(v.word) LIKE ? OR LOWER(v.meaning_vi) LIKE ? OR LOWER(COALESCE(v.meaning_en, '')) LIKE ?)",
      );
      params.push(pattern, pattern, pattern);
    }

    if (options?.source) {
      conditions.push('v.source = ?');
      params.push(options.source);
    }

    const whereClause = conditions.join(' AND ');

    const countRow = await dbQueryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt
       FROM collection_vocabularies cv
       JOIN vocabularies v ON v.id = cv.vocabulary_id
       WHERE ${whereClause}`,
      params,
    );
    const totalItems = Number(countRow?.cnt ?? 0);
    const totalPages = Math.max(1, Math.ceil(totalItems / size));

    const rows = await dbQueryAll<VocabRow & Record<string, string | null>>(
      `SELECT v.*
       FROM collection_vocabularies cv
       JOIN vocabularies v ON v.id = cv.vocabulary_id
       WHERE ${whereClause}
       ORDER BY cv.position ASC, cv.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, size, page * size],
    );

    return {
      items: rows.map(r => mapVocabulary(r, collectionId)),
      page,
      size,
      totalItems,
      totalPages,
    };
  },

  async addVocabulary(
    collectionId: string,
    vocabularyId: string,
  ): Promise<VocabularyResponse> {
    const now = nowIso();
    await dbExecute(
      `INSERT OR IGNORE INTO collection_vocabularies
        (id, collection_id, vocabulary_id, position, created_at)
       VALUES (?, ?, ?, 0, ?)`,
      [generateId(), collectionId, vocabularyId, now],
    );
    await dbExecute('UPDATE collections SET updated_at = ? WHERE id = ?', [
      now,
      collectionId,
    ]);
    const row = await dbQueryOne<VocabRow & Record<string, string | null>>(
      'SELECT * FROM vocabularies WHERE id = ? AND deleted_at IS NULL',
      [vocabularyId],
    );
    if (!row) {
      throw createApiError('Không tìm thấy từ vựng', 'VOCABULARY_NOT_FOUND');
    }
    return mapVocabulary(row, collectionId);
  },

  async removeVocabulary(
    collectionId: string,
    vocabularyId: string,
  ): Promise<ApiResponse<void>> {
    await dbExecute(
      'DELETE FROM collection_vocabularies WHERE collection_id = ? AND vocabulary_id = ?',
      [collectionId, vocabularyId],
    );
    await dbExecute('UPDATE collections SET updated_at = ? WHERE id = ?', [
      nowIso(),
      collectionId,
    ]);
    return { success: true, data: undefined as unknown as void };
  },

  async getReviewSettings(
    collectionId: string,
  ): Promise<CollectionReviewSettingResponse> {
    const row = await dbQueryOne<ReviewSettingRow & Record<string, string | number | null>>(
      'SELECT * FROM collection_review_settings WHERE collection_id = ?',
      [collectionId],
    );
    if (!row) {
      const now = nowIso();
      return {
        id: `default-${collectionId}`,
        collectionId,
        enabled: false,
        emailEnabled: false,
        schedulerType: 'SM2',
        intervals: [1, 3, 7, 14, 30],
        reminderTime: null,
        timezone: null,
        fsrsDesiredRetention: 0.9,
        fsrsMaxIntervalDays: 365,
        lastResetAt: null,
        createdAt: now,
        updatedAt: now,
      };
    }
    return mapReviewSetting(row);
  },

  async updateReviewSettings(
    collectionId: string,
    data: UpdateCollectionReviewSettingRequest,
  ): Promise<CollectionReviewSettingResponse> {
    const current = await this.getReviewSettings(collectionId);
    const now = nowIso();
    const id = current.id.startsWith('default-') ? generateId() : current.id;

    const next: CollectionReviewSettingResponse = {
      id,
      collectionId,
      enabled: data.enabled ?? current.enabled,
      emailEnabled: data.emailEnabled ?? current.emailEnabled,
      schedulerType: data.schedulerType ?? current.schedulerType,
      intervals:
        data.intervals && data.intervals.length > 0
          ? data.intervals
          : current.intervals,
      reminderTime:
        data.reminderTime !== undefined ? data.reminderTime : current.reminderTime,
      timezone: data.timezone !== undefined ? data.timezone : current.timezone,
      fsrsDesiredRetention:
        data.fsrsDesiredRetention !== undefined
          ? data.fsrsDesiredRetention
          : current.fsrsDesiredRetention,
      fsrsMaxIntervalDays:
        data.fsrsMaxIntervalDays !== undefined
          ? data.fsrsMaxIntervalDays
          : current.fsrsMaxIntervalDays,
      lastResetAt: current.lastResetAt,
      createdAt: current.createdAt,
      updatedAt: now,
    };

    await dbExecute(
      `INSERT INTO collection_review_settings
        (id, collection_id, enabled, email_enabled, scheduler_type, intervals_json,
         reminder_time, timezone, fsrs_desired_retention, fsrs_max_interval_days,
         last_reset_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(collection_id) DO UPDATE SET
         enabled = excluded.enabled,
         email_enabled = excluded.email_enabled,
         scheduler_type = excluded.scheduler_type,
         intervals_json = excluded.intervals_json,
         reminder_time = excluded.reminder_time,
         timezone = excluded.timezone,
         fsrs_desired_retention = excluded.fsrs_desired_retention,
         fsrs_max_interval_days = excluded.fsrs_max_interval_days,
         updated_at = excluded.updated_at`,
      [
        next.id,
        collectionId,
        next.enabled ? 1 : 0,
        next.emailEnabled ? 1 : 0,
        next.schedulerType,
        JSON.stringify(next.intervals),
        next.reminderTime,
        next.timezone,
        next.fsrsDesiredRetention,
        next.fsrsMaxIntervalDays,
        next.lastResetAt,
        next.createdAt,
        now,
      ],
    );

    return next;
  },

  async patchReviewSettings(
    collectionId: string,
    data: UpdateCollectionReviewSettingRequest,
  ): Promise<CollectionReviewSettingResponse> {
    return this.updateReviewSettings(collectionId, data);
  },

  async disableReviewSettings(
    collectionId: string,
  ): Promise<CollectionReviewSettingResponse> {
    return this.updateReviewSettings(collectionId, { enabled: false });
  },

  async resetReviewSettings(
    collectionId: string,
  ): Promise<CollectionReviewSettingResponse> {
    const userId = await requireCurrentUserId();
    const now = nowIso();
    await dbExecute(
      `DELETE FROM learning_progress
       WHERE user_id = ?
         AND vocabulary_id IN (
           SELECT vocabulary_id FROM collection_vocabularies WHERE collection_id = ?
         )`,
      [userId, collectionId],
    );
    await this.updateReviewSettings(collectionId, {});
    await dbExecute(
      'UPDATE collection_review_settings SET last_reset_at = ?, updated_at = ? WHERE collection_id = ?',
      [now, now, collectionId],
    );
    return this.getReviewSettings(collectionId);
  },
};
