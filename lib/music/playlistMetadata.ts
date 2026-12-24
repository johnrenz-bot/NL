import { getSpotifyItem, SpotifyError, type SpotifyPlaylist } from '@/lib/spotify';
import { NATHLEE_SPOTIFY_PLAYLIST } from '@/lib/spotifyPlaylist';
import type { LoungePlaylistMetadata, LoungePlaylistTrack } from './verifiedMusic';

/**
 * Server-only playlist metadata.
 *
 * Tries the Spotify Web API first (when the app has access), then falls back
 * to Spotify's official public embed payload. The embed also supplies the
 * track list that the Web API item endpoint does not return.
 */

const EMBED_REVALIDATE_SECONDS = 600;
const CACHE_TTL_MS = 10 * 60 * 1000;
const API_BLOCK_MS = 15 * 60 * 1000;
/**
 * A cold /music request should never wait on Spotify for long. If both the
 * Web API and the embed are slower than this, the page renders with safe
 * fallback metadata while the request finishes warming the cache.
 */
const COLD_LOAD_DEADLINE_MS = 2200;

const globalForMusicMetadata = globalThis as unknown as {
  __nathleeMusicPlaylistCache?: { expiresAt: number; value: LoungePlaylistMetadata };
  __nathleeMusicPlaylistInflight?: Promise<LoungePlaylistMetadata> | null;
  __nathleeMusicApiBlockedUntil?: number;
};

export function isMusicApiBlocked(): boolean {
  return (globalForMusicMetadata.__nathleeMusicApiBlockedUntil ?? 0) > Date.now();
}

export function noteMusicApiBlocked(): void {
  globalForMusicMetadata.__nathleeMusicApiBlockedUntil = Date.now() + API_BLOCK_MS;
}

interface EmbedEntity {
  title?: unknown;
  subtitle?: unknown;
  coverArt?: { sources?: Array<{ url?: unknown }> };
  trackList?: Array<{ title?: unknown; subtitle?: unknown; uri?: unknown }>;
}

interface EmbedPayload {
  props?: {
    pageProps?: {
      state?: {
        data?: {
          entity?: EmbedEntity;
        };
      };
    };
  };
}

function cleanEmbedText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value
    .replace(/[\u00a0\u200b-\u200d\ufeff]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text || undefined;
}

function spotifyCdnImage(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return undefined;
    const host = url.hostname.toLowerCase();
    return host.endsWith('.scdn.co') ||
      host.endsWith('.spotifycdn.com') ||
      host.endsWith('.spotify.com')
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

function tracksFromEmbed(entity: EmbedEntity): LoungePlaylistTrack[] {
  if (!Array.isArray(entity.trackList)) return [];
  const seen = new Set<string>();
  const tracks: LoungePlaylistTrack[] = [];

  for (const item of entity.trackList) {
    const uri = typeof item.uri === 'string' ? item.uri : '';
    const match = uri.match(/^spotify:track:([A-Za-z0-9]{22})$/);
    if (!match) continue;
    const id = match[1];
    if (seen.has(id)) continue;
    const title = cleanEmbedText(item.title);
    if (!title) continue;
    seen.add(id);
    tracks.push({
      id,
      title,
      artist: cleanEmbedText(item.subtitle) || '',
      spotifyUrl: `https://open.spotify.com/track/${id}`,
      embedUrl: `https://open.spotify.com/embed/track/${id}?utm_source=generator`,
    });
  }

  return tracks;
}

async function fetchPlaylistEmbed(): Promise<{
  title?: string;
  ownerName?: string;
  coverArtUrl?: string;
  tracks: LoungePlaylistTrack[];
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(
      `https://open.spotify.com/embed/playlist/${NATHLEE_SPOTIFY_PLAYLIST.id}`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
          Accept: 'text/html',
        },
        signal: controller.signal,
        next: { revalidate: EMBED_REVALIDATE_SECONDS },
      }
    );
    if (!response.ok) return { tracks: [] };

    const html = await response.text();
    const match = html.match(
      /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/
    );
    if (!match) return { tracks: [] };

    const payload = JSON.parse(match[1]) as EmbedPayload;
    const entity = payload.props?.pageProps?.state?.data?.entity;
    if (!entity) return { tracks: [] };

    return {
      title: cleanEmbedText(entity.title),
      ownerName: cleanEmbedText(entity.subtitle),
      coverArtUrl: spotifyCdnImage(entity.coverArt?.sources?.[0]?.url),
      tracks: tracksFromEmbed(entity),
    };
  } catch {
    return { tracks: [] };
  } finally {
    clearTimeout(timer);
  }
}

