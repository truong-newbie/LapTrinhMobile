import { dbExecute, dbQueryOne } from '@/db/sqlite';
import { createApiError } from '@/db/session';
import { generateId, hashPassword, normalizeText, nowIso } from '@/db/utils';
import type {
  ApiResponse,
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
  RegisterRequest,
  RegisterResponse,
  UserRole,
  UserStatus,
} from '@/types';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
}

export const authApi = {
  async login(data: LoginRequest): Promise<LoginResponse> {
    const email = normalizeText(data.email);
    const user = await dbQueryOne<UserRow & Record<string, string>>(
      'SELECT id, email, password_hash, full_name, role, status FROM users WHERE LOWER(email) = ?',
      [email],
    );

    if (!user || user.password_hash !== hashPassword(data.password)) {
      throw createApiError('Email hoặc mật khẩu không đúng', 'AUTH_INVALID_CREDENTIAL');
    }

    if (user.status !== 'ACTIVE') {
      throw createApiError('Tài khoản đang bị khóa', 'ACCESS_DENIED');
    }

    return {
      accessToken: `sqlite-access-${user.id}`,
      tokenType: 'Bearer',
      expiresIn: 86400,
      refreshToken: `sqlite-refresh-${user.id}`,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
      },
    };
  },

  async register(data: RegisterRequest): Promise<RegisterResponse> {
    const email = normalizeText(data.email);
    const existing = await dbQueryOne<{ id: string }>(
      'SELECT id FROM users WHERE LOWER(email) = ?',
      [email],
    );
    if (existing) {
      throw createApiError('Email đã được sử dụng', 'AUTH_EMAIL_ALREADY_EXISTS');
    }

    const id = generateId();
    const now = nowIso();
    const fullName = data.fullName.trim();

    await dbExecute(
      `INSERT INTO users
        (id, email, password_hash, full_name, avatar_url, role, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, NULL, 'USER', 'ACTIVE', ?, ?)`,
      [id, email, hashPassword(data.password), fullName, now, now],
    );

    await dbExecute(
      `INSERT OR IGNORE INTO user_notification_settings
        (user_id, review_reminders, streak_reminders, roleplay_reminders)
       VALUES (?, 1, 1, 0)`,
      [id],
    );

    return {
      id,
      email,
      fullName,
      role: 'USER',
    };
  },

  async refresh(data: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    const userId = data.refreshToken.replace('sqlite-refresh-', '');
    return {
      accessToken: `sqlite-access-${userId}`,
      tokenType: 'Bearer',
      refreshToken: `sqlite-refresh-${userId}`,
      expiresIn: 86400,
    };
  },

  async logout(_refreshToken: string): Promise<ApiResponse<void>> {
    return {
      success: true,
      message: 'Logout successfully',
      data: undefined as unknown as void,
    };
  },
};
