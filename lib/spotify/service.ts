import { getSpotifyClientToken } from './auth';
import { SpotifyError } from './errors';
import { parseSpotifyReference } from './reference';
import type {
  SpotifyAlbum,
  SpotifyArtist,
  SpotifyCatalogItem,
  SpotifyEntityType,
  SpotifyPlaylist,
  SpotifyProfile,
  SpotifySearchResults,
  SpotifyTrack,
} from './types';

/**
 * Server-only Spotify Web API service.
 * Only the official https://api.spotify.com/v1 endpoints are used.
 */

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const API_TIMEOUT_MS = 8000;

const ALL_ENTITY_TYPES: ReadonlyArray<SpotifyEntityType> = [
  'artist',
  'album',
  'track',
  'playlist',
];

interface RawImage {
  url?: string;
  width?: number;
  height?: number;
}

interface RawExternalUrls {
  spotify?: string;
}

interface RawArtistRef {
  id?: string;
  name?: string;
}

interface RawArtist {
  id?: string;
  name?: string;
  uri?: string;
  images?: RawImage[];
  genres?: string[];
  followers?: { total?: number };
  popularity?: number;
  external_urls?: RawExternalUrls;
}

interface RawAlbum {
  id?: string;
  name?: string;
  uri?: string;
  images?: RawImage[];
  artists?: RawArtistRef[];
  release_date?: string;
  total_tracks?: number;
  album_type?: string;
  external_urls?: RawExternalUrls;
}

interface RawTrack {
  id?: string;
  name?: string;
  uri?: string;
  artists?: RawArtistRef[];
  album?: { name?: string; images?: RawImage[] };
  duration_ms?: number;
  explicit?: boolean;
  popularity?: number;
  external_urls?: RawExternalUrls;
}

interface RawPlaylist {
  id?: string;
  name?: string;
  uri?: string;
  images?: RawImage[];
  owner?: { display_name?: string };
  description?: string | null;
  tracks?: { total?: number };
  public?: boolean | null;
  collaborative?: boolean;
  external_urls?: RawExternalUrls;
}

interface RawSearch {
  artists?: { items?: RawArtist[] };
  albums?: { items?: RawAlbum[] };
  tracks?: { items?: RawTrack[] };
  playlists?: { items?: RawPlaylist[] };
}

interface RawProfile {
  id?: string;
  display_name?: string;
  images?: RawImage[];
  product?: string;
}

function cleanText(value: unknown, max = 160): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, max) : undefined;
}

