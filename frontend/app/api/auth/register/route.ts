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

export async function POST(request: Request) {
  let body: { email?: string; password?: string; fullName?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string; fullName?: string };
  } catch {
    return NextResponse.json({ message: 'Invalid request body' }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${getBackendApiUrl()}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { message: 'The backend API is unreachable. Make sure the NestJS server is running.' },
      { status: 502 },
    );
  }

  if (!upstream.ok) {
    let message = 'Registration failed';
    try {
      const errorBody = (await upstream.json()) as { message?: string | string[] };
      if (Array.isArray(errorBody.message)) message = errorBody.message.join(', ');
      else if (errorBody.message) message = errorBody.message;
    } catch {
      // keep default
    }
    return NextResponse.json({ message }, { status: upstream.status });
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
