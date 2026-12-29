import { expect, test } from 'bun:test';
import type { Cabinet, Keys } from '../src/contract';
import { climb } from '../src/climb';
import { stack } from '../src/tiles/stack';

function run<S>(game: Cabinet<S>, s: S, frames = 1, held: Keys = {}, pressed: Keys = held) {
  for (let i = 0; i < frames; i++) {
    game.tick(s, { held, pressed: i ? {} : pressed }, 1 / 60);
    if (!game.valid(JSON.parse(JSON.stringify(s)))) throw Error(`${game.id}: invalid frame ${i}`);
  }
}

test('Timber: choose a second ladder, pause, finish and take a different line on each peak', () => {
  for (const [level, x] of [
    [1, 206],
    [2, 126],
    [3, 284],
  ]) {
    const s = { ...climb.initial(), level, reached: level, x };
    run(climb, s, 12, { up: true });
    expect(s.steps).toBeGreaterThan(0);
    const steps = s.steps;
    run(climb, s, 5, { left: true });
    expect([s.x, s.steps]).toEqual([x, steps]);
    run(climb, s, 34, { up: true });
    expect([s.row, s.score]).toEqual([1, 25]);
  }
});

test('Timber: jump for both lights, then spend the ward on one stone only', () => {
  const s = climb.initial();
  for (const [row, x] of [
    [1, 462],
    [3, 443],
  ]) {
    Object.assign(s, { row, x });
    run(climb, s, 40, {}, { a: true });
    expect(s.lanterns).toBe(row);
  }
  expect(s.score).toBe(200);
  expect(climb.valid({ ...s, lanterns: 8 })).toBe(false);
  const hit = () => {
    s.stones = [{ row: s.row, x: s.x, dx: -1 }];
    run(climb, s);
  };
  hit();
  expect([s.hp, s.row, s.stones.length]).toEqual([4, 3, 0]);
  hit();
  expect([s.hp, s.row, s.lanterns]).toEqual([3, 0, 7]);
});

test('Summit: short Turn still rotates; holding it stows once per lock and exchanges after a drop', () => {
  const s = stack.initial();
  s.bag = [4, 3, 2];
  run(stack, s, 1, { a: true });
  expect(s.rotation).toBe(1);
  run(stack, s, 19, { a: true }, {});
  expect([s.piece, s.reserve, s.bag]).toEqual([4, 0, [3, 2]]);
  run(stack, s, 24, { a: true });
  expect(s.piece).toBe(4);
  run(stack, s, 1, { b: true });
  run(stack, s, 24, { a: true });
  expect([s.piece, s.reserve, s.bag]).toEqual([0, 3, [2]]);
  expect(stack.valid({ ...s, reserve: 7 })).toBe(false);
});

function double() {
  const s = stack.initial();
  s.board.fill(1, 117);
  for (const i of [120, 121, 129]) s.board[i] = 0;
  return s;
}

test('Summit: a double earns planning time and the first pennant without changing base scores', () => {
  const s = double();
  run(stack, s, 1, { b: true });
  expect([s.lines, s.score, s.calm, s.flags]).toEqual([2, 410, 3, 1]);
  run(stack, s, 48);
  expect(s.y).toBe(0);
  run(stack, s, 1, { b: true });
  expect(s.calm).toBe(2);
  expect(stack.valid({ ...s, calm: -1 })).toBe(false);
});

test('Legacy saves load before the first tick, including a climber paused between floors', () => {
  const h = climb.initial();
  delete h.traverse;
  delete h.v;
  delete h.from;
  delete h.reached;
  delete h.lanterns;
  delete h.beat;
  delete h.medals;
  Object.assign(h, { level: 3, row: 2, x: 365, steps: 0.5 });
  expect(climb.valid(h)).toBe(true);
  const resumed = JSON.parse(JSON.stringify(h));
  run(climb, resumed, 16, { up: true });
  expect([resumed.row, resumed.steps, resumed.x]).toEqual([3, 0, 365]);
  expect(climb.valid({ ...resumed, beat: 3 })).toBe(false);
  const b = stack.initial();
  delete b.flags;
  delete b.calm;
  delete b.swapped;
  expect(stack.valid(b)).toBe(true);
  run(stack, b, 1, { b: true });
  expect(b.score).toBe(10);
});

