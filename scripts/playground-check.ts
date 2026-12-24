/**
 * Temporary verification script for the Flip & Match engine.
 * Run with tsc + node; deleted after verification.
 */
import assert from 'node:assert/strict';
import {
  DIFFICULTIES,
  GAME_ITEMS,
  buildDeck,
  collectionDepth,
  collectionTier,
  pickHintPair,
  shuffle,
} from '../lib/playground/data';
import {
  accuracyFor,
  computeCompletionBonus,
  getPerformanceRating,
  matchPointsFor,
  streakBonusFor,
} from '../lib/playground/scoring';
import {
  computePlayerStatistics,
  isThisWeek,
  personalBests,
  sortLeaderboard,
} from '../lib/playground/records';
import {
  createDefaultStore,
  loadPlaygroundStore,
  savePlaygroundStore,
} from '../lib/playground/storage';
import type { LeaderboardEntry } from '../lib/playground/types';

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ok  ${name}`);
}

console.log('\nFlip & Match engine checks');

check('all ten unique items have real asset paths', () => {
  assert.equal(GAME_ITEMS.length, 10);
  assert.equal(new Set(GAME_ITEMS.map((item) => item.id)).size, 10);
  assert.equal(new Set(GAME_ITEMS.map((item) => item.image)).size, 10);
  for (const item of GAME_ITEMS) {
    assert.match(item.image, /^\/images\/Game\/(Nathan|Gehlee)\/.+\.png$/);
  }
  assert.equal(GAME_ITEMS.filter((item) => item.collection === 'nathan').length, 5);
  assert.equal(GAME_ITEMS.filter((item) => item.collection === 'gehlee').length, 5);
});

for (const config of DIFFICULTIES) {
  check(`${config.id}: deck has ${config.pairs} pairs / ${config.pairs * 2} cards`, () => {
    const deck = buildDeck(config.id);
    assert.equal(deck.length, config.pairs * 2);
    assert.equal(new Set(deck.map((card) => card.id)).size, deck.length);
    const counts = new Map<string, number>();
    for (const card of deck) counts.set(card.itemId, (counts.get(card.itemId) ?? 0) + 1);
    assert.equal(counts.size, config.pairs);
    for (const count of counts.values()) assert.equal(count, 2);
    const collections = [...counts.keys()].map(
      (id) => GAME_ITEMS.find((item) => item.id === id)!.collection
    );
    assert.equal(collections.filter((entry) => entry === 'nathan').length, config.pairs / 2);
    assert.equal(collections.filter((entry) => entry === 'gehlee').length, config.pairs / 2);
  });
}

check('shuffle is a permutation and actually varies', () => {
  const input = Array.from({ length: 20 }, (_, index) => index);
  const first = shuffle(input);
  assert.deepEqual([...first].sort((a, b) => a - b), input);
  assert.deepEqual(input, Array.from({ length: 20 }, (_, index) => index));
  const orders = new Set(
    Array.from({ length: 30 }, () => buildDeck('expert').map((card) => card.id).join('|'))
  );
  assert.ok(orders.size > 1, 'expert deck order should vary between rounds');
});

check('hint picks a genuine hidden pair and stops when cleared', () => {
  const deck = buildDeck('normal');
  const pair = pickHintPair(deck, []);
  assert.ok(pair);
  const [a, b] = pair!;
  const cardA = deck.find((card) => card.id === a)!;
  const cardB = deck.find((card) => card.id === b)!;
  assert.notEqual(a, b);
  assert.equal(cardA.itemId, cardB.itemId);
  const allMatched = [...new Set(deck.map((card) => card.itemId))];
  assert.equal(pickHintPair(deck, allMatched), null);
});

check('accuracy is bounded and based on attempts', () => {
  assert.equal(accuracyFor(0, 0), 0);
  assert.equal(accuracyFor(4, 4), 100);
  assert.equal(accuracyFor(4, 8), 50);
  assert.equal(accuracyFor(6, 5), 100);
});

check('streak bonuses grow then cap', () => {
  assert.equal(streakBonusFor(1), 0);
  assert.equal(streakBonusFor(2), 25);
  assert.equal(streakBonusFor(3), 50);
  assert.equal(streakBonusFor(10), 50);
  assert.equal(matchPointsFor(1), 100);
  assert.equal(matchPointsFor(4), 150);
});

check('performance scale follows 90 / 75 / 50 thresholds', () => {
  assert.equal(getPerformanceRating(100).key, 'master');
  assert.equal(getPerformanceRating(90).key, 'master');
  assert.equal(getPerformanceRating(89.9).key, 'sharp');
  assert.equal(getPerformanceRating(75).key, 'sharp');
  assert.equal(getPerformanceRating(74.9).key, 'rising');
  assert.equal(getPerformanceRating(50).key, 'rising');
  assert.equal(getPerformanceRating(49.9).key, 'practice');
  assert.equal(getPerformanceRating(0).key, 'practice');
});

check('completion bonus rewards speed, accuracy and difficulty', () => {
  const base = {
    difficulty: 'normal' as const,
    accuracy: 100,
    pairs: 6,
  };
  const fast = computeCompletionBonus({ ...base, elapsedMs: 40_000 });
  const slow = computeCompletionBonus({ ...base, elapsedMs: 200_000 });
  const sloppy = computeCompletionBonus({ ...base, accuracy: 40, elapsedMs: 40_000 });
  assert.ok(fast > slow);
  assert.ok(fast > sloppy);
  assert.ok(fast > 0);
  assert.equal(computeCompletionBonus({ ...base, elapsedMs: 999_999, accuracy: 0 }), 132);
  const expert = computeCompletionBonus({
    difficulty: 'expert',
    accuracy: 100,
    pairs: 10,
    elapsedMs: 120_000,
  });
  const easy = computeCompletionBonus({
    difficulty: 'easy',
    accuracy: 100,
    pairs: 4,
    elapsedMs: 60_000,
  });
  assert.ok(expert > easy);
});

check('collection depth and tiers track the deck', () => {
  assert.deepEqual(DIFFICULTIES.map((entry) => collectionDepth(entry.id)), [40, 60, 80, 100]);
  assert.equal(collectionTier(0), 0);
  assert.equal(collectionTier(20), 1);
  assert.equal(collectionTier(21), 2);
  assert.equal(collectionTier(100), 5);
});

function run(overrides: Partial<LeaderboardEntry>): LeaderboardEntry {
  return {
    id: Math.random().toString(36).slice(2),
    playerName: 'Player One',
    difficulty: 'normal',
    pairs: 6,
    matches: 6,
    moves: 8,
    misses: 2,
    accuracy: 75,
    matchScore: 700,
    completionBonus: 300,
    score: 1000,
    bestStreak: 4,
    hintsUsed: 0,
    elapsedMs: 90_000,
    performance: getPerformanceRating(75),
    matchedItemIds: [],
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

check('leaderboard sorting and personal bests work', () => {
  const runs = [
    run({ score: 800, difficulty: 'easy' }),
    run({ score: 1200, difficulty: 'normal', accuracy: 90 }),
    run({ score: 1200, difficulty: 'hard', accuracy: 60 }),
  ];
  const sorted = sortLeaderboard(runs);
  assert.equal(sorted[0].accuracy, 90);
  const bests = personalBests(runs);
  assert.equal(bests.easy?.score, 800);
  assert.equal(bests.normal?.score, 1200);
  assert.equal(bests.hard?.score, 1200);
});

check('personal statistics aggregate real runs', () => {
  const now = new Date();
  const runs = [
    run({ difficulty: 'easy', matches: 4, score: 900, elapsedMs: 50_000 }),
    run({ difficulty: 'easy', matches: 4, score: 1100, elapsedMs: 40_000 }),
    run({ difficulty: 'expert', matches: 10, score: 2200, elapsedMs: 150_000 }),
  ];
  const stats = computePlayerStatistics(runs);
  assert.equal(stats.totalGames, 3);
  assert.equal(stats.totalMatches, 18);
  assert.equal(stats.highestScore, 2200);
  assert.equal(stats.fastestCompletionMs, 40_000);
  assert.equal(stats.favoriteDifficulty, 'easy');
  assert.ok(isThisWeek(now.toISOString(), now));
  assert.equal(isThisWeek(new Date(now.getTime() - 1000 * 60 * 60 * 24 * 30).toISOString(), now), false);
});

check('local storage round-trips and rejects malformed data', () => {
  const memory = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => memory.set(key, value),
    },
  };
  (globalThis as unknown as { window: unknown }).window = mockWindow;

  const store = createDefaultStore();
  store.playerName = '  Nat   Lee  ';
  store.discoveries = ['nathan-braid', 'not-a-real-item', 'gehlee-camera'];
  savePlaygroundStore(store);
  const loaded = loadPlaygroundStore();
  assert.equal(loaded.playerName, 'Nat Lee');
  assert.deepEqual(loaded.discoveries.sort(), ['gehlee-camera', 'nathan-braid']);

  memory.set('nathlee.playground.flip-match.v1', '{broken json');
  assert.equal(loadPlaygroundStore().runs.length, 0);

  delete (globalThis as unknown as { window?: unknown }).window;
});

console.log(`\nAll ${passed} checks passed.\n`);
