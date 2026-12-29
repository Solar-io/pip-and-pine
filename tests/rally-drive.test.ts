import { expect, test } from 'bun:test';
import type { Input } from '../src/contract';
import { courses, finish, lap, sample } from '../src/race/circuit';
import { drivers, rank, type Grid } from '../src/race/grid';
import { boxRespawn, drive, grid, respawn, validGrid } from '../src/race/drive';

const idle: Input = { held: {}, pressed: {} };
function run(s: Grid, frames: number, input = idle) {
  for (let i = 0; i < frames; i++) drive(s, input, 1 / 60);
}
function rolling(distance: number, lane = 0) {
  const s = grid(0, 1);
  Object.assign(s, { distance, lane, speed: 46 });
  return s;
}

test('v3 has eight starters; idle loses, rivals pass the stripe and the result freezes', () => {
  for (const course of courses.keys())
    for (const tier of [0, 1, 2]) {
      const s = grid(course, tier);
      expect(drivers(s)).toHaveLength(8);
      expect(s.item).toBe('sting');
      expect(validGrid(s)).toBeTrue();
      run(s, 12000);
      expect(s.distance).toBe(finish);
      expect(rank(s)).toBe(8);
      expect(validGrid(s)).toBeTrue();
      const end = structuredClone(s);
      run(s, 60, { wheel: 1, held: { a: true, b: true }, pressed: {} });
      expect(s).toEqual(end);
    }
});

test('analog zero overrides keys; Down alone slows; steering with Down banks a single release', () => {
  const straight = rolling(0),
    key = rolling(0),
    brake = rolling(0);
  run(straight, 12, { ...idle, wheel: 0, held: { right: true } });
  run(key, 12, { ...idle, held: { right: true } });
  run(brake, 12, { ...idle, held: { down: true } });
  expect(key.lane - straight.lane).toBeGreaterThan(0.2);
  expect(brake.speed).toBeLessThan(straight.speed - 5);
  const s = rolling(120, -0.5),
    slide = { ...idle, held: { down: true, right: true } };
  run(s, 55, slide);
  expect(s.drift).toBe(1);
  expect(s.boost).toBe(0);
  run(s, 1);
  expect(s.action.message).toBe('Drift boost');
  expect(s.drift).toBe(0);
  run(s, 120, slide);
  expect(s.boost).toBe(0);
});

test('lap three ramp clears its rock, pays on landing; missing the ramp hurts then recovers', () => {
  const jump = rolling(2 * lap + 99.8, 0.53),
    miss = rolling(2 * lap + 115.8, 0.53);
  run(jump, 30);
  expect(jump.air).toBeGreaterThan(1);
  expect(jump.stun).toBe(0);
  run(jump, 36);
  expect(jump.air).toBe(0);
  expect(jump.boost).toBeGreaterThan(0);
  run(miss, 1);
  expect(miss.action.message).toBe('Wipeout');
  expect(miss.stun).toBeGreaterThan(0);
  run(miss, 90);
  expect(miss.speed).toBeGreaterThan(35);
});

test('pad stacks with a stored boost; holding Space does not waste a fresh charge', () => {
  const s = rolling(45.5);
  s.meter = 0.5;
  run(s, 1);
  expect(s.charge).toBeTrue();
  Object.assign(s, { distance: 197.9, lane: -0.64 });
  run(s, 1, { ...idle, pressed: { a: true } });
  expect(s.charge).toBeFalse();
  expect(s.boost).toBeGreaterThan(1.5);
  s.charge = true;
  run(s, 1, { ...idle, held: { a: true } });
  expect(s.charge).toBeTrue();
});

test('Sting locks the next kart; incoming warning gives a shield window', () => {
  const s = rolling(500),
    [front, back] = s.rivals;
  const fire = { ...idle, pressed: { b: true } };
  front.distance = 525;
  back.distance = 496;
  run(s, 1, fire);
  expect(front.threat).toBeGreaterThan(0.5);
  expect(back.threat).toBe(0);
  const saved = JSON.parse(JSON.stringify(s));
  expect(validGrid(saved)).toBeTrue();
  run(s, 55);
  run(saved, 55);
  expect(saved).toEqual(s);
  expect(front.stun).toBeGreaterThan(0);
});