test('Summit: a ridge boundary clear primes the next clear; a plain drop breaks the chain', () => {
  for (const gap of [false, true]) {
    const s = stack.initial();
    Object.assign(s, { lines: 5, score: 610, bag: [4, 5] });
    // A two-wide well for the opening corner.
    s.board.fill(1, 117);
    for (const i of [120, 121, 129]) s.board[i] = 0;
    run(stack, s, 1, { b: true });
    expect(s.lines).toBe(7);
    if (gap) run(stack, s, 1, { b: true });
    // Open the same two-cell well after either choice, isolating the streak reward.
    s.board.fill(0);
    s.board.fill(1, 126);
    s.board[129] = s.board[130] = 0;
    s.piece = 4;
    run(stack, s, 1, { b: true });
    expect(s.lines).toBe(8);
    expect(s.flags).toBe(gap ? 1 : 3);
  }
});

test('Summit: a blocked reserve exchange neither overwrites a tile nor spends the next rock', () => {
  const s = stack.initial();
  s.bag = [6, 4];
  s.board[14] = 3;
  run(stack, s, 24, { a: true });
  expect(s.bag).toEqual([6, 4]);
  expect(s.reserve).toBeUndefined();
  expect(s.board[14]).toBe(3);
});

test('Summit: a Night double needs calm for the last pennant, and a triple always qualifies', () => {
  for (const calm of [0, 1]) {
    const s = double();
    Object.assign(s, { lines: 12, score: 1500, flags: 3, calm });
    run(stack, s, 1, { b: true });
    expect([s.lines, s.calm, s.flags]).toEqual([14, 3, calm ? 7 : 3]);
  }
  const s = stack.initial();
  Object.assign(s, { piece: 1, lines: 15, score: 1800, flags: 3 });
  s.board.fill(1, 108);
  for (const i of [111, 112, 113, 122, 131]) s.board[i] = 0;
  run(stack, s, 1, { b: true });
  expect([s.lines, s.score, s.calm, s.flags]).toEqual([18, 2710, 4, 7]);
  expect(stack.result(s)).toContain('All pennants');
});

test('Summit: second night preview across a bag boundary never advances the generator', () => {
  const s = double();
  Object.assign(s, { lines: 12, score: 1500, bag: [6], seed: 42, reserve: 4 });
  const snapshot = structuredClone(s);
  const labels: string[] = [];
  const pen = new Proxy(
    {},
    {
      get(_obj, key) {
        if (key === 'createLinearGradient') return () => ({ addColorStop() {} });
        if (key === 'fillText') return (text: string) => labels.push(text);
        return () => {};
      },
    },
  ) as CanvasRenderingContext2D;
  stack.paint(pen, s);
  stack.paint(pen, s);
  expect(s).toEqual(snapshot);
  expect(labels).toContain('Double · Calm ×3');
  run(stack, s, 1, { b: true });
  run(stack, snapshot, 1, { b: true });
  expect(s).toEqual(snapshot);
});

test('Timber: rock rhythms and optional lamps never have to replace the gold route', () => {
  const gaps = [];
  for (const level of [1, 2, 3]) {
    const s = { ...climb.initial(), level, reached: level, cool: 0 };
    const delays = [];
    for (let i = 0; i < 3; i++) {
      // The traditional ladder reaches the next bridge in the original 31 ticks.
      s.cool = 0;
      s.x = [414, 113, 365][i];
      s.stones = [];
      run(climb, s, 31, { up: true });
      expect(s.row).toBe(i + 1);
      delays.push(s.cool);
    }
    gaps.push(new Set(delays).size);
  }
  expect(gaps).toEqual([1, 2, 3]);
});

test('Final rope losses freeze on tick', () => {
  const h = climb.initial();
  h.hp = 1;
  h.stones = [{ x: 44, row: 0, dx: 1 }];
  run(climb, h);
  expect(climb.result(h)).toContain('ropes');
  const frozen = structuredClone(h);
  run(climb, h, 5, { a: true });
  expect(h).toEqual(frozen);
});
