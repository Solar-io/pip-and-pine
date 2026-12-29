import { expect, test } from 'bun:test';
import { brook } from '../src/action/brook';
import type { Keys } from '../src/contract';
import { coil, type Creek } from '../src/race/coil';

function hops(s: ReturnType<typeof brook.initial>, frames: number, pressed: Keys = {}, held: Keys = {}) {
  for (let i = 0; i < frames; i++) {
    brook.tick(s, { pressed: i ? {} : pressed, held }, 1 / 60);
    expect(brook.valid(s)).toBeTrue();
  }
}

test('Brook: three rapid distinct taps execute in order, even across a save', () => {
  const s = brook.initial();
  hops(s, 3, { right: true });
  hops(s, 3, { left: true });
  hops(s, 4, { left: true });
  const copy = JSON.parse(JSON.stringify(s));
  hops(copy, 20);
  expect(copy.x).toBe(180);
  expect(copy.leap).toBe(0);
});

test('Brook: a held direction cannot overwrite a quick turn', () => {
  const s = brook.initial();
  hops(s, 3, { up: true }, { up: true });
  hops(s, 8, { right: true }, { up: true });
  expect([s.row, s.x]).toEqual([10, 260]);
});

test('Brook: release before touchdown stops repeats; holding chains hops', () => {
  const s = brook.initial();
  hops(s, 5, { right: true }, { right: true });
  hops(s, 15);
  expect(s.x).toBe(260);
  hops(s, 30, { left: true }, { left: true });
  expect(s.x).toBe(140);
});

test('Brook: a fresh landing keeps the painted raft offset, including its trailing edge', () => {
  const s = { ...brook.initial(), row: 4, x: 165 };
  hops(s, 10, { up: true });
  expect(s.lives).toBe(3);
  expect(s.x).toBe(165);
  hops(s, 30);
  expect(s.x).toBeCloseTo(191);
});

test('Brook: an upward hop leaves the starting verge instead of snapping two rows ahead', () => {
  const s = brook.initial();
  const pen = new Proxy({
    translate: (_x: number, y: number) => heights.push(y),
  }, { get: (o, k) => Reflect.get(o, k) ?? (() => {}) }) as unknown as CanvasRenderingContext2D;
  const heights: number[] = [];
  let prior = 460;
  for (let f = 0; f < 10; f++) {
    hops(s, 1, f ? {} : { up: true });
    brook.paint(pen, s);
    const rabbit = heights.at(-1)!;
    expect(Math.abs(rabbit - prior)).toBeLessThan(7);
    prior = rabbit;
  }
  expect(heights.at(-1)).toBe(420);
});

test('Brook: resume a numeric queue, reject invalid buffers and land in the last mailbox', () => {
  const s = { ...brook.initial(), queue: -1, row: 1, x: 120 };
  expect(brook.valid(s)).toBeTrue();
  expect(brook.valid({ ...s, queue: [1, 1, 1, 1] })).toBeFalse();
  expect(brook.valid({ ...s, queue: [1, 2] })).toBeFalse();
  hops(s, 10);
  expect(s.x).toBe(80);
  const route = { ...brook.initial(), row: 1, x: 420, mail: 3, remaining: 600 };
  hops(route, 10, { up: true });
  expect([route.level, route.mail]).toEqual([2, 0]);
});

// Sample the actual canvas transforms rather than just the logical grid cells.
function picture(s: Creek) {
  const heads: number[][] = [], angles: number[] = [], links: number[][] = [];
  const pen = new Proxy({
    createLinearGradient: () => ({ addColorStop() {} }),
    translate: (x: number, y: number) => heads.push([x, y]),
    rotate: (angle: number) => angles.push(angle),
    ellipse: (x: number, y: number, w: number, h: number) => {
      if (w === 11 && h === 11) links.push([x, y]);
    },
  }, { get: (o, k) => Reflect.get(o, k) ?? (() => {}) }) as unknown as CanvasRenderingContext2D;
  coil.paint(pen, s);
  return { heads: heads.slice(-4), angle: angles.at(-1)!, links: links.slice(1 - s.snakes[0].body.length) };
}
function distance([x, y]: number[], [a, b]: number[]) {
  return Math.hypot(x - a, y - b);
}

test('Coil: all four heads and stripes swim every frame, including through boost and growth', () => {
  const s = coil.initial();
  let last = picture(s);
  for (let f = 0; f < 36; f++) {
    coil.tick(s, { pressed: { a: f === 3 }, held: { a: f >= 3 && f < 18 } }, 1 / 60);
    const now = picture(s);
    for (let i = 0; i < 4; i++) {
      const d = distance(last.heads[i], now.heads[i]);
      expect(d).toBeGreaterThan(0.5);
      expect(d).toBeLessThan(5);
    }
    const d = distance(last.links.at(-1)!, now.links.at(-1)!);
    expect(d).toBeGreaterThan(0.5);
    expect(d).toBeLessThan(5);
    last = now;
  }
});

test('Coil: queued right-angle turns bend the neck and rotate the face without snaps', () => {
  const s = coil.initial();
  let last = picture(s);
  for (let f = 0; f < 38; f++) {
    coil.tick(s, { pressed: { up: f === 1, left: f === 4 }, held: {} }, 1 / 60);
    const now = picture(s);
    const turn = now.angle - last.angle;
    expect(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))).toBeLessThan(0.55);
    for (const [i, p] of now.links.entries()) expect(distance(p, last.links[i])).toBeLessThan(5);
    last = now;
  }
  expect(Math.abs(last.angle)).toBeGreaterThan(Math.PI - 0.1);
});

test('Coil: legacy paths without tips paint without mutation; saved strokes resume exactly', () => {
  const s = coil.initial();
  for (const r of s.snakes) delete r.tip;
  s.snakes[0].wait = 6;
  const copy = structuredClone(s);
  expect(coil.valid(s)).toBeTrue();
  picture(s);
  expect(s).toEqual(copy);
  for (let f = 0; f < 18; f++) coil.tick(s, { pressed: { down: f === 1 }, held: {} }, 1 / 60);
  const restored = JSON.parse(JSON.stringify(s));
  expect(coil.valid(restored)).toBeTrue();
  expect(picture(restored)).toEqual(picture(s));
  restored.snakes[0].tip = -1;
  expect(coil.valid(restored)).toBeFalse();
});
