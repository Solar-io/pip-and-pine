import { expect, test } from 'bun:test';
import { tiles, falling } from '../src/tiles';
import { cove } from '../src/tiles/cove';
import { jewels } from '../src/tiles/jewels';
import { orchard } from '../src/tiles/orchard';
import { stack } from '../src/tiles/stack';
import { range } from '../src/tiles/grid';
import type { Keys } from '../src/contract';

test('tile listings, small JSON restores, garbage imports and reliable preview actions', () => {
  expect(tiles.map((g) => g.id)).toEqual(['cove', 'jewels', 'orchard']);
  expect(falling.map((g) => g.id)).toEqual(['blocks']);
  for (const [i, g] of tiles.entries()) {
    const s = g.initial('solo');
    const before = structuredClone(s);
    const a = [0, [1, 8], [0, 1, 2, 3, 4]][i];
    const t = g.move(s, a);
    expect(s).toEqual(before);
    expect(t).not.toBe(s);
    expect(g.move(s, a)).toEqual(t);
    for (const save of [s, t]) {
      expect(g.valid(JSON.parse(JSON.stringify(save)), 'solo')).toBe(true);
      expect(JSON.stringify(save).length).toBeLessThan(15000);
      expect(g.result(save, 'solo')).toBeNull();
    }
    for (const bad of [null, {}, [], { board: [] }, '1', undefined, -1, 0.1]) {
      expect(g.valid(bad, 'solo')).toBe(false);
      expect(g.move(s, bad)).toBe(s);
    }
  }
});

test('Cove joins along edges only, sinks, slides columns and scores the last pair', () => {
  const b = Array(64).fill(0);
  b.splice(48, 4, 2, 1, 3, 4);
  b.splice(56, 4, 1, 1, 2, 3);
  expect(cove.valid(b, 'solo')).toBe(true);
  expect(cove.move(b, 50)).toBe(b);
  const next = cove.move(b, 56);
  expect(next.slice(48)).toEqual([0, 3, 4, 0, 0, 0, 0, 0, 2, 2, 3, 0, 0, 0, 0, 0]);
  expect(cove.result(next, 'solo')).toBeNull();
  const joined = cove.move(next, 57);
  expect(cove.result(joined, 'solo')).toBeNull();
  expect(cove.result(cove.move(joined, 56), 'solo')).toContain('saved');
  const pair = Array(64).fill(0);
  pair[56] = pair[57] = 1;
  expect(cove.result(cove.move(pair, 57), 'solo')).toContain('Perfect');
  expect(cove.valid([...pair.slice(0, 54), 2, ...pair.slice(55)], 'solo')).toBe(false);
  expect(cove.result(Array(56).fill(0).concat([1, 2, 3, 4, 1, 2, 3, 4]), 'solo')).toContain('Tide');
});

test('Falls rejects row wraps, diagonals and no-match swaps; cascades charge one move', () => {
  const s = jewels.initial('solo');
  for (const pair of [[6, 7], [0, 8], [8, 8], [1, 49], [1]])
    expect(jewels.move(s, pair as [number, number])).toBe(s);
  // Swap row two into the middle of the top three. Offset the same fork onto gold.
  const board = range(49).map((i) => ((i % 7) + Math.floor(i / 7)) % 5);
  board[23] = board[25] = board[31] = 0;
  const state = { ...s, board, seed: 0, moves: 1, waves: 1, gold: [23, 24, 25] };
  expect(jewels.valid(state, 'solo')).toBe(true);
  expect(jewels.move(state, [0, 1])).toBe(state);
  const next = jewels.move(state, [24, 31]);
  expect(next.waves).toBe(2);
  expect(next.gold).toEqual([]);
  expect(next.moves).toBe(0);
  expect(jewels.result(next, 'solo')).toContain('cleared');
  expect(jewels.move(next, [1, 8])).toBe(next);
  expect(jewels.valid({ ...s, gold: [10, 10] }, 'solo')).toBe(false);
  expect(jewels.valid({ ...s, board: Array(49).fill(0) }, 'solo')).toBe(false);
  expect(jewels.valid({ ...s, seed: Infinity }, 'solo')).toBe(false);
  expect(jewels.result({ ...s, moves: 0 }, 'solo')).not.toBeNull();
});

test('Falls deals are stable and their guaranteed opening always resolves to a playable save', () => {
  for (let k = 0; k < 60; k++) {
    const s = jewels.initial('solo');
    const t = jewels.move(s, [1, 8]);
    expect(t.moves).toBe(19);
    expect(jewels.valid(t, 'solo')).toBe(true);
  }
});

