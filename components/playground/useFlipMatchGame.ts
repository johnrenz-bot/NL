'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  DIFFICULTY_MAP,
  buildDeck,
  pickHintPair,
} from '@/lib/playground/data';
import {
  HINT_PENALTY,
  accuracyFor,
  computeCompletionBonus,
  getPerformanceRating,
  matchPointsFor,
} from '@/lib/playground/scoring';
import { createRunId } from '@/lib/playground/storage';
import { playgroundSound } from '@/lib/playground/sound';
import type {
  DifficultyId,
  GameCard,
  GameEvent,
  GameEventType,
  GameResult,
  GameStatus,
} from '@/lib/playground/types';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

interface GameState {
  status: GameStatus;
  difficulty: DifficultyId;
  cards: GameCard[];
  flippedIds: string[];
  matchedItemIds: string[];
  hintCardIds: string[];
  moves: number;
  matches: number;
  misses: number;
  streak: number;
  bestStreak: number;
  score: number;
  hintsUsed: number;
  elapsedMs: number;
  resolving: boolean;
  round: number;
  event: GameEvent | null;
}

type GameAction =
  | { type: 'SET_DIFFICULTY'; difficulty: DifficultyId }
  | { type: 'START'; difficulty: DifficultyId; cards: GameCard[] }
  | { type: 'FLIP'; cardId: string }
  | { type: 'RESOLVE_MISMATCH' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'TICK'; elapsedMs: number }
  | { type: 'HINT'; cardIds: [string, string] }
  | { type: 'CLEAR_HINT' }
  | { type: 'EXIT' };

function createInitialState(difficulty: DifficultyId = 'normal'): GameState {
  return {
    status: 'idle',
    difficulty,
    cards: [],
    flippedIds: [],
    matchedItemIds: [],
    hintCardIds: [],
    moves: 0,
    matches: 0,
    misses: 0,
    streak: 0,
    bestStreak: 0,
    score: 0,
    hintsUsed: 0,
    elapsedMs: 0,
    resolving: false,
    round: 0,
    event: null,
  };
}

function nextEvent(
  state: GameState,
  type: GameEventType,
  itemId?: string
): GameEvent {
  return { seq: (state.event?.seq ?? 0) + 1, type, itemId };
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SET_DIFFICULTY': {
      if (state.status === 'playing' || state.status === 'paused') return state;
      if (state.status === 'idle' && state.difficulty === action.difficulty) return state;
      return {
        ...createInitialState(action.difficulty),
        round: state.round + 1,
      };
    }

    case 'START': {
      return {
        ...createInitialState(action.difficulty),
        status: 'playing',
        cards: action.cards,
        round: state.round + 1,
        event: nextEvent(state, 'start'),
      };
    }

    case 'FLIP': {
      if (state.status !== 'playing' || state.resolving) return state;
      if (state.hintCardIds.length > 0) return state;
      if (state.flippedIds.length >= 2) return state;

      const card = state.cards.find((entry) => entry.id === action.cardId);
      if (!card) return state;
      if (state.flippedIds.includes(card.id)) return state;
      if (state.matchedItemIds.includes(card.itemId)) return state;

      if (state.flippedIds.length === 0) {
        return {
          ...state,
          flippedIds: [card.id],
          event: nextEvent(state, 'flip', card.itemId),
        };
      }

      const first = state.cards.find((entry) => entry.id === state.flippedIds[0]);
      if (!first) return state;

      const moves = state.moves + 1;

      if (first.itemId === card.itemId) {
        const matches = state.matches + 1;
        const streak = state.streak + 1;
        const complete = matches === state.cards.length / 2;
        return {
          ...state,
          flippedIds: [],
          matchedItemIds: [...state.matchedItemIds, card.itemId],
          matches,
          moves,
          streak,
          bestStreak: Math.max(state.bestStreak, streak),
          score: state.score + matchPointsFor(streak),
          status: complete ? 'complete' : state.status,
          event: nextEvent(state, complete ? 'win' : 'match', card.itemId),
        };
      }

      return {
        ...state,
        flippedIds: [first.id, card.id],
        moves,
        misses: state.misses + 1,
        streak: 0,
        resolving: true,
        event: nextEvent(state, 'mismatch', card.itemId),
      };
    }

    case 'RESOLVE_MISMATCH':
      if (!state.resolving) return state;
      return { ...state, flippedIds: [], resolving: false };

    case 'PAUSE':
      if (state.status !== 'playing') return state;
      return { ...state, status: 'paused', event: nextEvent(state, 'pause') };

    case 'RESUME':
      if (state.status !== 'paused') return state;
      return { ...state, status: 'playing', event: nextEvent(state, 'resume') };

    case 'TICK':
      if (state.status !== 'playing') return state;
      return { ...state, elapsedMs: action.elapsedMs };

    case 'HINT': {
      const config = DIFFICULTY_MAP[state.difficulty];
      if (state.status !== 'playing') return state;
      if (state.resolving || state.flippedIds.length > 0) return state;
      if (state.hintCardIds.length > 0) return state;
      if (state.hintsUsed >= config.hints) return state;
      return {
        ...state,
        hintCardIds: action.cardIds,
        hintsUsed: state.hintsUsed + 1,
        score: Math.max(0, state.score - HINT_PENALTY),
        event: nextEvent(state, 'hint'),
      };
    }

    case 'CLEAR_HINT':
      if (state.hintCardIds.length === 0) return state;
      return { ...state, hintCardIds: [] };

    case 'EXIT':
      return {
        ...createInitialState(state.difficulty),
        round: state.round + 1,
        event: nextEvent(state, 'exit'),
      };

    default:
      return state;
  }
}

