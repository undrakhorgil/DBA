import { NextResponse } from 'next/server';
import { createState, getAppUrl, setOauthStateCookie } from '@/lib/oauth';

export const runtime = 'nodejs';

export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = `${getAppUrl()}/api/auth/google/callback`;
  if (!clientId) {
    return NextResponse.json({ error: 'GOOGLE_CLIENT_ID not configured' }, { status: 500 });
  }
  const state = createState();
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', state);
  const response = NextResponse.redirect(url.toString());
  setOauthStateCookie(response, 'google', state);
  return response;
}
