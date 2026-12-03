import { dbExecute, dbQueryOne } from '@/db/sqlite';
import { createApiError, requireCurrentUserId } from '@/db/session';
import { computeUserStreaks } from '@/db/stats';
import { hashPassword, nowIso } from '@/db/utils';
import type {
  ChangePasswordRequest,
  NotificationSettings,
  UpdateProfileRequest,
  UserResponse,
  UserRole,
  UserStatsResponse,
  UserStatus,
} from '@/types';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  status: UserStatus;
  created_at: string;
}

interface NotificationRow {
  user_id: string;
  review_reminders: number;
  streak_reminders: number;
  roleplay_reminders: number;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  push_token: string | null;
}

function mapUser(row: UserRow): UserResponse {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    avatarUrl: row.avatar_url ?? null,
    role: row.role,
    status: row.status,
  };
}

export const userApi = {
  async getMe(): Promise<UserResponse> {
    const userId = await requireCurrentUserId();
    const user = await dbQueryOne<UserRow & Record<string, string | null>>(
      'SELECT id, email, password_hash, full_name, avatar_url, role, status, created_at FROM users WHERE id = ?',
      [userId],
    );
    if (!user) {
      throw createApiError('Không tìm thấy người dùng', 'USER_NOT_FOUND');
    }
    return mapUser(user);
  },

  async updateMe(req: UpdateProfileRequest): Promise<UserResponse> {
    const userId = await requireCurrentUserId();
    const existing = await dbQueryOne<UserRow & Record<string, string | null>>(
      'SELECT id, email, password_hash, full_name, avatar_url, role, status, created_at FROM users WHERE id = ?',
      [userId],
    );
    if (!existing) {
      throw createApiError('Không tìm thấy người dùng', 'USER_NOT_FOUND');
    }

    const nextFullName =
      req.fullName && req.fullName.trim().length > 0
        ? req.fullName.trim()
        : existing.full_name;
    const nextAvatarUrl =
      req.avatarUrl !== undefined ? req.avatarUrl : existing.avatar_url;

    await dbExecute(
      'UPDATE users SET full_name = ?, avatar_url = ?, updated_at = ? WHERE id = ?',
      [nextFullName, nextAvatarUrl, nowIso(), userId],
    );

    return {
      ...mapUser(existing),
      fullName: nextFullName,
      avatarUrl: nextAvatarUrl ?? null,
    };
  },

  async changePassword(req: ChangePasswordRequest): Promise<{ ok: true }> {
    const userId = await requireCurrentUserId();
    const existing = await dbQueryOne<{ password_hash: string }>(
      'SELECT password_hash FROM users WHERE id = ?',
      [userId],
    );
    if (!existing || existing.password_hash !== hashPassword(req.currentPassword)) {
      throw createApiError('Mật khẩu hiện tại không đúng', 'AUTH_INVALID_CREDENTIAL');
    }

    await dbExecute(
      'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?',
      [hashPassword(req.newPassword), nowIso(), userId],
    );
    return { ok: true };
  },

  async getNotificationSettings(): Promise<NotificationSettings> {
    const userId = await requireCurrentUserId();
    const row = await dbQueryOne<NotificationRow & Record<string, string | number | null>>(
      'SELECT * FROM user_notification_settings WHERE user_id = ?',
      [userId],
    );
    if (!row) {
      return {
        reviewReminders: true,
        streakReminders: true,
        roleplayReminders: false,
      };
    }
    return {
      reviewReminders: Boolean(row.review_reminders),
      streakReminders: Boolean(row.streak_reminders),
      roleplayReminders: Boolean(row.roleplay_reminders),
      quietHoursStart: row.quiet_hours_start ?? undefined,
      quietHoursEnd: row.quiet_hours_end ?? undefined,
      pushToken: row.push_token ?? null,
    };
  },

  async updateNotificationSettings(
    req: NotificationSettings,
  ): Promise<NotificationSettings> {
    const userId = await requireCurrentUserId();
    const current = await this.getNotificationSettings();
    const pushToken =
      req.pushToken !== undefined ? req.pushToken : current.pushToken ?? null;

    await dbExecute(
      `INSERT INTO user_notification_settings
        (user_id, review_reminders, streak_reminders, roleplay_reminders, quiet_hours_start, quiet_hours_end, push_token)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         review_reminders = excluded.review_reminders,
         streak_reminders = excluded.streak_reminders,
         roleplay_reminders = excluded.roleplay_reminders,
         quiet_hours_start = excluded.quiet_hours_start,
         quiet_hours_end = excluded.quiet_hours_end,
         push_token = excluded.push_token`,
      [
        userId,
        req.reviewReminders ? 1 : 0,
        req.streakReminders ? 1 : 0,
        req.roleplayReminders ? 1 : 0,
        req.quietHoursStart ?? null,
        req.quietHoursEnd ?? null,
        pushToken,
      ],
    );

    return {
      ...req,
      pushToken,
    };
  },

  async registerPushToken(
    token: string,
    _platform: 'ios' | 'android' | 'web',
  ): Promise<{ ok: true }> {
    const current = await this.getNotificationSettings();
    await this.updateNotificationSettings({ ...current, pushToken: token });
    return { ok: true };
  },

  async unregisterPushToken(token: string): Promise<{ ok: true }> {
    const current = await this.getNotificationSettings();
    if (current.pushToken === token) {
      await this.updateNotificationSettings({ ...current, pushToken: null });
    }
    return { ok: true };
  },

  async getStats(): Promise<UserStatsResponse> {
    const userId = await requireCurrentUserId();
    const user = await dbQueryOne<{ created_at: string }>(
      'SELECT created_at FROM users WHERE id = ?',
      [userId],
    );
    const colRow = await dbQueryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM collections WHERE owner_id = ? AND deleted_at IS NULL',
      [userId],
    );
    const vocRow = await dbQueryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM vocabularies WHERE owner_id = ? AND deleted_at IS NULL',
      [userId],
    );
    const revRow = await dbQueryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM review_history WHERE user_id = ?',
      [userId],
    );
    const quizRow = await dbQueryOne<{ cnt: number }>(
      "SELECT COUNT(*) as cnt FROM quiz_sessions WHERE user_id = ? AND status = 'COMPLETED'",
      [userId],
    );
    const typingRow = await dbQueryOne<{ cnt: number }>(
      "SELECT COUNT(*) as cnt FROM typing_sessions WHERE user_id = ? AND status = 'COMPLETED'",
      [userId],
    );
    const roleplayRow = await dbQueryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM roleplay_sessions WHERE user_id = ?',
      [userId],
    );
    const { currentStreak, longestStreak } = await computeUserStreaks(userId);

    return {
      userId,
      totalCollections: Number(colRow?.cnt ?? 0),
      totalVocabulary: Number(vocRow?.cnt ?? 0),
      totalReviews: Number(revRow?.cnt ?? 0),
      totalQuizzes: Number(quizRow?.cnt ?? 0),
      totalTyping: Number(typingRow?.cnt ?? 0),
      totalRoleplay: Number(roleplayRow?.cnt ?? 0),
      currentStreak,
      longestStreak,
      joinedAt: user?.created_at ?? nowIso(),
    };
  },
};