interface UseFlipMatchGameOptions {
  soundEnabled?: boolean;
}

/**
 * The Flip & Match state machine. All transitions are reducer-guarded so a
 * rapid double click, a mismatch animation, or a paused board can never put
 * the game into an invalid state.
 */
export function useFlipMatchGame({ soundEnabled = true }: UseFlipMatchGameOptions = {}) {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    createInitialState('normal')
  );
  const [result, setResult] = useState<GameResult | null>(null);
  const clockRef = useRef({ accumulated: 0, startedAt: 0 });
  const finalizedRoundRef = useRef<number | null>(null);

  useEffect(() => {
    playgroundSound.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const start = useCallback((difficulty: DifficultyId) => {
    clockRef.current = { accumulated: 0, startedAt: nowMs() };
    finalizedRoundRef.current = null;
    setResult(null);
    dispatch({ type: 'START', difficulty, cards: buildDeck(difficulty) });
  }, []);

  const setDifficulty = useCallback((difficulty: DifficultyId) => {
    finalizedRoundRef.current = null;
    setResult(null);
    dispatch({ type: 'SET_DIFFICULTY', difficulty });
  }, []);

  const flip = useCallback((cardId: string) => {
    dispatch({ type: 'FLIP', cardId });
  }, []);

  const pause = useCallback(() => {
    if (state.status !== 'playing') return;
    const now = nowMs();
    clockRef.current.accumulated += Math.max(0, now - clockRef.current.startedAt);
    clockRef.current.startedAt = now;
    dispatch({ type: 'PAUSE' });
  }, [state.status]);

  const resume = useCallback(() => {
    if (state.status !== 'paused') return;
    clockRef.current.startedAt = nowMs();
    dispatch({ type: 'RESUME' });
  }, [state.status]);

  const restart = useCallback(() => {
    start(state.difficulty);
  }, [start, state.difficulty]);

  const exit = useCallback(() => {
    finalizedRoundRef.current = null;
    clockRef.current = { accumulated: 0, startedAt: 0 };
    setResult(null);
    dispatch({ type: 'EXIT' });
  }, []);

  const useHint = useCallback(() => {
    const pair = pickHintPair(state.cards, state.matchedItemIds);
    if (!pair) return;
    dispatch({ type: 'HINT', cardIds: pair });
  }, [state.cards, state.matchedItemIds]);

  // Timer: derived from timestamps so tab throttling never drifts the clock.
  useEffect(() => {
    if (state.status !== 'playing') return;
    const tick = () => {
      const elapsed =
        clockRef.current.accumulated +
        Math.max(0, nowMs() - clockRef.current.startedAt);
      dispatch({ type: 'TICK', elapsedMs: elapsed });
    };
    tick();
    const interval = window.setInterval(tick, 500);
    return () => window.clearInterval(interval);
  }, [state.status, state.round]);

  // Mismatch flip-back.
  useEffect(() => {
    if (!state.resolving) return;
    const timeout = window.setTimeout(() => {
      dispatch({ type: 'RESOLVE_MISMATCH' });
    }, 820);
    return () => window.clearTimeout(timeout);
  }, [state.resolving, state.round]);

  // Hint highlight clears itself.
  useEffect(() => {
    if (state.hintCardIds.length === 0) return;
    const timeout = window.setTimeout(() => {
      dispatch({ type: 'CLEAR_HINT' });
    }, 1200);
    return () => window.clearTimeout(timeout);
  }, [state.hintCardIds, state.round]);

  // Pause automatically when the tab goes away.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') pause();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [pause]);

  // Sound cues react to reducer events, never to raw clicks.
  useEffect(() => {
    const event = state.event;
    if (!event) return;
    switch (event.type) {
      case 'start':
        playgroundSound.play('start');
        break;
      case 'flip':
        playgroundSound.play('flip');
        break;
      case 'match':
        playgroundSound.play('match');
        break;
      case 'mismatch':
        playgroundSound.play('mismatch');
        break;
      case 'hint':
        playgroundSound.play('hint');
        break;
      case 'win':
        playgroundSound.play('win');
        break;
      case 'pause':
        playgroundSound.play('pause');
        break;
      case 'resume':
        playgroundSound.play('resume');
        break;
      case 'exit':
        break;
    }
  }, [state.event]);

  // Finalize exactly once per round with an exact elapsed time.
  useEffect(() => {
    if (state.status !== 'complete' || state.cards.length === 0) return;
    if (finalizedRoundRef.current === state.round) return;
    finalizedRoundRef.current = state.round;

    const elapsedMs = Math.max(
      0,
      Math.round(
        clockRef.current.accumulated +
          Math.max(0, nowMs() - clockRef.current.startedAt)
      )
    );
    clockRef.current.accumulated = elapsedMs;
    clockRef.current.startedAt = nowMs();

    const pairs = state.cards.length / 2;
    const accuracy = accuracyFor(state.matches, state.moves);
    const completionBonus = computeCompletionBonus({
      difficulty: state.difficulty,
      elapsedMs,
      accuracy,
      pairs,
    });

    setResult({
      id: createRunId(),
      difficulty: state.difficulty,
      pairs,
      matches: state.matches,
      moves: state.moves,
      misses: state.misses,
      accuracy,
      matchScore: state.score,
      completionBonus,
      score: state.score + completionBonus,
      bestStreak: state.bestStreak,
      hintsUsed: state.hintsUsed,
      elapsedMs,
      performance: getPerformanceRating(accuracy),
      matchedItemIds: state.matchedItemIds,
      createdAt: new Date().toISOString(),
    });
  }, [
    state.status,
    state.round,
    state.cards.length,
    state.matches,
    state.moves,
    state.misses,
    state.score,
    state.bestStreak,
    state.hintsUsed,
    state.difficulty,
    state.matchedItemIds,
  ]);

  const pairs = state.cards.length / 2;
  const remainingPairs = Math.max(0, pairs - state.matches);
  const accuracy = accuracyFor(state.matches, state.moves);
  const progressPercent =
    pairs > 0 ? Math.round((state.matches / pairs) * 100) : 0;
  const hintsRemaining = Math.max(
    0,
    DIFFICULTY_MAP[state.difficulty].hints - state.hintsUsed
  );
  const canUseHint =
    state.status === 'playing' &&
    !state.resolving &&
    state.flippedIds.length === 0 &&
    state.hintCardIds.length === 0 &&
    hintsRemaining > 0;

  return {
    ...state,
    result,
    pairs,
    remainingPairs,
    accuracy,
    progressPercent,
    hintsRemaining,
    canUseHint,
    displayElapsedMs: result?.elapsedMs ?? state.elapsedMs,
    displayScore: result?.score ?? state.score,
    canPause: state.status === 'playing',
    canResume: state.status === 'paused',
    start,
    setDifficulty,
    flip,
    pause,
    resume,
    restart,
    exit,
    useHint,
  };
}

export type FlipMatchController = ReturnType<typeof useFlipMatchGame>;
