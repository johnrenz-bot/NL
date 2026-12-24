import { Disc3, ExternalLink } from 'lucide-react';
import { NATHLEE_SPOTIFY_PLAYLIST } from '@/lib/spotifyPlaylist';
import { SpotifyEntityEmbed } from './SpotifyEntityEmbed';

/**
 * The official Nathlee playlist player.
 * Spotify owns the iframe document, artwork, track list, and playback
 * controls. This component only provides the container and fallback links.
 */
export function SpotifyPlaylistEmbed() {
  return (
    <div className="nathlee-card group relative overflow-hidden p-3 transition-[border-color,box-shadow] duration-300 hover:border-[#4B6043]/35 hover:shadow-[0_2px_6px_rgba(0,0,0,0.05),0_26px_55px_-28px_rgba(75,96,67,0.32)] focus-within:border-[#4B6043]/45 dark:hover:border-[#718568]/30 dark:hover:shadow-[0_26px_55px_-28px_rgba(0,0,0,0.9)] sm:p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#4B6043]/0 via-[#4B6043]/70 to-[#F472B6]/65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-48 w-48 rounded-full bg-[#F472B6]/8 blur-3xl transition-opacity duration-500 group-hover:opacity-80 dark:bg-[#F472B6]/10"
      />

      <div className="relative mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#4B6043]/30 bg-gradient-to-br from-[#4B6043]/16 to-[#F472B6]/10 text-[#344632] dark:border-[#718568]/30 dark:text-[#718568]">
            <Disc3 className="h-5 w-5" aria-hidden="true" />
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#F472B6] ring-2 ring-light-surface dark:ring-[#181818]"
            />
          </span>
          <div className="min-w-0">
            <p className="font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
              Official Spotify player
            </p>
            <p className="truncate font-display text-xl font-bold uppercase leading-none tracking-tight text-light-on-surface dark:text-on-surface">
              Nathlee Playlist
            </p>
          </div>
        </div>
        <a
          href={NATHLEE_SPOTIFY_PLAYLIST.playlistUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="nathlee-btn-primary h-10 px-4 text-[10px]"
        >
          <span>Open in Spotify</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-black/[0.07] bg-[#0A0A0A] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] dark:border-white/[0.08]">
        <SpotifyEntityEmbed
          src={NATHLEE_SPOTIFY_PLAYLIST.embedUrl}
          title="Nathlee official Spotify playlist"
          height={NATHLEE_SPOTIFY_PLAYLIST.embedHeight}
          fallbackUrl={NATHLEE_SPOTIFY_PLAYLIST.playlistUrl}
          fallbackLabel="Open Playlist"
          testId="embed-iframe"
        />
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="inline-flex items-center gap-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#4B6043] dark:bg-[#718568]"
          />
          Official Spotify embed · no audio rehosted
        </p>
        <a
          href={NATHLEE_SPOTIFY_PLAYLIST.playlistUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-[#344632] underline-offset-2 transition-colors hover:text-[#BE185D] hover:underline dark:text-[#718568] dark:hover:text-[#F472B6]"
        >
          Player not loading? Open in Spotify
          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
