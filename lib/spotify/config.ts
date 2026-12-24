/**
 * Server-only Spotify configuration.
 * Reads process.env on the server; never import this from a client component.
 */

export const SPOTIFY_ENV_KEYS = [
  'SPOTIFY_CLIENT_ID',
  'SPOTIFY_CLIENT_SECRET',
  'SPOTIFY_REDIRECT_URI',
] as const;

export interface SpotifyServerConfig {
  clientId: string;
  clientSecret: string;
  redirectUri?: string;
}

export function readSpotifyConfig(): SpotifyServerConfig | null {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI?.trim();
  return {
    clientId,
    clientSecret,
    redirectUri: redirectUri || undefined,
  };
}

/** Only environment variable NAMES are returned - never their values. */
export function spotifyMissingEnv(): string[] {
  return SPOTIFY_ENV_KEYS.filter((key) => !process.env[key]?.trim());
}

export function isSpotifyConfigured(): boolean {
  return readSpotifyConfig() !== null;
}
