'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Gamepad2,
  HardDrive,
  Info,
  Medal,
  Save,
  Trophy,
} from 'lucide-react';
import { DIFFICULTY_MAP } from '@/lib/playground/data';
import {
  compareRuns,
  personalBests,
  sortLeaderboard,
  weeklyRuns,
} from '@/lib/playground/records';
import {
  formatAccuracy,
  formatDuration,
  formatScore,
} from '@/lib/playground/scoring';
import { MAX_PLAYER_NAME_LENGTH } from '@/lib/playground/storage';
import type {
  DifficultyId,
  LeaderboardEntry,
  LeaderboardTab,
} from '@/lib/playground/types';

interface LeaderboardProps {
  runs: LeaderboardEntry[];
  playerName: string;
  hydrated: boolean;
  onPlayerNameChange: (name: string) => void;
  onResetPlayData: () => void;
}

const TABS: Array<{
  id: LeaderboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'all-time', label: 'All Time', icon: Trophy },
  { id: 'weekly', label: 'Weekly', icon: CalendarDays },
  { id: 'personal-best', label: 'Personal Best', icon: Medal },
];

const TAB_EMPTY: Record<LeaderboardTab, { title: string; body: string }> = {
  'all-time': {
    title: 'No runs yet',
    body: 'Finish a Flip & Match round and your score will land here.',
  },
  weekly: {
    title: 'Nothing this week yet',
    body: 'Rounds completed this week will appear in this view.',
  },
  'personal-best': {
    title: 'No personal bests yet',
    body: 'Clear any difficulty to lock in a personal record.',
  },
};

const RANK_CLASS = [
  'border-[#5E9E6F]/60 bg-[#5E9E6F]/10 text-[#2F6B45] dark:text-[#5E9E6F]',
  'border-[#F472B6]/60 bg-[#F472B6]/10 text-[#BE185D] dark:text-[#F472B6]',
  'border-light-outline bg-light-surface-container text-light-on-surface dark:border-white/20 dark:bg-white/10 dark:text-white',
];

