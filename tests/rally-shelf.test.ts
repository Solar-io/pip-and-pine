import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty } from '../src/library';
import { rally as previous } from '../src/race/rally';
import { finish, lap, courses, sample } from '../src/race/circuit';
import type { Grid } from '../src/race/grid';

const game = games.find((g) => g.id === 'rally')!;
const cart = game.cabinet!;
const idle = { held: {}, pressed: {} };
function travel(state: unknown) {
  const b = empty();
  b.slots['solo:rally'] = { state, past: [], at: 1 };
  return decode(JSON.stringify(b), games).slots['solo:rally'].state;
}

test('the Rally box starts eight karts and offers a real classed race, not the five-kart legacy edition', () => {
  const s = cart.initial();
  expect(s.rivals).toHaveLength(7);
  expect(s.version).toBe(3);
  for (let i = 0; i < 450; i++) cart.tick(s, idle, 1 / 60);
  expect(travel(s)).toEqual(s);
  for (const patch of [
    { version: 2 },
    { rivals: s.rivals.slice(1) },
    { unknown: true },
    { lane: 8 },
    { course: -1 },
    { tier: 3 },
  ])
    expect(() => travel({ ...s, ...patch })).toThrow();
});

test('old live four-opponent saves finish with their earned field; Play again starts the new grid', () => {
  for (const modern of [true, false]) {
    const s = previous.initial();
    for (let i = 0; i < 700; i++) previous.tick(s, idle, 1 / 60);
    if (!modern) {
      // The ten-key edition capped traffic at 40 m/s, before rival boosts existed.
      delete s.action;
      s.rivals = [390, 401, 428, 450].map((distance, i) => ({ distance, lane: i % 2 ? -0.48 : 0.52 }));
    }
    const restored = travel(s);
    expect(cart.status(restored)).toContain('Lap');
    for (let i = 0; i < 9000 && !cart.result(restored); i++) cart.tick(restored, idle, 1 / 60);
    expect(cart.result(restored)).toContain('5th');
    expect(travel(restored)).toEqual(restored);
    const fresh = create(game, 'solo', { state: restored, past: [], at: 2 });
    expect((fresh.state as Grid).rivals).toHaveLength(7);
  }
});

test('every circuit closes with continuous tangent, elevation, passing space and both directions of turn', () => {
  for (const [id, course] of courses.entries()) {
    const heights = course.line.map((p) => p.y),
      bends = course.line.map((p) => p.bend);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(10);
    expect(Math.min(...bends)).toBeLessThan(-0.2);
    expect(Math.max(...bends)).toBeGreaterThan(0.2);
    expect(sample(id, 0)).toEqual(sample(id, finish));
    for (let i = 0; i < lap; i++) {
      const a = course.line[i],
        b = course.line[(i + 1) % lap];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(1, 1);
      expect(Math.cos(b.heading - a.heading)).toBeGreaterThan(0.99);
      expect(Math.abs(a.grade)).toBeLessThan(0.35);
      expect(a.width).toBeGreaterThan(6);
    }
  }
});
