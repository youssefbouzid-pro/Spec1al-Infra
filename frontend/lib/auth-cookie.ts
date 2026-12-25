export const SESSION_COOKIE = 'cloudops_session';

export function getBackendApiUrl(): string {
  const configured = process.env.BACKEND_API_URL || 'http://localhost:3000/api/v1';
  return configured.replace(/\/+$/, '');
}

export function getSessionMaxAge(): number {
  const parsed = Number(process.env.SESSION_COOKIE_MAX_AGE || '3600');
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 3600;
}

export function getMaxAgeFromExpiresIn(expiresIn: string | undefined): number {
  const match = /^(\d+)\s*([smhd])$/i.exec(expiresIn?.trim() ?? '');
  if (!match) return getSessionMaxAge();
  const amount = Number(match[1]);
  const multiplier: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  const seconds = amount * (multiplier[match[2].toLowerCase()] ?? 1);
  return Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : getSessionMaxAge();
}

export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}
