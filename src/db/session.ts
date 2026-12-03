import { storage } from '@/api/storage';
import type { ApiError } from '@/types';

export function createApiError(message: string, errorCode = 'SQLITE_ERROR'): ApiError & Error {
  const err = new Error(message) as ApiError & Error;
  err.success = false;
  err.message = message;
  err.errorCode = errorCode;
  return err;
}

export async function requireCurrentUserId(): Promise<string> {
  const session = await storage.loadSession();
  if (!session?.user?.id) {
    throw createApiError('Phiên đăng nhập không hợp lệ', 'UNAUTHORIZED');
  }
  return session.user.id;
}
