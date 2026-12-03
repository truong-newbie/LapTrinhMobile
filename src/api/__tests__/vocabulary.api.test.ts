import axios from 'axios';
import { aiApi } from '@/api/ai.api';
import { collectionApi } from '@/api/collection.api';
import { dictionaryApi } from '@/api/dictionary.api';
import { vocabularyApi } from '@/api/vocabulary.api';
import { setupTestSqliteWithDemoUser } from '@/test-utils/sqlJsTestDb';

jest.mock('axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(() => Promise.reject(new Error('offline'))),
    isAxiosError: () => false,
  },
}));

describe('collection, vocabulary, dictionary & ai (SQLite)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    (axios.get as jest.Mock).mockRejectedValue(new Error('offline'));
    await setupTestSqliteWithDemoUser();
  });

  it('lists, searches, creates, updates, clones and removes collections', async () => {
    const mine = await collectionApi.listMine(0, 20);
    expect(mine.items.length).toBeGreaterThanOrEqual(1);

    const pub = await collectionApi.listPublic(0, 20);
    expect(pub.items.length).toBeGreaterThanOrEqual(2);

    const cloned = await collectionApi.clonePublic(pub.items[0].id);
    expect(cloned.visibility).toBe('PRIVATE');
    expect(cloned.totalWords).toBeGreaterThan(0);

    const created = await collectionApi.create({
      title: 'SQLite Custom Deck',
      description: 'My test deck',
      visibility: 'PRIVATE',
    });
    expect(created.title).toBe('SQLite Custom Deck');

    const filtered = await collectionApi.list(0, 20, 'Custom');
    expect(filtered.items.some(c => c.id === created.id)).toBe(true);

    const updated = await collectionApi.update(created.id, {
      title: 'SQLite Deck Updated',
    });
    expect(updated.title).toBe('SQLite Deck Updated');

    await collectionApi.remove(created.id);
    await expect(collectionApi.getDetail(created.id)).rejects.toThrow();
  });

  it('creates, updates, detaches and removes vocabularies', async () => {
    const col = await collectionApi.create({
      title: 'Vocab Test Deck',
      visibility: 'PRIVATE',
    });
    const created = await vocabularyApi.create({
      word: 'serendipity',
      phonetic: '/ˌser.ənˈdɪp.ə.ti/',
      partOfSpeech: 'noun',
      meaningVi: 'sự tình cờ may mắn',
      meaningEn: 'fortunate chance discovery',
      synonyms: ['luck'],
      antonyms: ['misfortune'],
      examples: [{ en: 'It was pure serendipity.', vi: 'Đó là sự tình cờ may mắn.' }],
      collectionIds: [col.id],
    });

    const page = await vocabularyApi.getCollectionVocabularies(col.id, 0, 20);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].word).toBe('serendipity');

    const updated = await vocabularyApi.update(created.id, {
      meaningVi: 'cơ duyên may mắn',
    });
    expect(updated.meaningVi).toBe('cơ duyên may mắn');

    await vocabularyApi.removeFromCollection(col.id, created.id);
    const afterDetach = await vocabularyApi.getCollectionVocabularies(col.id, 0, 20);
    expect(afterDetach.items).toHaveLength(0);
  });

  it('dictionaryApi falls back to offline SQLite/built-in entries', async () => {
    const result = await dictionaryApi.search('apple');
    expect(result.word).toBe('apple');
    expect(result.meaningVi).toBe('quả táo');
  });

  it('aiApi normalizes single/bulk and tracks daily quota in SQLite', async () => {
    const before = await aiApi.getQuota();
    expect(before.remaining).toBe(100);

    const single = await aiApi.normalize({ rawText: 'apple' });
    expect(single.result.word).toBe('apple');
    expect(single.remainingQuota).toBe(99);

    const bulk = await aiApi.normalizeBulk({ rawTexts: ['hello', 'learn'] });
    expect(bulk.items).toHaveLength(2);
    expect(bulk.remainingQuota).toBe(97);
  });

  it('collection review settings persist and reset progress', async () => {
    const setting = await collectionApi.updateReviewSettings('col-demo-basic', {
      enabled: true,
      emailEnabled: false,
      schedulerType: 'FSRS',
      intervals: [1, 3, 7],
      reminderTime: '09:00',
      timezone: 'Asia/Ho_Chi_Minh',
      fsrsDesiredRetention: 0.9,
      fsrsMaxIntervalDays: 90,
    });
    expect(setting.schedulerType).toBe('FSRS');

    const disabled = await collectionApi.disableReviewSettings('col-demo-basic');
    expect(disabled.enabled).toBe(false);
  });

  it('filters collection vocabularies by search query and source', async () => {
    const col = await collectionApi.create({
      title: 'Filter Test Deck',
      visibility: 'PRIVATE',
    });

    await vocabularyApi.create({
      word: 'ephemeral',
      meaningVi: 'phù du, ngắn ngủi',
      meaningEn: 'lasting for a very short time',
      collectionIds: [col.id],
    });
    await vocabularyApi.create({
      word: 'resilient',
      meaningVi: 'kiên cường, bền bỉ',
      meaningEn: 'able to recover quickly',
      collectionIds: [col.id],
    });

    // Attach an IMPORT word from demo collection
    await collectionApi.addVocabulary(col.id, 'voc-demo-1');

    const byWord = await vocabularyApi.getCollectionVocabularies(col.id, 0, 20, {
      q: 'ephem',
    });
    expect(byWord.totalItems).toBe(1);
    expect(byWord.items[0].word).toBe('ephemeral');

    const byMeaningVi = await vocabularyApi.getCollectionVocabularies(col.id, 0, 20, {
      q: 'kiên cường',
    });
    expect(byMeaningVi.totalItems).toBe(1);
    expect(byMeaningVi.items[0].word).toBe('resilient');

    const manualOnly = await vocabularyApi.getCollectionVocabularies(col.id, 0, 20, {
      source: 'MANUAL',
    });
    expect(manualOnly.totalItems).toBe(2);

    const importOnly = await vocabularyApi.getCollectionVocabularies(col.id, 0, 20, {
      source: 'IMPORT',
    });
    expect(importOnly.totalItems).toBe(1);
    expect(importOnly.items[0].id).toBe('voc-demo-1');
  });
});
