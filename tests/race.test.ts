import { expect, test } from 'bun:test';
import { race } from '../src/race';
import type { Cabinet, Input } from '../src/contract';
import { bend, finish, lap, rally } from '../src/race/rally';
import { coil, cols, goal, rocks } from '../src/race/coil';

const idle: Input = { held: {}, pressed: {} };
function steps<T>(game: Cabinet<T>, state: T, n: number, input = idle) {
  for (let i = 0; i < n; i++) game.tick(state, input, 1 / 60);
}
const reload = <T>(s: T): T => JSON.parse(JSON.stringify(s));

test('both cabinets paint before starting and without changing the save', () => {
  expect(race.map((g) => g.id)).toEqual(['rally', 'coil']);
  for (const g of race) {
    const s = g.initial(),
      copy = reload(s);
    let depth = 0,
      fills = 0;
    const ctx = new Proxy(
      {
        createLinearGradient: () => ({ addColorStop() {} }),
        save: () => depth++,
        restore: () => depth--,
        fill: () => fills++,
      },
      { get: (o, k) => Reflect.get(o, k) ?? (() => {}) },
    ) as unknown as CanvasRenderingContext2D;
    g.paint(ctx, s);
    expect(depth).toBe(0);
    expect(fills).toBeGreaterThan(100);
    expect(s).toEqual(copy);
    expect(g.valid(copy)).toBeTrue();
    expect(g.result(s)).toBeNull();
    for (const bad of [null, {}, [], false, { ...s, extra: true }]) expect(g.valid(bad)).toBeFalse();
  }
});

test('rally: steering, grass, braking, a missed spark and a charged pass', () => {
  const s = rally.initial(),
    straight = rally.initial();
  steps(rally, s, 120, { held: { right: true }, pressed: {} });
  steps(rally, straight, 120);
  expect(s.lane).toBeGreaterThan(1);
  expect(s.speed).toBeLessThan(straight.speed);
  expect(straight.charge).toBeTrue();
  steps(rally, s, 90);
  expect(s.charge).toBeFalse();
  expect(s.next).toBe(1);
  steps(rally, straight, 20, { held: { a: true }, pressed: {} });
  expect(straight.boost).toBeGreaterThan(1);
  expect(straight.charge).toBeFalse();
  expect(straight.speed).toBeGreaterThan(40);
  steps(rally, straight, 60, { held: { down: true }, pressed: {} });
  expect(straight.speed).toBe(19);
});

test('rally: a bump shoves the driver and costs speed unless boosting', () => {
  const s = rally.initial();
  steps(rally, s, 120);
  s.rivals[0] = { distance: s.distance + 0.1, lane: 0.04 };
  const boosted = reload(s);
  steps(rally, s, 1);
  steps(rally, boosted, 1, { held: {}, pressed: { a: true } });
  expect(s.speed).toBeLessThan(boosted.speed);
  expect(s.lane).toBeLessThan(-0.1);
  expect(s.bump).toBeGreaterThan(0);
  expect(rally.valid(s)).toBeTrue();
});

test('rally: a steered three-lap race beats the field, finishes exactly and stays finished', () => {
  const s = rally.initial();
  const laps = new Set<number>();
  for (let i = 0; i < 6500 && !rally.result(s); i++) {
    const axis = bend(s.distance + 5) * 0.65 - s.lane * 2;
    steps(rally, s, 1, { held: { left: axis < -0.09, right: axis > 0.09, a: true }, pressed: {} });
    laps.add(Math.floor(s.distance / lap));
    if (i % 60 === 0) expect(rally.valid(reload(s))).toBeTrue();
  }
  expect([...laps]).toEqual([0, 1, 2, 3]);
  expect(s.distance).toBe(finish);
  expect(rally.result(s)).toContain('1st');
  expect(rally.valid(s)).toBeTrue();
  const done = reload(s);
  steps(rally, s, 30);
  expect(s).toEqual(done);
  const idleRace = rally.initial();
  steps(rally, idleRace, 9000);
  expect(rally.result(idleRace)).not.toContain('1st');
  expect(rally.valid(idleRace)).toBeTrue();
});

test('rally rejects inconsistent pickups, missing traffic, inflated times and invalid lanes', () => {
  const s = rally.initial();
  for (const patch of [
    { next: 1 },
    { rivals: [null] },
    { lane: NaN },
    { distance: finish + 1 },
    { time: 174 },
    { speed: Infinity },
    { boost: -1 },
    { charge: 'yes' },
  ]) {
    expect(rally.valid({ ...s, ...patch })).toBeFalse();
  }
});

