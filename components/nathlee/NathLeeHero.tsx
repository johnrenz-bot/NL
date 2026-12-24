import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ArrowUpRight, Compass } from 'lucide-react';
import { BrandLogo } from '@/components/BrandMark';
import { galleryImage } from '@/lib/nathlee';
import { NathLeeNameText } from '@/components/NathLeeNameText';

export function NathLeeHero() {
  const nathan = galleryImage('nathan-hero');
  const gehlee = galleryImage('gehlee-hero');

  return (
    <header className="relative isolate overflow-hidden bg-[#080808] text-white">
      {/* Split background */}
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute inset-0 grid grid-cols-1 grid-rows-2 lg:grid-cols-2 lg:grid-rows-1">
          <div className="relative min-h-[42svh] lg:min-h-full">
            <Image
              src={nathan.src}
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-[center_18%]"
            />
          </div>
          <div className="relative min-h-[42svh] lg:min-h-full">
            <Image
              src={gehlee.src}
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-[center_24%]"
            />
          </div>
        </div>

        {/* Dim/darken like profile heroes */}
        <div className="absolute inset-0 bg-[#080808]/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080808]/78 via-[#080808]/28 to-[#080808]/78" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/20 to-[#080808]/72" />
        {/* Smooth center fade (no hard divider) */}
        <div className="absolute inset-y-0 left-1/2 hidden w-[28vw] max-w-[420px] -translate-x-1/2 bg-gradient-to-r from-transparent via-[#080808]/72 to-transparent lg:block" />
        <div className="absolute inset-x-0 top-1/2 h-[24svh] -translate-y-1/2 bg-gradient-to-b from-transparent via-[#080808]/70 to-transparent lg:hidden" />

        {/* Subtle side glows */}
        <div className="absolute -left-10 bottom-0 h-80 w-80 rounded-full bg-nath-mint/14 blur-[120px]" />
        <div className="absolute -right-10 bottom-0 h-80 w-80 rounded-full bg-nath-pink/14 blur-[120px]" />

        <BrandLogo
          variant="icon"
          sizes="480px"
          className="pointer-events-none absolute left-1/2 top-1/2 hidden h-auto w-[420px] -translate-x-1/2 -translate-y-1/2 opacity-[0.05] lg:block"
        />
      </div>

      <div className="relative nathlee-shell flex min-h-[86svh] flex-col justify-between gap-10 pb-8 pt-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.2em] text-white/55 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back home
          </Link>
          <BrandLogo
            variant="wordmark"
            priority
            sizes="(max-width: 640px) 120px, 160px"
            className="h-auto w-[120px] sm:w-[160px]"
          />
        </div>

        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <BrandLogo
            variant="icon"
            priority
            sizes="96px"
            className="h-14 w-14 sm:h-16 sm:w-16"
          />

          <span className="mt-6 inline-flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.24em] text-white/60">
            <span className="h-1.5 w-1.5 rounded-full bg-nath-mint" aria-hidden="true" />
            <span>Two Worlds · One Creative Universe</span>
            <span className="h-1.5 w-1.5 rounded-full bg-nath-pink" aria-hidden="true" />
          </span>

          <h1 className="nl-editorial-title mt-5 font-display text-[clamp(3.4rem,11vw,8.5rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.04em] text-white">
            Meet{' '}
            <NathLeeNameText>Nath</NathLeeNameText>{' '}
            <span className="font-editorial font-semibold italic normal-case text-white/55">&amp;</span>{' '}
            <NathLeeNameText>Lee</NathLeeNameText>
            <span className="text-white">.</span>
          </h1>

          <p className="mt-5 font-display text-sm font-bold uppercase tracking-[0.16em] text-white/85 sm:text-base sm:tracking-[0.2em]">
            Nathan Garcia <span className="mx-1 text-white/35">×</span> Gehlee Dangca
          </p>

          <p className="mt-3 font-editorial text-xl italic text-white/75 sm:text-2xl">
            Cebu hip-hop energy, Las Piñas K-pop poise
          </p>

          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/68 sm:text-base">
            Where Cebuano hip-hop energy meets K-pop stage poise—explore both artist profiles,
            archived frames, and community creations in one place.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {['HIP-HOP', 'DANCE', 'STREETWEAR', 'K-POP', 'VOCALS', 'PERFORMANCE', 'PBB COLLAB 3.0'].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-white/65"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-8 flex w-full flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row sm:gap-3">
            <Link
              href="/nathlee/nath"
              className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-on-primary transition-transform duration-200 hover:scale-[1.02] active:scale-95 motion-reduce:transition-none sm:w-auto"
            >
              <span>Explore Nathan</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="/nathlee/lee"
              className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-nath-pink/45 bg-nath-pink/[0.08] px-5 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-nath-pink transition-colors duration-200 hover:bg-nath-pink/15 active:scale-95 sm:w-auto"
            >
              <span>Explore Gehlee</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="/discover"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-white/85 transition-colors duration-200 hover:border-primary/50 hover:text-primary sm:w-auto"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Discover Gallery</span>
            </Link>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
          <Link
            href="/nathlee/nath"
            className="group inline-flex items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-white/60 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
            Nath Profile
          </Link>
          <span className="font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
            Scroll for the story
          </span>
          <Link
            href="/nathlee/lee"
            className="group inline-flex items-center gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.18em] text-white/60 transition-colors hover:text-white"
          >
            Lee Profile
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function NathLeeMarquee() {
  const items = [
    'Nath · Cebu',
    'Lee · Las Piñas',
    'Hip-Hop',
    'K-Pop',
    'Dance',
    'Performance',
    'Streetwear',
    'Editorial',
    'Two Worlds',
    'One Universe',
  ];
  const repeated = [...items, ...items];
  return (
    <div
      aria-hidden="true"
      className="editorial-marquee relative overflow-hidden border-b border-light-outline-variant bg-light-surface-container py-3.5 text-light-on-surface dark:border-white/10 dark:bg-[#0B0B0B] dark:text-white"
    >
      <div className="editorial-marquee-track gap-8 pr-8">
        {repeated.map((item, index) => (
          <span
            key={`${item}-${index}`}
            className="inline-flex items-center gap-8 whitespace-nowrap font-label text-[10px] font-semibold uppercase tracking-[0.24em]"
          >
            <span
              className={
                index % 2 === 0
                  ? 'text-[#2F6B45] dark:text-nath-mint/85'
                  : 'text-[#BE185D] dark:text-nath-pink/85'
              }
            >
              {item}
            </span>
            <span className="text-light-on-surface-variant/40 dark:text-white/25">◆</span>
          </span>
        ))}
      </div>
    </div>
  );
}
