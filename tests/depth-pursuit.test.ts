import { expect, test } from 'bun:test';
import { brook } from '../src/action/brook';
import { start } from '../scripts/brook-balance';
import { coil, cols, pools, cycle } from '../src/race/coil';
import { rally, lap, pickup, bypasses, lineAt, bend, type Rally } from '../src/race/rally';
import type { Cabinet, Keys } from '../src/contract';

const copy = <T>(s: T): T => JSON.parse(JSON.stringify(s));
function step<T>(game: Cabinet<T>, s: T, count = 1, pressed: Keys = {}) {
  for (let n = 0; n < count; n++) {
    game.tick(s, { pressed: n ? {} : pressed, held: {} }, 1 / 60);
    expect(game.valid(copy(s))).toBeTrue();
  }
}
function grid(distance: number, lane: number) {
  const s = rally.initial();
  Object.assign(s, { distance, lane, speed: 40, time: distance / 40 });
  s.rivals.forEach((r) => (r.distance = 0));
  while (pickup(s.next).distance <= distance) s.next++;
  return s;
}

test('Rally: stay on the amber branch through both arches, or forfeit the exit turbo', () => {
  const s = grid(17.9, -0.68);
  expect(rally.status(s)).toContain('Timber');
  step(rally, s);
  expect(s.action?.cut).toBe(0);
  const missed = copy(s);
  missed.lane = 0;
  step(rally, missed);
  missed.lane = -0.68;
  step(rally, missed, 54);
  step(rally, s, 55);
  expect(s.boost).toBeGreaterThan(1);
  expect(missed.boost).toBe(0);
  expect(missed.action?.cut).toBeUndefined();
  expect(s.charge).toBeFalse();
  expect(rally.valid({ ...s, action: { ...s.action, cut: 0 } })).toBeFalse();
});

test('Rally: later laps open different shortcuts; ten-key saves still drive', () => {
  const s: Rally = grid(lap + 17.9, -0.68);
  Reflect.deleteProperty(s, 'action');
  expect(rally.valid(s)).toBeTrue();
  step(rally, s);
  expect(s.action?.cut).toBeUndefined();
  expect(
    new Set(
      [0, 1, 2].map((l) =>
        rally
          .status(grid(l * lap, 0))
          .split(' · ')
          .at(-1),
      ),
    ).size,
  ).toBe(3);
});

test('Creek: an unguarded bloom grows the winner, fills fuel and relocates even on an old board', () => {
  const s = coil.initial();
  Reflect.deleteProperty(s, 'pool');
  for (const r of s.snakes) delete r.tip;
  const r = s.snakes[0];
  r.body = Array.from({ length: 7 }, (_, i) => 15 - i + 6 * cols);
  r.fuel = 0;
  expect(coil.valid(s)).toBeTrue();
  step(coil, s, 12);
  expect(r.body.length).toBe(8);
  expect(r.fuel).toBe(9);
  expect(s.pool?.zone).toBe(1);
  expect(coil.valid({ ...s, pool: { zone: 7, ticks: 30 } })).toBeFalse();
});

test('Creek: dashing with a marked current is free, swimming against it costs fuel', () => {
  for (const dir of [0, 2]) {
    const s = coil.initial(),
      r = s.snakes[0];
    r.body = Array.from({ length: 7 }, (_, i) => 17 + (dir ? i : -i) + 8 * cols);
    r.dir = dir;
    step(coil, s, 7, { a: true });
    expect(r.fuel).toBe(dir ? 5 : 6);
  }
});

function classicHop() {
  return start(true);
}

test('Brook: old queued save reaches a choice of two rest stops; one return per letter', () => {
  const s = { ...classicHop(), queue: -13, row: 8, x: 60 };
  Reflect.deleteProperty(s, 'camp');
  expect(brook.valid(s)).toBeTrue();
  step(brook, s, 10);
  expect(s.camp).toBe(60);
  Object.assign(s, { row: 1, x: 160, time: 0 });
  step(brook, s);
  expect([s.row, s.x, s.lives]).toEqual([7, 60, 4]);
  expect(brook.valid({ ...s, camp: 130 })).toBeFalse();
  Object.assign(s, { row: 1, x: 160, time: 0, wait: 0 });
  step(brook, s);
  expect(s.row).toBe(11);
});

