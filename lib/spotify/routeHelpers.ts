import { NextResponse } from 'next/server';
import { normalizeSpotifyError } from './errors';

export function spotifyErrorResponse(error: unknown): NextResponse {
  const { status, payload } = normalizeSpotifyError(error);
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function spotifyJsonResponse<T>(payload: T, status = 200): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
