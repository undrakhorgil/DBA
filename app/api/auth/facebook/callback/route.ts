import { NextResponse } from 'next/server';
import { getOauthStateCookie, getAppUrl } from '@/lib/oauth';
import { findOrCreateUserByEmail, createAuthResponse } from '@/lib/user-provision';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookieState = getOauthStateCookie(request, 'facebook');
  if (!code || !state || !cookieState || state !== cookieState) {
    return NextResponse.json({ error: 'Invalid OAuth state' }, { status: 400 });
  }

  const clientId = process.env.FACEBOOK_CLIENT_ID;
  const clientSecret = process.env.FACEBOOK_CLIENT_SECRET;
  const redirectUri = `${getAppUrl()}/api/auth/facebook/callback`;
  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: 'Facebook OAuth not configured' }, { status: 500 });
  }

  const tokenUrl = new URL('https://graph.facebook.com/v17.0/oauth/access_token');
  tokenUrl.searchParams.set('client_id', clientId);
  tokenUrl.searchParams.set('client_secret', clientSecret);
  tokenUrl.searchParams.set('redirect_uri', redirectUri);
  tokenUrl.searchParams.set('code', code);
  const tokenResp = await fetch(tokenUrl.toString());
  const tokenData = await tokenResp.json();
  const accessToken = tokenData.access_token;
  if (!accessToken) {
    return NextResponse.json({ error: 'Failed to obtain access token' }, { status: 500 });
  }

  const profileUrl = new URL('https://graph.facebook.com/me');
  profileUrl.searchParams.set('fields', 'id,name,email');
  profileUrl.searchParams.set('access_token', accessToken);
  const profileRes = await fetch(profileUrl.toString());
  const profile = await profileRes.json();
  if (!profile?.email) {
    return NextResponse.json({ error: 'Facebook email not available' }, { status: 500 });
  }

  const user = await findOrCreateUserByEmail(profile.email, profile.name);
  const { token } = createAuthResponse(user);
  const response = NextResponse.redirect(`${getAppUrl()}/problems`);
  response.cookies.set('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