test('a shield starts on collection, blocks an inbound Sting and wears off', () => {
  const s = rolling(209.5, 0.46);
  s.item = 'sting';
  s.threat = 0.5;
  s.rivals.forEach((r) => (r.distance = 700));
  run(s, 1);
  expect(s.shield).toBeCloseTo(2.6, 5);
  expect(s.item).toBe('sting'); // the shield never takes the item slot
  expect(s.action.message).toBe('Shield up');
  run(s, 40);
  expect(s.threat).toBe(0);
  expect(s.stun).toBe(0);
  run(s, 120);
  expect(s.shield).toBe(0);
});

test('a shield held in an older save switches on at the first step', () => {
  const s = rolling(500);
  s.item = 'shield';
  delete s.taken;
  delete s.meter;
  s.rivals.forEach((r) => delete r.meter);
  const old = JSON.parse(JSON.stringify(s)) as Grid;
  expect(validGrid(old)).toBeTrue();
  run(old, 1);
  expect(old.item).toBeNull();
  expect(old.shield).toBeGreaterThan(2.5);
  expect(old.meter).toBeGreaterThan(0);
  expect(validGrid(old)).toBeTrue();
});

test('a collected pickup is gone for everyone for four seconds, then returns', () => {
  for (const [at, lane, kind] of [
    [210, 0.46, 'shield'],
    [115, -0.55, 'box'],
    [46, 0, 'boost'],
  ] as const) {
    const index = courses[0].features.findIndex((f) => f.at === at && f.kind === kind);
    const s = rolling(at - 0.5, lane);
    s.item = null;
    s.rivals.forEach((r, i) => (r.distance = 700 + i * 8));
    const follow = () => {
      // The same kart arrives again, empty handed.
      Object.assign(s, { distance: at - 0.5, lane, speed: 46, item: null, shield: 0, meter: 0 });
      run(s, 1);
      return kind === 'shield' ? s.shield > 0 : kind === 'box' ? s.item !== null : s.meter! >= 0.5;
    };
    expect(follow()).toBeTrue();
    const gone = kind === 'box' ? boxRespawn : respawn;
    expect(s.taken).toContainEqual([index, gone]);
    expect(follow()).toBeFalse();
    const saved = JSON.parse(JSON.stringify(s));
    expect(validGrid(saved)).toBeTrue();
    Object.assign(s, { distance: 500, speed: 0 });
    run(s, gone * 60 - 3);
    expect(s.taken!.some(([i]) => i === index)).toBeTrue();
    run(s, 3);
    expect(s.taken!.some(([i]) => i === index)).toBeFalse();
    expect(follow()).toBeTrue();
  }
});

test('a pack shares one pickup: the first through takes it, the next gets nothing', () => {
  const s = rolling(100, -0.9);
  const [first, second] = s.rivals;
  s.rivals.forEach((r, i) => (r.distance = 700 + i * 8));
  Object.assign(first, { distance: 209.8, lane: 0.46, speed: 46 });
  Object.assign(second, { distance: 206, lane: 0.46, speed: 46 });
  run(s, 12);
  expect(second.distance).toBeGreaterThan(210);
  expect(first.shield).toBeGreaterThan(0);
  expect(second.shield).toBe(0);
});

test('the boost bar fills as you drive; a key still held fires nothing new', () => {
  const s = rolling(500);
  s.rivals.forEach((r, i) => (r.distance = 800 + i * 8));
  run(s, 120, { ...idle, wheel: 0 });
  expect(s.meter).toBeGreaterThan(0.2);
  expect(s.meter).toBeLessThan(0.3);
  expect(s.charge).toBeFalse();
  Object.assign(s, { distance: 500, item: 'sting' });
  s.rivals[0].distance = 525;
  run(s, 5, { held: { b: true }, pressed: {} });
  expect(s.item).toBe('sting');
  run(s, 1, { held: { b: true }, pressed: { b: true } });
  expect(s.item).toBeNull();
});

