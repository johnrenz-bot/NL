import {
  PLAYGROUND_STORAGE_KEY,
  createDefaultStore,
  loadPlaygroundStore,
  savePlaygroundStore,
} from './storage';
import type { PlaygroundStore } from './types';

type Listener = () => void;

const listeners = new Set<Listener>();
let snapshot: PlaygroundStore | null = null;

export const SERVER_PLAYGROUND_SNAPSHOT: PlaygroundStore = createDefaultStore();

function emit(): void {
  for (const listener of listeners) listener();
}

export function getPlaygroundSnapshot(): PlaygroundStore {
  if (snapshot === null) snapshot = loadPlaygroundStore();
  return snapshot;
}

export function getServerPlaygroundSnapshot(): PlaygroundStore {
  return SERVER_PLAYGROUND_SNAPSHOT;
}

/** Subscribes to local updates and cross-tab storage changes. */
export function subscribePlaygroundStore(listener: Listener): () => void {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== PLAYGROUND_STORAGE_KEY) return;
    snapshot = loadPlaygroundStore();
    emit();
  };
  window.addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** Applies an update once, persists it, and notifies every subscriber. */
export function updatePlaygroundStore(
  updater: (previous: PlaygroundStore) => PlaygroundStore
): void {
  const previous = getPlaygroundSnapshot();
  const next = updater(previous);
  if (next === previous) return;
  snapshot = next;
  savePlaygroundStore(next);
  emit();
}
