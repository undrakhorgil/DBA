import crypto from 'crypto';
import { NextResponse } from 'next/server';

export function getAppUrl(): string {
  return (
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
  );
}

export function createState(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function setOauthStateCookie(response: NextResponse, provider: string, state: string) {
  response.cookies.set(`oauth_state_${provider}`, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 10,
  });
}

export function getOauthStateCookie(request: Request, provider: string): string | null {
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(new RegExp(`(?:^|; )oauth_state_${provider}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}
