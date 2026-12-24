import type { SpotifyEntityType, SpotifyReference } from './types';

const SPOTIFY_ENTITY_TYPES: ReadonlySet<string> = new Set([
  'artist',
  'album',
  'track',
  'playlist',
]);

const SPOTIFY_ID_PATTERN = /^[A-Za-z0-9]{22}$/;

/**
 * Parse a Spotify URL or URI without making a network request.
 * Accepts open.spotify.com links (including /embed and /intl-xx paths) and
 * spotify:type:id URIs. Only the four supported catalog types are returned.
 */
export function parseSpotifyReference(raw: string): SpotifyReference | null {
  const value = (raw || '').trim();
  if (!value) return null;

  const uriMatch = value.match(/^spotify:(artist|album|track|playlist):([A-Za-z0-9]{22})$/i);
  if (uriMatch) {
    const type = uriMatch[1].toLowerCase() as SpotifyEntityType;
    return SPOTIFY_ENTITY_TYPES.has(type) ? { type, id: uriMatch[2] } : null;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  if (host !== 'open.spotify.com' && host !== 'play.spotify.com') return null;

  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'embed') parts.shift();
  if (parts[0]?.startsWith('intl-')) parts.shift();

  const [type, id] = parts;
  if (!type || !id || !SPOTIFY_ENTITY_TYPES.has(type) || !SPOTIFY_ID_PATTERN.test(id)) {
    return null;
  }
  return { type: type as SpotifyEntityType, id };
}

export function isSpotifyReference(raw: string): boolean {
  return parseSpotifyReference(raw) !== null;
}
