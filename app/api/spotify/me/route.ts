import type { NextRequest } from 'next/server';
import {
  clearSpotifySessionCookies,
  getSpotifyProfile,
  resolveSpotifyUserAccessToken,
  setSpotifySessionCookies,
  SpotifyError,
} from '@/lib/spotify';
import { spotifyErrorResponse, spotifyJsonResponse } from '@/lib/spotify/routeHelpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const session = await resolveSpotifyUserAccessToken(request);

  if (!session.accessToken) {
    const response = spotifyErrorResponse(
      new SpotifyError('spotify_not_linked', 'No Spotify account is linked.', 401)
    );
    if (session.expired) clearSpotifySessionCookies(response);
    return response;
  }

  try {
    const profile = await getSpotifyProfile(session.accessToken);
    const response = spotifyJsonResponse({
      profile,
      fetchedAt: new Date().toISOString(),
    });
    if (session.refreshed) setSpotifySessionCookies(response, session.refreshed);
    return response;
  } catch (error) {
    const response = spotifyErrorResponse(error);
    if (error instanceof SpotifyError && error.status === 401) {
      clearSpotifySessionCookies(response);
    }
    return response;
  }
}
