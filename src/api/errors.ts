import axios from 'axios';
import type { ApiError } from '@/types';

export function extractApiError(error: unknown): ApiError {
  if (axios.isAxiosError<ApiError>(error)) {
    return (
      error.response?.data ?? {
        success: false,
        message: error.message,
        errorCode: 'NETWORK_ERROR',
      }
    );
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    const candidate = error as { message: string; errorCode?: unknown };
    return {
      success: false,
      message: candidate.message,
      errorCode:
        typeof candidate.errorCode === 'string'
          ? candidate.errorCode
          : 'UNKNOWN_ERROR',
    };
  }
  return {
    success: false,
    message: 'Unknown error',
    errorCode: 'UNKNOWN_ERROR',
  };
}
