import { createHash, randomBytes } from 'node:crypto';
import { readSpotifyConfig, type SpotifyServerConfig } from './config';
import { SpotifyError } from './errors';

/**
 * Server-only Spotify authorization.
 * The client secret is only ever used in the Authorization header of the
 * token request made from the server. It is never returned to a caller.
 */

const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_TIMEOUT_MS = 8000;

export const SPOTIFY_USER_SCOPES = ['user-read-private', 'user-read-email'] as const;

export interface SpotifyTokenSet {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  tokenType: string;
  scope?: string;
}

interface RawTokenResponse {
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
}

interface ClientTokenCacheEntry {
  accessToken: string;
  expiresAt: number;
}

const globalForSpotify = globalThis as unknown as {
  __nathleeSpotifyClientToken?: ClientTokenCacheEntry;
  __nathleeSpotifyClientTokenPromise?: Promise<ClientTokenCacheEntry>;
};

export function requireSpotifyConfig(): SpotifyServerConfig {
  const config = readSpotifyConfig();
  if (!config) {
    throw new SpotifyError(
      'spotify_not_configured',
      'Spotify server credentials are not configured.',
      503
    );
  }
  return config;
}

function basicAuthorization(config: SpotifyServerConfig): string {
  return `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`, 'utf8').toString(
    'base64'
  )}`;
}

async function requestSpotifyToken(
  config: SpotifyServerConfig,
  body: URLSearchParams
): Promise<SpotifyTokenSet> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TOKEN_TIMEOUT_MS);
  try {
    const response = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers: {
        Authorization: basicAuthorization(config),
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new SpotifyError(
        'spotify_auth_failed',
        'Spotify authorization failed. Check the server credentials and redirect URI.',
        502
      );
    }

    let json: RawTokenResponse;
    try {
      json = (await response.json()) as RawTokenResponse;
    } catch {
      throw new SpotifyError(
        'spotify_auth_invalid_response',
        'Spotify returned an unreadable authorization response.',
        502
      );
    }

    const accessToken = typeof json.access_token === 'string' ? json.access_token : '';
    if (!accessToken) {
      throw new SpotifyError(
        'spotify_auth_invalid_response',
        'Spotify did not return an access token.',
        502
      );
    }

    const expiresIn =
      typeof json.expires_in === 'number' && Number.isFinite(json.expires_in) && json.expires_in > 0
        ? json.expires_in
        : 3600;

    return {
      accessToken,
      expiresIn,
      tokenType: typeof json.token_type === 'string' ? json.token_type : 'Bearer',
      scope: typeof json.scope === 'string' ? json.scope : undefined,
      refreshToken:
        typeof json.refresh_token === 'string' && json.refresh_token
          ? json.refresh_token
          : undefined,
    };
  } catch (error) {
    if (error instanceof SpotifyError) throw error;
    throw new SpotifyError(
      'spotify_auth_unreachable',
      'Could not reach Spotify authorization. Please try again.',
      502
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Client Credentials token for public catalog data. Cached in memory (and
 * across dev hot reloads) so the same token is not requested repeatedly.
 */
export async function getSpotifyClientToken(forceRefresh = false): Promise<string> {
  const config = requireSpotifyConfig();
  const cached = globalForSpotify.__nathleeSpotifyClientToken;

  if (!forceRefresh && cached && cached.expiresAt - 60_000 > Date.now()) {
    return cached.accessToken;
  }
  if (globalForSpotify.__nathleeSpotifyClientTokenPromise) {
    return (await globalForSpotify.__nathleeSpotifyClientTokenPromise).accessToken;
  }

  const promise = requestSpotifyToken(
    config,
    new URLSearchParams({ grant_type: 'client_credentials' })
  )
    .then((tokens) => {
      const entry: ClientTokenCacheEntry = {
        accessToken: tokens.accessToken,
        expiresAt: Date.now() + tokens.expiresIn * 1000,
      };
      globalForSpotify.__nathleeSpotifyClientToken = entry;
      return entry;
    })
    .finally(() => {
      globalForSpotify.__nathleeSpotifyClientTokenPromise = undefined;
    });

  globalForSpotify.__nathleeSpotifyClientTokenPromise = promise;
  return (await promise).accessToken;
}

function base64Url(value: Buffer): string {
  return value.toString('base64url');
}

export interface SpotifyAuthRequest {
  state: string;
  verifier: string;
  challenge: string;
}

/** State + PKCE pair for the Authorization Code flow. */
export function createSpotifyAuthRequest(): SpotifyAuthRequest {
  const state = base64Url(randomBytes(24));
  const verifier = base64Url(randomBytes(64));
  const challenge = base64Url(createHash('sha256').update(verifier).digest());
  return { state, verifier, challenge };
}

export function buildSpotifyAuthorizeUrl(
  config: SpotifyServerConfig,
  request: SpotifyAuthRequest
): string {
  if (!config.redirectUri) {
    throw new SpotifyError(
      'spotify_redirect_missing',
      'SPOTIFY_REDIRECT_URI is not configured for the Spotify account link.',
      503
    );
  }

  const url = new URL(SPOTIFY_AUTHORIZE_URL);
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('state', request.state);
  url.searchParams.set('scope', SPOTIFY_USER_SCOPES.join(' '));
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('code_challenge', request.challenge);
  return url.toString();
}

export async function exchangeSpotifyAuthorizationCode(
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<SpotifyTokenSet> {
  const config = requireSpotifyConfig();
  return requestSpotifyToken(
    config,
    new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
      client_id: config.clientId,
    })
  );
}

export async function refreshSpotifyUserToken(refreshToken: string): Promise<SpotifyTokenSet> {
  const config = requireSpotifyConfig();
  return requestSpotifyToken(
    config,
    new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    })
  );
}
