'use client';

import React from 'react';
import { Check, Gem, Lock, Sparkles } from 'lucide-react';
import {
  COLLECTIONS,
  GAME_ITEMS,
  ROMAN_TIERS,
  collectionTier,
} from '@/lib/playground/data';
import { ItemArtwork } from './CardFaces';

interface CollectionCabinetProps {
  discoveries: string[];
  hydrated: boolean;
}

export function CollectionCabinet({ discoveries, hydrated }: CollectionCabinetProps) {
  const known = new Set(discoveries);
  const count = hydrated ? discoveries.length : 0;
  const percent = (count / GAME_ITEMS.length) * 100;
  const tier = collectionTier(percent);
  const complete = count === GAME_ITEMS.length;

  const nathanCount = GAME_ITEMS.filter(
    (item) => item.collection === 'nathan' && known.has(item.id)
  ).length;
  const gehleeCount = GAME_ITEMS.filter(
    (item) => item.collection === 'gehlee' && known.has(item.id)
  ).length;

  return (
    <div className="nathlee-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full border border-light-outline-variant bg-light-surface-container text-light-accent-text dark:border-white/10 dark:bg-white/[0.04] dark:text-accent">
            <Gem className="h-4 w-4" />
          </span>
          <div>
            <span className="font-label text-[9px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
              Collection tracker
            </span>
            <h2 className="font-display text-xl font-bold uppercase leading-none tracking-tight text-light-on-surface dark:text-on-surface">
              Collection Cabinet
            </h2>
          </div>
        </div>
        <span className="rounded-full border border-light-outline-variant bg-light-surface-container/60 px-2.5 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.1em] tabular-nums text-light-on-surface-variant dark:border-white/10 dark:bg-white/[0.04] dark:text-on-surface-variant">
          {hydrated ? `${count} / ${GAME_ITEMS.length}` : '···'}
        </span>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between gap-2 font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
          <span>Discovery progress</span>
          <span className="tabular-nums text-light-on-surface dark:text-on-surface">
            {hydrated ? `${Math.round(percent)}%` : '···'} ·{' '}
            {tier > 0 ? `Tier ${ROMAN_TIERS[tier - 1]}` : 'Unranked'}
          </span>
        </div>
        <div
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-light-surface-container dark:bg-white/10"
          role="progressbar"
          aria-label="Collection discovery progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#F472B6] via-[#F4A7D7] to-[#5E9E6F] transition-[width] duration-700"
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between" aria-hidden="true">
          {ROMAN_TIERS.map((roman, index) => (
            <span
              key={roman}
              className={`font-label text-[7px] font-semibold uppercase tracking-[0.08em] ${
                index < tier
                  ? 'text-light-accent-text dark:text-accent'
                  : 'text-light-on-surface-variant/50 dark:text-on-surface-variant/40'
              }`}
            >
              {roman}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-5 gap-1.5">
        {GAME_ITEMS.map((item) => {
          const unlocked = known.has(item.id);
          return (
            <span
              key={item.id}
              className={`relative aspect-square overflow-hidden rounded-lg border transition-colors duration-300 ${
                unlocked
                  ? 'border-light-accent-text/40 dark:border-accent/40'
                  : 'border-light-outline-variant dark:border-white/[0.08]'
              }`}
            >
              <span
                className={`absolute inset-1 transition-all duration-300 ${
                  unlocked
                    ? 'opacity-100'
                    : 'opacity-25 grayscale'
                }`}
              >
                <ItemArtwork item={item} sizes="(max-width: 640px) 14vw, 64px" />
              </span>

              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <span className="absolute inset-x-0 bottom-0 truncate px-1 pb-0.5 text-center font-label text-[6px] font-semibold uppercase tracking-[0.06em] text-white/85">
                {item.name}
              </span>

              {unlocked ? (
                <span className="absolute right-0.5 top-0.5 grid h-3 w-3 place-items-center rounded-full bg-[#5E9E6F] text-[#0A0A0A]">
                  <Check className="h-2 w-2" strokeWidth={3.4} />
                </span>
              ) : (
                <span className="absolute right-0.5 top-0.5 grid h-3 w-3 place-items-center rounded-full bg-black/60 text-white/70">
                  <Lock className="h-2 w-2" />
                </span>
              )}
            </span>
          );
        })}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 font-label text-[8px] font-semibold uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-on-surface-variant">
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#5E9E6F]" />
          {COLLECTIONS.nathan.label} {nathanCount}/5
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F472B6]" />
          {COLLECTIONS.gehlee.label} {gehleeCount}/5
        </span>
        <span className="inline-flex items-center gap-1 text-light-on-surface-variant/70 dark:text-on-surface-variant/60">
          <Sparkles className="h-2.5 w-2.5" />
          Unlock by matching
        </span>
      </div>

      {complete && (
        <div className="mt-3 rounded-xl border border-[#5E9E6F]/40 bg-gradient-to-r from-[#F472B6]/10 via-transparent to-[#5E9E6F]/15 px-3 py-2 text-center">
          <span className="font-display text-sm font-bold uppercase tracking-wide text-[#2F6B45] dark:text-[#5E9E6F]">
            Collection complete
          </span>
          <span className="mt-0.5 block text-[10px] leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            All ten pairs discovered across your rounds. The cabinet is yours.
          </span>
        </div>
      )}
    </div>
  );
}
