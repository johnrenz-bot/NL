'use client';

import React from 'react';
import Image from 'next/image';
import { ArrowDown, Gamepad2, Play, Sparkles } from 'lucide-react';
import { MascotCompanions } from './MascotCompanions';
import styles from './playground.module.css';

interface PlaygroundHeroProps {
  onPlay: () => void;
  onExplore: () => void;
}

/**
 * Game Hub hero.
 *
 * Built on the same dark editorial stage as the /nathlee/nath profile hero:
 * a full-bleed backdrop, a soft vignette, and the artwork sitting sharp on top.
 * The GameLogo carries the "NATH LEE" wordmark, so the logo itself is the <h1>
 * and no second text title is stacked beside it.
 */
export function PlaygroundHero({ onPlay, onExplore }: PlaygroundHeroProps) {
  return (
    <section className={`relative isolate overflow-hidden bg-[#080808] text-white ${styles.hubHero}`}>
      <div aria-hidden="true" className="absolute inset-0">
        <Image
          src="/images/Game/hero/herosection.png"
          alt=""
          fill
          loading="eager"
          sizes="100vw"
          className={styles.hubHeroBackdrop}
        />
        <div className={styles.hubHeroVignette} />
        <div className="absolute inset-0 bg-gradient-to-b from-[#080808]/80 via-transparent to-[#080808]" />
        <div className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-25" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-[#5E9E6F]/12 blur-[120px]" />
        <div className="pointer-events-none absolute -right-20 top-0 h-96 w-96 rounded-full bg-[#F472B6]/14 blur-[120px]" />
        <div className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-[min(90vw,52rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5B843]/[0.07] blur-[110px]" />
      </div>

      <div className="nathlee-shell relative flex min-h-[86svh] flex-col justify-between gap-6 pb-7 pt-6 sm:gap-8 sm:pb-8 sm:pt-8">
        <div className="flex items-center justify-between gap-4">
          <span className={styles.hubHeroTopTag}>
            <Gamepad2 className="h-3.5 w-3.5 text-[#5E9E6F]" aria-hidden="true" />
            The NathLee Game Hub
          </span>
          <span className="hidden items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45 sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5E9E6F]" aria-hidden="true" />
            Series 01 · Available now
          </span>
        </div>

        <MascotCompanions className="flex-1">
          <div className={styles.hubHeroCenter}>
            <span className="font-label text-[9px] font-semibold uppercase tracking-[0.26em] text-[#5E9E6F] sm:text-[10px]">
              Games, little adventures &amp; good company
            </span>

            <h1 className={styles.hubHeroLogo}>
              <Image
                src="/images/Game/hero/GameLogo.png"
                alt="NathLee Game Hub"
                width={1152}
                height={864}
                priority
                sizes="(max-width: 639px) 88vw, (max-width: 1023px) 58vw, 600px"
                className={styles.hubHeroLogoImage}
              />
            </h1>

            <p className={styles.hubHeroLede}>
              Flip, match, and play around in the NathLee universe. Start with
              Flip &amp; Match, then meet the ideas taking shape next.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:mt-6 sm:gap-3">
              <button
                type="button"
                onClick={onPlay}
                className="nathlee-btn-primary h-12 px-6 text-[11px] sm:text-[12px]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Play Flip &amp; Match
              </button>
              <button
                type="button"
                onClick={onExplore}
                className={`${styles.hubHeroGhost} h-12 px-5 text-[11px] sm:text-[12px]`}
              >
                <Sparkles className="h-4 w-4 text-[#F4B43C]" aria-hidden="true" />
                Explore the hub
              </button>
            </div>
          </div>
        </MascotCompanions>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
          <button
            type="button"
            onClick={onExplore}
            className="inline-flex items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/55 transition-colors hover:text-white"
          >
            <ArrowDown className="h-3.5 w-3.5 text-[#5E9E6F]" aria-hidden="true" />
            Scroll to available games
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <span className={styles.hubHeroChip}>
              <span className="h-1.5 w-1.5 rounded-full bg-[#5E9E6F]" aria-hidden="true" />
              Available now · Flip &amp; Match
            </span>
            <span className={styles.hubHeroChip}>
              <span className="h-1.5 w-1.5 rounded-full bg-[#F4B43C]" aria-hidden="true" />
              03 concepts in the works
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
