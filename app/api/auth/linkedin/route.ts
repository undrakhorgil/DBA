import { NextResponse } from 'next/server';
import { createState, getAppUrl, setOauthStateCookie } from '@/lib/oauth';

export const runtime = 'nodejs';

export async function GET() {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const redirectUri = `${getAppUrl()}/api/auth/linkedin/callback`;
  if (!clientId) {
    return NextResponse.json({ error: 'LINKEDIN_CLIENT_ID not configured' }, { status: 500 });
  }
  const state = createState();
  const url = new URL('https://www.linkedin.com/oauth/v2/authorization');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid profile email');
  url.searchParams.set('state', state);
  const response = NextResponse.redirect(url.toString());
  setOauthStateCookie(response, 'linkedin', state);
  return response;
}
