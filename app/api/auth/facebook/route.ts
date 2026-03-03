import { NextResponse } from 'next/server';
import { createState, getAppUrl, setOauthStateCookie } from '@/lib/oauth';

export const runtime = 'nodejs';

export async function GET() {
  const clientId = process.env.FACEBOOK_CLIENT_ID;
  const redirectUri = `${getAppUrl()}/api/auth/facebook/callback`;
  if (!clientId) {
    return NextResponse.json({ error: 'FACEBOOK_CLIENT_ID not configured' }, { status: 500 });
  }
  const state = createState();
  const url = new URL('https://www.facebook.com/v17.0/dialog/oauth');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'email,public_profile');
  url.searchParams.set('state', state);
  const response = NextResponse.redirect(url.toString());
  setOauthStateCookie(response, 'facebook', state);
  return response;
}
