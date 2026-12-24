'use client';

import React from 'react';
import { DIFFICULTY_MAP } from '@/lib/playground/data';
import {
  formatAccuracy,
  formatDuration,
  formatScore,
} from '@/lib/playground/scoring';
import type { FlipMatchController } from './useFlipMatchGame';
import styles from './playground.module.css';

interface GameHUDProps {
  game: FlipMatchController;
  bestScore?: number;
}

export function GameHUD({ game, bestScore }: GameHUDProps) {
  const config = DIFFICULTY_MAP[game.difficulty];
  const pairs = game.pairs || config.pairs;
  const remaining = game.pairs ? game.remainingPairs : config.pairs;

  return (
    <div className={styles.hud}>
      <div className={styles.hudGrid}>
        <div className={`${styles.statTile} ${styles.statTilePink}`}>
          <span className={styles.statLabel}>Time</span>
          <span className={styles.statValue}>{formatDuration(game.displayElapsedMs)}</span>
          <span className={styles.statSub}>
            {game.status === 'paused'
              ? 'Paused'
              : game.status === 'complete'
                ? 'Final time'
                : 'Elapsed'}
          </span>
        </div>
        <div className={styles.statTile}>
          <span className={styles.statLabel}>Moves</span>
          <span className={styles.statValue}>{game.moves}</span>
          <span className={styles.statSub}>
            {game.misses} {game.misses === 1 ? 'miss' : 'misses'}
          </span>
        </div>
        <div className={`${styles.statTile} ${styles.statTileLime}`}>
          <span className={styles.statLabel}>Score</span>
          <span className={styles.statValue}>{formatScore(game.displayScore)}</span>
          <span className={styles.statSub}>Points</span>
        </div>
        <div className={styles.statTile}>
          <span className={styles.statLabel}>Pairs left</span>
          <span className={styles.statValue}>{remaining}</span>
          <span className={styles.statSub}>
            {game.matches}/{pairs} matched
          </span>
        </div>
      </div>

      <div className={styles.chipRow}>
        <span className={styles.hudChip}>
          <span className={styles.chipDotLime} />
          Accuracy <strong>{formatAccuracy(game.accuracy)}</strong>
        </span>
        <span className={styles.hudChip}>
          Streak <strong>{game.streak}</strong> · best <strong>{game.bestStreak}</strong>
        </span>
        <span className={styles.hudChip}>
          Hints <strong>{game.hintsRemaining}</strong> left
        </span>
        <span className={styles.hudChip}>
          <span className={styles.chipDotPink} />
          {config.label}
        </span>
        <span className={styles.hudChip}>
          Best <strong>{bestScore ? formatScore(bestScore) : '—'}</strong>
        </span>
      </div>

      <div>
        <div className={styles.progressMeta}>
          <span>Pair progress</span>
          <strong>
            {game.progressPercent}% · {game.matches}/{pairs}
          </strong>
        </div>
        <div
          className={`${styles.progressTrack} mt-1.5`}
          role="progressbar"
          aria-label="Matching pair progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={game.progressPercent}
        >
          <div
            className={styles.progressFill}
            style={{ width: `${game.progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
