import type { CSSProperties } from 'react';
import { ArrowRight, Disc3, Music2, Play, Sparkles } from 'lucide-react';
import { ALBUM_ARTWORK_FALLBACK } from '@/lib/music/artwork';
import { MusicArtwork } from './MusicArtwork';
import styles from './music-lounge.module.css';

const BARS = [0.5, 0.9, 0.65, 1, 0.75, 0.4];

export function MusicLoungeHero({
  playlistTitle,
  playlistCoverUrl,
  trackCount,
}: {
  playlistTitle: string;
  playlistCoverUrl?: string;
  trackCount: number;
}) {
  return (
    <section className="relative overflow-hidden border-b border-light-outline-variant dark:border-outline-variant">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-60 dark:opacity-40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-24 h-96 w-96 rounded-full bg-[#4B6043]/18 blur-[90px] dark:bg-[#607858]/12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-16 h-80 w-80 rounded-full bg-[#F472B6]/15 blur-[90px] dark:bg-[#F472B6]/10"
      />

      <div className="nathlee-shell relative grid gap-12 py-14 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-20">
        <div className="lg:col-span-6">
          <span className="nathlee-eyebrow">NATHLEE MUSIC LOUNGE</span>
          <h1 className="nathlee-page-title mt-4">
            Music brings{' '}
            <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
              us closer.
            </span>
          </h1>
          <p className="nathlee-lede mt-4 max-w-xl">
            A little corner for the songs, voices, and moments that make the NathLee
            universe special.
          </p>

          <div className="mt-6 flex flex-wrap gap-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.08em]">
            <span className="nathlee-chip">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4B6043] dark:bg-[#718568]" />
              Official Spotify player
            </span>
            <span className="nathlee-chip">
              {trackCount > 0 ? `${trackCount} tracks` : 'Fan playlist'}
            </span>
            <span className="nathlee-chip">Gehlee · Nathan</span>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <a href="#official-player" className="nathlee-btn-primary h-11 px-5 text-[11px]">
              <Play className="h-4 w-4" />
              <span>Listen now</span>
            </a>
            <a href="#artists" className="nathlee-btn-secondary h-11 px-5 text-[11px]">
              <span>Meet the artists</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-8 inline-flex max-w-full items-center gap-3 rounded-full border border-light-outline-variant bg-light-surface/65 px-4 py-2 backdrop-blur dark:border-outline-variant dark:bg-white/[0.03]">
            <div className={styles.equalizer} aria-hidden="true">
              {BARS.map((scale, index) => (
                <span
                  key={index}
                  className={styles.bar}
                  style={{ height: `${8 + scale * 14}px` }}
                />
              ))}
            </div>
            <span className="min-w-0 truncate font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
              Now spinning · {playlistTitle}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative mx-auto aspect-[4/3] w-full max-w-[560px]">
            <div
              aria-hidden="true"
              className={`${styles.spinSlow} absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-[radial-gradient(circle,#27272A_0_16%,#09090B_17%_35%,#18181B_36%_37%,#09090B_38%_55%,#18181B_56%_57%,#09090B_58%_100%)] shadow-[0_30px_70px_-30px_rgba(0,0,0,0.9)] sm:h-56 sm:w-56`}
            >
              <span className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-[#F472B6] to-[#4B6043]" />
            </div>

            <div
              className={`${styles.floatA} absolute left-[4%] top-[16%] z-10 w-[48%]`}
              style={{ '--tilt': '-4deg' } as CSSProperties}
            >
              <div className="aspect-square overflow-hidden rounded-[1.1rem] border border-white/15 bg-black/50 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.8)]">
                <div className="relative h-full w-full">
                  <MusicArtwork
                    src={playlistCoverUrl}
                    alt="Nathlee Playlist cover artwork"
                    fallbackLabel="Nathlee"
                    fallbackSrc={ALBUM_ARTWORK_FALLBACK}
                    imgClassName="transition-transform duration-700 hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent"
                  />
                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2 py-0.5 font-label text-[7px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur">
                      <Music2 className="h-2.5 w-2.5" />
                      Playlist
                    </span>
                    <span className="font-label text-[7px] font-semibold uppercase tracking-[0.1em] text-white/70">
                      {trackCount > 0 ? `${trackCount} tracks` : 'Spotify'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div
              className={`${styles.floatB} absolute right-0 top-[2%] z-20 w-[37%]`}
              style={{ '--tilt': '5deg' } as CSSProperties}
            >
              <div className="aspect-[3/4] overflow-hidden rounded-[1.1rem] border border-white/15 bg-black/50 shadow-[0_26px_55px_-24px_rgba(0,0,0,0.8)]">
                <MusicArtwork
                  src="/images/Gehlee/Gehlee_hero.jpg"
                  alt="Gehlee Dangca portrait"
                  fallbackLabel="Gehlee"
                  imgClassName="transition-transform duration-700 hover:scale-105"
                />
              </div>
              <span className="absolute -bottom-2 right-3 rounded-full border border-white/15 bg-black/70 px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur">
                Gehlee
              </span>
            </div>

            <div
              className={`${styles.floatC} absolute bottom-0 right-[8%] z-30 w-[39%]`}
              style={{ '--tilt': '-3deg' } as CSSProperties}
            >
              <div className="aspect-[4/5] overflow-hidden rounded-[1.1rem] border border-white/15 bg-black/50 shadow-[0_26px_55px_-24px_rgba(0,0,0,0.8)]">
                <MusicArtwork
                  src="/images/Nathan/nathan_hero.jpg"
                  alt="Nathan Garcia portrait"
                  fallbackLabel="Nathan"
                  imgClassName="transition-transform duration-700 hover:scale-105"
                />
              </div>
              <span className="absolute -bottom-2 left-3 rounded-full border border-white/15 bg-black/70 px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur">
                Nathan
              </span>
            </div>

            <div
              className={`${styles.floatA} absolute bottom-[6%] left-0 z-20 hidden w-[29%] sm:block`}
              style={{ '--tilt': '6deg' } as CSSProperties}
            >
              <div className="aspect-square overflow-hidden rounded-[0.9rem] border border-white/15 bg-black/50 shadow-[0_22px_45px_-22px_rgba(0,0,0,0.8)]">
                <MusicArtwork
                  src="https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273d7daad6aaf51d88d4b7cac2f"
                  alt="UNIS SWICY artwork"
                  fallbackLabel="UNIS"
                  fallbackSrc={ALBUM_ARTWORK_FALLBACK}
                />
              </div>
              <span className="absolute -bottom-2 right-2 rounded-full border border-white/15 bg-black/70 px-2 py-0.5 font-label text-[7px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur">
                UNIS
              </span>
            </div>

            <span className="absolute right-[2%] top-[46%] z-0 hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-white/60 backdrop-blur sm:inline-flex">
              <Sparkles className="h-3 w-3 text-[#F472B6]" />
              Fan-curated
            </span>
            <span className="absolute left-[6%] top-[2%] z-0 hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-white/60 backdrop-blur md:inline-flex">
              <Disc3 className="h-3 w-3 text-[#4B6043] dark:text-[#718568]" />
              Listening room
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
