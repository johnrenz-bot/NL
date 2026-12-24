/**
 * Spotify integration vocabulary shared by the server routes and the UI.
 * This file is intentionally dependency-free so client components can import
 * the types without pulling any server code into their bundle.
 */

export type SpotifyEntityType = 'artist' | 'album' | 'track' | 'playlist';

export interface SpotifyReference {
  type: SpotifyEntityType;
  id: string;
}

export interface SpotifyImage {
  url: string;
  width: number | null;
  height: number | null;
}

interface SpotifyItemBase {
  id: string;
  name: string;
  uri: string;
  spotifyUrl: string;
  imageUrl?: string;
}

export interface SpotifyArtist extends SpotifyItemBase {
  type: 'artist';
  genres: string[];
  followers: number | null;
  popularity: number | null;
}

export interface SpotifyAlbum extends SpotifyItemBase {
  type: 'album';
  artists: string[];
  releaseDate?: string;
  totalTracks: number;
  albumType?: string;
}

export interface SpotifyTrack extends SpotifyItemBase {
  type: 'track';
  artists: string[];
  albumName?: string;
  durationMs: number | null;
  explicit: boolean;
  popularity: number | null;
}

export interface SpotifyPlaylist extends SpotifyItemBase {
  type: 'playlist';
  ownerName?: string;
  description?: string;
  totalTracks: number;
  isPublic: boolean | null;
  collaborative: boolean;
}

export type SpotifyCatalogItem =
  | SpotifyArtist
  | SpotifyAlbum
  | SpotifyTrack
  | SpotifyPlaylist;

export interface SpotifySearchResults {
  query: string;
  artists: SpotifyArtist[];
  albums: SpotifyAlbum[];
  tracks: SpotifyTrack[];
  playlists: SpotifyPlaylist[];
}

export interface SpotifyProfile {
  id: string;
  displayName?: string;
  imageUrl?: string;
  product?: string;
}

export interface SpotifyStatus {
  configured: boolean;
  missingEnv: string[];
  redirectUriConfigured: boolean;
  catalogReady: boolean;
  catalogMessage: string;
  userLinked: boolean;
  checkedAt: string;
}

export interface SpotifyErrorPayload {
  error: {
    code: string;
    message: string;
    status: number;
    retryAfter?: number;
  };
}
