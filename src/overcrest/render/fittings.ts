// Fittings the finer cars share: lamps, mirrors, doors, glass, guards, pipes.
import type { Body } from './bodies';
import { BLACK, block, BOTH, CARBON, CHROME, DARK, disc, GLASS, lay, matt, mirrored, PAINT, plate, sheet, spin, trace, tube, wheel, type Coat, type Hull, type Map2, type P2, type Rim, type Spot } from './coach';
import { mix, norm, type V3 } from './math';
import { Mesh } from './mesh';

export interface Draft {
  body: string; name: string; kind: string; paint: string; trim: string;
  build: () => Body;
}

export const wheels = (...kinds: [Rim, Parameters<typeof wheel>[2]?][]) => kinds.map(([kind, o]) => {
  const m = new Mesh();
  wheel(m, kind, o);
  return m;
});
export const from = (m: Mesh, o: Omit<Body, 'mesh' | 'axles' | 'wheel' | 'track'> & Required<Pick<Body, 'wheels' | 'kinds'>>): Body => {
  const w = o.wheels, back = w.reduce((a, b) => (b.z > a.z ? b : a)), front = w.reduce((a, b) => (b.z < a.z ? b : a));
  return { mesh: m, axles: [back.z, front.z], wheel: back.r, track: back.x, ...o };
};
export const run = (a: P2, b: P2): P2[] => [a, b];
/** A panel between two heights on the nose or tail. */
export const panel = (m: Mesh, map: Map2, x0: number, x1: number, y0: number, y1: number, c: Coat, lift = 0.006, fine = 6, rows = 2) => lay(m, map, run([x0, y0], [x1, y0]), run([x0, y1], [x1, y1]), c, { lift, fine, rows });
/** A round lamp in a bright bezel, on both sides. */
export function round(m: Mesh, map: Map2, x: number, y: number, r: number, c: Coat, o: { bezel?: Coat; deep?: number; sides?: readonly number[] } = {}) {
  const { bezel = CHROME, deep = 0.03, sides = BOTH } = o;
  for (const s of sides) {
    const at = map(s * x, y), n = at.n;
    spin(m, at.p, n, [[r, -0.05], [r, deep], [r * 1.0, deep], [r * 1.16, deep * 0.5], [r * 1.18, -0.03]], bezel, 20);
    spin(m, at.p, n, [[0, deep + r * 0.16], [r * 0.6, deep + r * 0.11], [r * 1.02, deep - 0.004]], c, 20);
  }
}
export function exhaust(m: Mesh, x: number, y: number, z: number, r: number, long = 0.16, c = CHROME) {
  spin(m, [x, y, z], [0, 0, 1], [[r * 0.8, -long * 0.7], [r * 0.8, 0], [r * 0.8, 0], [r, 0], [r, 0], [r, -long]], c, 12);
  disc(m, [x, y, z - long * 0.5], [0, 0, 1], r * 0.8, DARK, 12);
}
export function badge(m: Mesh, map: Map2, y: number) {
  panel(m, map, -0.23, 0.23, y - 0.06, y + 0.06, matt('#fff3da'), 0.012, 2, 1);
  panel(m, map, -0.17, 0.17, y - 0.03, y + 0.03, matt('#24403c'), 0.016, 2, 1);
}
export function mirrors(m: Mesh, x: number, y: number, z: number, c: Coat = PAINT) {
  for (const s of BOTH) {
    tube(m, [[s * (x - 0.06), y - 0.05, z + 0.02], [s * (x + 0.05), y + 0.02, z]], 0.016, BLACK, 5, false);
    block(m, s * (x + 0.1), y, z, 0.17, 0.1, 0.1, c, 0.025);
    block(m, s * (x + 0.1), y + 0.015, z + 0.046, 0.14, 0.07, 0.012, CHROME, 0.004);
  }
}
/** Windscreen, back window and side windows, each in a dark surround. */
export function glaze(m: Mesh, c: Hull, o: { front: [top: number, foot: number]; rear?: [top: number, foot: number]; u?: number; sides: { low: P2[]; high: P2[] }[]; trim?: Coat }) {
  const u = o.u ?? 0.9;
  for (const [top, foot] of [o.front, ...(o.rear ? [o.rear] : [])]) {
    const d = Math.sign(foot - top);
    for (const [grow, coat, lift] of [[0.03, BLACK, 0.004], [0, GLASS, 0.009]] as const) lay(m, c.top, run([foot + d * grow, -u - grow], [foot + d * grow, u + grow]), run([top - d * grow, -u - grow], [top - d * grow, u + grow]), coat, { rows: 5, fine: 8, lift });
  }
  for (const w of o.sides) {
    const mid = [...w.low, ...w.high].reduce((a, p) => [a[0] + p[0] / (w.low.length * 2), a[1] + p[1] / (w.low.length * 2)], [0, 0]);
    const grown = (p: P2): P2 => [p[0] + Math.sign(p[0] - mid[0]) * 0.022, p[1] + Math.sign(p[1] - mid[1]) * 0.055];
    lay(m, c.flank, w.low.map(grown), w.high.map(grown), o.trim ?? BLACK, { rows: 3, fine: 3, lift: 0.005, sides: BOTH });
    lay(m, c.flank, w.low, w.high, GLASS, { rows: 3, fine: 3, lift: 0.01, sides: BOTH });
  }
}
export const SEAM = { ...DARK };
/** Door shut lines and a handle. */
export function door(m: Mesh, b: Hull, z0: number, z1: number, y0: number, y1: number, handle = 0.08) {
  trace(m, b.side, [[z1, y1], [z1 + 0.02, y0 + 0.08], [z1 + 0.1, y0], [z0 - 0.06, y0], [z0, y0 + 0.08], [z0, y1]], 0.012, SEAM, { sides: BOTH, fine: 4, lift: 0.009 });
  if (handle) for (const s of BOTH) {
    const p = mirrored(b.side, s)(z0 - 0.17, y1 - handle).p;
    block(m, p[0], p[1] - 0.015, p[2], 0.035, 0.03, 0.17, CHROME, 0.01);
  }
}
/** A guard over one wheel: a crowned strip bent round the tyre. Angles run from the nose, over the top. */
export function guard(m: Mesh, z: number, y: number, r: (t: number) => number, x0: number, x1: number, a0: number, a1: number, c: Coat, skirt = 0.05) {
  const n = 18, mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
  const across: [number, number, number][] = [[-1, -skirt, -1], [-0.98, 0, -0.8], [-0.6, 0.035, -0.3], [0, 0.048, 0], [0.6, 0.035, 0.3], [0.98, 0, 0.8], [1, -skirt, 1]];
  for (const s of BOTH)
    sheet(m, Array.from({ length: n + 1 }, (_, i) => {
      const k = i / n, t = mix(a0, a1, k), q = r(k), dz = -Math.cos(t), dy = Math.sin(t);
      return across.map(([a, up, lean]): Spot => ({ p: [s * (mid + a * half), y + dy * (q + up), z + dz * (q + up)], n: norm([s * lean * 1.4, dy * (1 - Math.abs(lean) * 0.7), dz * (1 - Math.abs(lean) * 0.7)]) }));
    }), c);
}
export const slats = (m: Mesh, n: number, draw: (i: number, t: number) => void) => {
  for (let i = 0; i < n; i++) draw(i, n > 1 ? i / (n - 1) : 0);
};
/** A flat tray under the nose, bowed back at its ends. */
export function splitter(m: Mesh, half: number, y: number, z: number, bow: number, deep: number, edge?: Coat) {
  const at = (i: number) => mix(-half, half, i / 14), front = (x: number) => z + bow * (x / half) ** 2;
  sheet(m, Array.from({ length: 15 }, (_, i) => [0, 1].map((k): Spot => ({ p: [at(i), y, front(at(i)) + k * deep], n: [0, 1, 0] }))), CARBON);
  sheet(m, Array.from({ length: 15 }, (_, i) => [y - 0.022, y + 0.002].map((v): Spot => ({ p: [at(i), v, front(at(i)) - 0.003], n: norm([at(i) * 0.4, 0, -1]) }))), edge ?? CARBON);
}
export const fins = (m: Mesh, xs: number[], outline: P2[], c = CARBON) => xs.forEach((x) => plate(m, outline, x, 0.018, c));
