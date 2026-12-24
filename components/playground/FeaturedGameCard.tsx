'use client';

import React from 'react';
import Image from 'next/image';
import { ArrowRight, Layers, Play, Sparkles, Trophy } from 'lucide-react';
import {
  DIFFICULTIES,
  DIFFICULTY_MAP,
  ROMAN_TIERS,
  collectionDepth,
  collectionTier,
} from '@/lib/playground/data';
import { formatScore } from '@/lib/playground/scoring';
import type { DifficultyId } from '@/lib/playground/types';

interface FeaturedGameCardProps {
  difficulty: DifficultyId;
  bestScore?: number;
  locked?: boolean;
  onPlay: () => void;
}

export function FeaturedGameCard({
  difficulty,
  bestScore,
  locked = false,
  onPlay,
}: FeaturedGameCardProps) {
  const config = DIFFICULTY_MAP[difficulty];
  const depth = collectionDepth(difficulty);
  const tier = collectionTier(depth);

  return (
    <article className="nathlee-card overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-5 p-5 sm:p-7 lg:col-span-5 lg:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="nathlee-eyebrow">Featured Game</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary/40 bg-secondary/10 px-2.5 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-on-surface dark:border-accent/35 dark:bg-accent/10 dark:text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary dark:bg-accent" />
                Live now
              </span>
            </div>

            <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-[0.92] tracking-tight text-light-on-surface dark:text-on-surface sm:text-5xl">
              NathLee
              <span className="block bg-gradient-to-r from-[#BE185D] via-[#DB2777] to-[#2F6B45] bg-clip-text text-transparent dark:from-[#F472B6] dark:via-[#F4A7D7] dark:to-[#5E9E6F]">
                Flip &amp; Match
              </span>
            </h2>
            <p className="mt-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">
              Also known as NathLee Memory Match
            </p>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              Flip the cards, find the matching pairs, and test how sharp your memory really is. One game, endless little rematches.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="nathlee-chip">
                <Layers className="h-3 w-3 text-light-accent-text dark:text-accent" />
                10 available pairs
              </span>
              <span className="nathlee-chip">
                <Sparkles className="h-3 w-3" />
                4 difficulty modes
              </span>
              <span className="nathlee-chip">Memory challenge</span>
            </div>
          </div>

          <div className="rounded-2xl border border-light-outline-variant bg-light-background/70 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.025]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
                Difficulty indicator
              </span>
              <span className="inline-flex items-center gap-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-light-on-surface dark:text-on-surface">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {config.label} · {config.pairs} pairs
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {DIFFICULTIES.map((entry) => {
                const active = entry.id === difficulty;
                return (
                  <span
                    key={entry.id}
                    className={`rounded-full border px-1.5 py-1 text-center font-label text-[8px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                      active
                        ? 'border-secondary bg-secondary/15 text-light-on-surface dark:border-accent dark:bg-accent/15 dark:text-white'
                        : 'border-light-outline-variant text-light-on-surface-variant dark:border-white/10 dark:text-on-surface-variant'
                    }`}
                  >
                    {entry.label}
                  </span>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
              <span>Collection depth</span>
              <span className="tabular-nums text-light-on-surface dark:text-on-surface">
                {depth}% · Tier {ROMAN_TIERS[tier - 1] ?? 'I'}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-light-surface-container dark:bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#F472B6] via-[#F4A7D7] to-[#5E9E6F] transition-[width] duration-700"
                style={{ width: `${depth}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-light-outline-variant pt-4 dark:border-outline-variant sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full border border-light-outline-variant bg-light-surface-container text-light-accent-text dark:border-white/10 dark:bg-white/[0.04] dark:text-accent">
                <Trophy className="h-4 w-4" />
              </span>
              <span>
                <span className="block font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
                  Best score · {config.label}
                </span>
                <span className="mt-0.5 block font-display text-xl font-bold uppercase leading-none text-light-on-surface dark:text-on-surface">
                  {bestScore ? formatScore(bestScore) : 'No run yet'}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={onPlay}
              className="nathlee-btn-primary h-11 px-5 text-[10px]"
            >
              <Play className="h-3.5 w-3.5" />
              {locked ? 'Return to Game' : 'Play Game'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="relative border-t border-light-outline-variant bg-[#0C0C0E] p-4 dark:border-outline-variant lg:col-span-7 lg:border-l lg:border-t-0 lg:p-6">
          <div className="relative overflow-hidden rounded-[1.5rem] border border-white/10 shadow-[0_20px_60px_-24px_rgba(0,0,0,0.7)]">
            <div className="relative aspect-[16/9] w-full">
              <Image
                src="/images/Game/flip_and_match/flip&match_landscape.png"
                alt="NathLee Flip & Match game artwork showing the memory card game"
                fill
                sizes="(max-width: 1023px) 92vw, 58vw"
                className="object-cover"
                priority={false}
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
            </div>

            <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4">
              <div className="overflow-hidden rounded-2xl border border-white/20 bg-black/35 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.8)] backdrop-blur-md">
                <div className="flex items-center gap-2 border-b border-white/10 px-2.5 py-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F472B6]" aria-hidden="true" />
                  <span className="font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-white/80">Live preview</span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- GIF preview must preserve animation. */}
                <img
                  src="/images/Game/flip_and_match/nathlee_flip_and_match.gif"
                  alt="Animated preview of NathLee Flip & Match gameplay"
                  loading="lazy"
                  decoding="async"
                  className="h-24 w-40 object-cover sm:h-28 sm:w-48"
                />
              </div>
            </div>

            <div className="absolute right-3 top-3 sm:right-4 sm:top-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 py-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.14em] text-white/85 backdrop-blur-md">
                <Sparkles className="h-3 w-3 text-[#F9A8D4]" />
                NathLee Memory Match
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-label text-[9px] font-semibold uppercase tracking-[0.16em] text-white/65">
            <span>Memory Matching Card Game</span>
            <span className="text-[#A5F3C4]">Flip · Match · Collect</span>
          </div>
        </div>
      </div>
    </article>
  );
}
