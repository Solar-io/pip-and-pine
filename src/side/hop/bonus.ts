// The visitors' three games. Pure: a seed in, choices in, a grade out. No DOM and no clock.
export const GAMES = ['cups', 'stamps', 'orchard'] as const;
export type GameId = (typeof GAMES)[number];
export const visitors: Record<GameId, { who: 'magpie' | 'mole' | 'hedgehog'; name: string; title: string; how: string }> = {
  cups: { who: 'magpie', name: 'the Magpie', title: 'Magpie’s Cups', how: 'Watch where the acorn goes. Three rounds, each quicker.' },
  stamps: { who: 'mole', name: 'the Mole', title: 'Mole’s Sorting Desk', how: 'Find the six pairs of stamps before seven wrong tries run out.' },
  orchard: { who: 'hedgehog', name: 'the Hedgehog', title: 'Hedgehog’s Orchard', how: 'Move the basket under the acorns and away from the burrs.' },
};

const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
};
const pick = (roll: () => number, n: number) => Math.floor(roll() * n);

// ── Cups ──
export interface Shuffle {
  under: number; // the cup shown with the acorn
  swaps: [number, number][];
  pace: number; // milliseconds a swap takes
}
export function cups(seed: number): Shuffle[] {
  const roll = random(seed);
  return [
    [4, 620],
    [6, 480],
    [8, 370],
  ].map(([count, pace]) => {
    let last = '';
    const swaps: [number, number][] = [];
    while (swaps.length < count) {
      const a = pick(roll, 3),
        b = (a + 1 + pick(roll, 2)) % 3;
      const key = [a, b].sort().join();
      if (key === last) continue;
      last = key;
      swaps.push([a, b]);
    }
    return { under: pick(roll, 3), swaps, pace };
  });
}
export const found = (s: Shuffle) => s.swaps.reduce((at, [a, b]) => (at === a ? b : at === b ? a : at), s.under);
export const cupsGrade = (right: number) => (right >= 3 ? 3 : right === 2 ? 1 : 0);

// ── Stamps ──
export const MISSES = 7;
export interface Desk {
  cards: number[]; // twelve stamps, 0 to 5, each twice
  solved: boolean[];
  up: number[]; // face up and not yet a pair
  misses: number;
}
export function desk(seed: number): Desk {
  const roll = random(seed);
  const cards = Array.from({ length: 12 }, (_, i) => i >> 1);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = pick(roll, i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return { cards, solved: cards.map(() => false), up: [], misses: 0 };
}
export const deskOver = (d: Desk) => d.misses >= MISSES || d.solved.every(Boolean);
export function flip(d: Desk, i: number) {
  if (deskOver(d) || d.solved[i] || !(i in d.cards)) return;
  // A wrong pair stays up until the next tap, so there is all the time in the world to look.
  if (d.up.length === 2) d.up = [];
  if (d.up.includes(i)) return;
  d.up.push(i);
  if (d.up.length < 2) return;
  const [a, b] = d.up;
  if (d.cards[a] === d.cards[b]) {
    d.solved[a] = d.solved[b] = true;
    d.up = [];
  } else d.misses++;
}
export const deskGrade = (d: Desk) => (!d.solved.every(Boolean) ? 0 : d.misses <= 2 ? 3 : d.misses <= 4 ? 2 : 1);

// ── Orchard ──
export const ROWS = 5,
  DROPS = 16,
  TICK = 420; // milliseconds a row
export type Fruit = 'acorn' | 'burr';
export interface Orchard {
  waves: (Fruit | '')[][]; // one row of three lanes per step
  t: number; // steps taken
  lane: number;
  score: number;
}
export function orchard(seed: number): Orchard {
  const roll = random(seed);
  const waves: Orchard['waves'] = [];
  let lane = 1;
  for (let i = 0; i < DROPS; i++) {
    // Never where the last one fell, so the basket has to keep moving. There are two rows'
    // grace between acorns, and a tap goes straight to any lane.
    lane = (lane + 1 + pick(roll, 2)) % 3;
    const row: (Fruit | '')[] = ['', '', ''];
    row[lane] = 'acorn';
    if (roll() < 0.7) row[(lane + 1 + pick(roll, 2)) % 3] = 'burr';
    waves.push(row, ['', '', '']);
  }
  return { waves, t: 0, lane: 1, score: 0 };
}
// What hangs in the given row (0 at the top, ROWS - 1 at the basket) and lane.
export const fruit = (o: Orchard, row: number, lane: number) => o.waves[o.t - row - 1]?.[lane] ?? '';
export const orchardOver = (o: Orchard) => o.t >= o.waves.length + ROWS - 1;
export function fall(o: Orchard) {
  if (orchardOver(o)) return;
  o.t++;
  const caught = fruit(o, ROWS - 1, o.lane);
  if (caught === 'acorn') o.score++;
  else if (caught === 'burr') o.score = Math.max(0, o.score - 2);
}
export const orchardGrade = (o: Orchard) => (o.score >= 15 ? 3 : o.score >= 12 ? 2 : o.score >= 10 ? 1 : 0);
