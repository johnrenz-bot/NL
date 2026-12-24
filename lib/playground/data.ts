import type {
  AccentTone,
  CollectionId,
  DifficultyConfig,
  DifficultyId,
  GameCard,
  GameItem,
} from './types';

/**
 * The ten collectible items, using the original asset files and their exact
 * filenames. Both characters have a "Shoes" item, but they are different
 * artworks in different collections, so they are different pair ids.
 */
export const GAME_ITEMS: GameItem[] = [
  {
    id: 'nathan-braid',
    name: 'Braids',
    collection: 'nathan',
    image: '/images/Game/Nathan/braid.png',
    tone: 'lime',
  },
  {
    id: 'nathan-chain',
    name: 'Chain',
    collection: 'nathan',
    image: '/images/Game/Nathan/chain.png',
    tone: 'lime',
  },
  {
    id: 'nathan-guitar',
    name: 'Electric Guitar',
    collection: 'nathan',
    image: '/images/Game/Nathan/ElectrickGuitar.png',
    tone: 'lime',
  },
  {
    id: 'nathan-hoodie',
    name: 'Hoodie',
    collection: 'nathan',
    image: '/images/Game/Nathan/Hoodie.png',
    tone: 'lime',
  },
  {
    id: 'nathan-shoes',
    name: 'Chunky Sneakers',
    collection: 'nathan',
    image: '/images/Game/Nathan/Shoes.png',
    tone: 'lime',
  },
  {
    id: 'gehlee-camera',
    name: 'Camera',
    collection: 'gehlee',
    image: '/images/Game/Gehlee/camera.png',
    tone: 'pink',
  },
  {
    id: 'gehlee-lightstick',
    name: 'Lightstick',
    collection: 'gehlee',
    image: '/images/Game/Gehlee/Lighstick.png',
    tone: 'pink',
  },
  {
    id: 'gehlee-bear',
    name: 'Pink Bear',
    collection: 'gehlee',
    image: '/images/Game/Gehlee/PinkBear.png',
    tone: 'pink',
  },
  {
    id: 'gehlee-ribbon',
    name: 'Ribbon',
    collection: 'gehlee',
    image: '/images/Game/Gehlee/ribbon.png',
    tone: 'pink',
  },
  {
    id: 'gehlee-shoes',
    name: 'Platform Sneakers',
    collection: 'gehlee',
    image: '/images/Game/Gehlee/Shoes.png',
    tone: 'pink',
  },
];

export const ITEM_MAP: Record<string, GameItem> = Object.fromEntries(
  GAME_ITEMS.map((item) => [item.id, item])
);

export const COLLECTIONS: Record<
  CollectionId,
  { label: string; tone: AccentTone; blurb: string }
> = {
  nathan: {
    label: 'Nathan',
    tone: 'lime',
    blurb: 'Streetwear, shine, and stage-ready pieces.',
  },
  gehlee: {
    label: 'Gehlee',
    tone: 'pink',
    blurb: 'Soft camera flashes, ribbons, and light.',
  },
};

export const DIFFICULTIES: DifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    pairs: 4,
    hints: 3,
    parSeconds: 60,
    scoreFactor: 1,
    tagline: 'A gentle warm-up',
  },
  {
    id: 'normal',
    label: 'Normal',
    pairs: 6,
    hints: 2,
    parSeconds: 100,
    scoreFactor: 1.1,
    tagline: 'The sweet spot',
  },
  {
    id: 'hard',
    label: 'Hard',
    pairs: 8,
    hints: 2,
    parSeconds: 150,
    scoreFactor: 1.25,
    tagline: 'For sharp eyes',
  },
  {
    id: 'expert',
    label: 'Expert',
    pairs: 10,
    hints: 1,
    parSeconds: 210,
    scoreFactor: 1.4,
    tagline: 'The full collection',
  },
];

export const DIFFICULTY_IDS: DifficultyId[] = DIFFICULTIES.map((entry) => entry.id);

export const DIFFICULTY_MAP = Object.fromEntries(
  DIFFICULTIES.map((entry) => [entry.id, entry])
) as Record<DifficultyId, DifficultyConfig>;

export type RandomFn = () => number;

/** Cryptographically seeded random in the browser, with a safe fallback. */
export function randomFloat(): number {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const value = cryptoApi.getRandomValues(new Uint32Array(1))[0];
    return value / 4294967296;
  }
  return Math.random();
}

/** Unbiased-enough Fisher–Yates shuffle; never mutates the input. */
export function shuffle<T>(values: readonly T[], random: RandomFn = randomFloat): T[] {
  const next = [...values];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

/**
 * Builds a balanced deck: half the items from each collection, two identical
 * cards per item, then a full shuffle.
 */
export function buildDeck(
  difficulty: DifficultyId,
  random: RandomFn = randomFloat
): GameCard[] {
  const config = DIFFICULTY_MAP[difficulty];
  const perCollection = config.pairs / 2;
  const nathanPool = shuffle(
    GAME_ITEMS.filter((item) => item.collection === 'nathan'),
    random
  ).slice(0, perCollection);
  const gehleePool = shuffle(
    GAME_ITEMS.filter((item) => item.collection === 'gehlee'),
    random
  ).slice(0, perCollection);

  const chosen = shuffle([...nathanPool, ...gehleePool], random);
  const cards = chosen.flatMap((item) => [
    { id: `${item.id}--a`, itemId: item.id },
    { id: `${item.id}--b`, itemId: item.id },
  ]);

  return shuffle(cards, random);
}

/** Chooses a matching pair that is still hidden, for the limited hint system. */
export function pickHintPair(
  cards: GameCard[],
  matchedItemIds: string[],
  random: RandomFn = randomFloat
): [string, string] | null {
  const matched = new Set(matchedItemIds);
  const hiddenByItem = new Map<string, string[]>();

  for (const card of cards) {
    if (matched.has(card.itemId)) continue;
    const ids = hiddenByItem.get(card.itemId) ?? [];
    ids.push(card.id);
    hiddenByItem.set(card.itemId, ids);
  }

  const available = [...hiddenByItem.values()].filter((ids) => ids.length >= 2);
  if (available.length === 0) return null;

  const pair = available[Math.floor(random() * available.length)];
  return [pair[0], pair[1]];
}

/** Percentage of the ten-item collection used by a difficulty. */
export function collectionDepth(difficulty: DifficultyId): number {
  return Math.round((DIFFICULTY_MAP[difficulty].pairs / GAME_ITEMS.length) * 100);
}

/** 1–5 tier derived from a 0–100 collection percentage (20% per tier). */
export function collectionTier(percent: number): number {
  if (percent <= 0) return 0;
  return Math.min(5, Math.ceil(percent / 20));
}

export const ROMAN_TIERS = ['I', 'II', 'III', 'IV', 'V'] as const;

export function getItem(itemId: string): GameItem | undefined {
  return ITEM_MAP[itemId];
}

export function itemsForCollection(collection: CollectionId): GameItem[] {
  return GAME_ITEMS.filter((item) => item.collection === collection);
}
