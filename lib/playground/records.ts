import { DIFFICULTIES, DIFFICULTY_IDS, ROMAN_TIERS, collectionTier } from './data';
import { formatAccuracy, formatDuration, formatScore } from './scoring';
import type {
  DifficultyId,
  GameResult,
  LeaderboardEntry,
  PlayerStatistics,
} from './types';

/** Highest score first, then accuracy, then the faster clear. */
export function compareRuns(a: LeaderboardEntry, b: LeaderboardEntry): number {
  if (b.score !== a.score) return b.score - a.score;
  if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
  if (a.elapsedMs !== b.elapsedMs) return a.elapsedMs - b.elapsedMs;
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
}

export function sortLeaderboard(runs: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...runs].sort(compareRuns);
}

export function startOfCurrentWeek(now = new Date()): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const offset = (start.getDay() + 6) % 7; // Monday-based week
  start.setDate(start.getDate() - offset);
  return start;
}

export function isThisWeek(isoDate: string, now = new Date()): boolean {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return false;
  return date >= startOfCurrentWeek(now) && date <= now;
}

export function weeklyRuns(runs: LeaderboardEntry[], now = new Date()): LeaderboardEntry[] {
  return sortLeaderboard(runs.filter((run) => isThisWeek(run.createdAt, now)));
}

export function personalBests(
  runs: LeaderboardEntry[]
): Partial<Record<DifficultyId, LeaderboardEntry>> {
  const bests: Partial<Record<DifficultyId, LeaderboardEntry>> = {};
  for (const run of sortLeaderboard(runs)) {
    if (!bests[run.difficulty]) bests[run.difficulty] = run;
  }
  return bests;
}

export function bestScoresByDifficulty(
  runs: LeaderboardEntry[]
): Record<DifficultyId, number | undefined> {
  const bests = personalBests(runs);
  return Object.fromEntries(
    DIFFICULTY_IDS.map((id) => [id, bests[id]?.score])
  ) as Record<DifficultyId, number | undefined>;
}

export function computePlayerStatistics(runs: LeaderboardEntry[]): PlayerStatistics {
  if (runs.length === 0) {
    return {
      totalGames: 0,
      totalMatches: 0,
      highestScore: 0,
      bestAccuracy: 0,
      fastestCompletionMs: null,
      fastestDifficulty: null,
      favoriteDifficulty: null,
    };
  }

  let totalMatches = 0;
  let highestScore = 0;
  let bestAccuracy = 0;
  let fastest = runs[0];
  const counts = new Map<DifficultyId, number>();

  for (const run of runs) {
    totalMatches += run.matches;
    highestScore = Math.max(highestScore, run.score);
    bestAccuracy = Math.max(bestAccuracy, run.accuracy);
    if (run.elapsedMs < fastest.elapsedMs) fastest = run;
    counts.set(run.difficulty, (counts.get(run.difficulty) ?? 0) + 1);
  }

  let favorite: DifficultyId | null = null;
  let favoriteCount = -1;
  for (const config of DIFFICULTIES) {
    const count = counts.get(config.id) ?? 0;
    if (count > favoriteCount) {
      favorite = config.id;
      favoriteCount = count;
    }
  }

  return {
    totalGames: runs.length,
    totalMatches,
    highestScore,
    bestAccuracy,
    fastestCompletionMs: fastest.elapsedMs,
    fastestDifficulty: fastest.difficulty,
    favoriteDifficulty: favorite,
  };
}

export function discoveryTier(discoveryCount: number): string {
  const tier = collectionTier((discoveryCount / 10) * 100);
  return tier === 0 ? 'Unranked' : `Tier ${ROMAN_TIERS[tier - 1]}`;
}

export function buildShareText(result: GameResult, origin?: string): string {
  const difficulty = DIFFICULTIES.find((entry) => entry.id === result.difficulty);
  const url = origin ? `${origin}/playground` : '/playground';
  return [
    `NATHLEE FLIP & MATCH · ${difficulty?.label ?? result.difficulty.toUpperCase()}`,
    `${result.performance.label.toUpperCase()} · ${formatScore(result.score)} pts`,
    `${formatAccuracy(result.accuracy)} accuracy · ${formatDuration(result.elapsedMs)} · ${result.moves} moves`,
    `Play at ${url}`,
  ].join('\n');
}
