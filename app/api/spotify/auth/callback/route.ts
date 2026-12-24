import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { exchangeSpotifyAuthorizationCode, readSpotifyConfig } from '@/lib/spotify';
import {
  SPOTIFY_COOKIE_NAMES,
  clearSpotifyTransientCookies,
  safeSpotifyReturnTo,
  setSpotifySessionCookies,
  spotifyReturnPath,
} from '@/lib/spotify/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const returnTo = safeSpotifyReturnTo(
    request.cookies.get(SPOTIFY_COOKIE_NAMES.returnTo)?.value
  );

  const fail = (notice: string) => {
    const response = NextResponse.redirect(
      new URL(spotifyReturnPath(returnTo, notice), request.url)
    );
    clearSpotifyTransientCookies(response);
    return response;
  };

  const error = searchParams.get('error');
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const cookieState = request.cookies.get(SPOTIFY_COOKIE_NAMES.state)?.value;
  const verifier = request.cookies.get(SPOTIFY_COOKIE_NAMES.verifier)?.value;
  const config = readSpotifyConfig();

  if (error || !code) return fail('denied');
  if (!config?.redirectUri) return fail('missing_config');
  if (!state || !cookieState || state !== cookieState || !verifier) {
    return fail('state_mismatch');
  }

  try {
    const tokens = await exchangeSpotifyAuthorizationCode(
      code,
      verifier,
      config.redirectUri
    );
    const response = NextResponse.redirect(
      new URL(spotifyReturnPath(returnTo, 'connected'), request.url)
    );
    setSpotifySessionCookies(response, tokens);
    clearSpotifyTransientCookies(response);
    return response;
  } catch {
    return fail('error');
  }
}