function cleanDescription(value: unknown, max = 240): string | undefined {
  if (typeof value !== 'string') return undefined;
  return cleanText(value.replace(/<[^>]*>/g, ' '), max);
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

function sanitizeImageUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return undefined;
    const host = url.hostname.toLowerCase();
    const allowed =
      host.endsWith('.scdn.co') ||
      host === 'scdn.co' ||
      host.endsWith('.spotifycdn.com') ||
      host.endsWith('.spotify.com');
    return allowed ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function pickImage(images: RawImage[] | undefined): string | undefined {
  if (!Array.isArray(images)) return undefined;
  const sorted = [...images].sort((a, b) => (b?.width || 0) - (a?.width || 0));
  for (const image of sorted) {
    const url = sanitizeImageUrl(image?.url);
    if (url) return url;
  }
  return undefined;
}

function spotifyWebUrl(
  rawUrl: unknown,
  type: SpotifyEntityType,
  id: string
): string {
  const fallback = `https://open.spotify.com/${type}/${id}`;
  if (typeof rawUrl !== 'string') return fallback;
  try {
    const url = new URL(rawUrl);
    if (
      url.protocol === 'https:' &&
      (url.hostname === 'open.spotify.com' || url.hostname.endsWith('.spotify.com'))
    ) {
      return url.toString();
    }
  } catch {
    // Use the deterministic official URL.
  }
  return fallback;
}

function spotifyUri(type: SpotifyEntityType, id: string, rawUri: unknown): string {
  if (typeof rawUri === 'string' && /^spotify:[a-z]+:[A-Za-z0-9]+$/.test(rawUri)) {
    return rawUri;
  }
  return `spotify:${type}:${id}`;
}

function artistNames(artists: RawArtistRef[] | undefined): string[] {
  if (!Array.isArray(artists)) return [];
  return artists
    .map((artist) => cleanText(artist?.name, 80))
    .filter((name): name is string => Boolean(name));
}

function normalizeArtist(raw: RawArtist): SpotifyArtist | null {
  const id = cleanText(raw?.id, 40);
  if (!id) return null;
  return {
    id,
    type: 'artist',
    name: cleanText(raw.name, 120) || 'Unknown artist',
    uri: spotifyUri('artist', id, raw.uri),
    spotifyUrl: spotifyWebUrl(raw.external_urls?.spotify, 'artist', id),
    imageUrl: pickImage(raw.images),
    genres: Array.isArray(raw.genres)
      ? raw.genres.map((genre) => cleanText(genre, 40)).filter((g): g is string => Boolean(g)).slice(0, 8)
      : [],
    followers: numberOrNull(raw.followers?.total),
    popularity: numberOrNull(raw.popularity),
  };
}

function normalizeAlbum(raw: RawAlbum): SpotifyAlbum | null {
  const id = cleanText(raw?.id, 40);
  if (!id) return null;
  return {
    id,
    type: 'album',
    name: cleanText(raw.name, 160) || 'Untitled album',
    uri: spotifyUri('album', id, raw.uri),
    spotifyUrl: spotifyWebUrl(raw.external_urls?.spotify, 'album', id),
    imageUrl: pickImage(raw.images),
    artists: artistNames(raw.artists),
    releaseDate: cleanText(raw.release_date, 20),
    totalTracks: numberOrNull(raw.total_tracks) ?? 0,
    albumType: cleanText(raw.album_type, 30),
  };
}

function normalizeTrack(raw: RawTrack): SpotifyTrack | null {
  const id = cleanText(raw?.id, 40);
  if (!id) return null;
  return {
    id,
    type: 'track',
    name: cleanText(raw.name, 160) || 'Untitled track',
    uri: spotifyUri('track', id, raw.uri),
    spotifyUrl: spotifyWebUrl(raw.external_urls?.spotify, 'track', id),
    imageUrl: pickImage(raw.album?.images),
    artists: artistNames(raw.artists),
    albumName: cleanText(raw.album?.name, 160),
    durationMs: numberOrNull(raw.duration_ms),
    explicit: raw.explicit === true,
    popularity: numberOrNull(raw.popularity),
  };
}

function normalizePlaylist(raw: RawPlaylist): SpotifyPlaylist | null {
  const id = cleanText(raw?.id, 40);
  if (!id) return null;
  return {
    id,
    type: 'playlist',
    name: cleanText(raw.name, 160) || 'Untitled playlist',
    uri: spotifyUri('playlist', id, raw.uri),
    spotifyUrl: spotifyWebUrl(raw.external_urls?.spotify, 'playlist', id),
    imageUrl: pickImage(raw.images),
    ownerName: cleanText(raw.owner?.display_name, 80),
    description: cleanDescription(raw.description),
    totalTracks: numberOrNull(raw.tracks?.total) ?? 0,
    isPublic: typeof raw.public === 'boolean' ? raw.public : null,
    collaborative: raw.collaborative === true,
  };
}

async function spotifyApiGet<T>(
  path: string,
  params?: Record<string, string | number | undefined>,
  accessToken?: string
): Promise<T> {
  const token = accessToken || (await getSpotifyClientToken());
  const url = new URL(`${SPOTIFY_API_BASE}/${path.replace(/^\/+/, '')}`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: controller.signal,
    });

    if (response.status === 401) {
      throw new SpotifyError(
        'spotify_unauthorized',
        'Spotify authorization expired. Reconnect and try again.',
        401
      );
    }
    if (response.status === 403) {
      throw new SpotifyError(
        'spotify_forbidden',
        'Spotify denied access to this resource. Check the app access settings in the Spotify Developer Dashboard.',
        403
      );
    }
    if (response.status === 404) {
      throw new SpotifyError(
        'spotify_not_found',
        'That Spotify item is not available.',
        404
      );
    }
    if (response.status === 429) {
      const retryAfter = Number(response.headers.get('retry-after'));
      throw new SpotifyError(
        'spotify_rate_limited',
        'Spotify rate limit reached. Try again shortly.',
        429,
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined
      );
    }
    if (!response.ok) {
      throw new SpotifyError(
        'spotify_api_error',
        `Spotify returned HTTP ${response.status}.`,
        502
      );
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof SpotifyError) throw error;
    throw new SpotifyError(
      'spotify_unreachable',
      'Could not reach Spotify. Please try again.',
      502
    );
  } finally {
    clearTimeout(timer);
  }
}

export function normalizeSpotifyTypes(
  types: ReadonlyArray<string> | undefined
): SpotifyEntityType[] {
  if (!types || !types.length) return [...ALL_ENTITY_TYPES];
  const selected = types.filter((type): type is SpotifyEntityType =>
    ALL_ENTITY_TYPES.includes(type as SpotifyEntityType)
  );
  return selected.length ? Array.from(new Set(selected)) : [...ALL_ENTITY_TYPES];
}

interface CatalogProbeCache {
  ready: boolean;
  message: string;
  expiresAt: number;
}

const globalForSpotifyProbe = globalThis as unknown as {
  __nathleeSpotifyCatalogProbe?: CatalogProbeCache;
};

/**
 * Verify real Web API access, not just token issuance. A token can be valid
 * while the Spotify app itself is still restricted (HTTP 403), so the status
 * route reports "ready" only after this lightweight call succeeds.
 */
