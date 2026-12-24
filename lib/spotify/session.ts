import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { refreshSpotifyUserToken, type SpotifyTokenSet } from './auth';

/**
 * Server-only Spotify session cookies.
 * Tokens are httpOnly, SameSite=Lax, Secure in production, and scoped to the
 * Spotify API routes. Client JavaScript never receives their values.
 */

export const SPOTIFY_COOKIE_NAMES = {
  accessToken: 'nl_sp_access',
  refreshToken: 'nl_sp_refresh',
  expiresAt: 'nl_sp_expires',
  state: 'nl_sp_state',
  verifier: 'nl_sp_verifier',
  returnTo: 'nl_sp_return',
} as const;

const COOKIE_PATH = '/api/spotify';
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: COOKIE_PATH,
    maxAge,
  };
}

export function setSpotifySessionCookies(
  response: NextResponse,
  tokens: SpotifyTokenSet
): void {
  const maxAge = Math.max(60, Math.floor(tokens.expiresIn));
  response.cookies.set(
    SPOTIFY_COOKIE_NAMES.accessToken,
    tokens.accessToken,
    cookieOptions(maxAge)
  );
  response.cookies.set(
    SPOTIFY_COOKIE_NAMES.expiresAt,
    String(Date.now() + tokens.expiresIn * 1000),
    cookieOptions(maxAge)
  );
  if (tokens.refreshToken) {
    response.cookies.set(
      SPOTIFY_COOKIE_NAMES.refreshToken,
      tokens.refreshToken,
      cookieOptions(REFRESH_MAX_AGE)
    );
  }
}

export function setSpotifyTransientCookies(
  response: NextResponse,
  values: { state: string; verifier: string; returnTo: string }
): void {
  response.cookies.set(SPOTIFY_COOKIE_NAMES.state, values.state, cookieOptions(600));
  response.cookies.set(SPOTIFY_COOKIE_NAMES.verifier, values.verifier, cookieOptions(600));
  response.cookies.set(SPOTIFY_COOKIE_NAMES.returnTo, values.returnTo, cookieOptions(600));
}

function expireCookie(response: NextResponse, name: string): void {
  response.cookies.set(name, '', cookieOptions(0));
}

export function clearSpotifyTransientCookies(response: NextResponse): void {
  expireCookie(response, SPOTIFY_COOKIE_NAMES.state);
  expireCookie(response, SPOTIFY_COOKIE_NAMES.verifier);
  expireCookie(response, SPOTIFY_COOKIE_NAMES.returnTo);
}

export function clearSpotifySessionCookies(response: NextResponse): void {
  expireCookie(response, SPOTIFY_COOKIE_NAMES.accessToken);
  expireCookie(response, SPOTIFY_COOKIE_NAMES.refreshToken);
  expireCookie(response, SPOTIFY_COOKIE_NAMES.expiresAt);
}

export function hasSpotifySession(request: NextRequest): boolean {
  return Boolean(
    request.cookies.get(SPOTIFY_COOKIE_NAMES.refreshToken)?.value ||
      request.cookies.get(SPOTIFY_COOKIE_NAMES.accessToken)?.value
  );
}

export interface ResolvedSpotifyUserToken {
  accessToken: string | null;
  /** Present when an expired access token was refreshed. */
  refreshed: SpotifyTokenSet | null;
  expired: boolean;
}

export async function resolveSpotifyUserAccessToken(
  request: NextRequest
): Promise<ResolvedSpotifyUserToken> {
  const accessToken = request.cookies.get(SPOTIFY_COOKIE_NAMES.accessToken)?.value;
  const expiresRaw = request.cookies.get(SPOTIFY_COOKIE_NAMES.expiresAt)?.value;
  const expiresAt = Number(expiresRaw);

  if (accessToken && Number.isFinite(expiresAt) && expiresAt > Date.now() + 10_000) {
    return { accessToken, refreshed: null, expired: false };
  }

  const refreshToken = request.cookies.get(SPOTIFY_COOKIE_NAMES.refreshToken)?.value;
  if (!refreshToken) {
    return { accessToken: null, refreshed: null, expired: Boolean(accessToken) };
  }

  try {
    const refreshed = await refreshSpotifyUserToken(refreshToken);
    return { accessToken: refreshed.accessToken, refreshed, expired: false };
  } catch {
    return { accessToken: null, refreshed: null, expired: true };
  }
}

/** Only same-site absolute paths are accepted - never an open redirect. */
export function safeSpotifyReturnTo(
  raw: string | null | undefined,
  fallback = '/music'
): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    /[\u0000-\u001f]/.test(value) ||
    value.length > 200
  ) {
    return fallback;
  }
  return value;
}

export function spotifyReturnPath(returnTo: string, notice: string): string {
  const url = new URL(returnTo, 'https://nathlee.local');
  url.searchParams.set('spotify', notice);
  return `${url.pathname}${url.search}${url.hash}`;
}
