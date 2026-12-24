import { NextResponse } from 'next/server';
import {
  clearSpotifySessionCookies,
  clearSpotifyTransientCookies,
} from '@/lib/spotify/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  const response = NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  clearSpotifySessionCookies(response);
  clearSpotifyTransientCookies(response);
  return response;
}
