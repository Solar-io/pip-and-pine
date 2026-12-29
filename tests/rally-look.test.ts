import { expect, test } from 'bun:test';
import { finish, lap, sample } from '../src/race/circuit';
import type { Driver, Ghost, Grid } from '../src/race/grid';
import { workshop } from '../src/race/look';

test('the workshop issues nine distinct, cached road-scale toys at both detail budgets', () => {
  for (const detail of [false, true]) {
    const liveries = new Set<string>();
    for (let id = 0; id <= 8; id++) {
      const mesh = workshop.kart(id, detail);
      expect(workshop.kart(id, detail)).toBe(mesh);
      expect(mesh.length).toBeLessThanOrEqual(detail ? 240 : 60);
      liveries.add(mesh.map((f) => f.color).join());
      for (const { points, color } of mesh) {
        expect(color).toMatch(/^#[a-f0-9]{6}$/i);
        expect(points.length).toBeGreaterThanOrEqual(3);
        const [a, b, c] = points;
        const u = [b.x - a.x, b.y - a.y, b.z - a.z],
          v = [c.x - a.x, c.y - a.y, c.z - a.z];
        expect(
          Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]),
        ).toBeGreaterThan(1e-6);
      }
      const points = mesh.flatMap((f) => f.points);
      for (const [axis, size] of [
        ['x', 2.5],
        ['y', 2.8],
        ['z', 3.2],
      ] as const) {
        const values = points.map((p) => p[axis]);
        const base = Math.min(...values);
        expect(Math.abs(Math.max(...values) - base - size)).toBeLessThan(0.36);
        if (axis === 'y') expect(base).toBeCloseTo(0, 2);
      }
    }
    expect(liveries.size).toBe(9);
  }
});

const driver = (distance: number): Driver => ({
  distance,
  lane: 0,
  speed: 30,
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
});
function paint(width: number, fields: Partial<Grid>, ghost?: Ghost) {
  const grid: Grid = {
    ...driver(lap),
    version: 3,
    course: 0,
    tier: 0,
    time: 32,
    rivals: [850, 966, 951, 923, 1001, 807, 855].map(driver),
    action: { flash: 0, message: '' },
    ...fields,
  };
  const copy = structuredClone(grid),
    labels: string[] = [],
    arcs: number[][] = [];
  let depth = 0;
  const ctx = new Proxy(
    {
      createLinearGradient: () => ({ addColorStop() {} }),
      save: () => depth++,
      restore: () => depth--,
      fillText: (text: string) => labels.push(text),
      arc: (...values: number[]) => arcs.push(values),
    },
    {
      get: (obj, key) =>
        Reflect.get(obj, key) ??
        ((...args: unknown[]) => {
          if (args.some((v) => typeof v === 'number' && !Number.isFinite(v))) throw Error(String(key));
        }),
    },
  );
  workshop.hud(ctx as unknown as CanvasRenderingContext2D, grid, width, ghost);
  expect(grid).toEqual(copy);
  expect(depth).toBe(0);
  return { labels: labels.join(' '), arcs };
}

test('race readouts exclude the ghost, cap the last lap and prioritize imminent danger', () => {
  for (const width of [960, 1650]) {
    const ghost = { distance: lap + 15, lane: 0.4, air: 0 };
    const { labels } = paint(width, { item: 'sting', threat: 0.7, charge: true, drift: 1 }, ghost);
    for (const label of ['3rd', '2/3', '108', 'km/h', 'GHOST', 'STING', 'BOOST', 'RELEASE'])
      expect(labels).toContain(label);
    const end = paint(width, { distance: finish, stun: 0.5 }).labels;
    expect(end).toContain('3/3');
    expect(end).toContain('HIT');
    expect(end).not.toContain('GHOST');
    // Boost is named once, only while a full gold bar is waiting.
    expect(labels.match(/BOOST/g)).toHaveLength(1);
    expect(paint(width, { boost: 0.5, action: { flash: 0.8, message: 'Boost' } }).labels).not.toContain('BOOST');
    expect(paint(width, { meter: 0.6 }).labels).not.toContain('BOOST');
    expect(paint(width, { shield: 2 }).labels).toContain('SHIELD 2s');
    expect(paint(width, { drift: 0.25 }).labels).toContain('DRIFT');
    expect(paint(width, { action: { flash: 0.8, message: 'Clean pass' } }).labels).toContain('CLEAN PASS');
  }
});

test('upright instruments keep the ghost, drift and incoming warning without duplicating touch inventory', () => {
  const ghost = { distance: lap + 15, lane: 0.4, air: 0 };
  for (const width of [295, 382, 480]) {
    const { labels } = paint(width, { item: 'sting', threat: 0.7, charge: true, drift: 1 }, ghost);
    for (const label of ['3rd', '2/3', '108', 'km/h', 'GHOST', 'STING INCOMING', 'RELEASE', 'BOOST'])
      expect(labels).toContain(label);
  }
});

test('player map pin follows the actual circuit through the lap seam', () => {
  const pin = (distance: number) => paint(960, { distance }).arcs.at(-1)!;
  const [x, y] = pin(0),
    [x1, y1] = pin(210);
  const a = sample(0, 0),
    b = sample(0, 210);
  expect((x1 - x) / (y - y1)).toBeCloseTo((b.x - a.x) / (b.z - a.z), 3);
  expect(pin(-1)).toEqual(pin(lap - 1));
  expect(pin(finish)).toEqual(pin(0));
});
