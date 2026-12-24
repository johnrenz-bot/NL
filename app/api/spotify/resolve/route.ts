import type { NextRequest } from 'next/server';
import { resolveSpotifyItem } from '@/lib/spotify';
import { spotifyErrorResponse, spotifyJsonResponse } from '@/lib/spotify/routeHelpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const url = (request.nextUrl.searchParams.get('url') || '').slice(0, 500);

  try {
    const item = await resolveSpotifyItem(url);
    return spotifyJsonResponse({ item, fetchedAt: new Date().toISOString() });
  } catch (error) {
    return spotifyErrorResponse(error);
  }
}
