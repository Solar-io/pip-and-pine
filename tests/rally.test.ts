import { expect, test } from 'bun:test';
import { decode, empty } from '../src/library';
import { games } from '../src/catalog';
import type { Input } from '../src/contract';
import { bend, finish, lap, jump, pickup, place, rally, weapon, type Rally } from '../src/race/rally';

const idle: Input = { held: {}, pressed: {} };
const shoot: Input = { held: {}, pressed: { b: true } };
function advance(s: Rally, frames = 1, input = idle) {
  for (let i = 0; i < frames; i++) rally.tick(s, input, 1 / 60);
}
function at(distance: number, lane: number) {
  const s = rally.initial();
  Object.assign(s, { distance, lane, speed: 40, time: distance / 36 });
  while (pickup(s.next).distance <= distance) s.next++;
  return s;
}
function preview(s: Rally) {
  const copy = structuredClone(s);
  let depth = 0;
  const c = new Proxy(
    {
      createLinearGradient: () => ({ addColorStop() {} }),
      save: () => depth++,
      restore: () => depth--,
    },
    {
      get: (obj, k) =>
        Reflect.get(obj, k) ??
        ((...args: unknown[]) => {
          if (args.some((x) => typeof x === 'number' && !Number.isFinite(x)))
            throw Error(`Invalid paint coordinate in ${String(k)}`);
        }),
    },
  );
  rally.paint(c as unknown as CanvasRenderingContext2D, s);
  expect(s).toEqual(copy);
  expect(depth).toBe(0);
}

test('original ten-key imports paint before ticking and migrate in place without resetting the race', () => {
  const legacy: Rally = {
    distance: 1245,
    lane: 0.24,
    speed: 51,
    steer: -0.5,
    time: 33,
    charge: true,
    boost: 0.6,
    bump: 0.12,
    next: 16,
    rivals: [1074, 1108, 1216, 1260].map((distance, i) => ({ distance, lane: i % 2 ? -0.48 : 0.52 })),
  };
  expect(rally.valid(legacy)).toBeTrue();
  preview(legacy);
  expect(rally.status(legacy)).toContain('Lap 2');
  expect(legacy.action).toBeUndefined();
  advance(legacy);
  expect(legacy.action?.item).toBeNull();
  expect(legacy.charge).toBeTrue();
  expect(legacy.boost).toBeGreaterThan(0);
  expect(legacy.distance).toBeGreaterThan(1245);
  expect(legacy.next).toBe(16);
  expect(rally.valid(JSON.parse(JSON.stringify(legacy)))).toBeTrue();
  const done = { ...legacy, distance: finish, time: 76, next: 36 };
  delete done.action;
  expect(rally.valid(done)).toBeTrue();
  preview(done);
  advance(done);
  expect(done.action).toBeUndefined();
  expect(rally.result(done)).toContain('1st');
});

test('launch clears the stacked logs and traffic, allows air steering and pays on landing', () => {
  const s = at(79.8, 0);
  s.rivals[0] = { distance: 80, lane: 0 };
  advance(s);
  expect(s.action?.air).toBe(jump);
  advance(s, 31);
  expect(s.distance).toBeGreaterThan(98);
  expect(s.action?.crash).toBe(0);
  expect(s.bump).toBe(0);
  expect(s.action?.air).toBeGreaterThan(0);
  preview(s);
  advance(s, 36, { held: { right: true }, pressed: {} });
  expect(s.lane).toBeGreaterThan(0.55);
  expect(s.action?.landing).toBeGreaterThan(0);
  expect(s.speed).toBeGreaterThan(40);
  expect(rally.valid(s)).toBeTrue();
});

test('both hazards are dodgeable, cancel even a turbo and are resolved only once per crossing', () => {
  for (const [d, lane] of [
    [98, 0],
    [160, 0.51],
  ]) {
    const hit = at(d - 0.1, lane),
      clear = at(d - 0.1, -0.6);
    hit.boost = 1;
    advance(hit);
    advance(clear);
    expect(hit.action?.crash).toBeGreaterThan(0);
    expect(hit.boost).toBe(0);
    expect(hit.speed).toBeLessThan(clear.speed);
    expect(clear.action?.crash).toBe(0);
    advance(hit, 90);
    expect(hit.action?.crash).toBe(0);
    expect(hit.speed).toBeGreaterThan(19);
  }
});

test('a guided shot stays locked through reload, spins out a rival and flips the pass', () => {
  const s = rally.initial(),
    control = rally.initial();
  advance(s, 1, shoot);
  expect(s.action?.item).toBeNull();
  expect(s.action?.dart?.target).toBe(0);
  advance(s, 12);
  preview(s);
  const copy = JSON.parse(JSON.stringify(s));
  expect(rally.valid(copy)).toBeTrue();
  advance(copy, 107);
  advance(s, 107);
  advance(control, 120);
  expect(copy).toEqual(s);
  expect(s.action?.field[0].stun).toBeGreaterThan(0);
  expect(s.rivals[0].distance).toBeLessThan(control.rivals[0].distance);
  expect(place(s)).toBeLessThan(place(control));
  advance(s, 40);
  expect(s.action?.field[0].stun).toBe(0);
});