test('creek: berries grow the player, feed rivals and restore sprint steps', () => {
  const s = coil.initial();
  steps(coil, s, 36);
  expect(s.snakes.every((r) => r.body.length >= 8)).toBeTrue();
  expect(s.fruit).toHaveLength(12);
  const loaded = reload(s);
  steps(coil, s, 36, { held: { a: true }, pressed: { a: true } });
  steps(coil, loaded, 36);
  expect(s.snakes[0].fuel).toBeLessThan(loaded.snakes[0].fuel);
  expect(s.snakes[0].body[0]).toBeGreaterThan(loaded.snakes[0].body[0]);
  expect(coil.valid(reload(s))).toBeTrue();
});

test('creek: ignore reversals, buffer perpendicular taps and preserve turns on reload', () => {
  const s = coil.initial();
  for (const key of ['left', 'up', 'left', 'down']) steps(coil, s, 1, { held: {}, pressed: { [key]: true } });
  expect(s.queue).toEqual([3, 2]);
  const copy = reload(s);
  steps(coil, copy, 20);
  steps(coil, s, 20);
  expect(copy).toEqual(s);
  expect(s.snakes[0].body[0]).toBe(11 + 14 * cols);
  expect(coil.valid(s)).toBeTrue();
});

test('creek: free a moving tail, but not a growing one', () => {
  const s = coil.initial();
  const r = s.snakes[0];
  r.body = [12, 11, 10, 9, 8, 7, 6].map((x) => x + 15 * cols);
  const rival = s.snakes[1];
  rival.body = Array.from({ length: 7 }, (_, i) => 13 + (9 + i) * cols);
  rival.dir = 3;
  s.fruit[8] = 14 + 5 * cols; // Keep the rival’s head and its next step clear.
  rival.wait = r.wait = 1;
  const grow = reload(s);
  grow.fruit[0] = 13 + 8 * cols;
  expect(coil.valid(grow)).toBeTrue();
  steps(coil, s, 1);
  steps(coil, grow, 1);
  expect(coil.result(s)).toBeNull();
  expect(coil.result(grow)).toContain('Crash');
  expect(coil.valid(grow)).toBeTrue();
});

test('creek: body, rock and bank collisions end play; victory by length or survival', () => {
  const s = coil.initial();
  steps(coil, s, 360);
  expect(coil.result(s)).toContain('Crash');
  expect(coil.valid(s)).toBeTrue();
  const done = reload(s);
  steps(coil, s, 60);
  expect(s).toEqual(done);
  const wall = coil.initial();
  const you = wall.snakes[0];
  you.body = [7, 6, 5, 4, 3, 2, 1].map((x) => x + 7 * cols);
  steps(coil, wall, 12);
  expect(you.alive).toBeFalse();
  const loop = coil.initial();
  loop.snakes[0].body = [12, 11, 11 + cols, 12 + cols, 13 + cols, 13, 14].map((p) => p + 15 * cols);
  steps(coil, loop, 12);
  expect(coil.result(loop)).toContain('Crash');
  const lone = coil.initial();
  for (const r of lone.snakes.slice(1)) {
    r.alive = false;
    r.wait = 0;
  }
  expect(coil.result(lone)).toContain('Last');
  const win = coil.initial();
  win.snakes[0].body = Array.from({ length: goal - 1 }, (_, i) => cols + goal - 2 - i);
  win.fruit[0] = cols + goal - 1;
  expect(coil.valid(win)).toBeTrue();
  steps(coil, win, 12);
  expect(coil.result(win)).toContain('champion');
  expect(coil.valid(win)).toBeTrue();
});

test('creek rejects malformed paths, impossible turns and occupied tiles', () => {
  for (const patch of [{ wait: 0 }, { fuel: 10 }, { dir: 3 }, { alive: 0 }, { body: Array(7).fill(0) }]) {
    const s = coil.initial();
    Object.assign(s.snakes[0], patch);
    expect(coil.valid(s)).toBeFalse();
  }
  const s = coil.initial();
  for (const p of [-1, 1.5, cols * 26, ...rocks, s.fruit[1], s.snakes[3].body[1]]) {
    s.fruit[0] = p;
    expect(coil.valid(s)).toBeFalse();
  }
  expect(coil.valid({ ...coil.initial(), queue: [2] })).toBeFalse();
  expect(coil.valid({ ...coil.initial(), snakes: [null, null, null, null] })).toBeFalse();
});
