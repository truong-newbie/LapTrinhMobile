import { collectionApi } from '@/api/collection.api';
import { dbExecute, dbQueryAll, dbQueryOne } from '@/db/sqlite';
import { createApiError, requireCurrentUserId } from '@/db/session';
import { generateId, normalizeText, nowIso, safeJsonParse } from '@/db/utils';
import type {
  ApiResponse,
  CreateVocabularyRequest,
  UpdateVocabularyRequest,
  VocabularyExample,
  VocabularyPageResponse,
  VocabularyResponse,
  VocabularySource,
} from '@/types';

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

function mapVocabulary(row: VocabRow): VocabularyResponse {
  return {
    id: row.id,
    ownerId: row.owner_id,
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

export const vocabularyApi = {
  async list(page = 0, size = 10): Promise<VocabularyPageResponse> {
    const userId = await requireCurrentUserId();
    const countRow = await dbQueryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM vocabularies WHERE owner_id = ? AND deleted_at IS NULL',
      [userId],
    );
    const totalItems = Number(countRow?.cnt ?? 0);
    const totalPages = Math.max(1, Math.ceil(totalItems / size));

    const rows = await dbQueryAll<VocabRow & Record<string, string | null>>(
      `SELECT * FROM vocabularies
       WHERE owner_id = ? AND deleted_at IS NULL
       ORDER BY updated_at DESC
       LIMIT ? OFFSET ?`,
      [userId, size, page * size],
    );

    return {
      items: rows.map(mapVocabulary),
      page,
      size,
      totalItems,
      totalPages,
    };
  },

  async getDetail(id: string): Promise<VocabularyResponse> {
    const row = await dbQueryOne<VocabRow & Record<string, string | null>>(
      'SELECT * FROM vocabularies WHERE id = ? AND deleted_at IS NULL',
      [id],
    );
    if (!row) {
      throw createApiError('Không tìm thấy từ vựng', 'VOCABULARY_NOT_FOUND');
    }
    return mapVocabulary(row);
  },

  async create(body: CreateVocabularyRequest): Promise<VocabularyResponse> {
    const userId = await requireCurrentUserId();
    const id = generateId();
    const now = nowIso();
    const word = body.word.trim();

    await dbExecute(
      `INSERT INTO vocabularies
        (id, owner_id, word, normalized_word, phonetic, audio_url, part_of_speech,
         meaning_vi, meaning_en, synonyms_json, antonyms_json, examples_json,
         source, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, 'MANUAL', ?, ?, NULL)`,
      [
        id,
        userId,
        word,
        normalizeText(word),
        body.phonetic ?? null,
        body.partOfSpeech ?? null,
        body.meaningVi ?? word,
        body.meaningEn ?? null,
        JSON.stringify(body.synonyms ?? []),
        JSON.stringify(body.antonyms ?? []),
        JSON.stringify(body.examples ?? []),
        now,
        now,
      ],
    );

    if (body.collectionIds && body.collectionIds.length > 0) {
      for (const colId of body.collectionIds) {
        await collectionApi.addVocabulary(colId, id);
      }
    }

    return this.getDetail(id);
  },

  async update(
    id: string,
    body: UpdateVocabularyRequest,
  ): Promise<VocabularyResponse> {
    const existing = await this.getDetail(id);
    const now = nowIso();
    const nextWord = body.word?.trim() ?? existing.word;

    await dbExecute(
      `UPDATE vocabularies
       SET word = ?, normalized_word = ?, phonetic = ?, part_of_speech = ?,
           meaning_vi = ?, meaning_en = ?, synonyms_json = ?, antonyms_json = ?,
           examples_json = ?, updated_at = ?
       WHERE id = ?`,
      [
        nextWord,
        normalizeText(nextWord),
        body.phonetic !== undefined ? body.phonetic : existing.phonetic,
        body.partOfSpeech !== undefined
          ? body.partOfSpeech
          : existing.partOfSpeech,
        body.meaningVi !== undefined ? body.meaningVi : existing.meaningVi,
        body.meaningEn !== undefined ? body.meaningEn : existing.meaningEn,
        JSON.stringify(body.synonyms ?? existing.synonyms),
        JSON.stringify(body.antonyms ?? existing.antonyms),
        JSON.stringify(body.examples ?? existing.examples),
        now,
        id,
      ],
    );

    return this.getDetail(id);
  },

  async remove(id: string): Promise<ApiResponse<void>> {
    await dbExecute(
      'UPDATE vocabularies SET deleted_at = ?, updated_at = ? WHERE id = ?',
      [nowIso(), nowIso(), id],
    );
    await dbExecute('DELETE FROM collection_vocabularies WHERE vocabulary_id = ?', [
      id,
    ]);
    return { success: true, data: undefined as unknown as void };
  },

  getCollectionVocabularies(
    collectionId: string,
    page = 0,
    size = 10,
    options?: { q?: string; source?: VocabularySource },
  ): Promise<VocabularyPageResponse> {
    return collectionApi.listVocabularies(collectionId, page, size, options);
  },

  addToCollection(
    collectionId: string,
    vocabularyId: string,
  ): Promise<VocabularyResponse> {
    return collectionApi.addVocabulary(collectionId, vocabularyId);
  },

  removeFromCollection(
    collectionId: string,
    vocabularyId: string,
  ): Promise<ApiResponse<void>> {
    return collectionApi.removeVocabulary(collectionId, vocabularyId);
  },
};
