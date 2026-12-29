// Scripted players for Summit Stack races. They only press what a person could press.
import { stack } from '../src/tiles/stack';
import { choose, fresh, type Stack } from '../src/tiles/stack-modes';
import { draw, drop, fits, settle } from '../src/tiles/stack-board';
import { pace, plan, rival, type Level } from '../src/tiles/stack-rival';
import type { Keys } from '../src/contract';

export const press = (s: Stack, keys: Keys, frames = 1) => {
  for (let i = 0; i < frames; i++) stack.tick(s, { held: keys, pressed: i ? {} : keys }, 1 / 60);
};
export interface Policy {
  /** Seconds from a rock appearing until the player acts on it. */
  wait: number;
  turns?(rock: number): number;
  /** Columns to move: negative is left. */
  steps?(rock: number, roll: () => number): number;
  drop?: boolean;
}
const cycle = (list: number[]) => (rock: number) => list[rock % list.length];
export const lazy: Record<string, Policy> = {
  'nothing at all': { wait: 0 },
  'drop at once': { wait: 0, drop: true },
  'drop slowly': { wait: 2, drop: true },
  'all left': { wait: 0.3, steps: () => -5, drop: true },
  'left, middle, right': { wait: 0.3, steps: cycle([-3, 0, 3]), drop: true },
  'left, right, middle, waiting': { wait: 2, steps: cycle([-3, 3, 0]), drop: true },
  'five columns': { wait: 0.5, steps: cycle([-3, 3, -1, 1, 0]), drop: true },
  'five columns, turned': { wait: 0.5, turns: () => 1, steps: cycle([-3, 3, -1, 1, 0]), drop: true },
  'turning and spreading, no drop': { wait: 0.5, turns: (n) => n % 4, steps: cycle([-3, 3, -1, 1, 0]) },
  'anywhere at all': { wait: 1, steps: (_, roll) => Math.floor(roll() * 9) - 4, drop: true },
};
/** A small child: a few seconds looking, a column picked at random, no turning and no flicking. */
export const child: Policy = { wait: 2.5, steps: (_, roll) => Math.floor(roll() * 9) - 4 };

export function seeded(seed: number) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}
export function race(level: Level, policy: Policy, seed: number, limit = 1200) {
  const random = Math.random,
    roll = seeded(seed);
  Math.random = roll;
  const s: Stack = fresh('climb');
  choose(s, level);
  Math.random = random;
  let seconds = 0,
    rocks = 0;
  const step = (keys: Keys = {}) => {
    press(s, keys);
    seconds += 1 / 60;
  };
  while (!s.over && seconds < limit) {
    const bag = s.bag.join() + s.seed,
      landed = () => s.over || bag !== s.bag.join() + s.seed;
    for (let t = 0; t < policy.wait && !landed(); t += 1 / 60) step();
    for (let i = 0; i < (policy.turns?.(rocks) ?? 0) && !landed(); i++) step({ a: true }), step();
    const move = policy.steps?.(rocks, roll) ?? 0;
    for (let i = 0; i < Math.abs(move) && !landed(); i++) step(move < 0 ? { left: true } : { right: true }), step();
    if (policy.drop && !landed()) step({ b: true }), step();
    while (!landed() && seconds < limit) step();
    rocks++;
  }
  return { over: s.over, seconds, rocks, lines: s.lines, sent: s.sent!, s };
}

/** Seconds the computer lasts when nobody sends it anything, up to two minutes. */
export function unattacked(level: Level, seed: number) {
  const f = rival(level, seed);
  let clock = 0;
  while (clock < 120) {
    clock += pace(level, clock);
    settle(f.board, f.piece, f.rotation, f.x, drop(f.board, f.piece, f.rotation, f.x));
    draw(f);
    if (!fits(f.board, f.piece, 0, 3, 0)) break;
    plan(f, level);
  }
  return clock;
}
