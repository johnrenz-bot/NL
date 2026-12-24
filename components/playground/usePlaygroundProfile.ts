'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { DIFFICULTY_IDS, GAME_ITEMS } from '@/lib/playground/data';
import {
  getPlaygroundSnapshot,
  getServerPlaygroundSnapshot,
  subscribePlaygroundStore,
  updatePlaygroundStore,
} from '@/lib/playground/localStore';
import {
  bestScoresByDifficulty,
  computePlayerStatistics,
  personalBests,
} from '@/lib/playground/records';
import {
  MAX_STORED_RUNS,
  sanitizePlayerName,
} from '@/lib/playground/storage';
import type { DifficultyId, GameResult } from '@/lib/playground/types';

const ITEM_ORDER = new Map(GAME_ITEMS.map((item, index) => [item.id, index]));

function orderDiscoveries(ids: Iterable<string>): string[] {
  return [...ids].sort(
    (a, b) => (ITEM_ORDER.get(a) ?? 99) - (ITEM_ORDER.get(b) ?? 99)
  );
}

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Local-only player profile backed by localStorage through an external store.
 * No account, network call, or fabricated global ranking is involved.
 */
export function usePlaygroundProfile() {
  const store = useSyncExternalStore(
    subscribePlaygroundStore,
    getPlaygroundSnapshot,
    getServerPlaygroundSnapshot
  );
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    getClientSnapshot,
    getServerSnapshot
  );

  const setPlayerName = useCallback((name: string) => {
    updatePlaygroundStore((previous) => ({
      ...previous,
      playerName: sanitizePlayerName(name),
    }));
  }, []);

  const toggleSound = useCallback(() => {
    updatePlaygroundStore((previous) => ({
      ...previous,
      soundEnabled: !previous.soundEnabled,
    }));
  }, []);

  const recordRun = useCallback((result: GameResult) => {
    updatePlaygroundStore((previous) => {
      if (previous.runs.some((run) => run.id === result.id)) return previous;
      return {
        ...previous,
        runs: [
          { ...result, playerName: sanitizePlayerName(previous.playerName) },
          ...previous.runs,
        ].slice(0, MAX_STORED_RUNS),
      };
    });
  }, []);

  const discoverItems = useCallback((itemIds: string[]) => {
    if (itemIds.length === 0) return;
    updatePlaygroundStore((previous) => {
      const known = new Set(previous.discoveries);
      let changed = false;
      for (const id of itemIds) {
        if (!known.has(id)) {
          known.add(id);
          changed = true;
        }
      }
      if (!changed) return previous;
      return { ...previous, discoveries: orderDiscoveries(known) };
    });
  }, []);

  const resetPlayData = useCallback(() => {
    updatePlaygroundStore((previous) => ({
      ...previous,
      runs: [],
      discoveries: [],
    }));
  }, []);

  const statistics = useMemo(() => computePlayerStatistics(store.runs), [store.runs]);
  const bests = useMemo(() => personalBests(store.runs), [store.runs]);
  const bestScores = useMemo(() => bestScoresByDifficulty(store.runs), [store.runs]);
  const playedDifficulties = useMemo(
    () =>
      Object.fromEntries(
        DIFFICULTY_IDS.map((id) => [
          id,
          store.runs.filter((run) => run.difficulty === id).length,
        ])
      ) as Record<DifficultyId, number>,
    [store.runs]
  );

  return {
    store,
    hydrated,
    statistics,
    personalBests: bests,
    bestScores,
    playedDifficulties,
    setPlayerName,
    toggleSound,
    recordRun,
    discoverItems,
    resetPlayData,
  };
}

export type PlaygroundProfile = ReturnType<typeof usePlaygroundProfile>;
