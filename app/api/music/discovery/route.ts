import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { searchSpotify, SpotifyError, type SpotifyCatalogItem } from '@/lib/spotify';
import {
  getNathleePlaylistMetadata,
  isMusicApiBlocked,
  noteMusicApiBlocked,
} from '@/lib/music/playlistMetadata';
import {
  embedUrlFromSpotifyUrl,
  STATIC_DISCOVERY_ITEMS,
  type MusicDiscoveryItem,
  type MusicDiscoveryResponse,
} from '@/lib/music/verifiedMusic';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SEARCH_CACHE_TTL_MS = 60 * 1000;
const searchCache = new Map<string, { expiresAt: number; value: MusicDiscoveryResponse }>();

function apiItemToDiscovery(item: SpotifyCatalogItem): MusicDiscoveryItem {
  const artist =
    item.type === 'track'
      ? item.artists.join(', ')
      : item.type === 'album'
        ? item.artists.join(', ')
        : item.type === 'playlist'
          ? item.ownerName || 'Spotify playlist'
          : 'Spotify artist';

  const subtitle =
    item.type === 'album'
      ? [item.releaseDate, item.totalTracks > 0 ? `${item.totalTracks} tracks` : undefined]
          .filter(Boolean)
          .join(' · ')
      : item.type === 'playlist'
        ? `${item.totalTracks} tracks`
        : item.type === 'track'
          ? item.albumName
          : undefined;

  return {
    id: `api-${item.type}-${item.id}`,
    title: item.name,
    artist,
    subtitle: subtitle || undefined,
    artworkUrl: item.imageUrl,
    spotifyUrl: item.spotifyUrl,
    embedUrl: embedUrlFromSpotifyUrl(item.spotifyUrl),
    kind: item.type,
    badge: 'Spotify Web API',
  };
}

function matchesQuery(item: MusicDiscoveryItem, query: string): boolean {
  if (!query) return true;
  return [item.title, item.artist, item.subtitle, item.badge, item.collection]
    .filter((value): value is string => typeof value === 'string')
    .join(' ')
    .toLowerCase()
    .includes(query.toLowerCase());
}

function matchesCollection(item: MusicDiscoveryItem, collection: string): boolean {
  if (collection === 'all') return true;
  return item.collection === collection;
}

function matchesArtist(item: MusicDiscoveryItem, artist: string): boolean {
  if (artist === 'all') return true;
  return item.artist.toLowerCase().includes(artist.toLowerCase());
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = (searchParams.get('q') || '').trim().slice(0, 120);
  const collection = (searchParams.get('collection') || 'all').trim();
  const artist = (searchParams.get('artist') || 'all').trim().slice(0, 80);

  const cacheKey = `${query.toLowerCase()}|${collection}|${artist.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.value, { headers: { 'Cache-Control': 'no-store' } });
  }

  const playlist = await getNathleePlaylistMetadata();
  const localItems: MusicDiscoveryItem[] = [
    ...STATIC_DISCOVERY_ITEMS,
    ...playlist.tracks.map((track) => ({
      id: `playlist-${track.id}`,
      title: track.title,
      artist: track.artist,
      subtitle: 'Official Nathlee Spotify playlist',
      spotifyUrl: track.spotifyUrl,
      embedUrl: track.embedUrl,
      kind: 'track' as const,
      badge: 'Nathlee Playlist',
      collection: 'nathlee-playlist',
    })),
  ];

  let apiSucceeded = false;
  let apiItems: MusicDiscoveryItem[] = [];
  let apiMessage: string | undefined;

  // Only attempt the Web API for a real free-text search, and only while the
  // shared circuit breaker is closed. A 403 is cached for 15 minutes so the
  // page never hammers the API or repeats token requests.
  if (query && collection === 'all' && artist === 'all' && !isMusicApiBlocked()) {
    try {
      const results = await searchSpotify(
        query,
        ['track', 'album', 'artist', 'playlist'],
        4
      );
      apiItems = [
        ...results.artists,
        ...results.albums,
        ...results.tracks,
        ...results.playlists,
      ].map(apiItemToDiscovery);
      apiSucceeded = true;
    } catch (error) {
      if (error instanceof SpotifyError && [401, 403, 429].includes(error.status)) {
        noteMusicApiBlocked();
      }
      apiMessage =
        error instanceof SpotifyError
          ? error.message
          : 'Spotify Web API search is unavailable.';
    }
  } else if (query && collection === 'all' && artist === 'all' && isMusicApiBlocked()) {
    apiMessage =
      'Spotify Web API access is temporarily unavailable; showing the verified local catalog.';
  }

  const localMatches = localItems
    .filter(
      (item) =>
        matchesCollection(item, collection) &&
        matchesArtist(item, artist) &&
        matchesQuery(item, query)
    )
    .slice(0, 24);

  const value: MusicDiscoveryResponse = apiSucceeded
    ? {
        source: 'spotify_web_api',
        sourceLabel: 'Spotify Web API',
        items: apiItems,
        fetchedAt: new Date().toISOString(),
      }
    : {
        source: 'local_verified',
        sourceLabel: 'Verified local catalog',
        apiMessage,
        items: localMatches,
        fetchedAt: new Date().toISOString(),
      };

  searchCache.set(cacheKey, {
    expiresAt: Date.now() + SEARCH_CACHE_TTL_MS,
    value,
  });

  return NextResponse.json(value, { headers: { 'Cache-Control': 'no-store' } });
}
