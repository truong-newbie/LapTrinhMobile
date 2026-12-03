import { typingApi } from '@/api/typing.api';
import { setupTestSqliteWithDemoUser } from '@/test-utils/sqlJsTestDb';

describe('typingApi (SQLite)', () => {
  beforeEach(async () => {
    await setupTestSqliteWithDemoUser();
  });

  it('creates session, grades Levenshtein similarity and returns result', async () => {
    const session = await typingApi.createSession({
      collectionId: 'col-demo-basic',
      source: 'COLLECTION',
      promptCount: 3,
    });
    expect(session.prompts).toHaveLength(3);

    const p0 = session.prompts[0];
    const exact = await typingApi.submitAnswer({
      sessionId: session.id,
      promptId: p0.id,
      typed: p0.expected,
      elapsedMs: 1500,
    });
    expect(exact.isCorrect).toBe(true);
    expect(exact.similarity).toBe(1);

    const p1 = session.prompts[1];
    const typo = await typingApi.submitAnswer({
      sessionId: session.id,
      promptId: p1.id,
      typed: `${p1.expected}x`,
      elapsedMs: 1500,
    });
    expect(typo.isCorrect).toBe(false);
    expect(typo.similarity).toBeGreaterThan(0.5);

    const complete = await typingApi.completeSession({
      sessionId: session.id,
      totalAnswered: 2,
      correctCount: 1,
      durationSeconds: 30,
    });
    expect(complete.accuracy).toBeCloseTo(0.5, 5);

    const result = await typingApi.getResult(session.id);
    expect(result.perPrompt).toHaveLength(3);
  });
});
