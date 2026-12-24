'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { Play, Shuffle, Sparkles } from 'lucide-react';
import { SectionHeader } from '@/components/ui/PageHero';
import type { DifficultyId, GameStatus } from '@/lib/playground/types';
import { CollectionCabinet } from './CollectionCabinet';
import { ComingSoonGames } from './ComingSoonGames';
import { FeaturedGameCard } from './FeaturedGameCard';
import { FlipMatchGame } from './FlipMatchGame';
import { InteractiveMascotStage } from './InteractiveMascotStage';
import { Leaderboard } from './Leaderboard';
import { PlaygroundHero } from './PlaygroundHero';
import { PlayerStatistics } from './PlayerStatistics';
import { usePlaygroundProfile } from './usePlaygroundProfile';
import { EXPERIENCES, PlayableExperiences, type ExperienceId } from './PlayableExperiences';
import { NathLeeWrapped } from './wrapped/NathLeeWrapped';
import { WrappedEntryCard } from './wrapped/WrappedEntryCard';
import { useWrappedUserProfile } from './wrapped/useWrappedUserProfile';
import {
  DEFAULT_WRAPPED_SELECTIONS,
  buildWrappedResult,
  loadWrappedSelections,
  saveWrappedSelections,
  type WrappedPosterThemeId,
  type WrappedSelections,
} from '@/lib/playground/wrapped';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function PlaygroundPage() {
  const profile = usePlaygroundProfile();
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal');
  const [gameStatus, setGameStatus] = useState<GameStatus>('idle');
  const [startToken, setStartToken] = useState(0);
  const [surpriseGame, setSurpriseGame] = useState<ExperienceId | null>(null);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [wrappedSelections, setWrappedSelections] = useState<WrappedSelections>(
    DEFAULT_WRAPPED_SELECTIONS
  );
  const arcadeRef = useRef<HTMLDivElement>(null);

  // Real identity + live Wrapped result power the Option 1 landing preview.
  const wrappedUserProfile = useWrappedUserProfile();
  const wrappedResult = useMemo(
    () => buildWrappedResult(wrappedSelections),
    [wrappedSelections]
  );
  const wrappedStats = useMemo(
    () => ({
      totalGames: profile.hydrated ? profile.statistics.totalGames : 0,
      highestScore: profile.hydrated ? profile.statistics.highestScore : 0,
    }),
    [profile.hydrated, profile.statistics.highestScore, profile.statistics.totalGames]
  );

  // Restore the last saved Wrapped picks (including poster theme) once mounted,
  // so the landing preview mirrors what the story will open with. Reading
  // localStorage after mount (instead of during render) keeps SSR hydration
  // deterministic.
  useEffect(() => {
    const saved = loadWrappedSelections();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage
    if (saved) setWrappedSelections(saved);
  }, []);

  const handleOpenWrapped = useCallback(() => {
    const saved = loadWrappedSelections();
    if (saved) setWrappedSelections(saved);
    setWrappedOpen(true);
  }, []);

  const handlePosterThemeChange = useCallback((posterTheme: WrappedPosterThemeId) => {
    setWrappedSelections((previous) => {
      if (previous.posterTheme === posterTheme) return previous;
      const next: WrappedSelections = { ...previous, posterTheme };
      saveWrappedSelections(next);
      return next;
    });
  }, []);

  const scrollToArcade = useCallback(() => {
    arcadeRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }, []);

  const handlePlay = useCallback(() => {
    setStartToken((token) => token + 1);
    scrollToArcade();
  }, [scrollToArcade]);

  const handleExplore = useCallback(() => {
    document.getElementById('game-library')?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }, []);

  const handleSurprise = useCallback(() => {
    const choices = EXPERIENCES.map((experience) => experience.id);
    setSurpriseGame(choices[Math.floor(Math.random() * choices.length)]);
  }, []);

  const clearSurprise = useCallback(() => setSurpriseGame(null), []);

  const handleBackToPlayground = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }, []);

  const roundActive = gameStatus === 'playing' || gameStatus === 'paused';
  const quickPlayCount = EXPERIENCES.length - 1;

  return (
    <div>
      {/* 01. The NathLee Game Hub — MAIN PLAYGROUND HERO */}
      <PlaygroundHero onPlay={handlePlay} onExplore={handleExplore} />

      {/* 02. Welcome to the Playground — game.png (16:9 preserved) */}
      <section
        id="playground-intro"
        className="nathlee-shell pt-10 sm:pt-14"
        aria-label="Welcome to the Playground"
      >
        <div className="overflow-hidden rounded-[2rem] border border-light-outline-variant bg-[#09090b] text-white shadow-2xl dark:border-white/[0.1]">
          <div className="relative aspect-[16/9] w-full overflow-hidden">
            <Image
              src="/images/Game/Character/Poster/game.png"
              alt="NATHY and LEELIE racing in the NathLee Playground"
              width={1344}
              height={756}
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#0b0b0d] px-5 py-4 sm:px-7">
            <div>
              <span className="font-label text-[9px] font-bold uppercase tracking-[0.2em] text-[#5E9E6F]">
                Welcome to the Playground
              </span>
              <p className="mt-0.5 font-display text-xl font-bold uppercase tracking-wide text-white sm:text-2xl">
                An Interactive NathLee Fan Universe
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="#meet-nathy-leelie"
                className="nathlee-btn-primary h-10 px-5 text-[10px]"
              >
                Meet Nathy &amp; Leelie
              </a>
              <a
                href="#nathlee-wrapped-2026"
                className="inline-flex h-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] px-4 font-label text-[10px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:border-[#F472B6]/60 hover:text-[#F4A7D7]"
              >
                Wrapped 2026
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 03. Meet Nathy & Leelie — Interactive draggable companions */}
      <InteractiveMascotStage />

      {/* 04 & 05. Game Hub & Flip & Match — flip&match.png */}
      <section id="available-now" className="nathlee-shell scroll-mt-24 pt-12 sm:pt-16">
        <SectionHeader
          index="01"
          eyebrow="Available now"
          title={
            <>
              Ready to play,{' '}
              <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
                right now.
              </span>
            </>
          }
          description="Flip & Match is live and waiting, with quick-play extras on the shelf right below. Everything runs in your browser and saves to this device."
          action={
            <>
              <span className="nathlee-chip">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary" aria-hidden="true" />
                {quickPlayCount > 0
                  ? `01 live game · ${String(quickPlayCount).padStart(2, '0')} quick-play extras`
                  : '01 live game · memories & keepsakes'}
              </span>
              <button
                type="button"
                onClick={handleSurprise}
                className="nathlee-btn-secondary h-11 px-4 text-[10px]"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Surprise me
              </button>
            </>
          }
        />

        <div className="mt-6">
          <FeaturedGameCard
            difficulty={difficulty}
            bestScore={profile.bestScores[difficulty]}
            locked={roundActive}
            onPlay={handlePlay}
          />
        </div>
      </section>

      <PlayableExperiences
        onPlayMemory={handlePlay}
        initialSurprise={surpriseGame}
        onSurpriseConsumed={clearSurprise}
      />

      <div ref={arcadeRef}>
        <FlipMatchGame
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          startToken={startToken}
          soundEnabled={profile.store.soundEnabled}
          onToggleSound={profile.toggleSound}
          bestScores={profile.bestScores}
          onResult={profile.recordRun}
          onDiscover={profile.discoverItems}
          onStatusChange={setGameStatus}
          onBackToPlayground={handleBackToPlayground}
        />
      </div>

      <section className="nathlee-shell py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-light-outline-variant pb-5 dark:border-outline-variant">
          <div>
            <span className="nathlee-eyebrow">Records &amp; Collection</span>
            <h2 className="nathlee-section-title mt-2">The Scoreboard</h2>
          </div>
          <span className="nathlee-chip">
            <Sparkles className="h-3 w-3 text-light-accent-text dark:text-accent" />
            Saved locally · no account needed
          </span>
        </div>

        <div className="mt-6 grid items-start gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <Leaderboard
              runs={profile.store.runs}
              playerName={profile.store.playerName}
              hydrated={profile.hydrated}
              onPlayerNameChange={profile.setPlayerName}
              onResetPlayData={profile.resetPlayData}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
            <PlayerStatistics
              statistics={profile.statistics}
              hydrated={profile.hydrated}
            />
            <CollectionCabinet
              discoveries={profile.store.discoveries}
              hydrated={profile.hydrated}
            />
          </div>
        </div>
      </section>

      {/* 5. NathLee Wrapped 2026 — Original Design & AI Reimagined */}
      <WrappedEntryCard
        hasSavedResult={Boolean(wrappedSelections.era && wrappedSelections.energy)}
        designMode={wrappedSelections.designMode}
        posterTheme={wrappedSelections.posterTheme}
        result={wrappedResult}
        userProfile={wrappedUserProfile}
        stats={wrappedStats}
        onPosterThemeChange={handlePosterThemeChange}
        onSelectAndOpen={(mode) => {
          const saved = loadWrappedSelections();
          const next: WrappedSelections = {
            ...(saved ?? wrappedSelections),
            designMode: mode,
          };
          setWrappedSelections(next);
          saveWrappedSelections(next);
          setWrappedOpen(true);
        }}
      />

      {/* ============ COMING SOON ============ */}
      <ComingSoonGames />

      <section className="nathlee-shell pb-14 sm:pb-20">
        <div className="relative overflow-hidden rounded-3xl border border-light-outline-variant bg-light-surface/70 px-5 py-9 text-center dark:border-white/[0.08] dark:bg-white/[0.025] sm:px-8 sm:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-50 dark:opacity-30"
          />
          <div
            aria-hidden="true"
            className="nathlee-glow -left-16 top-0 h-48 w-48 bg-primary/20"
          />
          <div
            aria-hidden="true"
            className="nathlee-glow -right-10 bottom-0 h-48 w-48 bg-accent/15"
          />
          <div className="relative mx-auto max-w-xl">
            <span className="nathlee-eyebrow justify-center">One More Round?</span>
            <h2 className="nathlee-section-title mt-3">
              The Deck Is{' '}
              <span className="nathlee-editorial font-semibold normal-case text-light-accent-text dark:text-accent">
                Always Shuffled.
              </span>
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
              Every round is a new order, a new streak, and a new chance to fill
              the collection cabinet.
            </p>
            <button
              type="button"
              onClick={handlePlay}
              className="nathlee-btn-primary mt-5 h-11 px-5 text-[10px]"
            >
              <Play className="h-3.5 w-3.5" />
              Play Flip &amp; Match
            </button>
          </div>
        </div>
      </section>

      <NathLeeWrapped
        open={wrappedOpen}
        onClose={() => setWrappedOpen(false)}
        selections={wrappedSelections}
        onSelectionsChange={setWrappedSelections}
        stats={wrappedStats}
      />
    </div>
  );
}
