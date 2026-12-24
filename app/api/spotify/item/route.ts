import type { NextRequest } from 'next/server';
import { getSpotifyItem, SpotifyError } from '@/lib/spotify';
import { spotifyErrorResponse, spotifyJsonResponse } from '@/lib/spotify/routeHelpers';
import type { SpotifyEntityType } from '@/lib/spotify/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_TYPES: ReadonlyArray<string> = ['artist', 'album', 'track', 'playlist'];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const type = (searchParams.get('type') || '').trim().toLowerCase();
  const id = (searchParams.get('id') || '').trim();

  if (!ALLOWED_TYPES.includes(type)) {
    return spotifyErrorResponse(
      new SpotifyError(
        'spotify_invalid_type',
        'Type must be artist, album, track, or playlist.',
        400
      )
    );
  }

  try {
    const item = await getSpotifyItem(type as SpotifyEntityType, id);
    return spotifyJsonResponse({ item, fetchedAt: new Date().toISOString() });
  } catch (error) {
    return spotifyErrorResponse(error);
  }
}
