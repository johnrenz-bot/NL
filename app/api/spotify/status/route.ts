import type { NextRequest } from 'next/server';
import {
  getSpotifyClientToken,
  hasSpotifySession,
  probeSpotifyCatalog,
  readSpotifyConfig,
  spotifyMissingEnv,
  SpotifyError,
} from '@/lib/spotify';
import { spotifyJsonResponse } from '@/lib/spotify/routeHelpers';
import type { SpotifyStatus } from '@/lib/spotify/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get('refresh') === '1';
  const config = readSpotifyConfig();
  let catalogReady = false;
  let catalogMessage = 'Spotify server credentials are not configured.';

  if (config) {
    try {
      await getSpotifyClientToken(forceRefresh);
      const probe = await probeSpotifyCatalog(forceRefresh);
      catalogReady = probe.ready;
      catalogMessage = probe.message;
    } catch (error) {
      catalogMessage =
        error instanceof SpotifyError
          ? error.message
          : 'Spotify catalog authorization failed.';
    }
  }

  const status: SpotifyStatus = {
    configured: Boolean(config),
    missingEnv: spotifyMissingEnv(),
    redirectUriConfigured: Boolean(config?.redirectUri),
    catalogReady,
    catalogMessage,
    userLinked: hasSpotifySession(request),
    checkedAt: new Date().toISOString(),
  };

  return spotifyJsonResponse(status);
}
