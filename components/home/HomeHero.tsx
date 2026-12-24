'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Ribbon, SparkField } from '@/components/NathLeeDecor';
import { useI18n } from '@/components/I18nContext';

/**
 * Landing hero. The NathLee duo photograph is the dominant visual on
 * every breakpoint: full-bleed behind the type on desktop, and a tall
 * cinematic cover that flows into the type on mobile.
 */
export function HomeHero() {
  const { t } = useI18n();
  return (
    <section className="relative isolate overflow-hidden bg-[#080808] text-white">
      {/* Media layer */}
      <div className="relative h-[56svh] min-h-[340px] overflow-hidden sm:h-[60svh] lg:absolute lg:inset-0 lg:h-auto lg:min-h-0">
        <Image
          src="/images/NathLee/nathleehero.png"
          alt="Nathan Garcia and Gehlee Dangca backstage, facing each other"
          fill
          priority
          sizes="100vw"
          data-lightbox="true"
          className="nl-hero-image object-cover object-[62%_22%] sm:object-[60%_24%] lg:object-[58%_26%]"
        />
        {/* Readability overlays, kept light enough to preserve the photo */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/25 to-[#080808]/15" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050505]/85 via-[#050505]/30 to-transparent" />
        <div aria-hidden="true" className="nl-vignette pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="nl-grain pointer-events-none absolute inset-0 opacity-60" />
      </div>

      {/* Ambient colour + decorations */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-nath-mint/10 blur-[110px]" />
        <div className="absolute -right-16 top-1/3 h-80 w-80 rounded-full bg-nath-pink/10 blur-[120px]" />
        <Ribbon className="absolute -right-24 top-6 hidden h-[70%] w-[46%] opacity-60 lg:block" />
        <Ribbon className="absolute -left-32 bottom-0 hidden h-[45%] w-[34%] rotate-180 opacity-30 xl:block" />
        <SparkField className="absolute inset-0" />
      </div>

      {/* Let clicks on the open hero photo (outside the copy) reach the image;
          the copy blocks themselves stay fully interactive. */}
      <div className="nathlee-shell pointer-events-none relative flex flex-col gap-9 pb-9 pt-8 sm:gap-12 sm:pb-10 lg:min-h-[92svh] lg:justify-between lg:gap-14 lg:pb-12 lg:pt-10">
        <div className="pointer-events-auto hidden items-center justify-between gap-4 font-label text-[9px] font-semibold uppercase tracking-[0.26em] text-white/50 lg:flex">
          <span className="inline-flex items-center gap-2.5">
            <span className="h-px w-8 bg-gradient-to-r from-nath-mint to-nath-pink" />
            NathLee Creative Universe
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3.5 py-1.5 tracking-[0.2em] text-white/65 backdrop-blur-md">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-nath-mint" />
            Vol. 04 · 2026
          </span>
        </div>

        <div className="pointer-events-auto max-w-3xl">
          <span className="inline-flex items-center gap-2.5 font-label text-[10px] font-semibold uppercase tracking-[0.28em] text-white/60">
            <span className="h-px w-7 bg-gradient-to-r from-nath-mint to-nath-pink" />
            {t('home.hero.eyebrow')}
          </span>
          <h1 className="mt-4 font-display text-[clamp(2.9rem,9.5vw,6.4rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.03em] sm:mt-5">
            {t('home.hero.titleLine1')}
            <br />
            {t('home.hero.titleLine2')}{' '}
            <span className="nathlee-editorial inline-block bg-gradient-to-r from-nath-mint via-white to-nath-pink bg-clip-text font-semibold normal-case text-transparent">
              {t('home.hero.titleAccent')}
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/65 sm:text-base">
            {t('home.hero.description')}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/nathlee"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-nath-mint px-6 font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-[#04170F] shadow-[0_12px_30px_-12px_rgba(165,243,196,0.6)] transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_16px_38px_-12px_rgba(165,243,196,0.75)] active:scale-95"
            >
              {t('home.hero.ctaPrimary')}
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link
              href="/discover"
              className="group inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/[0.04] px-6 font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md transition-colors duration-200 hover:border-white/45 hover:bg-white/10 active:scale-95"
            >
              {t('home.hero.ctaSecondary')}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-label text-[9px] font-semibold uppercase tracking-[0.22em] text-white/60">
            <span className="inline-flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-nath-mint" />
              Cebu
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-nath-pink" />
              Las Piñas
            </span>
            <span>Manila</span>
            <span>Seoul</span>
          </div>
          <div className="flex items-center gap-2.5 font-label text-[9px] font-semibold uppercase tracking-[0.22em] text-white/60">
            {t('home.hero.scroll')}
            <span className="relative flex h-5 w-3 items-start justify-center rounded-full border border-white/25">
              <span className="nl-scroll-cue mt-1 h-1.5 w-1 rounded-full bg-nath-pink" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
