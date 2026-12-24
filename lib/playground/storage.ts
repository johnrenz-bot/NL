import { DIFFICULTY_IDS, DIFFICULTY_MAP, ITEM_MAP } from './data';
import { getPerformanceRating } from './scoring';
import type { DifficultyId, LeaderboardEntry, PlaygroundStore } from './types';

/**
 * The playground predates any online leaderboard schema, so records live on
 * this device only. Nothing here is presented as a global ranking.
 */
export const PLAYGROUND_STORAGE_KEY = 'nathlee.playground.flip-match.v1';
export const DEFAULT_PLAYER_NAME = 'Player One';
export const MAX_STORED_RUNS = 100;
export const MAX_PLAYER_NAME_LENGTH = 24;

export function createDefaultStore(): PlaygroundStore {
  return {
    version: 1,
    playerName: DEFAULT_PLAYER_NAME,
    soundEnabled: true,
    runs: [],
    discoveries: [],
  };
}

export function sanitizePlayerName(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_PLAYER_NAME;
  const clean = value.replace(/\s+/g, ' ').trim().slice(0, MAX_PLAYER_NAME_LENGTH);
  return clean || DEFAULT_PLAYER_NAME;
}

function finiteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isDifficulty(value: unknown): value is DifficultyId {
  return typeof value === 'string' && DIFFICULTY_IDS.includes(value as DifficultyId);
}

function sanitizeRun(raw: unknown): LeaderboardEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;

  if (!isDifficulty(record.difficulty)) return null;
  const createdAt = typeof record.createdAt === 'string' ? record.createdAt : '';
  if (!createdAt || Number.isNaN(new Date(createdAt).getTime())) return null;

  const pairs = clamp(Math.round(finiteNumber(record.pairs)), 1, 10);
  const matches = clamp(Math.round(finiteNumber(record.matches)), 0, pairs);
  const moves = clamp(Math.round(finiteNumber(record.moves)), matches, 10000);
  const accuracy = clamp(finiteNumber(record.accuracy), 0, 100);
  const score = Math.max(0, Math.round(finiteNumber(record.score)));
  const elapsedMs = clamp(Math.round(finiteNumber(record.elapsedMs)), 0, 86_400_000);
  const matchScore = Math.max(0, Math.round(finiteNumber(record.matchScore, score)));
  const completionBonus = Math.max(0, Math.round(finiteNumber(record.completionBonus, 0)));
  const bestStreak = clamp(Math.round(finiteNumber(record.bestStreak)), 0, pairs);
  const hintsUsed = clamp(Math.round(finiteNumber(record.hintsUsed)), 0, 99);
  const matchedItemIds = Array.isArray(record.matchedItemIds)
    ? record.matchedItemIds.filter(
        (id): id is string => typeof id === 'string' && Boolean(ITEM_MAP[id])
      )
    : [];

  return {
    id: typeof record.id === 'string' && record.id ? record.id : createRunId(),
    playerName: sanitizePlayerName(record.playerName),
    difficulty: record.difficulty,
    pairs,
    matches,
    moves,
    misses: clamp(Math.round(finiteNumber(record.misses)), 0, moves),
    accuracy,
    matchScore,
    completionBonus,
    score,
    bestStreak,
    hintsUsed,
    elapsedMs,
    performance: getPerformanceRating(accuracy),
    matchedItemIds: [...new Set(matchedItemIds)],
    createdAt,
  };
}

export function loadPlaygroundStore(): PlaygroundStore {
  if (typeof window === 'undefined') return createDefaultStore();

  try {
    const raw = window.localStorage.getItem(PLAYGROUND_STORAGE_KEY);
    if (!raw) return createDefaultStore();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createDefaultStore();
    const record = parsed as Record<string, unknown>;

    const runs = Array.isArray(record.runs)
      ? record.runs
          .map(sanitizeRun)
          .filter((run): run is LeaderboardEntry => Boolean(run))
          .slice(0, MAX_STORED_RUNS)
      : [];

    const discoveries = Array.isArray(record.discoveries)
      ? [
          ...new Set(
            record.discoveries.filter(
              (id): id is string => typeof id === 'string' && Boolean(ITEM_MAP[id])
            )
          ),
        ]
      : [];

    return {
      version: 1,
      playerName: sanitizePlayerName(record.playerName),
      soundEnabled: record.soundEnabled !== false,
      runs,
      discoveries,
    };
  } catch {
    return createDefaultStore();
  }
}

export function savePlaygroundStore(store: PlaygroundStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PLAYGROUND_STORAGE_KEY,
      JSON.stringify({ ...store, version: 1 })
    );
  } catch {
    // Storage can be unavailable (private mode, quota). The game still works.
  }
}

export function createRunId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function difficultyLabel(difficulty: DifficultyId): string {
  return DIFFICULTY_MAP[difficulty].label;
}
