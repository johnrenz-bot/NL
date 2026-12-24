import { DIFFICULTY_MAP } from './data';
import type { DifficultyId, PerformanceRating } from './types';

export const MATCH_POINTS = 100;
export const STREAK_STEP = 25;
export const MAX_STREAK_BONUS = 50;
export const HINT_PENALTY = 25;

/** Bonus points awarded for the current consecutive-match streak. */
export function streakBonusFor(streak: number): number {
  return Math.min(MAX_STREAK_BONUS, Math.max(0, streak - 1) * STREAK_STEP);
}

/** A match is worth a base 100 plus a streak bonus. */
export function matchPointsFor(streak: number): number {
  return MATCH_POINTS + streakBonusFor(streak);
}

/**
 * Accuracy is correct matches over completed attempts (a pair of flips).
 * It can never exceed 100% and ignores repeated clicks by construction.
 */
export function accuracyFor(matches: number, moves: number): number {
  if (moves <= 0) return 0;
  return Math.min(100, Math.max(0, (matches / moves) * 100));
}

export function formatAccuracy(accuracy: number): string {
  const rounded = Math.round(accuracy * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}%`;
}

export function formatScore(score: number): string {
  return new Intl.NumberFormat('en-US').format(Math.max(0, Math.round(score)));
}

export function formatDuration(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export const PERFORMANCE_RATINGS: PerformanceRating[] = [
  {
    key: 'master',
    label: 'Memory Master',
    blurb: 'Flawless recall. The deck never stood a chance.',
    minAccuracy: 90,
  },
  {
    key: 'sharp',
    label: 'Sharp Thinker',
    blurb: 'Quick eyes, clean matches, very few wrong turns.',
    minAccuracy: 75,
  },
  {
    key: 'rising',
    label: 'Rising Star',
    blurb: 'Solid memory with room to sharpen the streak.',
    minAccuracy: 50,
  },
  {
    key: 'practice',
    label: 'Keep Practicing',
    blurb: 'Every round teaches the deck. Go again.',
    minAccuracy: 0,
  },
];

export function getPerformanceRating(accuracy: number): PerformanceRating {
  return (
    PERFORMANCE_RATINGS.find((rating) => accuracy >= rating.minAccuracy) ??
    PERFORMANCE_RATINGS[PERFORMANCE_RATINGS.length - 1]
  );
}

export interface CompletionBonusInput {
  difficulty: DifficultyId;
  elapsedMs: number;
  accuracy: number;
  pairs: number;
}

/**
 * Completion reward: pairs cleared + accuracy + beating the par time,
 * scaled by difficulty. Hints are already deducted from the match score.
 */
export function computeCompletionBonus({
  difficulty,
  elapsedMs,
  accuracy,
  pairs,
}: CompletionBonusInput): number {
  const config = DIFFICULTY_MAP[difficulty];
  const seconds = elapsedMs / 1000;
  const timeBonus = Math.max(0, Math.round((config.parSeconds - seconds) * 2));
  const accuracyBonus = Math.round(Math.max(0, accuracy) * 2);
  const base = pairs * 20 + timeBonus + accuracyBonus;
  return Math.max(0, Math.round(base * config.scoreFactor));
}

export interface CompletionBonusParts {
  pairBonus: number;
  timeBonus: number;
  accuracyBonus: number;
  difficultyFactor: number;
}

/** The same formula as above, split apart for the results breakdown. */
export function completionBonusParts({
  difficulty,
  elapsedMs,
  accuracy,
  pairs,
}: CompletionBonusInput): CompletionBonusParts {
  const config = DIFFICULTY_MAP[difficulty];
  const seconds = elapsedMs / 1000;
  return {
    pairBonus: pairs * 20,
    timeBonus: Math.max(0, Math.round((config.parSeconds - seconds) * 2)),
    accuracyBonus: Math.round(Math.max(0, accuracy) * 2),
    difficultyFactor: config.scoreFactor,
  };
}
