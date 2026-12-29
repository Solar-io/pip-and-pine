import { expect, test } from 'bun:test';
import type { Seat } from '../src/contract';
import { dashMoves, dashV2 as game, type DashV2 } from '../src/relays/dash-v2';
import { random } from './relays-play';

const copy = (s: DashV2): DashV2 => JSON.parse(JSON.stringify(s));
const start = () => game.initial('solo');
const keys = (s: DashV2) => dashMoves(s).map((m) => m.key);

function roll(s: DashV2, face: number) {
  const old = Math.random;
  try {
    Math.random = () => (face - 0.5) / 6;
    return game.move(s, 'roll');
  } finally {
    Math.random = old;
  }
}

test('Dash v2 · pending rolls survive reload without a reroll, undo or seat change', () => {
  const s = start();
  expect(game.noUndo).toBe(true);
  expect(game.rules.join(' ').split(/\s+/).length).toBeLessThan(95);
  expect(s.teams).toEqual([[1, 0, 0, 0], [2, 0, 0, 0]]);
  expect(dashMoves(s)).toEqual([{ key: 'roll', label: 'Roll', pawn: -1, to: -1 }]);
  expect(game.move(s, 'A')).toBe(s);
  for (let face = 1; face <= 6; face++) {
    const pending = roll(s, face);
    expect(s.die).toBe(0);
    expect(pending.die).toBe(face);
    expect(game.turn(pending)).toBe(0);
    expect(game.valid(copy(pending), 'together')).toBe(true);
    expect(dashMoves(copy(pending))).toEqual(dashMoves(pending));
    expect(keys(pending)).toEqual(face === 6 ? ['A', 'B', 'C', 'D'] : ['A']);
    for (const key of ['roll', 'pass', 'AA', 'J', 'a', 'A ', '6', '__proto__'])
      expect(game.move(pending, key)).toBe(pending);
  }
  const six = roll(s, 6);
  const launched = game.move(six, 'C');
  expect(launched.teams[0]).toEqual([1, 0, 6, 0]);
  expect(launched.seat).toBe(0);
  expect(launched.die).toBe(0);
  expect(launched.news).toContain('C');
  expect(roll(launched, 3).news).toBe(launched.news);
  expect(six).toEqual(roll(start(), 6));
});

test('Dash v2 · a six keeps the roller, including chains and old v2 handoffs', () => {
  const first = game.move(roll(start(), 6), 'A');
  expect(first.seat).toBe(0);
  expect(first.news).toBe('Orange rolled 6 · A → 7');
  const old = { ...first, seat: 1 as const };
  for (const state of [first, old]) {
    expect(game.valid(copy(state), 'solo')).toBeTrue();
    expect(game.turn(copy(state))).toBe(state.seat);
    expect(keys(copy(state))).toEqual(['roll']);
    const pending = roll(copy(state), 6);
    expect(game.valid(copy(pending), 'together')).toBeTrue();
    expect(game.move(pending, 'roll')).toBe(pending);
    const next = game.move(copy(pending), 'A');
    expect(next.seat).toBe(state.seat);
    expect(next.die).toBe(0);
    expect(game.valid(copy(next), 'solo')).toBeTrue();
    const handoff = game.move(roll(copy(next), 2), 'A');
    expect(handoff.seat).not.toBe(next.seat);
    expect(game.valid({ ...handoff, seat: next.seat }, 'solo')).toBeFalse();
  }
  const won = game.move({ ...first, teams: [[32, 32, 32, 26], first.teams[1]], die: 6 }, 'D');
  expect(game.result(won, 'solo')).toContain('You win');
  expect(game.valid(copy(won), 'solo')).toBeTrue();
  expect(keys(won)).toEqual([]);
  expect(game.move(copy(won), 'roll')).toEqual(won);
  expect(game.valid({ ...won, seat: 0 }, 'solo')).toBeFalse();
  expect(game.rules.join(' ')).toContain('roll again');
});

test('Dash v2 · only landings bump, including the opening launch; teammates cannot share a stone', () => {
  const orange = game.move(roll(start(), 5), 'A');
  const blue = roll(orange, 6);
  const saved = copy(blue);
  expect(dashMoves(blue)[1]).toMatchObject({ pawn: 1, to: 6 });
  expect(dashMoves(blue)[1].label).toMatch(/B.*6.*bump.*A/i);
  expect(game.cpu(blue)).toBe('B');
  const bumped = game.move(blue, 'B');
  expect(bumped.teams).toEqual([[0, 0, 0, 0], [2, 6, 0, 0]]);
  expect(bumped.news).toMatch(/Blue.*6.*B.*bump.*A/i);
  expect(blue).toEqual(saved);
  expect(game.move(blue, 'A').teams).toEqual([[6, 0, 0, 0], [8, 0, 0, 0]]);
  expect(game.valid(bumped, 'solo')).toBe(true);
  expect(game.valid({ ...bumped, news: bumped.news.replace('Bump A', 'Bump Z') }, 'solo')).toBe(false);
  expect(game.valid({ ...bumped, teams: [[6, 0, 0, 0], bumped.teams[1]] }, 'solo')).toBe(false);
  expect(bumped.seat).toBe(1);
  expect(game.valid({ ...bumped, seat: 0 }, 'solo')).toBeTrue();
  const bonus = game.move(roll(bumped, 2), 'A');
  const blocked = game.move(roll(bonus, 1), 'pass');
  expect(game.valid({ ...blocked, misses: [0, 0] }, 'solo')).toBe(false);
  expect(game.valid({ ...blocked, news: 'Orange rolled 6 · Pass' }, 'solo')).toBe(false);
  const next = roll(blocked, 2);
  expect(keys(next)).toEqual(['B']);
  expect(game.move(next, 'A')).toBe(next);
});