test('Brook: signal is safe during warning, express occupies the whole track only during passage', () => {
  const warning = { ...brook.initial(), row: 8, x: 220, mail: 3, remaining: 600, time: 3.2 };
  const passage = { ...warning, time: 4.2 };
  step(brook, warning);
  step(brook, passage);
  expect([warning.lives, passage.lives]).toEqual([3, 2]);
});

test('Rally: all six authored lines can be driven through, including both crossovers, at 100 ms decisions', () => {
  for (const [index, g] of bypasses.entries()) {
    const s = grid(g.start - 0.1, g.from);
    // Press or release a direction six frames apart, resuming inside the cut.
    let held: Keys = {};
    for (let i = 0; i < 125 && s.distance < g.end; i++) {
      if (!(i % 6)) {
        const steer =
          (((g.to - g.from) / (g.end - g.start)) * s.speed) / 1.65 +
          bend(s.distance + 4) * 0.54 +
          (lineAt(g, s.distance) - s.lane) * 4;
        held = { left: steer < -0.14, right: steer > 0.14 };
      }
      rally.tick(s, { pressed: {}, held }, 1 / 60);
      expect(rally.valid(copy(s))).toBeTrue();
      if (i === 12) {
        expect(s.action?.cut).toBe(index);
        expect(rally.valid({ ...s, action: { ...s.action, cut: index + 0.5 } })).toBeFalse();
        expect(rally.valid({ ...s, action: { ...s.action, cut: index + 1 } })).toBeFalse();
        Object.assign(s, copy(s));
      }
    }
    expect(s.speed).toBeGreaterThan(0);
    expect(s.boost).toBe(1.55);
    expect(s.action?.cut).toBeUndefined();
  }
});

test('Creek: a feeding rival holds its tip, rotates the bloom and denies a pursuing head on the same beat', () => {
  const s = coil.initial(),
    [you, rival] = s.snakes;
  rival.body = Array.from({ length: 7 }, (_, i) => pools[0] + i + 1);
  you.body = Array.from({ length: 7 }, (_, i) => pools[0] + 7 + (i + 1) * cols);
  you.dir = 3;
  expect(coil.valid(s)).toBeTrue();
  step(coil, s, 12);
  expect(coil.result(s)).toContain('Crash');
  expect(rival.body[0]).toBe(pools[0]);
  expect(rival.fuel).toBe(9);
  expect(s.pool).toEqual({ zone: 1, ticks: cycle });
  const done = copy(s);
  step(coil, s, 24, { a: true });
  expect(s).toEqual(done);
});

test('Creek: lotus clock survives rollover, blocked lilies do not double-grow, bad countdowns fail', () => {
  const s = coil.initial();
  s.frame = 3599;
  s.pool = { zone: 3, ticks: 1 };
  step(coil, s);
  expect(s.pool).toEqual({ zone: 0, ticks: cycle });
  expect(s.frame).toBe(0);
  for (const ticks of [0, -1, cycle + 1, 1.25, NaN])
    expect(coil.valid({ ...s, pool: { zone: 0, ticks } })).toBeFalse();
  expect(coil.valid({ ...s, pool: { zone: 0, ticks: 1, extra: 0 } })).toBeFalse();
  const r = s.snakes[0];
  r.body = Array.from({ length: 7 }, (_, i) => pools[0] - 1 - i);
  s.fruit[0] = pools[0]; // Old spawns did not reserve lotus squares.
  expect(coil.valid(s)).toBeTrue();
  step(coil, s, 11);
  expect(r.body.length).toBe(8);
  expect(s.fruit).toHaveLength(12);
  expect(s.fruit).not.toContain(pools[0]);
});

test('Brook: last route warns a full second before the dive; the center pier remains dry', () => {
  const warn = { ...brook.initial(), mail: 3, remaining: 600, row: 2, x: 84, time: 3.2 };
  const down = { ...warn, time: 4.2 },
    stone = { ...down, x: 220 };
  step(brook, warn);
  step(brook, down);
  step(brook, stone, 18);
  expect([warn.lives, down.lives, stone.lives, stone.x]).toEqual([3, 2, 3, 220]);
});