export async function probeSpotifyCatalog(
  force = false
): Promise<{ ready: boolean; message: string }> {
  const cached = globalForSpotifyProbe.__nathleeSpotifyCatalogProbe;
  if (!force && cached && cached.expiresAt > Date.now()) {
    return { ready: cached.ready, message: cached.message };
  }

  try {
    await spotifyApiGet<RawSearch>('search', {
      q: 'NathLee',
      type: 'artist',
      limit: 1,
    });
    const result = {
      ready: true,
      message: 'Spotify catalog access verified.',
    };
    globalForSpotifyProbe.__nathleeSpotifyCatalogProbe = {
      ...result,
      expiresAt: Date.now() + 5 * 60 * 1000,
    };
    return result;
  } catch (error) {
    const result = {
      ready: false,
      message:
        error instanceof SpotifyError
          ? error.message
          : 'Spotify catalog access could not be verified.',
    };
    globalForSpotifyProbe.__nathleeSpotifyCatalogProbe = {
      ...result,
      expiresAt: Date.now() + 60 * 1000,
    };
    return result;
  }
}

export async function searchSpotify(
  query: string,
  types: ReadonlyArray<SpotifyEntityType> = ALL_ENTITY_TYPES,
  limit = 8
): Promise<SpotifySearchResults> {
  const q = cleanText(query, 120);
  if (!q) {
    throw new SpotifyError('spotify_invalid_query', 'Enter a search term.', 400);
  }

  const selected = normalizeSpotifyTypes(types);
  const safeLimit = Math.min(20, Math.max(1, Math.floor(limit) || 8));
  const data = await spotifyApiGet<RawSearch>('search', {
    q,
    type: selected.join(','),
    limit: safeLimit,
  });

  return {
    query: q,
    artists: (data.artists?.items || [])
      .map(normalizeArtist)
      .filter((item): item is SpotifyArtist => Boolean(item)),
    albums: (data.albums?.items || [])
      .map(normalizeAlbum)
      .filter((item): item is SpotifyAlbum => Boolean(item)),
    tracks: (data.tracks?.items || [])
      .map(normalizeTrack)
      .filter((item): item is SpotifyTrack => Boolean(item)),
    playlists: (data.playlists?.items || [])
      .map(normalizePlaylist)
      .filter((item): item is SpotifyPlaylist => Boolean(item)),
  };
}

export function isValidSpotifyId(id: string): boolean {
  return /^[A-Za-z0-9]{22}$/.test(id);
}

export async function getSpotifyItem(
  type: SpotifyEntityType,
  id: string
): Promise<SpotifyCatalogItem> {
  if (!isValidSpotifyId(id)) {
    throw new SpotifyError(
      'spotify_invalid_id',
      'The Spotify item id is not valid.',
      400
    );
  }

  if (type === 'artist') {
    const item = normalizeArtist(await spotifyApiGet<RawArtist>(`artists/${id}`));
    if (!item) throw new SpotifyError('spotify_invalid_payload', 'Spotify returned an incomplete artist.', 502);
    return item;
  }
  if (type === 'album') {
    const item = normalizeAlbum(await spotifyApiGet<RawAlbum>(`albums/${id}`));
    if (!item) throw new SpotifyError('spotify_invalid_payload', 'Spotify returned an incomplete album.', 502);
    return item;
  }
  if (type === 'track') {
    const item = normalizeTrack(await spotifyApiGet<RawTrack>(`tracks/${id}`));
    if (!item) throw new SpotifyError('spotify_invalid_payload', 'Spotify returned an incomplete track.', 502);
    return item;
  }
  if (type === 'playlist') {
    const item = normalizePlaylist(await spotifyApiGet<RawPlaylist>(`playlists/${id}`));
    if (!item) throw new SpotifyError('spotify_invalid_payload', 'Spotify returned an incomplete playlist.', 502);
    return item;
  }

  throw new SpotifyError('spotify_invalid_type', 'Unsupported Spotify item type.', 400);
}

export async function resolveSpotifyItem(rawUrl: string): Promise<SpotifyCatalogItem> {
  const reference = parseSpotifyReference(rawUrl);
  if (!reference) {
    throw new SpotifyError(
      'spotify_invalid_url',
      'Paste a Spotify artist, album, track, or playlist link.',
      400
    );
  }
  return getSpotifyItem(reference.type, reference.id);
}

export async function getSpotifyProfile(accessToken: string): Promise<SpotifyProfile> {
  const raw = await spotifyApiGet<RawProfile>('me', undefined, accessToken);
  const id = cleanText(raw.id, 64);
  if (!id) {
    throw new SpotifyError('spotify_invalid_payload', 'Spotify returned an incomplete profile.', 502);
  }
  return {
    id,
    displayName: cleanText(raw.display_name, 80),
    imageUrl: pickImage(raw.images),
    product: cleanText(raw.product, 30),
  };
}
