import { ExternalLink, ListMusic, Music2 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandMark';
import { NATHLEE_SPOTIFY_PLAYLIST } from '@/lib/spotifyPlaylist';
import { ALBUM_ARTWORK_FALLBACK } from '@/lib/music/artwork';
import type { LoungePlaylistMetadata } from '@/lib/music/verifiedMusic';
import { ApiStatusLogger } from './ApiStatusLogger';
import { MusicArtwork } from './MusicArtwork';
import { SpotifyPlaylistEmbed } from './SpotifyPlaylistEmbed';

export function OfficialSpotifyPlayerSection({
  metadata,
}: {
  metadata: LoungePlaylistMetadata;
}) {
  const apiConnected = metadata.source === 'spotify_web_api';
  const displayTitle = metadata.title.trim() || 'nathlee, in songs';
  const trackLabel =
    metadata.trackCount > 0 ? `${metadata.trackCount} tracks` : 'Fan playlist';

  return (
    <section
      id="official-player"
      aria-labelledby="official-player-heading"
      className="nathlee-shell relative scroll-mt-28 scroll-mb-24 py-12 sm:py-16"
    >
      <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <span className="nathlee-eyebrow">Streaming from Spotify</span>
          <h2 id="official-player-heading" className="nathlee-section-title mt-3">
            Official Spotify Player
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            Play, pause, skip, and browse the real playlist inside Spotify&apos;s own
            player. Nathlee never stores or rehosts the audio.
          </p>
        </div>
        <a
          href={NATHLEE_SPOTIFY_PLAYLIST.playlistUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="nathlee-btn-primary h-10 shrink-0 px-4 text-[10px]"
        >
          <span>Open Playlist</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-8">
          <SpotifyPlaylistEmbed />
        </div>

        <aside className="flex flex-col gap-5 lg:col-span-4">
          {/* Playlist identity card */}
          <div className="nathlee-card group relative overflow-hidden p-4 transition-[border-color,box-shadow] duration-300 hover:border-[#4B6043]/35 hover:shadow-[0_2px_6px_rgba(0,0,0,0.05),0_24px_50px_-28px_rgba(75,96,67,0.28)] focus-within:border-[#4B6043]/45 dark:hover:border-[#718568]/30 dark:hover:shadow-[0_24px_50px_-28px_rgba(0,0,0,0.9)] sm:p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-[#4B6043]/70 via-transparent to-[#F472B6]/60"
            />

            <div className="relative flex items-center gap-3.5">
              <div className="relative h-20 w-20 shrink-0 rounded-xl border border-light-outline-variant bg-light-surface-container p-0.5 dark:border-white/10 dark:bg-surface-container">
                <div className="h-full w-full overflow-hidden rounded-[0.6rem]">
                  <MusicArtwork
                    src="/images/nathlee-cover.jpg"
                    alt="Nathlee playlist cover featuring Gehlee Dangca and Nathan Garcia"
                    fallbackLabel="Nathlee"
                    fallbackSrc={ALBUM_ARTWORK_FALLBACK}
                  />
                </div>
                <span className="absolute -bottom-1.5 -right-1.5 grid h-7 w-7 place-items-center rounded-full border border-light-outline-variant bg-white shadow-sm dark:border-white/15 dark:bg-[#181818]">
                  <BrandLogo variant="icon" sizes="28px" className="h-3.5 w-auto" />
                </span>
              </div>

              <div className="min-w-0">
                <p className="font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
                  Official playlist
                </p>
                <h3 className="mt-0.5 truncate font-display text-xl font-bold uppercase leading-none tracking-tight text-light-on-surface dark:text-on-surface">
                  {displayTitle}
                </h3>
                <p className="mt-1.5 truncate text-[11px] font-medium text-light-on-surface-variant dark:text-on-surface-variant">
                  by {metadata.ownerName || 'NathLee fans'}
                </p>
                <p className="mt-0.5 truncate font-label text-[9px] font-semibold uppercase tracking-[0.08em] text-secondary">
                  {trackLabel}
                </p>
              </div>
            </div>

            <div className="relative mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4B6043]/30 bg-[#4B6043]/8 px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.08em] text-[#344632] dark:border-[#718568]/30 dark:bg-[#4B6043]/15 dark:text-[#718568]">
                <Music2 className="h-3 w-3" aria-hidden="true" />
                Official Spotify
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F472B6]/25 bg-[#F472B6]/6 px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.08em] text-[#BE185D] dark:bg-[#F472B6]/8 dark:text-[#F472B6]">
                <span
                  aria-hidden="true"
                  className="h-1 w-1 rounded-full bg-current"
                />
                Fan-curated
              </span>
            </div>

            <a
              href={NATHLEE_SPOTIFY_PLAYLIST.playlistUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nathlee-btn-primary relative mt-4 h-10 w-full px-4 text-[10px]"
            >
              <span>Open in Spotify</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <ApiStatusLogger connected={apiConnected} message={metadata.apiMessage} />
          </div>

          {/* Track preview card */}
          <div className="nathlee-card group relative overflow-hidden p-4 transition-[border-color,box-shadow] duration-300 hover:border-[#4B6043]/35 focus-within:border-[#4B6043]/45 dark:hover:border-[#718568]/30 sm:p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#4B6043]/60 to-transparent"
            />
            <div className="relative flex items-center justify-between gap-2">
              <span className="font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                Playlist preview
              </span>
              <span className="font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-secondary">
                {metadata.tracks.length} listed
              </span>
            </div>

            {metadata.tracks.length === 0 ? (
              <p className="relative mt-3 text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
                Track titles are not available right now. The official player above still
                shows the playlist.
              </p>
            ) : (
              <ol className="relative mt-2.5 flex flex-col">
                {metadata.tracks.slice(0, 5).map((track, index) => (
                  <li key={track.id}>
                    <a
                      href={track.spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group/row flex items-center gap-2.5 rounded-lg px-1.5 py-2 transition-colors hover:bg-[#4B6043]/10 focus-visible:bg-[#4B6043]/10 dark:hover:bg-[#4B6043]/15"
                    >
                      <span className="w-4 shrink-0 font-label text-[9px] font-semibold tabular-nums text-light-on-surface-variant/70 transition-colors group-hover/row:text-[#344632] dark:text-on-surface-variant/70 dark:group-hover/row:text-[#718568]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-semibold text-light-on-surface dark:text-on-surface">
                          {track.title}
                        </span>
                        <span className="block truncate font-label text-[8px] font-semibold uppercase tracking-[0.06em] text-light-on-surface-variant dark:text-on-surface-variant">
                          {track.artist}
                        </span>
                      </span>
                      <Music2
                        className="h-3.5 w-3.5 shrink-0 text-light-on-surface-variant transition-colors group-hover/row:text-[#344632] dark:text-on-surface-variant dark:group-hover/row:text-[#718568]"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ol>
            )}

            <a
              href={NATHLEE_SPOTIFY_PLAYLIST.playlistUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative mt-3 inline-flex items-center gap-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-primary transition-colors hover:text-light-accent-text dark:hover:text-accent"
            >
              <ListMusic className="h-3 w-3" aria-hidden="true" />
              See the full playlist
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
}
