import { quizApi } from '@/api/quiz.api';
import { setupTestSqliteWithDemoUser } from '@/test-utils/sqlJsTestDb';

describe('quizApi (SQLite)', () => {
  beforeEach(async () => {
    await setupTestSqliteWithDemoUser();
  });

  it('creates session, checks answers, completes and returns result', async () => {
    const session = await quizApi.createSession({
      collectionId: 'col-demo-basic',
      source: 'COLLECTION',
      questionCount: 4,
    });
    expect(session.questions.length).toBe(4);
    expect(session.questions[0].options.length).toBe(4);

    const q = session.questions[0];
    const ans = await quizApi.submitAnswer({
      sessionId: session.id,
      questionId: q.id,
      selectedOptionId: q.options[0].id,
      elapsedMs: 1200,
    });
    expect(ans.answeredCount).toBe(1);
    expect(ans.correctOptionId).toBeTruthy();

    const completed = await quizApi.completeSession({
      sessionId: session.id,
      totalAnswered: 1,
      correctCount: ans.correctCount,
      durationSeconds: 20,
    });
    expect(completed.sessionId).toBe(session.id);

    const result = await quizApi.getResult(session.id);
    expect(result.questions).toHaveLength(4);
    expect(result.questions[0].correctOptionId).toBeTruthy();
    expect(result.questions[0].selectedOptionId).toBe(q.options[0].id);
  });

  it('returns distinct selectedOptionId for wrong answers in getResult', async () => {
    const session = await quizApi.createSession({
      collectionId: 'col-demo-basic',
      source: 'COLLECTION',
      questionCount: 2,
    });

    const q0 = session.questions[0];
    const probe = await quizApi.submitAnswer({
      sessionId: session.id,
      questionId: q0.id,
      selectedOptionId: q0.options[0].id,
      elapsedMs: 500,
    });

    const q1 = session.questions[1];
    // Pick option 0 first, then if it happens to be right or wrong check with result,
    // or ensure we test a forced wrong answer on q0 by re-submitting a wrong option on q1
    const q1Ans0 = await quizApi.submitAnswer({
      sessionId: session.id,
      questionId: q1.id,
      selectedOptionId: q1.options[0].id,
      elapsedMs: 500,
    });
    const wrongForQ1 = q1.options.find(o => o.id !== q1Ans0.correctOptionId)!;
    const wrongSubmit = await quizApi.submitAnswer({
      sessionId: session.id,
      questionId: q1.id,
      selectedOptionId: wrongForQ1.id,
      elapsedMs: 600,
    });
    expect(wrongSubmit.isCorrect).toBe(false);

    const rightSubmit = await quizApi.submitAnswer({
      sessionId: session.id,
      questionId: q0.id,
      selectedOptionId: probe.correctOptionId,
      elapsedMs: 400,
    });
    expect(rightSubmit.isCorrect).toBe(true);

    const result = await quizApi.getResult(session.id);
    expect(result.questions[0].selectedOptionId).toBe(result.questions[0].correctOptionId);
    expect(result.questions[1].selectedOptionId).toBe(wrongForQ1.id);
    expect(result.questions[1].selectedOptionId).not.toBe(
      result.questions[1].correctOptionId,
    );
  });
});
