import { authApi } from '@/api/auth.api';
import { userApi } from '@/api/user.api';
import { DEMO_USER } from '@/db/seedData';
import { setupTestSqliteWithDemoUser } from '@/test-utils/sqlJsTestDb';

describe('authApi & userApi (SQLite)', () => {
  beforeEach(async () => {
    await setupTestSqliteWithDemoUser();
  });

  it('logs in with the seeded demo user', async () => {
    const res = await authApi.login({
      email: DEMO_USER.email,
      password: DEMO_USER.password,
    });
    expect(res.user.email).toBe(DEMO_USER.email);
    expect(res.accessToken).toContain(DEMO_USER.id);
  });

  it('registers a new user and logs in', async () => {
    const reg = await authApi.register({
      email: 'newuser@example.com',
      password: 'password123',
      fullName: 'New User',
    });
    expect(reg.email).toBe('newuser@example.com');
    const login = await authApi.login({
      email: 'newuser@example.com',
      password: 'password123',
    });
    expect(login.user.fullName).toBe('New User');
  });

  it('getMe & updateMe persist profile changes in SQLite', async () => {
    const me = await userApi.getMe();
    expect(me.email).toBe(DEMO_USER.email);

    const updated = await userApi.updateMe({ fullName: 'Updated Name' });
    expect(updated.fullName).toBe('Updated Name');

    const reloaded = await userApi.getMe();
    expect(reloaded.fullName).toBe('Updated Name');
  });

  it('changePassword verifies current password and updates hash', async () => {
    await userApi.changePassword({
      currentPassword: DEMO_USER.password,
      newPassword: 'newpassword123',
    });
    const login = await authApi.login({
      email: DEMO_USER.email,
      password: 'newpassword123',
    });
    expect(login.user.id).toBe(DEMO_USER.id);
  });

  it('notification settings & push tokens round-trip in SQLite', async () => {
    const initial = await userApi.getNotificationSettings();
    expect(initial.reviewReminders).toBe(true);

    const updated = await userApi.updateNotificationSettings({
      reviewReminders: false,
      streakReminders: true,
      roleplayReminders: true,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    });
    expect(updated.roleplayReminders).toBe(true);

    await userApi.registerPushToken('token-123', 'android');
    const afterToken = await userApi.getNotificationSettings();
    expect(afterToken.pushToken).toBe('token-123');

    await userApi.unregisterPushToken('token-123');
    const afterRemove = await userApi.getNotificationSettings();
    expect(afterRemove.pushToken).toBeNull();
  });

  it('getStats aggregates counts from SQLite tables', async () => {
    const s = await userApi.getStats();
    expect(s.totalCollections).toBeGreaterThanOrEqual(1);
    expect(s.totalVocabulary).toBeGreaterThanOrEqual(6);
  });
});
