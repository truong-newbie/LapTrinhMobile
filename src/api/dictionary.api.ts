import axios from 'axios';
import { OFFLINE_DICTIONARY_ENTRIES } from '@/db/seedData';
import { dbQueryOne } from '@/db/sqlite';
import { createApiError } from '@/db/session';
import { normalizeText, safeJsonParse } from '@/db/utils';
import type { VocabularyExample } from '@/types';

export interface DictionaryWordResponse {
  word: string;
  normalizedWord?: string;
  phonetic?: string | null;
  audioUrl?: string | null;
  partOfSpeech?: string | null;
  meaningVi?: string | null;
  meaningEn?: string | null;
  synonyms?: string[];
  antonyms?: string[];
  examples?: { en: string; vi: string }[];
}

interface FreeDictEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string; audio?: string }>;
  meanings?: Array<{
    partOfSpeech?: string;
    synonyms?: string[];
    antonyms?: string[];
    definitions?: Array<{
      definition?: string;
      example?: string;
      synonyms?: string[];
      antonyms?: string[];
    }>;
  }>;
}

async function lookupOffline(word: string): Promise<DictionaryWordResponse | null> {
  const norm = normalizeText(word);
  const localRow = await dbQueryOne<{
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
  }>(
    'SELECT * FROM vocabularies WHERE normalized_word = ? AND deleted_at IS NULL LIMIT 1',
    [norm],
  );

  if (localRow) {
    return {
      word: localRow.word,
      normalizedWord: localRow.normalized_word,
      phonetic: localRow.phonetic,
      audioUrl: localRow.audio_url,
      partOfSpeech: localRow.part_of_speech,
      meaningVi: localRow.meaning_vi,
      meaningEn: localRow.meaning_en,
      synonyms: safeJsonParse<string[]>(localRow.synonyms_json, []),
      antonyms: safeJsonParse<string[]>(localRow.antonyms_json, []),
      examples: safeJsonParse<VocabularyExample[]>(localRow.examples_json, []),
    };
  }

  const builtIn = OFFLINE_DICTIONARY_ENTRIES.find(
    e => normalizeText(e.word) === norm,
  );
  if (builtIn) {
    return {
      word: builtIn.word,
      normalizedWord: norm,
      phonetic: builtIn.phonetic,
      audioUrl: null,
      partOfSpeech: builtIn.partOfSpeech,
      meaningVi: builtIn.meaningVi,
      meaningEn: builtIn.meaningEn,
      synonyms: builtIn.synonyms,
      antonyms: builtIn.antonyms,
      examples: builtIn.examples,
    };
  }

  return null;
}

export const dictionaryApi = {
  async search(word: string): Promise<DictionaryWordResponse> {
    const clean = normalizeText(word);
    if (!clean) {
      throw createApiError('Vui lòng nhập từ cần tra', 'INVALID_INPUT');
    }

    const offline = await lookupOffline(clean);

    try {
      const res = await axios.get<FreeDictEntry[]>(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`,
        { timeout: 4000 },
      );
      const entry = res.data?.[0];
      if (entry) {
        const phonetic =
          entry.phonetic ??
          entry.phonetics?.find(p => Boolean(p.text))?.text ??
          offline?.phonetic ??
          null;
        const audioUrl =
          entry.phonetics?.find(p => Boolean(p.audio))?.audio ??
          offline?.audioUrl ??
          null;
        const firstMeaning = entry.meanings?.[0];
        const allDefs = (entry.meanings ?? []).flatMap(m => m.definitions ?? []);
        const meaningEn =
          allDefs.find(d => Boolean(d.definition))?.definition ??
          offline?.meaningEn ??
          null;
        const synonyms = Array.from(
          new Set(
            [
              ...(entry.meanings ?? []).flatMap(m => m.synonyms ?? []),
              ...allDefs.flatMap(d => d.synonyms ?? []),
            ].filter(Boolean),
          ),
        );
        const antonyms = Array.from(
          new Set(
            [
              ...(entry.meanings ?? []).flatMap(m => m.antonyms ?? []),
              ...allDefs.flatMap(d => d.antonyms ?? []),
            ].filter(Boolean),
          ),
        );
        const examples = allDefs
          .map(d => d.example?.trim())
          .filter((ex): ex is string => Boolean(ex))
          .slice(0, 3)
          .map(en => ({ en, vi: '' }));

        return {
          word: entry.word ?? clean,
          normalizedWord: clean,
          phonetic,
          audioUrl,
          partOfSpeech: firstMeaning?.partOfSpeech ?? offline?.partOfSpeech ?? null,
          meaningVi: offline?.meaningVi ?? null,
          meaningEn,
          synonyms: synonyms.length > 0 ? synonyms : offline?.synonyms ?? [],
          antonyms: antonyms.length > 0 ? antonyms : offline?.antonyms ?? [],
          examples: examples.length > 0 ? examples : offline?.examples ?? [],
        };
      }
    } catch {
      // Fall back to offline SQLite/built-in dictionary when offline or 404
    }

    if (offline) {
      return offline;
    }

    throw createApiError(`Không tìm thấy từ "${word.trim()}"`, 'DICTIONARY_NOT_FOUND');
  },
};