async function tryPlaylistApi(): Promise<{
  playlist: SpotifyPlaylist | null;
  attempted: boolean;
  message?: string;
}> {
  if (isMusicApiBlocked()) {
    return {
      playlist: null,
      attempted: false,
      message: 'Spotify Web API access is temporarily unavailable (cached).',
    };
  }

  try {
    const item = await getSpotifyItem('playlist', NATHLEE_SPOTIFY_PLAYLIST.id);
    if (item.type === 'playlist') return { playlist: item, attempted: true };
    return {
      playlist: null,
      attempted: true,
      message: 'Spotify returned an unexpected item type.',
    };
  } catch (error) {
    if (error instanceof SpotifyError && [401, 403, 429].includes(error.status)) {
      noteMusicApiBlocked();
    }
    return {
      playlist: null,
      attempted: true,
      message:
        error instanceof SpotifyError
          ? error.message
          : 'Spotify Web API metadata is unavailable.',
    };
  }
}

function buildFallbackMetadata(): LoungePlaylistMetadata {
  return {
    id: NATHLEE_SPOTIFY_PLAYLIST.id,
    title: 'Nathlee Playlist',
    trackCount: 0,
    tracks: [],
    source: 'fallback',
    sourceLabel: 'Official Spotify embed link',
    apiAttempted: false,
    apiMessage: 'Spotify metadata is still loading; using the fallback card.',
    fetchedAt: new Date().toISOString(),
  };
}

async function loadPlaylistMetadata(): Promise<LoungePlaylistMetadata> {
  const [api, embed] = await Promise.all([tryPlaylistApi(), fetchPlaylistEmbed()]);
  const playlist = api.playlist;

  const source: LoungePlaylistMetadata['source'] = playlist
    ? 'spotify_web_api'
    : embed.tracks.length > 0
      ? 'spotify_embed'
      : 'fallback';

  const value: LoungePlaylistMetadata = {
    id: NATHLEE_SPOTIFY_PLAYLIST.id,
    title: playlist?.name?.trim() || embed.title || 'Nathlee Playlist',
    ownerName: playlist?.ownerName || embed.ownerName,
    description: playlist?.description,
    coverArtUrl: playlist?.imageUrl || embed.coverArtUrl,
    trackCount: playlist?.totalTracks || embed.tracks.length,
    tracks: embed.tracks,
    source,
    sourceLabel:
      source === 'spotify_web_api'
        ? 'Spotify Web API + official embed'
        : source === 'spotify_embed'
          ? 'Official Spotify embed metadata'
          : 'Official Spotify embed link',
    apiAttempted: api.attempted,
    apiMessage: api.message,
    fetchedAt: new Date().toISOString(),
  };

  globalForMusicMetadata.__nathleeMusicPlaylistCache = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    value,
  };
  return value;
}

/** Starts (or joins) a single background/cold load shared by all callers. */
function startPlaylistLoad(): Promise<LoungePlaylistMetadata> {
  const existing = globalForMusicMetadata.__nathleeMusicPlaylistInflight;
  if (existing) return existing;

  const load = loadPlaylistMetadata()
    .catch(() => buildFallbackMetadata())
    .finally(() => {
      if (globalForMusicMetadata.__nathleeMusicPlaylistInflight === load) {
        globalForMusicMetadata.__nathleeMusicPlaylistInflight = null;
      }
    });
  globalForMusicMetadata.__nathleeMusicPlaylistInflight = load;
  return load;
}

async function withColdLoadDeadline(
  load: Promise<LoungePlaylistMetadata>
): Promise<LoungePlaylistMetadata> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      load,
      new Promise<LoungePlaylistMetadata>((resolve) => {
        timer = setTimeout(() => resolve(buildFallbackMetadata()), COLD_LOAD_DEADLINE_MS);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export async function getNathleePlaylistMetadata(
  force = false
): Promise<LoungePlaylistMetadata> {
  const cached = globalForMusicMetadata.__nathleeMusicPlaylistCache;
  if (!force && cached && cached.expiresAt > Date.now()) return cached.value;

  // Stale cache: serve it immediately and refresh in the background instead
  // of blocking the page render on Spotify.
  if (!force && cached) {
    void startPlaylistLoad();
    return cached.value;
  }

  // Cold cache: bound the wait so a slow Spotify response cannot stall
  // navigation to /music. The shared request keeps running and warms the cache.
  return withColdLoadDeadline(startPlaylistLoad());
}
