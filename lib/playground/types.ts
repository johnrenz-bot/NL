/** Shared typed models for the NathLee Playground: Flip & Match. */

export type CollectionId = 'nathan' | 'gehlee';
export type AccentTone = 'lime' | 'pink';
export type DifficultyId = 'easy' | 'normal' | 'hard' | 'expert';
export type GameStatus = 'idle' | 'playing' | 'paused' | 'complete';

export interface GameItem {
  /** Stable id used by cards, records, and the collection cabinet. */
  id: string;
  name: string;
  collection: CollectionId;
  /** Public path of the original transparent PNG. */
  image: string;
  tone: AccentTone;
}

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  pairs: number;
  hints: number;
  /** Target clear time used by the completion time bonus. */
  parSeconds: number;
  /** Scales the end-of-round completion bonus. */
  scoreFactor: number;
  tagline: string;
}

export interface GameCard {
  id: string;
  itemId: string;
}

export type GameEventType =
  | 'start'
  | 'flip'
  | 'match'
  | 'mismatch'
  | 'hint'
  | 'win'
  | 'pause'
  | 'resume'
  | 'exit';

export interface GameEvent {
  seq: number;
  type: GameEventType;
  itemId?: string;
}

export type PerformanceKey = 'master' | 'sharp' | 'rising' | 'practice';

export interface PerformanceRating {
  key: PerformanceKey;
  label: string;
  blurb: string;
  minAccuracy: number;
}

/** A finished round, before a player name is attached. */
export interface GameResult {
  id: string;
  difficulty: DifficultyId;
  pairs: number;
  matches: number;
  moves: number;
  misses: number;
  /** 0–100, one decimal max. */
  accuracy: number;
  /** Match points minus hint penalties. */
  matchScore: number;
  completionBonus: number;
  /** matchScore + completionBonus. */
  score: number;
  bestStreak: number;
  hintsUsed: number;
  elapsedMs: number;
  performance: PerformanceRating;
  matchedItemIds: string[];
  createdAt: string;
}

export interface LeaderboardEntry extends GameResult {
  playerName: string;
}

export interface PlaygroundStore {
  version: 1;
  playerName: string;
  soundEnabled: boolean;
  runs: LeaderboardEntry[];
  /** Item ids discovered across every completed match on this device. */
  discoveries: string[];
}

export interface PlayerStatistics {
  totalGames: number;
  totalMatches: number;
  highestScore: number;
  bestAccuracy: number;
  fastestCompletionMs: number | null;
  fastestDifficulty: DifficultyId | null;
  favoriteDifficulty: DifficultyId | null;
}

export type LeaderboardTab = 'all-time' | 'weekly' | 'personal-best';
