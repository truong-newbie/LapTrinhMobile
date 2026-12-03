import { reviewApi } from '@/api/review.api';
import { setupTestSqliteWithDemoUser } from '@/test-utils/sqlJsTestDb';

describe('reviewApi (SQLite)', () => {
  beforeEach(async () => {
    await setupTestSqliteWithDemoUser();
  });

  it('loads queue, submits SM-2 answers, updates stats and history', async () => {
    const countBefore = await reviewApi.getDueCount();
    expect(countBefore.newCards).toBeGreaterThanOrEqual(6);

    const queue = await reviewApi.getQueue({ limit: 10 });
    expect(queue.newCards.length).toBeGreaterThan(0);

    const firstCard = queue.newCards[0];
    const ans = await reviewApi.submitAnswer({
      vocabularyId: firstCard.vocabulary.id,
      quality: 4,
      elapsedMs: 2500,
    });
    expect(ans.newRepetitions).toBe(1);
    expect(ans.newIntervalDays).toBe(1);

    const complete = await reviewApi.completeSession({
      totalReviewed: 1,
      againCount: 0,
      hardCount: 0,
      goodCount: 1,
      easyCount: 0,
      durationSeconds: 30,
    });
    expect(complete.reviewedToday).toBe(1);
    expect(complete.newStreak).toBe(1);

    const stats = await reviewApi.getStats();
    expect(stats.currentStreak).toBe(1);
    expect(stats.reviewedThisWeek).toBe(1);
    expect(stats.weeklyHistogram).toHaveLength(7);

    const history = await reviewApi.getHistory(0, 30);
    expect(history.items).toHaveLength(1);
    expect(history.items[0].reviewedCount).toBe(1);
  });
});