test('Storm pickup, bounded shock radius in both directions and preserved ammo without targets', () => {
  const s = at(121.9, weapon(1).lane);
  const inventory = () => s.action?.item;
  s.action!.item = null;
  advance(s);
  expect(inventory()).toBe('storm');
  expect(s.charge).toBeFalse();
  s.rivals.forEach((r, i) => (r.distance = s.distance + [51, 69, -53, -60][i]));
  advance(s, 1, shoot);
  expect(inventory()).toBe('storm');
  s.rivals[0].distance = s.distance + 12;
  s.rivals[2].distance = s.distance - 15;
  advance(s, 1, shoot);
  expect(s.action?.item).toBeNull();
  expect(s.action?.wave).toBeGreaterThan(0);
  expect(s.action?.field.map((f) => !!f.stun)).toEqual([true, false, true, false]);
  preview(s);
  expect(rally.valid(s)).toBeTrue();
});

test('reject malformed effect saves and extra properties without confusing them with legacy races', () => {
  const s = rally.initial();
  advance(s, 1, shoot);
  const a = s.action!;
  for (const patch of [
    null,
    {},
    { ...a, extra: 1 },
    { ...a, item: 'x' },
    { ...a, air: 9 },
    { ...a, crash: NaN },
    { ...a, dart: { ...a.dart, target: 4 } },
    { ...a, dart: { ...a.dart, life: 0 } },
    { ...a, dart: { ...a.dart, lane: Infinity } },
    { ...a, field: [null, ...a.field.slice(1)] },
    { ...a, field: [] },
    { ...a, field: a.field.map((f) => ({ ...f, nitro: 8 })) },
    { ...a, field: a.field.map((f) => ({ ...f, stun: 9 })) },
    { ...a, message: 'fake' },
  ]) {
    expect(rally.valid({ ...s, action: patch })).toBeFalse();
  }
});

test('idle finishes last; racing the bends keeps a boosted challenger close on lap three', () => {
  const idleRace = rally.initial(),
    steered = rally.initial(),
    missed = rally.initial();
  advance(idleRace, 10000);
  expect(rally.result(idleRace)).toContain('5th');
  let sprint = false,
    closeFrames = 0;
  for (const s of [steered, missed]) {
    for (let i = 0; i < 9000 && !rally.result(s); i++) {
      const turn = bend(s.distance + 5),
        steer = turn * 0.65 - s.lane * 2;
      const line = s === steered || Math.abs(turn) < 0.4;
      advance(s, 1, {
        held: { left: line && steer < -0.09, right: line && steer > 0.09, a: true },
        pressed: {},
      });
      if (s === steered && s.distance >= lap * 2) {
        const gap = Math.max(...s.rivals.map((r) => r.distance)) - s.distance;
        if (Math.abs(gap) < 40) closeFrames++;
        if (s.action!.field.some((f) => f.nitro && !f.stun)) sprint = true;
      }
    }
    expect(rally.valid(s)).toBeTrue();
  }
  expect(sprint).toBeTrue();
  expect(closeFrames).toBeGreaterThan(60 * 6);
  expect(steered.time + 2).toBeLessThan(missed.time);
  expect(rally.result(missed)).not.toContain('1st');
  expect(rally.result(steered)).toContain('1st');
});

test('late Sting following a moving rival beyond the line keeps the entire library readable', () => {
  const state = { ...rally.initial(), distance: finish - 10, time: 80, next: 36, speed: 19 };
  state.rivals[0].distance = finish + 89;
  const book = empty();
  book.slots['solo:rally'] = { state, past: [], at: 1 };
  const pig = games.find((g) => g.id === 'pig')!;
  book.slots['solo:pig'] = { state: pig.initial('solo'), past: [], at: 1 };
  expect(rally.valid(state)).toBeTrue();
  let farthest = 0;
  for (let frame = 0; frame < 36; frame++) {
    advance(state, 1, { held: { down: true }, pressed: frame ? {} : { b: true } });
    farthest = Math.max(farthest, state.action?.dart?.distance ?? 0);
    expect(decode(JSON.stringify(book), games)).toEqual(book);
  }
  expect(farthest).toBeGreaterThan(finish + 100);
});

test('drift charges only on a bend and boosts on release, even across a save', () => {
  const lean = { held: { down: true, right: true }, pressed: {} };
  const corner = at(179, -0.44),
    straight = at(30, -0.44);
  advance(corner, 29, lean);
  advance(straight, 29, lean);
  const copy = JSON.parse(JSON.stringify(corner));
  expect(rally.valid(copy)).toBeTrue();
  advance(copy);
  advance(straight);
  expect(copy.boost).toBeGreaterThan(0.6);
  expect(straight.boost).toBe(0);
  expect(rally.valid(copy)).toBeTrue();
});
