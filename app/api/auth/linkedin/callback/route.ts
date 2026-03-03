import { NextResponse } from 'next/server';
import { getOauthStateCookie, getAppUrl } from '@/lib/oauth';
import { findOrCreateUserByEmail, createAuthResponse } from '@/lib/user-provision';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookieState = getOauthStateCookie(request, 'linkedin');
  if (!code || !state || !cookieState || state !== cookieState) {
    return NextResponse.json({ error: 'Invalid OAuth state' }, { status: 400 });
  }

  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  const redirectUri = `${getAppUrl()}/api/auth/linkedin/callback`;
  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: 'LinkedIn OAuth not configured' }, { status: 500 });
  }

  const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;
  if (!accessToken) {
    return NextResponse.json({ error: 'Failed to obtain access token' }, { status: 500 });
  }

  const profileRes = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const profile = await profileRes.json();
  if (!profile?.email) {
    return NextResponse.json({ error: 'LinkedIn email not available' }, { status: 500 });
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
