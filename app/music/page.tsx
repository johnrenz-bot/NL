import type { Metadata } from 'next';
import { getNathleePlaylistMetadata } from '@/lib/music/playlistMetadata';
import {
  STATIC_DISCOVERY_ITEMS,
  type MusicDiscoveryItem,
} from '@/lib/music/verifiedMusic';
import { MusicLoungeHero } from '@/components/music/MusicLoungeHero';
import { OfficialSpotifyPlayerSection } from '@/components/music/OfficialSpotifyPlayerSection';
import { ArtistSpotlights } from '@/components/music/ArtistSpotlights';
import { MusicCollections } from '@/components/music/MusicCollections';
import { MusicDiscovery } from '@/components/music/MusicDiscovery';
import { VisualGallery } from '@/components/music/VisualGallery';
import { SectionReveal } from '@/components/EditorialMotion';
import styles from '@/components/music/music-lounge.module.css';

export const metadata: Metadata = {
  title: 'Music Lounge · NathLee Creative Universe',
  description:
    'The Nathlee Music Lounge: the official Spotify playlist, verified music from Gehlee and UNIS, Nathan Garcia profiles, curated collections, and music discovery.',
};

export default async function MusicPage() {
  const playlist = await getNathleePlaylistMetadata();

  const initialDiscoveryItems: MusicDiscoveryItem[] = [
    ...STATIC_DISCOVERY_ITEMS.slice(0, 12),
    ...playlist.tracks.slice(0, 8).map(
      (track): MusicDiscoveryItem => ({
        id: `playlist-${track.id}`,
        title: track.title,
        artist: track.artist,
        subtitle: 'Official Nathlee Spotify playlist',
        spotifyUrl: track.spotifyUrl,
        embedUrl: track.embedUrl,
        kind: 'track',
        badge: 'Nathlee Playlist',
        collection: 'nathlee-playlist',
      })
    ),
  ];

  const artistOptions = Array.from(
    new Set(
      [
        ...STATIC_DISCOVERY_ITEMS.map((item) => item.artist),
        ...playlist.tracks.map((track) => track.artist),
      ].flatMap((artist) =>
        artist
          .split(',')
          .map((name) => name.trim())
          .filter(Boolean)
      )
    )
  ).sort((a, b) => a.localeCompare(b));

  return (
    <div className={`${styles.armyScope} pb-14 sm:pb-16 lg:pb-10`}>
      <MusicLoungeHero
        playlistTitle={playlist.title.trim() || 'Nathlee Playlist'}
        playlistCoverUrl="/images/nathlee-cover.jpg"
        trackCount={playlist.trackCount}
      />
      <SectionReveal>
        <OfficialSpotifyPlayerSection metadata={playlist} />
      </SectionReveal>
      <SectionReveal>
        <ArtistSpotlights />
      </SectionReveal>
      <SectionReveal>
        <MusicCollections metadata={playlist} />
      </SectionReveal>
      <SectionReveal>
        <MusicDiscovery
          initialItems={initialDiscoveryItems}
          artistOptions={artistOptions}
        />
      </SectionReveal>
      <SectionReveal>
        <VisualGallery />
      </SectionReveal>
    </div>
  );
}