test('Brook: three classic legal routes from home, with only direction taps, no life lost, freeze on the third stamp', () => {
  let s = classicHop();
  const paths = ['-uuuuulluuu--luulu', '-uuururruuuuuurru', '-ulluuruuuuu--u-uu'];
  const taps: Record<string, Keys> = { u: { up: true }, l: { left: true }, r: { right: true }, '-': {} };
  for (const [i, path] of paths.entries()) {
    for (const key of path) {
      step(brook, s, 10, taps[key]);
      s = copy(s);
    }
    expect([s.mail, s.lives, s.camp]).toEqual([[1, 5, 7][i], 5, 0]);
    step(brook, s, 19);
  }
  expect(brook.result(s)).toBeTruthy();
  const terminal = copy(s);
  step(brook, s, 45, { left: true });
  expect(s).toEqual(terminal);
});

// The caller owns browser verification. Here check for non-finite draw arguments,
// leaking transforms and accidental mutation before the very first saved tick.
test('Pursuit: all stage palettes and old states paint balanced and without mutation', () => {
  let depth = 0;
  const draw = new Proxy(
    {
      createLinearGradient: () => ({ addColorStop() {} }),
      save: () => depth++,
      restore: () => depth--,
    },
    {
      get: (o, k) =>
        Reflect.get(o, k) ??
        ((...args: unknown[]) => {
          if (args.some((n) => typeof n === 'number' && !Number.isFinite(n))) throw Error(`bad ${String(k)}`);
        }),
    },
  ) as unknown as CanvasRenderingContext2D;
  function paint<T>(game: Cabinet<T>, s: T) {
    const saved = copy(s);
    expect(game.valid(saved)).toBeTrue();
    game.paint(draw, s);
    expect(s).toEqual(saved);
    expect(depth).toBe(0);
  }
  for (const gate of bypasses) {
    const start = grid(gate.start - 0.1, gate.from);
    paint(rally, start);
    step(rally, start);
    paint(rally, start);
  }
  for (const mail of [0, 1, 3, 7])
    for (const time of [0, 3.5, 4.2]) {
      const s = { ...classicHop(), mail, time };
      Reflect.deleteProperty(s, 'camp');
      paint(brook, s);
    }
  const s = coil.initial();
  for (const zone of pools.keys()) paint(coil, { ...s, pool: { zone, ticks: 1 } });
  Reflect.deleteProperty(s, 'pool');
  paint(coil, s);
});

test('Rally: take the upper line to clear a kart or stay low to arm a Storm, never both', () => {
  const cut = grid(441.9, 0.58);
  cut.action!.cut = 1;
  cut.action!.item = null;
  cut.rivals[0] = { distance: 442, lane: cut.lane };
  const road = copy(cut);
  delete road.action!.cut;
  expect(rally.valid(cut)).toBeTrue();
  step(rally, cut);
  step(rally, road);
  expect(cut.action?.item).toBeNull();
  expect(road.action?.item).toBe('storm');
  expect(cut.bump).toBe(0);
  expect(road.bump).toBeGreaterThan(0);
  expect(cut.next).toBe(6);
});

test('Rally: a real opening steering press can take the first bridge while the center collects gold', () => {
  const cut = rally.initial(),
    center = rally.initial();
  for (let i = 0; i < 165; i++) {
    rally.tick(cut, { pressed: { left: i === 0 }, held: { left: i < 24 } }, 1 / 60);
    expect(rally.valid(copy(cut))).toBeTrue();
  }
  step(rally, center, 165);
  expect(cut.boost).toBeGreaterThan(1);
  expect(cut.charge).toBeFalse();
  expect(center.charge).toBeTrue();
  expect(center.boost).toBe(0);
});

test('Brook: last-life crash uses the original end state and cannot be restarted by a held key', () => {
  const s = { ...brook.initial(), row: 6, mail: 1, remaining: 600, time: 1.2, lives: 1, camp: 420 };
  expect(brook.valid(s)).toBeTrue();
  step(brook, s);
  expect(s.lives).toBe(0);
  expect(brook.result(s)).toBeTruthy();
  const done = copy(s);
  step(brook, s, 60, { up: true });
  expect(s).toEqual(done);
});
