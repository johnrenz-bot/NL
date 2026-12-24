import type { NextRequest } from 'next/server';
import { normalizeSpotifyTypes, searchSpotify } from '@/lib/spotify';
import { spotifyErrorResponse, spotifyJsonResponse } from '@/lib/spotify/routeHelpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const q = (searchParams.get('q') || '').slice(0, 120);
  const typeParam = searchParams.get('type');
  const types = normalizeSpotifyTypes(typeParam ? typeParam.split(',') : undefined);
  const limitRaw = Number(searchParams.get('limit') || '8');
  const limit = Number.isFinite(limitRaw) ? limitRaw : 8;

  try {
    const results = await searchSpotify(q, types, limit);
    return spotifyJsonResponse({ results, fetchedAt: new Date().toISOString() });
  } catch (error) {
    return spotifyErrorResponse(error);
  }
}
