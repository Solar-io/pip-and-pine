// The computer climber across the pass, and the rows the two sides send each other.
import { seeded } from './grid';
import { cols, draw, drop, fits, rows, RUBBLE, settle, shapes, type Side } from './stack-board';

export const rivals = {
  // `clumsy` is the chance of a muddled drop; `keeps` rows are held back from each clear;
  // `ahead` is how many spots are weighed again with the next rock in mind.
  cub: { name: 'Cub', note: 'Slow and muddled, and your rocks fall gently. A good first race.', pace: 9, clumsy: 0.8, keeps: 1, ahead: 0, swaps: false },
  fox: { name: 'Fox', note: 'Tidy and steady. Clear two at once to hurry it.', pace: 2.8, clumsy: 0, keeps: 0, ahead: 4, swaps: false },
  owl: { name: 'Owl', note: 'Quick and careful. Very hard to beat.', pace: 2.2, clumsy: 0, keeps: 0, ahead: 36, swaps: true },
} as const;
export type Level = keyof typeof rivals;
export const MAX_OWED = 12;
const PER_LANDING = 4;

export interface Foe extends Side {
  x: number;
  rotation: number;
  /** Seconds spent on the rock it is holding. */
  time: number;
  /** Rows waiting to rise under it. */
  owed: number;
}

/** Puts waiting rows under a board, all with one gap. True if rocks were pushed out of the top. */
export function rise(s: Side, waiting: number) {
  const count = Math.min(PER_LANDING, waiting);
  const rng = seeded(s.seed);
  const gap = rng.roll(cols);
  s.seed = rng.seed;
  const spilled = s.board.splice(0, count * cols).some(Boolean);
  for (let i = 0; i < count * cols; i++) s.board.push(i % cols === gap ? 0 : RUBBLE);
  return spilled;
}

// Higher is better: low, smooth, hole-free piles with no narrow wells win.
function worth(board: number[], cleared: number, landed: number) {
  let changes = 0,
    holes = 0,
    wells = 0,
    height = 0,
    tallest = 0;
  for (let y = 0; y < rows; y++) {
    let last = true;
    for (let x = 0; x <= cols; x++) {
      const full = x === cols || !!board[y * cols + x];
      if (full !== last) changes++;
      last = full;
    }
  }
  for (let x = 0; x < cols; x++) {
    let last = false,
      top = rows,
      depth = 0;
    for (let y = 0; y <= rows; y++) {
      const full = y === rows || !!board[y * cols + x];
      if (full !== last) changes++;
      last = full;
      if (y === rows) break;
      if (full) top = Math.min(top, y);
      else if (top < rows) holes++;
      const walled = !full && (x === 0 || !!board[y * cols + x - 1]) && (x === cols - 1 || !!board[y * cols + x + 1]);
      depth = walled ? depth + 1 : 0;
      wells += depth;
    }
    height += rows - top;
    tallest = Math.max(tallest, rows - top);
  }
  // A pile near the top matters more than tidiness.
  const danger = Math.max(0, tallest - 8);
  return 0.57 * cleared - 0.97 * landed - changes - 4 * holes - 0.77 * wells - 0.35 * height - 2 * danger * danger;
}

interface Spot {
  x: number;
  rotation: number;
  board: number[];
  cleared: number;
  value: number;
}
function spots(board: number[], piece: number, before = 0) {
  const found: Spot[] = [];
  for (let rotation = 0; rotation < 4; rotation++)
    for (let x = 0; x < cols; x++) {
      if (!fits(board, piece, rotation, x, 0)) continue;
      const next = [...board];
      const y = drop(next, piece, rotation, x);
      const tall = shapes[piece][rotation].map(([, v]) => v);
      const landed = rows - y - (Math.min(...tall) + Math.max(...tall)) / 2;
      const cleared = settle(next, piece, rotation, x, y);
      found.push({ x, rotation, board: next, cleared, value: worth(next, before + cleared, landed) });
    }
  return found.sort((a, b) => b.value - a.value);
}

/** Chooses where the rock in hand will go. Deterministic from the saved seed. */
export function plan(f: Foe, level: Level) {
  const { clumsy, ahead, swaps } = rivals[level];
  const weigh = (piece: number, next: number) => {
    const all = spots(f.board, piece);
    if (!ahead) return all;
    // Look one rock further for the most promising spots.
    const best = all.slice(0, ahead).map((s) => ({ ...s, value: spots(s.board, next, s.cleared)[0]?.value ?? -1e9 }));
    return best.sort((a, b) => b.value - a.value);
  };
  let found = weigh(f.piece, f.bag[0]);
  // The Owl may play the next rock first. The pack must still hold each kind once afterwards.
  if (swaps && f.bag[0] !== f.piece && !f.bag.includes(f.piece)) {
    const other = weigh(f.bag[0], f.piece);
    if (other.length && !(found[0]?.value >= other[0].value)) {
      [f.piece, f.bag[0]] = [f.bag[0], f.piece];
      found = other;
    }
  }
  const rng = seeded(f.seed);
  if (rng.roll(1000) < 1000 * clumsy) {
    // A muddle drops it somewhere about the middle and lets the pile grow.
    const middle = found.filter((s) => s.x >= 2 && s.x <= 4);
    if (middle.length) found = [middle[rng.roll(middle.length)]];
  }
  f.seed = rng.seed;
  // No spot at all: the pass is shut and the race is already decided.
  f.x = found[0]?.x ?? 3;
  f.rotation = found[0]?.rotation ?? 0;
}

export function rival(level: Level, seed: number): Foe {
  const f: Foe = { board: Array(rows * cols).fill(0), piece: 0, bag: [], seed, x: 3, rotation: 0, time: 0, owed: 0 };
  f.bag = [0];
  draw(f);
  plan(f, level);
  return f;
}

/** How long it thinks about each rock. Fox and Owl grow a little quicker as a race runs on. */
export const pace = (level: Level, clock: number) =>
  level === 'owl'
    ? Math.max(1.4, rivals.owl.pace - clock / 150)
    : rivals[level].pace * (level === 'cub' ? 1 : Math.max(0.65, 1 - clock / 700));

/** Where its rock shows now: it sinks toward the chosen spot while it thinks. */
export function falling(f: Foe, level: Level, clock: number) {
  const end = drop(f.board, f.piece, f.rotation, f.x);
  return Math.min(end, Math.floor((f.time / pace(level, clock)) * (end + 1)));
}
