import { dictionaryApi } from '@/api/dictionary.api';
import { dbExecute, dbQueryOne } from '@/db/sqlite';
import { createApiError, requireCurrentUserId } from '@/db/session';
import { normalizeText, todayDateKey } from '@/db/utils';
import type { VocabularyExample, VocabularySource } from '@/types';

export interface NormalizeVocabularyRequest {
  rawText: string;
  partOfSpeech?: string;
}

export interface NormalizedVocabulary {
  word: string;
  phonetic?: string | null;
  partOfSpeech?: string | null;
  meaningVi?: string | null;
  meaningEn?: string | null;
  synonyms?: string[];
  antonyms?: string[];
  examples?: VocabularyExample[];
  source: VocabularySource;
}

export interface NormalizeVocabularyResponse {
  result: NormalizedVocabulary;
  tokensUsed?: number;
  remainingQuota?: number;
}

export interface NormalizeBulkVocabularyRequest {
  rawTexts: string[];
  partOfSpeech?: string;
}

export interface NormalizeBulkVocabularyResponse {
  items: NormalizedVocabulary[];
  tokensUsed?: number;
  remainingQuota?: number;
}

export interface AiNormalizeQuotaResponse {
  dailyLimit: number;
  used: number;
  remaining: number;
  resetsAt: string;
}

const DAILY_LIMIT = 100;

async function getOrCreateTodayQuota(userId: string): Promise<AiNormalizeQuotaResponse> {
  const dateKey = todayDateKey();
  await dbExecute(
    `INSERT OR IGNORE INTO ai_quota (user_id, quota_date, used, daily_limit)
     VALUES (?, ?, 0, ?)`,
    [userId, dateKey, DAILY_LIMIT],
  );
  const row = await dbQueryOne<{ used: number; daily_limit: number }>(
    'SELECT used, daily_limit FROM ai_quota WHERE user_id = ? AND quota_date = ?',
    [userId, dateKey],
  );
  const used = Number(row?.used ?? 0);
  const dailyLimit = Number(row?.daily_limit ?? DAILY_LIMIT);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  return {
    dailyLimit,
    used,
    remaining: Math.max(0, dailyLimit - used),
    resetsAt: tomorrow.toISOString(),
  };
}

async function consumeQuota(userId: string, count: number): Promise<number> {
  const q = await getOrCreateTodayQuota(userId);
  if (q.remaining < count) {
    throw createApiError('Đã hết lượt chuẩn hóa AI hôm nay', 'AI_QUOTA_EXCEEDED');
  }
  const dateKey = todayDateKey();
  const nextUsed = q.used + count;
  await dbExecute(
    'UPDATE ai_quota SET used = ? WHERE user_id = ? AND quota_date = ?',
    [nextUsed, userId, dateKey],
  );
  return Math.max(0, q.dailyLimit - nextUsed);
}

async function normalizeOneTerm(
  rawText: string,
  partOfSpeech?: string,
): Promise<NormalizedVocabulary> {
  const clean = normalizeText(rawText);
  if (!clean) {
    throw createApiError('Vui lòng nhập từ cần chuẩn hóa', 'INVALID_INPUT');
  }

  try {
    const dict = await dictionaryApi.search(clean);
    return {
      word: dict.word || clean,
      phonetic: dict.phonetic ?? null,
      partOfSpeech: partOfSpeech?.trim() || dict.partOfSpeech || 'noun',
      meaningVi: dict.meaningVi ?? `Nghĩa của "${dict.word || clean}"`,
      meaningEn: dict.meaningEn ?? `Definition of ${dict.word || clean}`,
      synonyms: dict.synonyms ?? [],
      antonyms: dict.antonyms ?? [],
      examples:
        dict.examples && dict.examples.length > 0
          ? dict.examples
          : [
              {
                en: `We practice using "${dict.word || clean}" in daily sentences.`,
                vi: `Chúng ta luyện tập sử dụng từ "${dict.word || clean}" trong câu hằng ngày.`,
              },
            ],
      source: 'AI_NORMALIZED',
    };
  } catch {
    return {
      word: clean,
      phonetic: `/${clean}/`,
      partOfSpeech: partOfSpeech?.trim() || 'noun',
      meaningVi: `Nghĩa tiếng Việt của "${clean}"`,
      meaningEn: `English definition for ${clean}`,
      synonyms: [],
      antonyms: [],
      examples: [
        {
          en: `Try making an example sentence with "${clean}".`,
          vi: `Hãy thử đặt một câu ví dụ với từ "${clean}".`,
        },
      ],
      source: 'AI_NORMALIZED',
    };
  }
}

export const aiApi = {
  async normalize(
    body: NormalizeVocabularyRequest,
  ): Promise<NormalizeVocabularyResponse> {
    const userId = await requireCurrentUserId();
    const remainingQuota = await consumeQuota(userId, 1);
    const result = await normalizeOneTerm(body.rawText, body.partOfSpeech);
    return {
      result,
      tokensUsed: 1,
      remainingQuota,
    };
  },

  async normalizeBulk(
    body: NormalizeBulkVocabularyRequest,
  ): Promise<NormalizeBulkVocabularyResponse> {
    const userId = await requireCurrentUserId();
    const cleanTerms = body.rawTexts.map(s => s.trim()).filter(Boolean);
    if (cleanTerms.length === 0) {
      throw createApiError('Vui lòng nhập ít nhất 1 từ', 'INVALID_INPUT');
    }
    const remainingQuota = await consumeQuota(userId, cleanTerms.length);
    const items: NormalizedVocabulary[] = [];
    for (const term of cleanTerms) {
      items.push(await normalizeOneTerm(term, body.partOfSpeech));
    }
    return {
      items,
      tokensUsed: cleanTerms.length,
      remainingQuota,
    };
  },

  async getQuota(): Promise<AiNormalizeQuotaResponse> {
    const userId = await requireCurrentUserId();
    return getOrCreateTodayQuota(userId);
  },
};