function DifficultyDot({ difficulty }: { difficulty: DifficultyId }) {
  const className =
    difficulty === 'easy'
      ? 'bg-[#5E9E6F]'
      : difficulty === 'normal'
        ? 'bg-[#A5F3C4]'
        : difficulty === 'hard'
          ? 'bg-[#F472B6]'
          : 'bg-gradient-to-r from-[#F472B6] to-[#5E9E6F]';
  return <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${className}`} />;
}

export function Leaderboard({
  runs,
  playerName,
  hydrated,
  onPlayerNameChange,
  onResetPlayData,
}: LeaderboardProps) {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('all-time');
  const [resetConfirm, setResetConfirm] = useState(false);

  const entries = useMemo(() => {
    if (activeTab === 'all-time') return sortLeaderboard(runs).slice(0, 8);
    if (activeTab === 'weekly') return weeklyRuns(runs).slice(0, 8);
    return Object.values(personalBests(runs))
      .filter((run): run is LeaderboardEntry => Boolean(run))
      .sort(compareRuns);
  }, [activeTab, runs]);

  const emptyState = TAB_EMPTY[activeTab];

  const saveName = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('playerName') ?? '');
    const trimmed = value.replace(/\s+/g, ' ').trim();
    if (!trimmed || trimmed === playerName) return;
    onPlayerNameChange(trimmed);
  };

  return (
    <div className="nathlee-card flex h-full flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="nathlee-eyebrow">Records · Playground</span>
          <h2 className="mt-2 font-display text-3xl font-bold uppercase leading-none tracking-tight text-light-on-surface dark:text-on-surface sm:text-4xl">
            Leaderboard
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container/70 px-2.5 py-1 font-label text-[9px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:border-white/10 dark:bg-white/[0.04] dark:text-on-surface-variant">
          <HardDrive className="h-3 w-3" />
          Local device
        </span>
      </div>

      <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
        <Info className="mt-0.5 h-3 w-3 shrink-0" />
        Rankings come from rounds completed in this browser. No online account
        is connected, so there are no global rankings here.
      </p>

      <div
        role="group"
        aria-label="Leaderboard view"
        className="no-scrollbar mt-4 flex min-w-0 gap-1 overflow-x-auto rounded-full border border-light-outline-variant bg-light-surface-container/60 p-1 dark:border-white/10 dark:bg-white/[0.03]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={active}
              className={`nathlee-tab flex-1 justify-center whitespace-nowrap !px-2.5 !py-1.5 ${
                active
                  ? 'border-light-outline bg-light-surface !text-light-on-surface shadow-sm dark:border-white/15 dark:bg-white/[0.08] dark:!text-white'
                  : ''
              }`}
            >
              <Icon className="h-3 w-3" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {!hydrated ? (
        <div className="mt-4 flex flex-col gap-2" aria-busy="true" aria-label="Loading local records">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="skeleton-shimmer h-14 rounded-xl bg-light-surface-container dark:bg-white/[0.04]"
            />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-light-outline px-5 py-9 text-center dark:border-white/10">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-light-outline-variant bg-light-surface-container text-light-accent-text dark:border-white/10 dark:bg-white/[0.04] dark:text-accent">
            <Gamepad2 className="h-5 w-5" />
          </span>
          <p className="mt-3 font-title text-sm font-semibold text-light-on-surface dark:text-on-surface">
            {emptyState.title}
          </p>
          <p className="mt-1 max-w-[17rem] text-xs leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            {emptyState.body}
          </p>
        </div>
      ) : (
        <ol className="mt-4 flex flex-col gap-2">
          {entries.map((run, index) => (
            <li
              key={run.id}
              className="flex items-center gap-2.5 rounded-xl border border-light-outline-variant bg-light-background/60 px-2.5 py-2 dark:border-white/[0.07] dark:bg-white/[0.02]"
            >
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border font-display text-xs font-bold tabular-nums ${
                  RANK_CLASS[index] ?? RANK_CLASS[2]
                }`}
              >
                {String(index + 1).padStart(2, '0')}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate font-title text-[13px] font-semibold text-light-on-surface dark:text-on-surface">
                    {run.playerName}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface-container/60 px-1.5 py-0.5 font-label text-[7px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant dark:border-white/10 dark:bg-white/[0.05] dark:text-on-surface-variant">
                    <DifficultyDot difficulty={run.difficulty} />
                    {DIFFICULTY_MAP[run.difficulty].label}
                  </span>
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-label text-[8px] font-semibold uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-on-surface-variant">
                  <span>{formatAccuracy(run.accuracy)} acc</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDuration(run.elapsedMs)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {run.matches}/{run.pairs} pairs
                  </span>
                </span>
              </span>

              <span className="shrink-0 text-right">
                <span className="block font-display text-lg font-bold leading-none tabular-nums text-light-on-surface dark:text-on-surface">
                  {formatScore(run.score)}
                </span>
                <span className="mt-0.5 block font-label text-[7px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">
                  pts
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}

      {hydrated && entries.length > 0 && (
        <p className="mt-2 text-center font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant/70 dark:text-on-surface-variant/60">
          Showing {entries.length}
          {activeTab === 'personal-best' ? ' personal bests' : ' of your local runs'}
        </p>
      )}

      <form onSubmit={saveName} className="mt-5 border-t border-light-outline-variant pt-4 dark:border-outline-variant">
        <label htmlFor="playground-player-name" className="nathlee-field-label">
          Player name
        </label>
        <div className="flex gap-2">
          <input
            key={playerName}
            id="playground-player-name"
            name="playerName"
            className="nathlee-input !h-10"
            defaultValue={playerName}
            maxLength={MAX_PLAYER_NAME_LENGTH}
            placeholder="Player One"
            autoComplete="nickname"
          />
          <button
            type="submit"
            className="nathlee-btn-secondary h-10 shrink-0 px-3.5 text-[9px]"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>
        </div>
        <p className="mt-1.5 text-[10px] leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
          Shown on new records. Your name, runs, and collection stay in this
          browser&apos;s local storage.
        </p>
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-light-outline-variant pt-3 dark:border-outline-variant">
        <span className="font-label text-[8px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant/70 dark:text-on-surface-variant/60">
          Reset clears runs &amp; collection
        </span>
        {resetConfirm ? (
          <span className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onResetPlayData();
                setResetConfirm(false);
              }}
              className="rounded-full border border-[#DC2626]/40 bg-[#DC2626]/10 px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-[#DC2626] transition-colors hover:bg-[#DC2626]/15 dark:text-[#F87171]"
            >
              Confirm reset
            </button>
            <button
              type="button"
              onClick={() => setResetConfirm(false)}
              className="rounded-full border border-light-outline-variant px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant transition-colors hover:text-light-on-surface dark:border-white/10 dark:text-on-surface-variant dark:hover:text-white"
            >
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setResetConfirm(true)}
            className="rounded-full border border-light-outline-variant px-2.5 py-1 font-label text-[8px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant transition-colors hover:border-[#DC2626]/40 hover:text-[#DC2626] dark:border-white/10 dark:text-on-surface-variant dark:hover:text-[#F87171]"
          >
            Reset play data
          </button>
        )}
      </div>
    </div>
  );
}
