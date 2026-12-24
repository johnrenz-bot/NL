'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Lightbulb,
  LogOut,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandMark';
import { DIFFICULTY_MAP, ITEM_MAP } from '@/lib/playground/data';
import { formatScore } from '@/lib/playground/scoring';
import type {
  DifficultyId,
  GameResult,
  GameStatus,
} from '@/lib/playground/types';
import { CardBackFace } from './CardFaces';
import { DifficultySelector } from './DifficultySelector';
import { GameCompletionModal } from './GameCompletionModal';
import { GameControls } from './GameControls';
import { GameHUD } from './GameHUD';
import { MemoryCard } from './MemoryCard';
import { useFlipMatchGame } from './useFlipMatchGame';
import styles from './playground.module.css';

interface FlipMatchGameProps {
  difficulty: DifficultyId;
  onDifficultyChange: (difficulty: DifficultyId) => void;
  startToken: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  bestScores: Record<DifficultyId, number | undefined>;
  onResult: (result: GameResult) => void;
  onDiscover: (itemIds: string[]) => void;
  onStatusChange: (status: GameStatus) => void;
  onBackToPlayground: () => void;
}

export function FlipMatchGame({
  difficulty,
  onDifficultyChange,
  startToken,
  soundEnabled,
  onToggleSound,
  bestScores,
  onResult,
  onDiscover,
  onStatusChange,
  onBackToPlayground,
}: FlipMatchGameProps) {
  const game = useFlipMatchGame({ soundEnabled });
  const {
    status: gameStatus,
    difficulty: gameDifficulty,
    start: startGame,
    exit: exitGame,
    setDifficulty: applyDifficulty,
  } = game;
  const [exitConfirm, setExitConfirm] = useState(false);
  const resumeOnCancelRef = useRef(false);
  const handledStartTokenRef = useRef(0);

  useEffect(() => {
    onStatusChange(gameStatus);
  }, [gameStatus, onStatusChange]);

  // Keep the arcade in sync when the featured card changes the difficulty.
  useEffect(() => {
    if (difficulty !== gameDifficulty) applyDifficulty(difficulty);
  }, [difficulty, gameDifficulty, applyDifficulty]);

  // "Play Game" from the hero/featured card deals a fresh round.
  useEffect(() => {
    if (startToken === 0 || startToken === handledStartTokenRef.current) return;
    handledStartTokenRef.current = startToken;
    if (gameStatus === 'playing' || gameStatus === 'paused') return;
    startGame(difficulty);
  }, [startToken, difficulty, startGame, gameStatus]);

  const matchedItems = game.matchedItemIds;
  useEffect(() => {
    if (matchedItems.length > 0) onDiscover(matchedItems);
  }, [matchedItems, onDiscover]);

  const result = game.result;
  useEffect(() => {
    if (result) onResult(result);
  }, [result, onResult]);

  const handleDifficultyChange = useCallback(
    (next: DifficultyId) => {
      applyDifficulty(next);
      onDifficultyChange(next);
    },
    [applyDifficulty, onDifficultyChange]
  );

  const handlePlayAgain = useCallback(() => {
    startGame(gameDifficulty);
  }, [startGame, gameDifficulty]);

  const handleChangeDifficulty = useCallback(() => {
    exitGame();
  }, [exitGame]);

  const handleBackToPlayground = useCallback(() => {
    exitGame();
    onBackToPlayground();
  }, [exitGame, onBackToPlayground]);

  const requestExit = () => {
    if (game.status === 'playing') {
      game.pause();
      resumeOnCancelRef.current = true;
      setExitConfirm(true);
      return;
    }
    if (game.status === 'paused') {
      resumeOnCancelRef.current = false;
      setExitConfirm(true);
      return;
    }
    game.exit();
  };

  const cancelExit = () => {
    setExitConfirm(false);
    if (resumeOnCancelRef.current) game.resume();
    resumeOnCancelRef.current = false;
  };

  const confirmExit = () => {
    setExitConfirm(false);
    resumeOnCancelRef.current = false;
    game.exit();
  };

  const event = game.event;
  const announcement =
    event?.type === 'match'
      ? `Match found${event.itemId && ITEM_MAP[event.itemId] ? `: ${ITEM_MAP[event.itemId].name}` : ''}.`
      : event?.type === 'mismatch'
        ? 'No match. The cards will flip back.'
        : event?.type === 'win'
          ? 'All pairs matched. Round complete.'
          : event?.type === 'hint'
            ? 'Hint revealed.'
            : '';

  const config = DIFFICULTY_MAP[game.difficulty];
  const isExpert = game.pairs === 10;
  const gridClass = isExpert ? 'grid-cols-4 sm:grid-cols-5' : 'grid-cols-4';
  const boardWidthClass = isExpert ? styles.boardWide : styles.boardNarrow;
  const bestScore = bestScores[game.difficulty];

  return (
    <section id="flip-match" className="nathlee-shell scroll-mt-24 pb-12 sm:pb-16">
      <div className="flex flex-col gap-4 border-b border-light-outline-variant pb-5 dark:border-outline-variant sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 font-label text-[10px] font-semibold uppercase tracking-[0.2em] text-light-on-surface-variant dark:text-on-surface-variant">
            <span aria-hidden="true" className="h-px w-6 bg-[#F472B6]" />
            The Main Event · 01
          </span>
          <h2 className="nathlee-section-title mt-3">
            NathLee Memory Match,{' '}
            <span className="nathlee-editorial font-semibold italic normal-case text-[#BE185D] dark:text-[#F9A8D4]">
              keep them close.
            </span>
          </h2>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-light-on-surface-variant dark:text-on-surface-variant">
            Flip through the archive, pair up the keepsakes, and fill your
            collection cabinet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="nathlee-chip">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F472B6]" aria-hidden="true" />
            Flip · Match · Collect
          </span>
        </div>
      </div>

      <div className={`${styles.stage} mt-6`}>
        <span className={`${styles.stageGrain} nathlee-grain`} aria-hidden="true" />
        <span className={styles.stageGlowLime} aria-hidden="true" />
        <span className={styles.stageGlowPink} aria-hidden="true" />

        <div className={styles.stageTop}>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.05]">
              <BrandLogo variant="icon" className="!h-5 !w-auto" />
            </span>
            <span className="min-w-0">
              <span className={`${styles.arcadeTitle} block`}>Flip &amp; Match</span>
              <span className={`${styles.microLabel} mt-0.5 block`}>
                NathLee Playground · Series 01
              </span>
            </span>
          </div>

          <GameControls
            status={game.status}
            soundEnabled={soundEnabled}
            onToggleSound={onToggleSound}
            onPause={game.pause}
            onResume={game.resume}
            onRestart={game.restart}
            onExit={requestExit}
          />
        </div>

        <div className={styles.stageBody}>
          <p className="sr-only" role="status" aria-live="polite">
            <span key={event?.seq ?? 0}>{announcement}</span>
          </p>

          {game.status !== 'idle' && <GameHUD game={game} bestScore={bestScore} />}

          {game.status === 'idle' && (
            <div className={styles.lobby}>
              <div className={styles.lobbyVisual} aria-hidden="true">
                {[0, 1, 2, 3].map((index) => (
                  <span key={index} className={styles.lobbyDeckCard}>
                    <CardBackFace />
                  </span>
                ))}
              </div>

              <div className={styles.lobbyCopy}>
                <span className={styles.microLabel}>Round setup</span>
                <h3 className="mt-1 font-display text-2xl font-bold uppercase leading-none tracking-wide text-white sm:text-3xl">
                  Build your deck
                </h3>
                <p className="mt-2 max-w-lg text-xs leading-relaxed text-white/50 sm:text-sm">
                  Every card is a real piece from the NathLee archive. Choose a
                  difficulty, then match each collectible with its identical twin.
                </p>

                <div className="mt-4">
                  <DifficultySelector
                    value={game.difficulty}
                    onChange={handleDifficultyChange}
                    bestScores={bestScores}
                  />
                </div>

                <div className={styles.lobbyRuleList}>
                  <span className={styles.lobbyRule}>
                    <span className={styles.lobbyRuleIndex}>01</span>
                    Flip two cards per move. A pair must be the same item from the
                    same collection.
                  </span>
                  <span className={styles.lobbyRule}>
                    <span className={styles.lobbyRuleIndex}>02</span>
                    Matches stay open. Misses flip back after a beat, and the board
                    locks while they do.
                  </span>
                  <span className={styles.lobbyRule}>
                    <span className={styles.lobbyRuleIndex}>03</span>
                    Streaks raise your match points. Hints are limited and cost 25
                    points each.
                  </span>
                </div>

                <div className={styles.lobbyActions}>
                  <button
                    type="button"
                    onClick={() => game.start(game.difficulty)}
                    className="nathlee-btn-primary h-11 px-5 text-[10px]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Deal the cards
                  </button>
                  <span className="inline-flex items-center gap-1.5 self-center text-[9px] font-semibold uppercase tracking-[0.12em] text-white/35">
                    <Sparkles className="h-3 w-3 text-[#F472B6]" />
                    Best {bestScore ? formatScore(bestScore) : 'no run yet'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {game.cards.length > 0 && (
            <div className={`${styles.boardShell} ${game.status !== 'idle' ? 'mt-4' : ''}`}>
              <div
                className={`${styles.board} ${boardWidthClass} ${gridClass}`}
                role="group"
                aria-label={`Memory card board with ${game.cards.length} cards`}
                aria-busy={game.resolving || undefined}
              >
                {game.cards.map((card, index) => {
                  const item = ITEM_MAP[card.itemId];
                  if (!item) return null;
                  const matched = game.matchedItemIds.includes(card.itemId);
                  const hinted = game.hintCardIds.includes(card.id);
                  const faceUp =
                    matched || hinted || game.flippedIds.includes(card.id);
                  const mismatched =
                    game.resolving && game.flippedIds.includes(card.id);
                  const disabled =
                    game.status !== 'playing' ||
                    game.resolving ||
                    game.hintCardIds.length > 0 ||
                    game.flippedIds.length >= 2;

                  return (
                    <MemoryCard
                      key={card.id}
                      card={card}
                      item={item}
                      index={index}
                      total={game.cards.length}
                      faceUp={faceUp}
                      matched={matched}
                      hinted={hinted}
                      mismatched={mismatched}
                      disabled={disabled}
                      onFlip={game.flip}
                    />
                  );
                })}
              </div>

              {game.status === 'paused' && !exitConfirm && (
                <div className={styles.boardOverlay}>
                  <div className={styles.overlayCard}>
                    <span className={styles.overlayGlyph}>
                      <Pause className="h-5 w-5" />
                    </span>
                    <span className={styles.overlayEyebrow}>Round paused</span>
                    <span className={styles.overlayTitle}>Take a breather</span>
                    <span className={styles.overlayText}>
                      The clock is stopped while you&apos;re away. Resume whenever
                      you&apos;re ready.
                    </span>
                    <div className={styles.overlayActions}>
                      <button
                        type="button"
                        onClick={game.resume}
                        className="nathlee-btn-primary h-10 px-4 text-[9px]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Resume round
                      </button>
                      <div className={styles.overlayActionsRow}>
                        <button
                          type="button"
                          onClick={game.restart}
                          className="nathlee-btn-secondary h-9 px-3.5 text-[9px]"
                        >
                          Restart
                        </button>
                        <button
                          type="button"
                          onClick={requestExit}
                          className="nathlee-btn-secondary h-9 px-3.5 text-[9px]"
                        >
                          Exit
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {exitConfirm && (
                <div className={styles.boardOverlay} style={{ zIndex: 14 }}>
                  <div className={styles.overlayCard}>
                    <span className={styles.overlayGlyph}>
                      <LogOut className="h-5 w-5" />
                    </span>
                    <span className={styles.overlayEyebrow}>Leave round</span>
                    <span className={styles.overlayTitle}>Discard this run?</span>
                    <span className={styles.overlayText}>
                      The round will end and this score will not be saved to your
                      leaderboard.
                    </span>
                    <div className={styles.overlayActions}>
                      <button
                        type="button"
                        onClick={confirmExit}
                        className="nathlee-btn-primary h-10 px-4 text-[9px]"
                      >
                        Leave round
                      </button>
                      <button
                        type="button"
                        onClick={cancelExit}
                        className="nathlee-btn-secondary h-10 px-4 text-[9px]"
                      >
                        Keep playing
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {game.status === 'playing' && (
            <>
              <div className={styles.hintBar}>
                <button
                  type="button"
                  onClick={game.useHint}
                  disabled={!game.canUseHint}
                  className={styles.hintButton}
                  title={
                    game.hintsRemaining > 0
                      ? 'Reveal one matching pair'
                      : 'No hints left this round'
                  }
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  Hint
                  <span className={styles.hintCost}>−25 pts</span>
                </button>
                <span className={styles.hintCount}>{game.hintsRemaining} left this round</span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-white/30">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-[#F472B6]" />
                  Match two identical collectibles
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ArrowRight className="h-3 w-3" />
                  {game.remainingPairs} pairs left
                </span>
              </div>
            </>
          )}
        </div>

        <div className={styles.stageFooter}>
          <span>Flip · Match · Collect</span>
          <span>
            {game.status === 'idle'
              ? 'Pick a difficulty to begin'
              : game.status === 'complete'
                ? 'Round complete'
                : game.status === 'paused'
                  ? 'Paused'
                  : `${config.label} · ${game.remainingPairs} pairs remaining`}
          </span>
        </div>
      </div>

      <GameCompletionModal
        open={game.status === 'complete' && Boolean(game.result)}
        result={game.result}
        onPlayAgain={handlePlayAgain}
        onChangeDifficulty={handleChangeDifficulty}
        onBackToPlayground={handleBackToPlayground}
      />
    </section>
  );
}
