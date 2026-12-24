import { parseSpotifyReference } from '@/lib/spotify/reference';

/**
 * Verified music data for the Music Lounge.
 *
 * Every Spotify entity below was read from Spotify's own public embed
 * metadata (never guessed). Artwork stays on Spotify's CDN and is never
 * downloaded or rehosted by Nathlee.
 */

export type MusicEntryKind = 'track' | 'album' | 'playlist' | 'artist';

export interface LoungePlaylistTrack {
  id: string;
  title: string;
  artist: string;
  spotifyUrl: string;
  embedUrl: string;
}

export interface LoungePlaylistMetadata {
  id: string;
  title: string;
  ownerName?: string;
  description?: string;
  coverArtUrl?: string;
  trackCount: number;
  tracks: LoungePlaylistTrack[];
  source: 'spotify_web_api' | 'spotify_embed' | 'fallback';
  sourceLabel: string;
  apiAttempted: boolean;
  apiMessage?: string;
  fetchedAt: string;
}

export interface VerifiedTrack {
  id: string;
  title: string;
  artist: string;
  artworkUrl?: string;
  spotifyUrl: string;
  embedUrl: string;
  kind: 'track' | 'album' | 'playlist';
  releaseDate?: string;
  collectionTags: string[];
  sourceLabel: string;
}

export interface MusicDiscoveryItem {
  id: string;
  title: string;
  artist: string;
  subtitle?: string;
  artworkUrl?: string;
  spotifyUrl: string;
  embedUrl?: string;
  kind: MusicEntryKind;
  badge?: string;
  collection?: string;
}

export interface MusicDiscoveryResponse {
  source: 'spotify_web_api' | 'local_verified';
  sourceLabel: string;
  apiMessage?: string;
  items: MusicDiscoveryItem[];
  fetchedAt: string;
}

export function embedUrlFromSpotifyUrl(spotifyUrl: string): string | undefined {
  const reference = parseSpotifyReference(spotifyUrl);
  return reference
    ? `https://open.spotify.com/embed/${reference.type}/${reference.id}?utm_source=generator`
    : undefined;
}

export const UNIS_ARTIST = {
  id: '48xyu8QHo1IhsQZGlgNGYZ',
  name: 'UNIS',
  spotifyUrl: 'https://open.spotify.com/artist/48xyu8QHo1IhsQZGlgNGYZ',
  embedUrl:
    'https://open.spotify.com/embed/artist/48xyu8QHo1IhsQZGlgNGYZ?utm_source=generator',
} as const;

/**
 * UNIS releases verified through Spotify's public artist/track embed metadata.
 * `Poppin'` and `DDANG!` are intentionally absent: no Spotify entity for them
 * could be verified from the public metadata available here.
 */
export const UNIS_RELEASES: ReadonlyArray<VerifiedTrack> = [
  {
    id: 'unis-superwoman',
    title: 'SUPERWOMAN',
    artist: 'UNIS',
    artworkUrl:
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273529261269a72cc14a9691471',
    spotifyUrl: 'https://open.spotify.com/track/4NZZdFybgGq1Xwx4wq2BdB',
    embedUrl:
      'https://open.spotify.com/embed/track/4NZZdFybgGq1Xwx4wq2BdB?utm_source=generator',
    kind: 'track',
    releaseDate: '2024-03-27',
    collectionTags: ['gehlee-music', 'unis'],
    sourceLabel: 'Spotify track embed metadata',
  },
  {
    id: 'unis-curious',
    title: 'Curious',
    artist: 'UNIS',
    artworkUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67616d0000b2732bdd7e53da67e71769c89822',
    spotifyUrl: 'https://open.spotify.com/track/0O0ivmVOezvyrCkcxEvrCl',
    embedUrl:
      'https://open.spotify.com/embed/track/0O0ivmVOezvyrCkcxEvrCl?utm_source=generator',
    kind: 'track',
    releaseDate: '2024-08-06',
    collectionTags: ['gehlee-music', 'unis'],
    sourceLabel: 'Spotify track embed metadata',
  },
  {
    id: 'unis-swicy',
    title: 'SWICY',
    artist: 'UNIS',
    artworkUrl:
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273d7daad6aaf51d88d4b7cac2f',
    spotifyUrl: 'https://open.spotify.com/track/3owGQ1rmtKXpvwHmF0S2CZ',
    embedUrl:
      'https://open.spotify.com/embed/track/3owGQ1rmtKXpvwHmF0S2CZ?utm_source=generator',
    kind: 'track',
    releaseDate: '2025-04-15',
    collectionTags: ['gehlee-music', 'unis'],
    sourceLabel: 'Spotify track embed metadata',
  },
  {
    id: 'unis-milky-way',
    title: 'Milky Way',
    artist: 'UNIS',
    artworkUrl:
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2732d9a6ac1cf7598646a17cd6b',
    spotifyUrl: 'https://open.spotify.com/track/6ekUxiTRlZUpWk71JQ8tm8',
    embedUrl:
      'https://open.spotify.com/embed/track/6ekUxiTRlZUpWk71JQ8tm8?utm_source=generator',
    kind: 'track',
    releaseDate: '2026-09-23',
    collectionTags: ['gehlee-music', 'unis'],
    sourceLabel: 'Spotify track embed metadata',
  },
];

const REQUESTED_UNIS_TITLES = [
  'SUPERWOMAN',
  'Curious',
  'SWICY',
  "Poppin'",
  'DDANG!',
  'Milky Way',
] as const;

export const REQUESTED_UNIS_RELEASES = REQUESTED_UNIS_TITLES.map((title) => {
  const match = UNIS_RELEASES.find(
    (release) => release.title.toLowerCase() === title.toLowerCase()
  );
  return { title, verified: Boolean(match), track: match };
});

/**
 * Gehlee's solo single is documented in the Nathlee editorial records, but no
 * Spotify entity for it could be verified from the public metadata available
 * in this environment. The UI says so instead of linking a guessed track.
 */
export const GEHLEE_FEATURED_RELEASE = {
  title: 'CLOSER',
  artist: 'GEHLEE',
  status: 'unresolved' as const,
  note: 'Documented in Nathlee editorial records as her 2026 solo single. No Spotify entity could be verified from available public metadata.',
  spotifySearchUrl: 'https://open.spotify.com/search/GEHLEE%20CLOSER',
} as const;

export const PBB_MUSIC_NOTE =
  'No Spotify song or performance recording connected to PBB Collab 3.0 could be verified from the available public metadata. Visual PBB moments are shown instead of invented songs.';

export const STATIC_DISCOVERY_ITEMS: ReadonlyArray<MusicDiscoveryItem> = [
  ...UNIS_RELEASES.map((track) => ({
    id: `discovery-${track.id}`,
    title: track.title,
    artist: track.artist,
    subtitle: 'UNIS · verified Spotify release',
    artworkUrl: track.artworkUrl,
    spotifyUrl: track.spotifyUrl,
    embedUrl: track.embedUrl,
    kind: 'track' as const,
    badge: 'UNIS release',
    collection: 'unis',
  })),
];
