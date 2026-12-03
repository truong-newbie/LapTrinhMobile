import { roleplayApi } from '@/api/roleplay.api';
import { setupTestSqliteWithDemoUser } from '@/test-utils/sqlJsTestDb';

describe('roleplayApi (SQLite)', () => {
  beforeEach(async () => {
    await setupTestSqliteWithDemoUser();
  });

  it('lists seeded scenarios, chats, and ends session', async () => {
    const list = await roleplayApi.listScenarios();
    expect(list.items.length).toBeGreaterThanOrEqual(3);

    const session = await roleplayApi.startSession({
      scenarioId: list.items[0].id,
    });
    expect(session.messages.length).toBe(1);

    const reply = await roleplayApi.sendMessage({
      sessionId: session.id,
      text: 'Can I order a coffee please',
    });
    expect(reply.aiMessage.sender).toBe('AI');
    expect(reply.aiMessage.correction).toBeTruthy();

    const ended = await roleplayApi.endSession({ sessionId: session.id });
    expect(ended.status).toBe('COMPLETED');
    expect(ended.summary.turns).toBe(1);
  });
});
