import type { ReactNode } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  ExternalLink,
  Heart,
  ListMusic,
  Music2,
} from 'lucide-react';
import { NATHLEE_SPOTIFY_PLAYLIST } from '@/lib/spotifyPlaylist';
import { ALBUM_ARTWORK_FALLBACK } from '@/lib/music/artwork';
import type { LoungePlaylistMetadata } from '@/lib/music/verifiedMusic';
import {
  GEHLEE_FEATURED_RELEASE,
  PBB_MUSIC_NOTE,
  UNIS_ARTIST,
  UNIS_RELEASES,
} from '@/lib/music/verifiedMusic';
import { MusicArtwork } from './MusicArtwork';

function CollectionShell({
  eyebrow,
  title,
  description,
  badge,
  children,
  className = '',
}: {
  eyebrow: string;
  title: string;
  description: string;
  badge: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <article className={`nathlee-card flex flex-col gap-4 p-5 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-secondary">
            {eyebrow}
          </span>
          <h3 className="mt-1.5 font-display text-2xl font-bold uppercase leading-none tracking-tight text-light-on-surface dark:text-on-surface">
            {title}
          </h3>
        </div>
        <span className="nathlee-chip shrink-0 !px-2 !py-1 !text-[8px]">{badge}</span>
      </div>
      <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
        {description}
      </p>
      <div className="flex flex-col gap-2">{children}</div>
    </article>
  );
}

function TrackRow({
  title,
  artist,
  artworkUrl,
  spotifyUrl,
  badge,
}: {
  title: string;
  artist: string;
  artworkUrl?: string;
  spotifyUrl: string;
  badge?: string;
}) {
  return (
    <a
      href={spotifyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-2.5 rounded-xl border border-light-outline-variant bg-light-surface/50 p-2 transition-colors hover:border-[#4B6043]/40 hover:bg-light-surface-container/60 dark:border-outline-variant dark:bg-white/[0.02] dark:hover:border-[#718568]/40 dark:hover:bg-white/[0.04]"
    >
      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-light-outline-variant dark:border-white/10">
        <MusicArtwork
          src={artworkUrl}
          alt={`${title} artwork`}
          fallbackLabel={title}
          fallbackSrc={ALBUM_ARTWORK_FALLBACK}
          imgClassName="transition-transform duration-700 group-hover:scale-105"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold text-light-on-surface dark:text-on-surface">
          {title}
        </p>
        <p className="truncate font-label text-[8px] font-semibold uppercase tracking-[0.06em] text-light-on-surface-variant dark:text-on-surface-variant">
          {artist}
        </p>
      </div>
      {badge && (
        <span className="hidden shrink-0 rounded-full border border-light-outline-variant px-2 py-0.5 font-label text-[7px] font-semibold uppercase tracking-[0.06em] text-light-on-surface-variant dark:border-outline-variant dark:text-on-surface-variant sm:inline">
          {badge}
        </span>
      )}
      <ExternalLink className="h-3 w-3 shrink-0 text-light-on-surface-variant opacity-0 transition-opacity group-hover:opacity-100 dark:text-on-surface-variant" />
    </a>
  );
}

function UnresolvedRow({
  title,
  subtitle,
  href,
}: {
  title: string;
  subtitle: string;
  href?: string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-light-outline bg-light-surface/35 p-2.5 dark:border-outline dark:bg-white/[0.015]">
      <AlertCircle className="h-4 w-4 shrink-0 text-[#F472B6]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold text-light-on-surface dark:text-on-surface">
          {title}
        </p>
        <p className="truncate font-label text-[8px] font-semibold uppercase tracking-[0.06em] text-light-on-surface-variant dark:text-on-surface-variant">
          {subtitle}
        </p>
      </div>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 font-label text-[8px] font-semibold uppercase tracking-[0.08em] text-light-accent-text dark:text-accent"
        >
          Search
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      ) : (
        <span className="shrink-0 rounded-full border border-light-outline-variant px-2 py-0.5 font-label text-[7px] font-semibold uppercase tracking-[0.06em] text-light-on-surface-variant dark:border-outline-variant dark:text-on-surface-variant">
          Unresolved
        </span>
      )}
    </div>
  );
}

export function MusicCollections({ metadata }: { metadata: LoungePlaylistMetadata }) {
  const displayTitle = metadata.title.trim() || 'Nathlee Playlist';

  return (
    <section id="collections" className="nathlee-shell scroll-mt-28 py-12 sm:py-16">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="nathlee-eyebrow">Curated by Nathlee</span>
          <h2 className="nathlee-section-title mt-3">Nathlee Music Collections</h2>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            Official releases, editorial picks, and fan-curated corners - each one
            labeled by what it actually is.
          </p>
        </div>
        <span className="font-label text-[9px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">
          Four collections · Zero invented tracks
        </span>
      </div>

      <div className="mt-8 grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
        <CollectionShell
          eyebrow="Collection 01 · Official"
          title="Gehlee's Music"
          description="Her solo note plus UNIS releases verified through Spotify's official metadata."
          badge="Official"
        >
          <UnresolvedRow
            title={`${GEHLEE_FEATURED_RELEASE.title} — ${GEHLEE_FEATURED_RELEASE.artist}`}
            subtitle="Solo single · Spotify entity unresolved"
            href={GEHLEE_FEATURED_RELEASE.spotifySearchUrl}
          />
          {UNIS_RELEASES.map((release) => (
            <TrackRow
              key={release.id}
              title={release.title}
              artist={release.artist}
              artworkUrl={release.artworkUrl}
              spotifyUrl={release.spotifyUrl}
              badge="UNIS"
            />
          ))}
          <a
            href={UNIS_ARTIST.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-light-accent-text dark:text-accent"
          >
            <Music2 className="h-3 w-3" />
            Open UNIS artist page
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </CollectionShell>

        <CollectionShell
          eyebrow="Collection 02 · Fan-curated"
          title="Nathlee Listening Corner"
          description="The official fan-curated playlist that powers the player on this page."
          badge="Playlist"
        >
          <div className="flex items-center gap-3 rounded-xl border border-light-outline-variant bg-light-surface/50 p-2.5 dark:border-outline-variant dark:bg-white/[0.02]">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-light-outline-variant dark:border-white/10">
              <MusicArtwork
                src="/images/nathlee-cover.jpg"
                alt={`${displayTitle} playlist cover`}
                fallbackLabel="Nathlee"
                fallbackSrc={ALBUM_ARTWORK_FALLBACK}
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold uppercase leading-none text-light-on-surface dark:text-on-surface">
                {displayTitle}
              </p>
              <p className="mt-1 truncate font-label text-[8px] font-semibold uppercase tracking-[0.08em] text-secondary">
                {metadata.ownerName ? `By ${metadata.ownerName}` : 'Spotify playlist'}
                {metadata.trackCount > 0 ? ` · ${metadata.trackCount} tracks` : ''}
              </p>
            </div>
          </div>
          {metadata.tracks.slice(0, 3).map((track) => (
            <TrackRow
              key={track.id}
              title={track.title}
              artist={track.artist}
              spotifyUrl={track.spotifyUrl}
              badge="Playlist"
            />
          ))}
          <a
            href={NATHLEE_SPOTIFY_PLAYLIST.playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-light-accent-text dark:text-accent"
          >
            <ListMusic className="h-3 w-3" />
            Open the full playlist
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </CollectionShell>

        <CollectionShell
          eyebrow="Collection 03 · PBB"
          title="PBB Music Moments"
          description="What can be verified about music around PBB Collab 3.0 - and what cannot."
          badge="Limited"
        >
          <p className="flex items-start gap-2 rounded-xl border border-light-outline-variant bg-light-surface/45 p-3 text-[11px] leading-relaxed text-light-on-surface-variant dark:border-outline-variant dark:bg-white/[0.02] dark:text-on-surface-variant">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F472B6]" />
            {PBB_MUSIC_NOTE}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { src: '/images/Gehlee/Gehleehouse.png', alt: 'Gehlee Dangca official PBB Collab 3.0 portrait', label: 'Gehlee · PBB' },
              { src: '/images/Nathan/nathanhouse.png', alt: 'Nathan Garcia official PBB Collab 3.0 portrait', label: 'Nathan · PBB' },
            ].map((image) => (
              <div
                key={image.src}
                className="group aspect-[4/5] overflow-hidden rounded-xl border border-light-outline-variant dark:border-outline-variant"
              >
                <div className="relative h-full w-full">
                  <MusicArtwork
                    src={image.src}
                    alt={image.alt}
                    fallbackLabel={image.label}
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-2 bottom-2 rounded-full border border-white/15 bg-black/45 px-2 py-1 text-center font-label text-[7px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur">
                    {image.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CollectionShell>

        <CollectionShell
          eyebrow="Collection 04 · Fan favorites"
          title="Fan Favorites"
          description="Opening picks from the official fan-curated Nathlee playlist - refreshed from the same public embed metadata as the player."
          badge="From playlist"
          className="md:col-span-2 xl:col-span-3"
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {metadata.tracks.slice(1, 7).map((track) => (
              <TrackRow
                key={track.id}
                title={track.title}
                artist={track.artist}
                spotifyUrl={track.spotifyUrl}
                badge="Playlist"
              />
            ))}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[10px] text-light-on-surface-variant dark:text-on-surface-variant">
            <Heart className="h-3 w-3 text-[#F472B6]" />
            Fan-curated by the playlist owner, not ranked by Nathlee.
          </p>
        </CollectionShell>
      </div>
    </section>
  );
}
