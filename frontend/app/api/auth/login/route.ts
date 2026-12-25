import { NextResponse } from 'next/server';
import {
  getBackendApiUrl,
  getMaxAgeFromExpiresIn,
  sessionCookieOptions,
  SESSION_COOKIE,
} from '@/lib/auth-cookie';

export const dynamic = 'force-dynamic';

interface AuthPayload {
  accessToken?: string;
  expiresIn?: string;
  user?: unknown;
}

async function readError(response: Response): Promise<{ message: string; status: number }> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    const message = Array.isArray(body.message)
      ? body.message.join(', ')
      : body.message || 'Authentication failed';
    return { message, status: response.status };
  } catch {
    return { message: 'Authentication failed', status: response.status };
  }
}

export async function POST(request: Request) {
  let credentials: { email?: string; password?: string };
  try {
    credentials = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ message: 'Invalid request body' }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${getBackendApiUrl()}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        email: credentials.email,
        password: credentials.password,
      }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { message: 'The backend API is unreachable. Make sure the NestJS server is running.' },
      { status: 502 },
    );
  }

  if (!upstream.ok) {
    const { message, status } = await readError(upstream);
    return NextResponse.json({ message }, { status });
  }

  const payload = (await upstream.json()) as AuthPayload;
  if (!payload.accessToken) {
    return NextResponse.json({ message: 'Invalid authentication response from API' }, { status: 502 });
  }

  const maxAge = getMaxAgeFromExpiresIn(payload.expiresIn);
  const response = NextResponse.json({ user: payload.user, expiresIn: payload.expiresIn });
  response.cookies.set(SESSION_COOKIE, payload.accessToken, sessionCookieOptions(maxAge));
  return response;
}