test('rival can fire back; body contact separates once instead of pinning', () => {
  const s = rolling(300),
    r = s.rivals[0];
  Object.assign(r, { distance: 284, item: 'sting', speed: 45 });
  run(s, 1);
  expect(s.threat).toBeGreaterThan(0);
  run(s, 55);
  expect(s.stun).toBeGreaterThan(0);
  const pile = rolling(500),
    other = pile.rivals[0];
  Object.assign(other, { distance: 502, lane: 0.02, speed: 42 });
  run(pile, 1);
  expect(pile.action.message).toBe('Bump');
  expect(Math.abs(pile.lane - other.lane)).toBeGreaterThan(0.2);
  expect(pile.cooldown).toBeGreaterThan(0);
});

test('straight weaving earns nothing; an outside line loses ground to the inside of a hairpin', () => {
  const s = rolling(0);
  for (let i = 0; i < 4; i++) run(s, 9, { ...idle, wheel: i % 2 ? -1 : 1, held: { down: true } });
  expect(s.drift).toBe(0);
  const inside = rolling(240, 0.72),
    outside = rolling(240, -0.72);
  expect(sample(0, inside.distance).bend).toBeGreaterThan(0.6);
  run(inside, 18);
  run(outside, 18);
  expect(inside.distance).toBeGreaterThan(outside.distance + 1);
});

test('fixed substeps replay a midair save, including the rival field and landing', () => {
  const s = rolling(99.8, 0.53);
  run(s, 12);
  const save = JSON.parse(JSON.stringify(s));
  expect(validGrid(save)).toBeTrue();
  run(s, 60);
  for (let i = 0; i < 30; i++) drive(save, idle, 1 / 30);
  expect(save).toEqual(s);
});

test('steering locks, braking and holding a single slide cannot farm first', () => {
  for (const held of [
    { left: true },
    { right: true },
    { down: true },
    { down: true, right: true, a: true, b: true },
  ]) {
    const s = grid(0, 1);
    run(s, 12000, { held, pressed: {} });
    expect(s.distance).toBe(finish);
    expect(rank(s)).toBe(8);
    expect(validGrid(s)).toBeTrue();
  }
});

test('backup accepts only exact finite v3 data, including every rival and signal', () => {
  const s = grid(0, 1);
  for (const patch of [
    { version: 2 },
    { course: -1 },
    { tier: 1.1 },
    { tier: 3 },
    { misc: 0 },
    { speed: Infinity },
    { time: NaN },
    { lane: 2 },
    { steer: -2 },
    { charge: 1 },
    { boost: 20 },
    { item: 'storm' },
    { threat: -1 },
    { distance: finish + 1 },
    { drift: 1.1 },
    { meter: 1.5 },
    { meter: undefined },
    { taken: {} },
    { taken: [[2, 1]] }, // a ramp is not a pickup
    { taken: [[999, 1]] },
    { taken: [[0, respawn + 1]] },
    { taken: [[0, 1], [0, 2]] },
    { flight: 5 },
    { rivals: Array(7) },
    { rivals: s.rivals.slice(1) },
    { action: { flash: 1, message: '<bad>' } },
    { action: { ...s.action, extra: 1 } },
    { rivals: [{ ...s.rivals[0], extra: 1 }, ...s.rivals.slice(1)] },
  ])
    expect(validGrid({ ...s, ...patch })).toBeFalse();
  expect(validGrid(Object.create(s))).toBeFalse();
  expect(validGrid(Object.defineProperty({ ...s }, 'extra', { value: 1 }))).toBeFalse();
});

test('the first rival across the stripe keeps first even while the player is a lap behind', () => {
  const s = grid(0, 1);
  let winner = -1;
  while (s.distance < finish && s.time < 200) {
    run(s, 1);
    const leader = Math.max(...s.rivals.map((r) => r.distance));
    if (leader > finish && winner === -1) winner = s.rivals.findIndex((r) => r.distance === leader);
  }
  expect(winner).toBeGreaterThanOrEqual(0);
  expect(s.rivals[winner].distance).toBe(Math.max(...s.rivals.map((r) => r.distance)));
});

test('a photo finish uses fraction of the last step, not the distance travelled beyond the flag', () => {
  const s = rolling(finish - 0.08);
  Object.assign(s.rivals[0], { distance: finish - 0.62, speed: 50 });
  run(s, 1);
  expect(rank(s)).toBe(1);
});
