import { expect, test } from 'bun:test';
import { courses, lap } from '../src/race/circuit';
import type { Driver, Ghost, Grid, Mesh, Workshop } from '../src/race/grid';
import { scene } from '../src/race/world';

function driver(distance: number, lane = 0): Driver {
  return {
    distance,
    lane,
    speed: 38,
    steer: 0,
    boost: 0,
    charge: false,
    drift: 0,
    air: 0,
    flight: 0,
    stun: 0,
    shield: 0,
    item: null,
    threat: 0,
    cooldown: 0,
  };
}
function race(distance: number): Grid {
  return {
    ...driver(distance),
    version: 3,
    course: 0,
    tier: 1,
    time: 11,
    rivals: [],
    action: { flash: 0, message: '' },
  };
}

// Deliberately two sided, near face first. The workshop owns the cached geometry.
const mesh: Mesh = [0, 1].map((z) => ({
  color: z ? '#123456' : '#abcdef',
  points: [
    [-1, 0],
    [1, 0],
    [1, 2.8],
    [-1, 2.8],
  ].map(([x, y]) => ({ x, y, z })),
}));
function frame(s: Grid, width = 960, ghost?: Ghost) {
  const calls: [number, boolean][] = [],
    draws: { color: string; alpha: number; path: number[] }[] = [];
  let path: number[] = [],
    alpha = 1;
  const stack: number[] = [];
  const ctx = new Proxy(
    {
      createLinearGradient: () => ({ addColorStop() {} }),
      save() {
        stack.push(alpha);
      },
      restore() {
        alpha = stack.pop()!;
      },
      get globalAlpha() {
        return alpha;
      },
      set globalAlpha(a) {
        alpha = a;
      },
      fillStyle: '',
      beginPath() {
        path = [];
      },
      moveTo(x: number, y: number) {
        path.push(x, y);
      },
      lineTo(x: number, y: number) {
        path.push(x, y);
      },
      fill() {
        draws.push({ color: this.fillStyle, alpha, path });
      },
    },
    { get: (t, k) => Reflect.get(t, k) ?? (() => {}) },
  );
  const workshop: Workshop = {
    kart(id, detail) {
      calls.push([id, detail]);
      return mesh;
    },
    hud() {
      throw Error('host owns HUD');
    },
  };
  const copy = structuredClone({ s, ghost, mesh });
  scene(ctx as unknown as CanvasRenderingContext2D, s, width, workshop, ghost);
  expect({ s, ghost, mesh }).toEqual(copy);
  expect(stack.length).toBe(0);
  expect(alpha).toBe(1);
  expect(draws.length).toBeGreaterThan(100);
  expect(draws.every((d) => d.path.every((n) => Number.isFinite(n) && Math.abs(n) < 100000))).toBeTrue();
  return { calls, draws, faces: draws.filter((d) => ['#abcdef', '#123456'].includes(d.color)) };
}

test('world: workshop depth order, driver LOD, lapped opponents and translucent ghost', () => {
  const s = race(lap - 4);
  s.rivals = [driver(2, -0.4), driver(2 * lap + 38, 0.5), driver(lap - 80)];
  const { calls, faces } = frame(s, 1650, { distance: lap + 9, lane: 0, air: 1 });
  expect(calls).toContainEqual([0, true]);
  expect(calls).toContainEqual([1, true]);
  expect(calls).toContainEqual([2, false]);
  expect(calls).toContainEqual([8, false]);
  expect(calls.map((a) => a[0])).not.toContain(3);
  expect(faces.some((f) => f.alpha > 0 && f.alpha < 1)).toBeTrue();
  expect(faces.slice(-2).map((d) => d.color)).toEqual(['#123456', '#abcdef']);
});

test('world: lower-centre kart retains scale through the seam, jumps leave the ground', () => {
  const s = race(0);
  for (const width of [960, 1650]) {
    const path = frame(s, width).faces.at(-1)!.path;
    expect((path[0] + path[2]) / 2).toBeCloseTo(width / 2, 0);
    expect(path[1]).toBeGreaterThan(460);
    expect(path[1] - path[5]).toBeGreaterThan(150);
    expect(path[1] - path[5]).toBeLessThan(210);
    s.distance = lap;
    expect(frame(s, width).faces.at(-1)!.path).toEqual(path);
    s.air = 2;
    expect(frame(s, width).faces.at(-1)!.path[1]).toBeLessThan(path[1] - 35);
    s.air = 0;
  }
});

test('world: all seven rival identities stay attached to the starting rows', () => {
  const s = race(-24);
  s.rivals = Array.from({ length: 7 }, (_, i) =>
    driver(s.distance + 5 * (1 + (i >> 1)), i % 2 ? -0.54 : 0.54),
  );
  const { calls, faces } = frame(s);
  expect(calls.map(([id]) => id).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  expect(faces).toHaveLength(16);
});

test('world: finite clipping on turns and through each feature with effects active', () => {
  for (const [course, track] of courses.entries()) {
    for (const distance of [-7, 249, 319, 805, ...track.features.map((f) => f.at - 3)]) {
      const s = race(distance);
      Object.assign(s, {
        course,
        lane: Math.sin(distance),
        steer: 1,
        drift: 0.8,
        boost: 1,
        stun: 0.3,
        threat: 0.4,
        shield: 1,
      });
      for (const width of [295, 382, 1650]) expect(frame(s, width).faces.length).toBe(2);
    }
  }
});