test('Orchard trims illegal paths, awards baskets, spends turns and advances through both objectives', () => {
  const s = orchard.initial('solo');
  for (const path of [[0, 1], [0, 1, 0], [0, 2, 3], [5, 6, 7], [], [0, 1, 99]])
    expect(orchard.move(s, path)).toBe(s);
  const first = orchard.move(s, [0, 1, 2, 3, 4]);
  expect(first.need).toBe(4);
  expect(first.board[4]).toBe(5);
  expect(orchard.move(first, [4]).board).not.toContain(5);
  const shed = orchard.move({ ...s, moves: 1, need: 3 }, [0, 1, 2]);
  expect(shed.stage).toBe(1);
  expect(shed.moves).toBe(10);
  expect(shed.board.filter((v) => v === 4)).toHaveLength(6);
  const field = { ...shed, moves: 9, board: shed.board.slice() };
  field.board[1] = 5;
  const burst = orchard.move(field, [1]);
  expect(burst.board[13]).not.toBe(4);
  expect(burst.board[25]).not.toBe(4);
  expect(burst.board[16]).toBe(4);
  expect(orchard.valid(burst, 'solo')).toBe(true);
  const lastCrate = { ...field, board: field.board.map((v, i) => (v === 4 && i !== 13 ? 0 : v)) };
  const third = orchard.move(lastCrate, [1]);
  expect(third.stage).toBe(2);
  expect(third.need).toBe(10);
  expect(orchard.valid(third, 'solo')).toBe(true);
  const final = { ...third, moves: 1, need: 3, board: third.board.map((v) => (v === 4 ? 1 : v)) };
  const win = orchard.move(final, [0, 1, 2]);
  expect(orchard.result(win, 'solo')).toContain('harvested');
  expect(orchard.valid(win, 'solo')).toBe(true);
  expect(orchard.move(win, [0, 1, 2])).toBe(win);
  expect(orchard.result(orchard.move({ ...s, moves: 1 }, [0, 1, 2]), 'solo')).toContain('Out');
  expect(orchard.valid({ ...s, stage: 5 }, 'solo')).toBe(false);
  expect(orchard.valid({ ...s, need: -1 }, 'solo')).toBe(false);
  expect(orchard.valid({ ...s, board: Array(42).fill(4) }, 'solo')).toBe(false);
});

const tick = (s: ReturnType<typeof stack.initial>, pressed: Keys = {}, held: Keys = {}) =>
  stack.tick(s, { pressed, held }, 1 / 60);

test('Summit moves, turns, stops at walls, accelerates, drops and restores the next piece', () => {
  const s = stack.initial();
  expect(stack.valid(s)).toBe(true);
  const before = structuredClone(s);
  tick(s, { left: true, a: true });
  expect(s.x).toBe(2);
  expect(s.rotation).toBe(1);
  for (let i = 0; i < 42; i++) tick(s, {}, { left: true });
  expect(s.x).toBe(0);
  for (let i = 0; i < 10; i++) tick(s, {}, { down: true });
  expect(s.y).toBeGreaterThan(1);
  tick(s, { b: true });
  expect(s.board.filter(Boolean)).toHaveLength(3);
  expect(s.score).toBe(10);
  expect(s.piece).toBe(before.bag[0]);
  expect(stack.valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  for (const bad of [
    null,
    {},
    { ...s, board: [1] },
    { ...s, bag: [3, 3] },
    { ...s, x: 8 },
    { ...s, rest: NaN },
    { ...s, score: -1 },
    { ...s, piece: 7 },
  ]) {
    expect(stack.valid(bad)).toBe(false);
  }
});

test('Summit clears adjacent rows in one lock, wins at 18 and freezes at both endings', () => {
  const s = stack.initial();
  s.lines = 16;
  s.score = 2000;
  s.board.fill(1, 117);
  // Starting corner: two gaps above a single gap, with a clear descent.
  for (const i of [120, 121, 129]) s.board[i] = 0;
  tick(s, { b: true });
  expect(s.lines).toBe(18);
  expect(s.score).toBe(2410);
  expect(s.board.some(Boolean)).toBe(false);
  expect(stack.result(s)).toContain('Summit');
  const blocked = stack.initial();
  for (let i = 0; i < 20 && !stack.result(blocked); i++) tick(blocked, { b: true });
  expect(stack.result(blocked)).toContain('blocked');
  for (const state of [s, blocked]) {
    expect(stack.valid(state)).toBe(true);
    const frozen = structuredClone(state);
    tick(state, { b: true });
    expect(state).toEqual(frozen);
  }
});

test('The cabinet paints a full scene without mutating its live or finished save', () => {
  let frames = 0;
  let footprints = 0;
  const noop = () => {};
  const canvas = {
    arc: noop,
    roundRect: noop,
    lineTo: noop,
    beginPath: noop,
    closePath: noop,
    fill: noop,
    save: noop,
    restore: noop,
    setLineDash: noop,
    fillText: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    fillRect: (x: number, y: number, w: number, h: number) => {
      // One wash covers the whole field; it may spill past the edges, never fall short.
      expect(Math.max(x, y)).toBeLessThanOrEqual(0);
      expect(x + w).toBeGreaterThanOrEqual(stack.width);
      expect(y + h).toBeGreaterThanOrEqual(stack.height);
      frames++;
    },
    strokeRect: () => footprints++,
  } as unknown as CanvasRenderingContext2D;
  const s = stack.initial();
  for (let i = 0; i < 2; i++) {
    const snapshot = structuredClone(s);
    stack.paint(canvas, s);
    expect(s).toEqual(snapshot);
    while (!stack.result(s)) tick(s, { b: true });
  }
  expect(frames).toBe(2);
  expect(footprints).toBeGreaterThan(3);
});

test('Gravity alone reaches a valid loss; all ticks stay saveable', () => {
  const s = stack.initial();
  for (let i = 0; i < 16000 && !stack.result(s); i++) {
    tick(s);
    if (!(i % 17)) expect(stack.valid(s)).toBe(true);
  }
  expect(stack.result(s)).toContain('blocked');
  expect(stack.valid(s)).toBe(true);
});
