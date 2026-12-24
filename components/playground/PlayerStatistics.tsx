'use client';

import React from 'react';
import {
  Gamepad2,
  Heart,
  Layers,
  Target,
  Timer,
  Trophy,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandMark';
import { DIFFICULTY_MAP } from '@/lib/playground/data';
import {
  formatAccuracy,
  formatDuration,
  formatScore,
} from '@/lib/playground/scoring';
import type { PlayerStatistics as PlayerStatisticsModel } from '@/lib/playground/types';

interface PlayerStatisticsProps {
  statistics: PlayerStatisticsModel;
  hydrated: boolean;
}

export function PlayerStatistics({ statistics, hydrated }: PlayerStatisticsProps) {
  const tiles = [
    {
      label: 'Rounds played',
      value: hydrated ? String(statistics.totalGames) : '···',
      sub: 'Completed games',
      icon: Gamepad2,
    },
    {
      label: 'Pairs matched',
      value: hydrated ? formatScore(statistics.totalMatches) : '···',
      sub: 'Across every round',
      icon: Layers,
    },
    {
      label: 'Highest score',
      value: hydrated ? formatScore(statistics.highestScore) : '···',
      sub: 'Personal record',
      icon: Trophy,
    },
    {
      label: 'Best accuracy',
      value: hydrated ? formatAccuracy(statistics.bestAccuracy) : '···',
      sub: 'Matches ÷ attempts',
      icon: Target,
    },
    {
      label: 'Fastest clear',
      value:
        hydrated && statistics.fastestCompletionMs !== null
          ? formatDuration(statistics.fastestCompletionMs)
          : hydrated
            ? '—'
            : '···',
      sub:
        statistics.fastestDifficulty
          ? DIFFICULTY_MAP[statistics.fastestDifficulty].label
          : 'No clear yet',
      icon: Timer,
    },
    {
      label: 'Favorite mode',
      value:
        hydrated && statistics.favoriteDifficulty
          ? DIFFICULTY_MAP[statistics.favoriteDifficulty].label
          : hydrated
            ? '—'
            : '···',
      sub: hydrated && statistics.favoriteDifficulty ? 'Most played' : 'No rounds yet',
      icon: Heart,
    },
  ] as const;

  return (
    <div className="nathlee-card flex h-full flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full border border-light-outline-variant bg-light-surface-container dark:border-white/10 dark:bg-white/[0.04]">
            <BrandLogo variant="icon" className="!h-5 !w-auto" />
          </span>
          <div>
            <span className="nathlee-eyebrow">Your Profile</span>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase leading-none tracking-tight text-light-on-surface dark:text-on-surface sm:text-3xl">
              Player Statistics
            </h2>
          </div>
        </div>
        <span className="rounded-full border border-light-outline-variant px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:border-white/10 dark:text-on-surface-variant">
          On this device
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <div
              key={tile.label}
              className="rounded-xl border border-light-outline-variant bg-light-background/60 p-2.5 dark:border-white/[0.07] dark:bg-white/[0.02]"
            >
              <span className="flex items-center gap-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant dark:text-on-surface-variant">
                <Icon className="h-3 w-3 text-light-accent-text dark:text-accent" />
                <span className="truncate">{tile.label}</span>
              </span>
              <span className="mt-1.5 block font-display text-xl font-bold leading-none tabular-nums text-light-on-surface dark:text-on-surface">
                {tile.value}
              </span>
              <span className="mt-1 block truncate font-label text-[7px] font-semibold uppercase tracking-[0.08em] text-light-on-surface-variant/70 dark:text-on-surface-variant/60">
                {tile.sub}
              </span>
            </div>
          );
        })}
      </div>

      {hydrated && statistics.totalGames === 0 && (
        <p className="mt-3 text-center text-[11px] leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
          Play your first round to start building your profile.
        </p>
      )}
    </div>
  );
}