test('Dash v2 · stranded teams pass twice at most; the third roll launches even without a six', () => {
  let s = game.move(roll(game.move(roll(start(), 5), 'A'), 6), 'B');
  s = game.move(roll(s, 2), 'B'); // Blue's bonus roll after the bump.
  for (let i = 0; i < 2; i++) {
    const missed = roll(s, 4);
    expect(keys(missed)).toEqual(['pass']);
    expect(dashMoves(missed)[0]).toMatchObject({ pawn: -1, to: -1 });
    expect(game.move(missed, 'A')).toBe(missed);
    s = game.move(missed, 'pass');
    expect(s.news).toMatch(/4/);
    s = game.move(roll(s, 2), 'B');
    expect(game.valid(copy(s), 'solo')).toBe(true);
  }
  const ready = roll(copy(s), 3);
  expect(keys(ready)).toEqual(['A', 'B', 'C', 'D']);
  expect(game.move(ready, 'pass')).toBe(ready);
  const out = game.move(ready, 'D');
  expect(out.teams[0]).toEqual([0, 0, 0, 3]);
  expect(out.misses).toEqual([0, 0]);
});

test('Dash v2 · strict backup shape, bounds, stone occupancy and winning turn', () => {
  const s = start();
  const won: DashV2 = { ...s, teams: [[32, 32, 32, 31], [0, 0, 0, 0]], die: 5 };
  const end = game.move(won, 'D');
  expect(game.result(end, 'solo')).toBe('You win · 4–0 home');
  expect(game.valid(copy(end), 'solo')).toBe(true);
  expect(keys(end)).toEqual([]);
  for (const key of ['roll', 'pass', 'A', 'D']) expect(game.move(end, key)).toBe(end);
  for (const bad of [
    null, [], { log: [], dice: [] }, { ...s, version: 1 }, { ...s, extra: true }, { ...s, seat: 2 },
    ...[-1, 7, 1.5, '6', NaN, null].map((die) => ({ ...s, die })),
    ...['x'.repeat(200), '<img>', 4, null].map((news) => ({ ...s, news })),
    ...[[0], [0, 3], [1, 0], [0, -1], [0, 1.5], null].map((misses) => ({ ...s, misses })),
    ...[null, [], [null, []], [s.teams[0]], [...s.teams, []], [[0, 0, 0], s.teams[1]],
      [[0, 0, 0, 1, 2], s.teams[1]], [[4, 4, 0, 0], s.teams[1]], [[0, 0, 2, 0], s.teams[1]],
      ...[-1, 33, 2.5, '3', null, NaN].map((x) => [[x, 0, 0, 0], s.teams[1]]),
    ].map((teams) => ({ ...s, teams })),
    { ...end, die: 1 }, { ...end, seat: 0 }, { ...end, teams: [end.teams[0], end.teams[0]] },
  ]) expect(game.valid(bad, 'solo')).toBe(false);
});

// Same roll sequence in both seats. The lazy player takes the first legal button, ignoring hits.
function match(seed: number, lazy?: Seat) {
  const old = Math.random;
  Math.random = random(seed);
  let s = start();
  try {
    for (let turns = 0; turns < 600; turns++) {
      const pending = game.move(s, game.cpu(s));
      const key = s.seat === lazy ? keys(pending)[0] : game.cpu(pending);
      const next = game.move(pending, key);
      if (pending === s || next === pending || next.die) throw Error(`Stalled ${seed}`);
      const bonus = pending.die === 6 && !game.result(next, 'solo');
      if ((next.seat === s.seat) !== bonus) throw Error(`Wrong roller ${seed}`);
      if (!game.valid(next, 'solo')) throw Error(`Invalid save ${JSON.stringify(next)}`);
      if (game.result(next, 'solo')) {
        expect(game.valid(copy(next), 'together')).toBe(true);
        expect(next.teams[s.seat]).toEqual([32, 32, 32, 32]);
        return s.seat;
      }
      s = next;
    }
    throw Error(`No winner for seed ${seed}`);
  } finally {
    Math.random = old;
  }
}

test('Dash v2 · complete seeded races in both seats; CPU beats lazy play across paired rolls', () => {
  const winners = new Set<Seat>();
  for (let seed = 1; seed <= 8; seed++) winners.add(match(seed));
  expect(winners.size).toBe(2);
  let wins = 0;
  for (const lazy of [0, 1] as const)
    for (let seed = 1; seed <= 128; seed++) if (match(seed, lazy) !== lazy) wins++;
  console.log(`Dash v2 CPU vs first legal move: ${wins}/256 wins`);
  expect(wins).toBeGreaterThan(128);
});
