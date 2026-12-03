import { shadowingApi } from '@/api/shadowing.api';
import { setupTestSqliteWithDemoUser } from '@/test-utils/sqlJsTestDb';

describe('shadowingApi (SQLite)', () => {
  beforeEach(async () => {
    await setupTestSqliteWithDemoUser();
  });

  it('lists seeded lessons, submits attempt and reads attempt history', async () => {
    const list = await shadowingApi.listLessons();
    expect(list.items.length).toBeGreaterThanOrEqual(3);

    const lesson = await shadowingApi.getLesson(list.items[0].id);
    expect(lesson.referenceTranscript.length).toBeGreaterThan(0);

    const attempt = await shadowingApi.submitAttempt({
      lessonId: lesson.id,
      audioUrl: 'offline://recorded',
      durationMs: 4000,
    });
    expect(attempt.score.score).toBe(85);

    const attempts = await shadowingApi.listAttempts(lesson.id);
    expect(attempts.attempts).toHaveLength(1);
  });
});
