import type { ApiErrorBody } from '@/types/api';

export class ApiError extends Error {
  readonly status: number;
  readonly details?: string[];

  constructor(status: number, message: string, details?: string[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export const API_BASE_PATH = process.env.NEXT_PUBLIC_API_BASE_PATH || '/api/backend';

type QueryValue = string | number | boolean | undefined | null | Array<string | number>;

export function buildQuery(params: Record<string, QueryValue> | object | undefined): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  for (const [key, rawValue] of Object.entries(params as Record<string, QueryValue>)) {
    if (rawValue === undefined || rawValue === null || rawValue === '') continue;
    if (Array.isArray(rawValue)) {
      for (const item of rawValue) {
        if (item !== '' && item !== null && item !== undefined) {
          searchParams.append(key, String(item));
        }
      }
    } else {
      searchParams.set(key, String(rawValue));
    }
  }
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue> | object;
  signal?: AbortSignal;
}

function extractErrorMessage(status: number, payload: unknown): ApiError {
  if (payload && typeof payload === 'object') {
    const body = payload as Partial<ApiErrorBody> & { message?: unknown };
    if (Array.isArray(body.message)) {
      const details = body.message.map(String);
      return new ApiError(status, details[0] || 'Request validation failed', details);
    }
    if (typeof body.message === 'string' && body.message.trim()) {
      return new ApiError(status, body.message);
    }
  }
  if (status === 0) {
    return new ApiError(0, 'Unable to reach the server. Check your connection and try again.');
  }
  if (status === 401) return new ApiError(status, 'Your session has expired. Please sign in again.');
  if (status === 403) return new ApiError(status, 'You do not have permission to perform this action.');
  if (status === 404) return new ApiError(status, 'The requested resource was not found.');
  if (status === 429) return new ApiError(status, 'Too many requests. Please wait a moment and try again.');
  return new ApiError(status, `Request failed with status ${status}`);
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal } = options;
  const url = `${API_BASE_PATH}${path}${buildQuery(query)}`;

  const headers: Record<string, string> = { Accept: 'application/json' };
  let serializedBody: string | undefined;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: serializedBody,
      credentials: 'same-origin',
      cache: 'no-store',
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw extractErrorMessage(0, null);
  }

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  let payload: unknown = null;
  if (isJson) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    const text = await response.text();
    payload = text || null;
  }

  if (!response.ok) {
    const apiError = extractErrorMessage(
      response.status,
      typeof payload === 'string' ? { message: payload } : payload,
    );
    if (response.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cloudops:unauthorized'));
    }
    throw apiError;
  }

  return payload as T;
}
