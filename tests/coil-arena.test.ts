import { test, expect } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty } from '../src/library';
import { medalEarned } from '../src/medals';
import { coil } from '../src/race/coil';
import { bloom, pack, type Arena } from '../src/race/arena/world';

const game = games.find((g) => g.id === 'coil')!,
  cart = game.cabinet!;
const fresh = (): Arena => cart.initial();
const input = { held: {}, pressed: {} };
function restore(state: unknown) {
  const book = empty();
  book.slots['solo:coil'] = { state, past: [], at: 1 };
  return decode(JSON.stringify(book), games).slots['solo:coil'].state;
}

test('fresh Coil opens a scrolling creek with 16 rivals, not the 35-link board', () => {
  const s = fresh();
  expect(s.kind).toBe('creek-arena-v1');
  expect(s.swimmers.length).toBe(17);
  expect(restore(s)).toEqual(s);
  expect(game.result(s, 'solo')).toBeNull();
});

test('0.9.2 checkpoint continues exact ordered turns; only restart changes boards', () => {
  const old = coil.initial();
  for (let i = 0; i < 64; i++) coil.tick(old, input, 1 / 60);
  const copy = restore(old);
  for (let i = 0; i < 41; i++) {
    const step = { held: {}, pressed: { up: i === 0, left: i === 3 } };
    cart.tick(copy, step, 1 / 60);
    coil.tick(old, step, 1 / 60);
  }
  expect(copy).toEqual(old);
  expect(cart.status(copy)).toBe(coil.status(old));
  expect(cart.result(copy)).toBe(coil.result(old));
  expect(create(game, 'solo', { state: copy, past: [], at: 1 }).state).toHaveProperty(
    'kind',
    'creek-arena-v1',
  );
});

test('a pre-change Quiet checkpoint keeps its original bloom until New game', () => {
  const old = fresh();
  delete old.westOpening;
  old.tick = 100;
  const loaded = restore(old) as Arena;
  expect(bloom(loaded)).toEqual({ x: 2160, y: 1700 });
  const next = cart.restart!(loaded);
  expect(bloom(next)).toEqual(bloom(fresh()));
  expect(bloom(next)).not.toEqual(bloom(loaded));
});

test('malformed arena backups cannot smuggle terrain, counterfeit tags or broken bodies', () => {
  const s = fresh(),
    me = s.swimmers[0];
  for (const bad of [
    { extra: 1 },
    { westOpening: 1 },
    { westOpening: true, level: 1 },
    { kind: 'unknown' },
    { level: 3 },
    { tick: -1 },
    { records: [] },
    { records: [null, null, null] },
    { food: [null] },
    { food: [{ x: 0, y: 0, value: 1e90 }] },
    { lead: 601 },
    { lives: -1 },
    { swimmers: s.swimmers.slice(1) },
    ...[
      null,
      { ...me, angle: null },
      { ...me, trail: [1e12] },
      { ...me, trail: [0] },
      { ...me, x: -100 },
    ].map((r) => ({ swimmers: [r, ...s.swimmers.slice(1)] })),
  ]) {
    expect(cart.valid({ ...s, ...bad })).toBeFalse();
    expect(() => restore({ ...s, ...bad })).toThrow('Invalid game');
  }
});

test('a crown does not stop play; game over awards gold and carries personal records only', () => {
  const s = fresh();
  s.records[0] = { length: 100, crowns: 2 };
  s.score = 100;
  s.lead = 600;
  s.tick = 9000;
  expect(cart.result(s)).toBeNull();
  expect(medalEarned(cart, s)).toBeFalse();
  s.lives = 0;
  s.crash = 'bank';
  const loaded = restore(s);
  expect(medalEarned(cart, loaded)).toBeTrue();
  const next = create(game, 'solo', { state: loaded, past: [], at: 1 }).state as Arena;
  expect(next.records).toEqual(s.records);
  expect(next.records[0]).not.toBe((loaded as Arena).records[0]);
  expect(next.tick).toBe(0);
  expect(next.lead).toBe(0);
  expect(next.lives).toBe(2);
  expect(cart.valid(next)).toBeTrue();
});

test('a moving checkpoint reloads between trail samples, through a crash and after rescue', () => {
  const s = fresh();
  for (let i = 0; i < 3000 && s.lives; i++) {
    cart.tick(s, input, 1 / 60);
    expect(cart.valid(s)).toBeTrue();
    if (i % 60 === 0 || !s.lives) expect(restore(s)).toEqual(s);
  }
  expect(s.lives).toBe(0);
});

test('shoreline fallback can leave two consecutive samples nearly two intervals apart', () => {
  const s = fresh();
  const rival = s.swimmers[9];
  // Captured adjacent samples from a real turn on the east island, seed 37035.
  Object.assign(rival, { x: 2928, y: 2169, trail: [pack(2918, 2169), pack(2901, 2177)] });
  expect(restore(s)).toEqual(s);
  rival.trail[1] = pack(2880, 2177);
  expect(cart.valid(s)).toBeFalse();
});
