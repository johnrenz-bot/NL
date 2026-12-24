import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import {
  buildSpotifyAuthorizeUrl,
  createSpotifyAuthRequest,
  readSpotifyConfig,
} from '@/lib/spotify';
import {
  safeSpotifyReturnTo,
  setSpotifyTransientCookies,
  spotifyReturnPath,
} from '@/lib/spotify/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const returnTo = safeSpotifyReturnTo(request.nextUrl.searchParams.get('returnTo'));
  const config = readSpotifyConfig();

  if (!config || !config.redirectUri) {
    return NextResponse.redirect(
      new URL(spotifyReturnPath(returnTo, 'missing_config'), request.url)
    );
  }

  const authRequest = createSpotifyAuthRequest();
  let authorizeUrl: string;
  try {
    authorizeUrl = buildSpotifyAuthorizeUrl(config, authRequest);
  } catch {
    return NextResponse.redirect(
      new URL(spotifyReturnPath(returnTo, 'missing_config'), request.url)
    );
  }

  const response = NextResponse.redirect(authorizeUrl);
  setSpotifyTransientCookies(response, {
    state: authRequest.state,
    verifier: authRequest.verifier,
    returnTo,
  });
  return response;
}
