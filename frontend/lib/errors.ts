import { ApiError } from '@/services/api-client';

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof ApiError) {
    if (error.details && error.details.length > 1) {
      return error.details.join(', ');
    }
    return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getErrorTitle(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return 'Connection problem';
    if (error.status === 401) return 'Session expired';
    if (error.status === 403) return 'Permission denied';
    if (error.status === 404) return 'Not found';
    if (error.status === 409) return 'Conflict';
    if (error.status === 429) return 'Too many requests';
    if (error.status >= 500) return 'Server error';
    if (error.status === 400 || error.status === 422) return 'Validation error';
  }
  return 'Something went wrong';
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
