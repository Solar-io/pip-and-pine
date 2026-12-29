// Car bodies: outlines drawn station by station from tail to nose and skinned into one shell.
// Local frame: x right, y up, nose towards -z, wheels on y = 0.
import type { CarDef, Vehicle } from '../contract';
import { clamp, cross, mix, norm, sub, type V3 } from './math';
import { Mesh } from './mesh';

// What the car shader makes of each part.
export const PART = { paint: 0, trim: 1, glass: 2, rubber: 3, lamp: 4, tail: 5, chrome: 6, black: 7 } as const;
const BLACK = '#1d2527', RUBBER = '#3b4244', CHROME = '#dfe3e2', RED = '#ff3a24', WARM = '#fff0c8';

// z, half width, sill, waist, shoulder, belt, half roof, roof
type Key = [number, number, number, number, number, number, number, number];
interface Shell {
  keys: Key[];
  cowl: number; front: number; rear: number; deck: number; // foot and top of the windscreen, top and foot of the rear window
  pillars: number[];
  axles: [rear: number, front: number];
  wheel: number;
  flare: number; // how far the arches stand out
  roof?: 'black';
  livery: number;
}
export interface Body { mesh: Mesh; axles: [number, number]; wheel: number; track: number; livery: number; pipes: V3[]; tail: V3[] }

const SHELLS: Record<CarDef['body'] | 'sedan' | 'van', Shell> = {
  coupe: {
    keys: [[2.02, 0.74, 0.42, 0.56, 0.72, 0.78, 0.4, 0.8], [1.9, 0.87, 0.32, 0.56, 0.8, 0.89, 0.45, 0.92], [1.58, 0.93, 0.25, 0.55, 0.85, 0.95, 0.5, 1.0], [1.22, 0.96, 0.22, 0.55, 0.87, 0.97, 0.58, 1.05], [0.55, 0.96, 0.2, 0.55, 0.87, 0.95, 0.62, 1.35], [0, 0.95, 0.2, 0.55, 0.86, 0.93, 0.64, 1.39], [-0.3, 0.95, 0.2, 0.55, 0.86, 0.92, 0.63, 1.36], [-0.98, 0.95, 0.2, 0.54, 0.83, 0.89, 0.68, 0.95], [-1.5, 0.94, 0.22, 0.52, 0.79, 0.84, 0.52, 0.9], [-1.84, 0.87, 0.27, 0.5, 0.71, 0.75, 0.45, 0.79], [-2, 0.74, 0.36, 0.48, 0.61, 0.64, 0.4, 0.66]],
    cowl: -0.96, front: -0.32, rear: 0.56, deck: 1.24, pillars: [0.5], axles: [1.26, -1.26], wheel: 0.345, flare: 0.045, livery: 4,
  },
  muscle: {
    keys: [[2.28, 0.86, 0.44, 0.6, 0.84, 0.9, 0.5, 0.92], [2.18, 0.96, 0.33, 0.6, 0.9, 0.99, 0.55, 1.01], [1.75, 1, 0.27, 0.58, 0.92, 1.02, 0.6, 1.05], [1.42, 1.02, 0.24, 0.58, 0.93, 1.01, 0.64, 1.05], [0.8, 1.01, 0.22, 0.58, 0.92, 0.98, 0.67, 1.31], [0.2, 1, 0.22, 0.58, 0.9, 0.96, 0.69, 1.35], [-0.08, 1, 0.22, 0.57, 0.9, 0.95, 0.68, 1.33], [-0.68, 1, 0.22, 0.56, 0.89, 0.94, 0.74, 0.99], [-1.3, 1, 0.22, 0.56, 0.88, 0.93, 0.62, 0.99], [-2, 0.98, 0.24, 0.55, 0.86, 0.9, 0.6, 0.95], [-2.26, 0.93, 0.3, 0.54, 0.81, 0.85, 0.55, 0.88], [-2.36, 0.86, 0.38, 0.52, 0.74, 0.78, 0.5, 0.8]],
    cowl: -0.66, front: -0.1, rear: 0.82, deck: 1.44, pillars: [0.72], axles: [1.38, -1.48], wheel: 0.38, flare: 0.05, livery: 1,
  },
  rally: {
    keys: [[1.94, 0.84, 0.42, 0.62, 0.88, 0.96, 0.58, 1.06], [1.86, 0.93, 0.32, 0.6, 0.94, 1.02, 0.64, 1.16], [1.56, 0.97, 0.25, 0.58, 0.95, 1.02, 0.66, 1.4], [0.9, 0.98, 0.22, 0.58, 0.94, 1, 0.69, 1.47], [0, 0.98, 0.2, 0.57, 0.92, 0.98, 0.7, 1.49], [-0.32, 0.97, 0.2, 0.57, 0.91, 0.96, 0.69, 1.46], [-0.98, 0.97, 0.2, 0.56, 0.88, 0.93, 0.72, 1], [-1.5, 0.96, 0.22, 0.55, 0.84, 0.88, 0.55, 0.94], [-1.86, 0.9, 0.29, 0.53, 0.76, 0.8, 0.5, 0.84], [-1.98, 0.8, 0.38, 0.5, 0.67, 0.71, 0.45, 0.73]],
    cowl: -0.96, front: -0.34, rear: 1.55, deck: 1.9, pillars: [0.42, 1.2], axles: [1.22, -1.22], wheel: 0.36, flare: 0.1, livery: 3,
  },
  wedge: {
    keys: [[2.12, 0.92, 0.44, 0.62, 0.84, 0.9, 0.5, 0.91], [2.04, 1, 0.32, 0.6, 0.88, 0.95, 0.56, 0.96], [1.5, 1.03, 0.23, 0.57, 0.88, 0.95, 0.56, 0.98], [1.16, 1.03, 0.2, 0.55, 0.86, 0.93, 0.56, 1.0], [0.34, 1.0, 0.18, 0.52, 0.81, 0.86, 0.57, 1.12], [-0.08, 0.98, 0.17, 0.5, 0.78, 0.82, 0.57, 1.14], [-0.3, 0.98, 0.17, 0.5, 0.76, 0.8, 0.56, 1.12], [-1.24, 0.97, 0.17, 0.46, 0.66, 0.69, 0.66, 0.73], [-1.76, 0.95, 0.17, 0.42, 0.55, 0.58, 0.5, 0.61], [-2.12, 0.9, 0.18, 0.35, 0.44, 0.46, 0.45, 0.48], [-2.24, 0.82, 0.21, 0.31, 0.37, 0.39, 0.4, 0.4]],
    cowl: -1.22, front: -0.3, rear: 0.36, deck: 1.18, pillars: [0.3], axles: [1.34, -1.4], wheel: 0.355, flare: 0.04, roof: 'black', livery: 2,
  },
  hyper: {
    keys: [[2.2, 0.86, 0.5, 0.64, 0.8, 0.86, 0.3, 0.88], [2.1, 0.99, 0.36, 0.62, 0.87, 0.94, 0.32, 0.97], [1.5, 1.05, 0.23, 0.58, 0.89, 0.96, 0.34, 1.04], [0.92, 1.03, 0.18, 0.54, 0.84, 0.89, 0.38, 1.11], [0.35, 0.98, 0.17, 0.52, 0.78, 0.83, 0.47, 1.17], [-0.25, 0.97, 0.17, 0.5, 0.76, 0.79, 0.53, 1.18], [-0.55, 0.97, 0.17, 0.5, 0.75, 0.77, 0.55, 1.13], [-1.42, 0.99, 0.17, 0.46, 0.68, 0.7, 0.6, 0.74], [-1.86, 0.97, 0.17, 0.42, 0.6, 0.62, 0.4, 0.64], [-2.2, 0.87, 0.19, 0.34, 0.44, 0.46, 0.3, 0.47], [-2.3, 0.7, 0.23, 0.3, 0.35, 0.36, 0.25, 0.37]],
    cowl: -1.4, front: -0.52, rear: 0.4, deck: 0.98, pillars: [], axles: [1.4, -1.42], wheel: 0.365, flare: 0.05, roof: 'black', livery: 5,
  },
  sedan: {
    keys: [[2.1, 0.76, 0.4, 0.58, 0.78, 0.84, 0.4, 0.86], [1.98, 0.86, 0.32, 0.58, 0.86, 0.95, 0.5, 0.98], [1.5, 0.9, 0.26, 0.57, 0.89, 1, 0.55, 1.03], [1.25, 0.91, 0.24, 0.57, 0.89, 1, 0.6, 1.05], [0.7, 0.91, 0.22, 0.57, 0.88, 0.97, 0.62, 1.42], [0, 0.91, 0.22, 0.57, 0.87, 0.95, 0.64, 1.47], [-0.3, 0.91, 0.22, 0.57, 0.87, 0.94, 0.63, 1.44], [-0.95, 0.91, 0.22, 0.56, 0.86, 0.92, 0.66, 0.98], [-1.7, 0.89, 0.25, 0.55, 0.8, 0.85, 0.5, 0.9], [-2, 0.82, 0.32, 0.52, 0.7, 0.74, 0.45, 0.77], [-2.1, 0.72, 0.4, 0.5, 0.62, 0.65, 0.4, 0.67]],
    cowl: -0.93, front: -0.3, rear: 0.72, deck: 1.27, pillars: [0.2], axles: [1.26, -1.3], wheel: 0.33, flare: 0.02, livery: 0,
  },
  van: {
    keys: [[2.34, 0.9, 0.42, 0.7, 1.05, 1.15, 0.78, 1.98], [2.28, 0.97, 0.34, 0.7, 1.1, 1.2, 0.84, 2.06], [1.5, 0.98, 0.28, 0.7, 1.1, 1.2, 0.86, 2.1], [0, 0.98, 0.26, 0.7, 1.1, 1.2, 0.86, 2.12], [-0.9, 0.98, 0.26, 0.69, 1.08, 1.18, 0.84, 2.06], [-1.65, 0.97, 0.26, 0.68, 1, 1.08, 0.8, 1.16], [-2.05, 0.94, 0.3, 0.64, 0.88, 0.95, 0.6, 1], [-2.24, 0.84, 0.4, 0.58, 0.74, 0.79, 0.5, 0.82]],
    cowl: -1.63, front: -0.92, rear: 2.29, deck: 2.34, pillars: [-0.1, 0.3, 0.7, 1.1, 1.5, 1.9], axles: [1.42, -1.42], wheel: 0.35, flare: 0.02, livery: 0,
  },
};

/** Monotone curve through the keys, so panels never bulge past their marks. */
function curve(keys: Key[]) {
  const n = keys.length;
  const slope = keys.map((_, i) =>
    keys[0].map((_, c) => {
      if (!c || !i || i === n - 1) return 0;
      const a = (keys[i][c] - keys[i - 1][c]) / (keys[i][0] - keys[i - 1][0]), b = (keys[i + 1][c] - keys[i][c]) / (keys[i + 1][0] - keys[i][0]);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    }),
  );
  return (z: number): Key => {
    let i = 0;
    while (i < n - 2 && z < keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], t = clamp((z - a[0]) / h), t2 = t * t, t3 = t2 * t;
    return a.map((v, c) => (c ? v * (2 * t3 - 3 * t2 + 1) + slope[i][c] * h * (t3 - 2 * t2 + t) + b[c] * (3 * t2 - 2 * t3) + slope[i + 1][c] * h * (t3 - t2) : z)) as Key;
  };
}

function skin(m: Mesh, shell: Shell) {
  const { keys, axles, wheel, flare } = shell, at = curve(keys), arch = wheel + 0.07;
  const z0 = keys[0][0], z1 = keys[keys.length - 1][0];
  const marks = new Set<number>(keys.map((k) => k[0]));
  for (let z = z0; z > z1; z -= 0.13) marks.add(z);
  for (const a of axles) for (const k of [-1, -0.97, -0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85, 0.97, 1]) marks.add(a + arch * k);
  for (const z of [shell.cowl, shell.front, shell.rear, shell.deck, ...shell.pillars.flatMap((p) => [p, p - 0.09])]) marks.add(z);
  const zs = [...marks].filter((z) => z <= z0 && z >= z1).sort((a, b) => b - a).filter((z, i, l) => !i || l[i - 1] - z > 0.012);
  const ring = (z: number): V3[] => {
    const [, w, sill, ym, ys, yd, rw, yr] = at(z), yb = sill + 0.13 * clamp((z - axles[0] - wheel * 0.55) / 0.3);
    let lift = 0, puff = 0;
    for (const a of axles) {
      const d = Math.abs(z - a) / arch;
      if (d < 1) lift = Math.max(lift, wheel + Math.sqrt(1 - d * d) * arch);
      puff = Math.max(puff, flare * clamp(1.7 - d) ** 1);
    }
    const up = (y: number, gap: number) => Math.max(y, lift ? lift + gap : 0);
    const cabin = yr - yd > 0.1;
    return [
      [(w - 0.08) * 1, up(yb, 0), z], [w - 0.012 + puff, up(yb + 0.1, 0.012), z], [w + puff, up(ym, 0.03), z], [w * 0.985 + puff * 0.6, Math.max(ys, lift ? lift + 0.05 : 0), z],
      [w * 0.9, yd, z], [cabin ? rw : mix(w * 0.9, rw, 0.55), cabin ? yr - 0.03 : mix(yd, yr, 0.62), z], [rw * 0.62, yr, z], [0, yr + 0.022, z],
    ];
  };
  const rings = zs.map(ring);
  const near = (z: number, a: number, b: number) => z <= Math.max(a, b) + 0.001 && z >= Math.min(a, b) - 0.001;
  // Panels in one group share smooth light; groups meet in a crease.
  const groups = [[0, 1], [1, 4], [4, 5], [5, 7]] as const;
  for (const side of [1, -1]) {
    for (const [from, to] of groups) {
      const width = to - from + 1;
      const sums: V3[] = Array.from({ length: zs.length * width }, () => [0, 0, 0]);
      const p = (i: number, k: number): V3 => [rings[i][from + k][0] * side, rings[i][from + k][1], rings[i][from + k][2]];
      for (let i = 0; i + 1 < zs.length; i++)
        for (let k = 0; k + 1 < width; k++) {
          const [a, b, c, d] = [p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)];
          const n = cross(sub(c, a), sub(d, b)).map((v) => v * side) as V3;
          for (const q of [i * width + k, (i + 1) * width + k, (i + 1) * width + k + 1, i * width + k + 1]) for (let e = 0; e < 3; e++) sums[q][e] += n[e];
        }
      for (let i = 0; i + 1 < zs.length; i++)
        for (let k = 0; k + 1 < width; k++) {
          const z = (zs[i] + zs[i + 1]) / 2, seg = from + k;
          const screen = near(z, shell.cowl, shell.front), back = near(z, shell.rear, shell.deck), roof = near(z, shell.front, shell.rear);
          const pillar = shell.pillars.some((q) => z <= q && z >= q - 0.09);
          let part: number = PART.paint, color = '#ffffff';
          if (seg === 0) (part = PART.black), (color = BLACK);
          else if (seg === 4 && (screen || back)) (part = PART.black), (color = BLACK);
          else if (seg === 4 && roof && !pillar) part = PART.glass;
          else if (seg >= 5 && (screen || back)) part = PART.glass;
          else if (seg >= 5 && roof && shell.roof) (part = PART.black), (color = '#22292b');
          m.ink(color, { mat: part });
          const v = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]].map(([r, c]) => m.v(p(r, c), norm(sums[r * width + c]), 0, 0));
          if (side > 0) m.idx.push(v[0], v[1], v[2], v[0], v[2], v[3]);
          else m.idx.push(v[0], v[2], v[1], v[0], v[3], v[2]);
        }
    }
    // Wheel wells, dark all the way in.
    m.ink('#0c1011', { mat: PART.black });
    for (const a of axles) {
      const w = at(a)[1];
      for (let i = 0; i < 8; i++) {
        const t0 = Math.PI * (i / 8), t1 = Math.PI * ((i + 1) / 8), q = (t: number, x: number): V3 => [x * side, wheel + Math.sin(t) * arch, a + Math.cos(t) * arch];
        m.quad(q(t0, w), q(t1, w), q(t1, w - 0.42), q(t0, w - 0.42));
        m.face([(w - 0.4) * side, wheel, a], q(t0, w - 0.4), q(t1, w - 0.4));
      }
    }
  }
  // Nose and tail panels, floor.
  for (const [i, dir] of [[0, 1], [zs.length - 1, -1]] as const) {
    const r = rings[i], full = [...r, ...r.slice(0, -1).reverse().map(([x, y, z]): V3 => [-x, y, z])], mid: V3 = [0, (r[0][1] + r[7][1]) / 2, zs[i] + dir * 0.03];
    m.ink('#ffffff', { mat: PART.paint });
    full.forEach((p, k) => {
      const q = full[(k + 1) % full.length];
      if (dir > 0) m.face(mid, p, q);
      else m.face(mid, q, p);
    });
  }
  m.ink('#0c1011', { mat: PART.black });
  const w = 0.86;
  m.quad([-w, 0.2, z1 + 0.2], [w, 0.2, z1 + 0.2], [w, 0.2, z0 - 0.2], [-w, 0.2, z0 - 0.2]);
}

function wing(m: Mesh, z: number, y: number, w: number, d: number, part: number, stands: number, foot: number, tilt = 0.12) {
  m.at(0, y, z, () => m.ink('#ffffff', { mat: part }).box(0, 0, 0, w, 0.045, d, { under: true, ao: 1 }), 0, 1, -tilt);
  m.ink(BLACK, { mat: PART.black });
  for (const s of [-1, 1]) m.box(s * stands, foot, z + 0.02, 0.05, y - foot, d * 0.55, { ao: 1 }).box(s * (w / 2), y - 0.07, z, 0.035, 0.2, d * 1.15, { ao: 1 });
}
const plate = (m: Mesh, y: number, z: number) => m.ink('#fff3da', { mat: PART.rubber }).box(0, y, z, 0.44, 0.13, 0.03, { ao: 1 }).ink('#24403c', { mat: PART.rubber }).box(0, y + 0.035, z + 0.012, 0.32, 0.06, 0.02, { ao: 1 });
const mirrors = (m: Mesh, x: number, y: number, z: number) => {
  for (const s of [-1, 1]) m.ink('#ffffff', { mat: PART.paint }).box(s * (x + 0.1), y, z, 0.2, 0.12, 0.13, { ao: 1, under: true }).ink('#9fc4cc', { mat: PART.chrome }).box(s * (x + 0.1), y + 0.02, z + 0.07, 0.16, 0.08, 0.01, { ao: 1 });
};
const pipe = (m: Mesh, x: number, y: number, z: number, r: number) =>
  m.at(x, y, z, () => m.ink(CHROME, { mat: PART.chrome }).lathe([[r, -0.12], [r, 0.08], [r * 0.78, 0.08], [r * 0.7, -0.1]], 10, { ao: 1 }).ink('#0c0f10', { mat: PART.black }).lathe([[r * 0.75, 0.0], [0, 0]], 10, { ao: 1 }), 0, 1, Math.PI / 2);
const glow = (m: Mesh, part: number, color: string, x: number, y: number, z: number, w: number, h: number, d = 0.05) => {
  for (const s of [-1, 1]) m.ink(color, { mat: part }).box(s * x, y, z, w, h, d, { ao: 1, under: true });
};
const lens = (m: Mesh, part: number, color: string, x: number, y: number, z: number, r: number, deep = 0.06) => {
  for (const s of [-1, 1]) m.ink(CHROME, { mat: PART.chrome }).ball(s * x, y, z, r * 1.22, r * 1.22, deep * 0.8, { ao: 1 }).ink(color, { mat: part }).ball(s * x, y, z + (part === PART.lamp ? -0.03 : 0.03), r, r, deep, { ao: 1 });
};
const seam = (m: Mesh, zs: number[], x: number, y0: number, y1: number) => {
  for (const z of zs) for (const s of [-1, 1]) m.ink('#101516', { mat: PART.black }).box(s * x, y0, z, 0.012, y1 - y0, 0.014, { ao: 1, top: false });
};

const DETAIL: Record<CarDef['body'], (m: Mesh) => { pipes: V3[]; tail: V3[] }> = {
  coupe(m) {
    lens(m, PART.lamp, WARM, 0.6, 0.62, -1.9, 0.15, 0.09);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.44, -1.98, 0.78, 0.15, 0.08, { ao: 1 }).box(0, 0.24, -1.94, 1.5, 0.1, 0.24, { ao: 1, under: true });
    m.ink(CHROME, { mat: PART.chrome }).box(0, 0.36, -2.0, 1.36, 0.06, 0.08, { ao: 1 }).box(0, 0.4, 2.02, 1.46, 0.08, 0.1, { ao: 1 });
    m.ink(BLACK, { mat: PART.black }).box(0, 0.56, 1.985, 1.5, 0.22, 0.09, { ao: 1 });
    lens(m, PART.tail, RED, 0.6, 0.67, 2.02, 0.1);
    lens(m, PART.tail, '#ffae45', 0.35, 0.67, 2.02, 0.068);
    plate(m, 0.6, 2.04);
    m.ink('#ffffff', { mat: PART.paint }).at(0, 0.93, 1.86, () => m.box(0, 0, 0, 1.46, 0.05, 0.3, { ao: 1, under: true }), 0, 1, 0.34);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.3, 1.92, 0.96, 0.12, 0.18, { ao: 1, under: true });
    pipe(m, 0.3, 0.33, 2.02, 0.07);
    pipe(m, 0.47, 0.33, 2.02, 0.07);
    mirrors(m, 0.92, 0.95, -0.72);
    m.ink(CHROME, { mat: PART.chrome }).box(0.99, 0.72, 0.3, 0.02, 0.03, 0.16, { ao: 1 }).box(-0.99, 0.72, 0.3, 0.02, 0.03, 0.16, { ao: 1 });
    // A little roof rack lamp bar: this one goes places.
    m.ink(BLACK, { mat: PART.black }).box(0, 0.9, -1.72, 0.9, 0.04, 0.05, { ao: 1 });
    return { pipes: [[0.3, 0.33, 2.06], [0.47, 0.33, 2.06]], tail: [[-0.6, 0.67, 2.05], [0.6, 0.67, 2.05]] };
  },
  muscle(m) {
    m.ink(BLACK, { mat: PART.black }).box(0, 0.5, -2.36, 1.56, 0.24, 0.1, { ao: 1 }).box(0, 0.24, -2.26, 1.7, 0.12, 0.3, { ao: 1, under: true });
    lens(m, PART.lamp, WARM, 0.66, 0.62, -2.4, 0.1, 0.05);
    lens(m, PART.lamp, WARM, 0.42, 0.62, -2.4, 0.085, 0.05);
    m.ink(CHROME, { mat: PART.chrome }).box(0, 0.41, -2.4, 1.62, 0.08, 0.1, { ao: 1 }).box(0, 0.42, 2.3, 1.72, 0.09, 0.1, { ao: 1 });
    // Scoop through the bonnet.
    m.ink('#ffffff', { mat: PART.trim }).box(0, 0.96, -1.38, 0.5, 0.17, 0.74, { ao: 1, taper: 0.86 }).ink('#0c0f10', { mat: PART.black }).box(0, 1, -1.72, 0.38, 0.1, 0.06, { ao: 1 });
    for (const s of [-1, 1]) m.ink(BLACK, { mat: PART.black }).box(s * 0.62, 0.94, -1.2, 0.2, 0.03, 0.42, { ao: 1 });
    m.ink(BLACK, { mat: PART.black }).box(0, 0.62, 2.26, 1.7, 0.24, 0.08, { ao: 1 });
    for (const k of [0.32, 0.5, 0.68]) glow(m, PART.tail, RED, k, 0.65, 2.32, 0.13, 0.18);
    plate(m, 0.66, 2.32);
    m.ink('#ffffff', { mat: PART.paint }).at(0, 1.03, 2.16, () => m.box(0, 0, 0, 1.8, 0.06, 0.34, { ao: 1, under: true }), 0, 1, 0.42);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.3, 2.18, 1.02, 0.14, 0.16, { ao: 1, under: true });
    for (const s of [-1, 1]) {
      pipe(m, s * 0.36, 0.35, 2.3, 0.08);
      pipe(m, s * 0.55, 0.35, 2.3, 0.08);
      m.ink(CHROME, { mat: PART.chrome }).bar([s * 0.99, 0.24, 0.85], [s * 0.99, 0.24, -0.85], 0.06, 7);
    }
    mirrors(m, 0.96, 0.97, -0.42);
    return { pipes: [[-0.46, 0.35, 2.36], [0.46, 0.35, 2.36]], tail: [[-0.5, 0.74, 2.34], [0.5, 0.74, 2.34]] };
  },
  rally(m) {
    lens(m, PART.lamp, WARM, 0.62, 0.66, -1.92, 0.13, 0.08);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.42, -1.98, 1.2, 0.2, 0.08, { ao: 1 }).box(0, 0.22, -1.92, 1.66, 0.08, 0.34, { ao: 1, under: true });
    // Lamp pod on the bonnet.
    for (const x of [-0.42, -0.14, 0.14, 0.42]) m.ink(BLACK, { mat: PART.black }).ball(x, 0.86, -1.88, 0.14, 0.14, 0.09, { ao: 1 }).ink(WARM, { mat: PART.lamp }).ball(x, 0.86, -1.93, 0.11, 0.11, 0.07, { ao: 1 });
    m.ink('#ffffff', { mat: PART.trim }).box(0, 1.46, -0.02, 0.5, 0.13, 0.5, { ao: 1, taper: 0.8 }).ink('#0c0f10', { mat: PART.black }).box(0, 1.5, -0.27, 0.36, 0.07, 0.04, { ao: 1 });
    wing(m, 1.76, 1.66, 1.62, 0.36, PART.trim, 0.52, 1.36, 0.16);
    m.ink('#ffffff', { mat: PART.paint }).box(0, 1.47, 1.7, 1.3, 0.05, 0.3, { ao: 1, under: true });
    m.ink(BLACK, { mat: PART.black }).box(0, 0.68, 1.93, 1.66, 0.3, 0.05, { ao: 1 });
    glow(m, PART.tail, RED, 0.7, 0.7, 1.96, 0.26, 0.26);
    glow(m, PART.tail, '#ffae45', 0.7, 0.62, 1.96, 0.26, 0.06);
    plate(m, 0.76, 1.96);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.3, 1.86, 0.98, 0.18, 0.18, { ao: 1, under: true });
    pipe(m, 0.4, 0.35, 1.98, 0.095);
    for (const s of [-1, 1]) m.ink('#ec5a2c', { mat: PART.rubber }).box(s * 0.92, 0.08, 1.64, 0.26, 0.42, 0.03, { ao: 1 }).box(s * 0.92, 0.08, -0.82, 0.24, 0.3, 0.03, { ao: 1 });
    mirrors(m, 0.94, 0.98, -0.72);
    return { pipes: [[0.4, 0.35, 2.02]], tail: [[-0.7, 0.8, 1.98], [0.7, 0.8, 1.98]] };
  },
  wedge(m) {
    for (const s of [-1, 1]) m.at(s * 0.62, 0.47, -1.98, () => m.ink(BLACK, { mat: PART.black }).box(0, 0, 0, 0.42, 0.06, 0.2, { ao: 1 }).ink(WARM, { mat: PART.lamp }).box(0, 0.02, -0.06, 0.36, 0.05, 0.14, { ao: 1 }), 0, 1, 0.3);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.16, -2.18, 1.74, 0.05, 0.32, { ao: 1, under: true }).box(0, 0.24, -2.2, 1.1, 0.09, 0.1, { ao: 1 });
    // Intakes behind the doors, slats over the engine.
    for (const s of [-1, 1]) m.ink('#0c0f10', { mat: PART.black }).box(s * 0.985, 0.5, 0.72, 0.09, 0.26, 0.42, { ao: 1 });
    for (let i = 0; i < 6; i++) m.ink('#ffffff', { mat: PART.trim }).at(0, 1.11 - i * 0.022, 0.5 + i * 0.13, () => m.box(0, 0, 0, 0.98 - i * 0.02, 0.025, 0.09, { ao: 1, under: true }), 0, 1, -0.3);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.6, 2.1, 1.84, 0.26, 0.06, { ao: 1 });
    m.ink(RED, { mat: PART.tail }).box(0, 0.76, 2.14, 1.74, 0.055, 0.04, { ao: 1 });
    glow(m, PART.tail, RED, 0.76, 0.66, 2.14, 0.2, 0.07);
    plate(m, 0.6, 2.14);
    wing(m, 1.98, 1.14, 1.86, 0.34, PART.black, 0.6, 0.9, 0.1);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.3, 2.0, 1.08, 0.18, 0.2, { ao: 1, under: true });
    for (const x of [-0.44, -0.24, 0.24, 0.44]) m.box(x, 0.2, 2.06, 0.03, 0.22, 0.26, { ao: 1 });
    pipe(m, -0.12, 0.42, 2.14, 0.08);
    pipe(m, 0.12, 0.42, 2.14, 0.08);
    mirrors(m, 0.94, 0.84, -0.7);
    for (const s of [-1, 1]) m.ink(BLACK, { mat: PART.black }).box(s * 0.98, 0.17, 0, 0.1, 0.06, 1.7, { ao: 1 });
    return { pipes: [[-0.12, 0.42, 2.18], [0.12, 0.42, 2.18]], tail: [[-0.76, 0.76, 2.16], [0.76, 0.76, 2.16]] };
  },
  hyper(m) {
    for (const s of [-1, 1]) {
      m.at(s * 0.66, 0.55, -1.94, () => m.ink(BLACK, { mat: PART.black }).box(0, 0, 0, 0.34, 0.05, 0.36, { ao: 1 }).ink(WARM, { mat: PART.lamp }).box(s * 0.08, 0.03, -0.02, 0.05, 0.04, 0.34, { ao: 1 }).box(-s * 0.04, 0.03, -0.1, 0.18, 0.04, 0.05, { ao: 1 }), s * 0.2, 1, 0.36);
      m.ink('#0c0f10', { mat: PART.black }).box(s * 0.99, 0.42, 0.72, 0.1, 0.36, 0.5, { ao: 1 });
      m.ink('#ffffff', { mat: PART.trim }).box(s * 1.0, 0.2, 0.05, 0.1, 0.05, 2.0, { ao: 1 }).box(s * 0.94, 0.17, -2.0, 0.2, 0.14, 0.05, { ao: 1 });
    }
    m.ink(BLACK, { mat: PART.black }).box(0, 0.15, -2.2, 1.78, 0.045, 0.36, { ao: 1, under: true });
    // A fin from the roof to the tail.
    m.ink('#ffffff', { mat: PART.trim }).at(0, 0, 0, () => m.slab([[-2.1, 0.92], [-0.5, 1.12], [-0.7, 1.24], [-1.9, 1.34], [-2.16, 1.3]], 0.018, -0.018), -Math.PI / 2, [1, 1, 1]);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.56, 2.17, 1.7, 0.34, 0.07, { ao: 1 });
    for (const s of [-1, 1]) {
      // Tail lamps like brackets.
      m.ink(RED, { mat: PART.tail }).box(s * 0.62, 0.84, 2.21, 0.5, 0.045, 0.04, { ao: 1 }).box(s * 0.86, 0.6, 2.21, 0.045, 0.27, 0.04, { ao: 1 }).box(s * 0.74, 0.6, 2.21, 0.22, 0.045, 0.04, { ao: 1 });
    }
    m.at(0, 0.7, 2.2, () => m.ink(CHROME, { mat: PART.chrome }).lathe([[0.17, -0.1], [0.17, 0.08], [0.12, 0.08], [0.11, -0.1]], 14, { ao: 1 }).ink('#0c0f10', { mat: PART.black }).lathe([[0.12, 0], [0, 0]], 14, { ao: 1 }), 0, 1, Math.PI / 2);
    wing(m, 2.06, 1.3, 1.9, 0.32, PART.trim, 0.7, 0.92, 0.14);
    m.ink(BLACK, { mat: PART.black }).box(0, 0.28, 2.04, 1.1, 0.2, 0.24, { ao: 1, under: true });
    for (const x of [-0.48, -0.29, -0.1, 0.1, 0.29, 0.48]) m.ink('#ffffff', { mat: PART.trim }).box(x, 0.13, 2.12, 0.025, 0.3, 0.3, { ao: 1 });
    mirrors(m, 0.92, 0.82, -0.92);
    return { pipes: [[0, 0.7, 2.28]], tail: [[-0.8, 0.8, 2.24], [0.8, 0.8, 2.24]] };
  },
};

export function carBody(kind: CarDef['body']): Body {
  const m = new Mesh(), shell = SHELLS[kind];
  skin(m, shell);
  const ends = DETAIL[kind](m);
  const door = { coupe: [0.52, -0.72], muscle: [0.74, -0.5], rally: [0.44, -0.72], wedge: [0.34, -0.62], hyper: [0.3, -0.8] }[kind];
  const w = shell.keys[Math.floor(shell.keys.length / 2)][1];
  seam(m, door, w - 0.004, 0.3, 0.84);
  return raise({ mesh: m, axles: shell.axles, wheel: shell.wheel, track: w - 0.12, livery: shell.livery, ...ends }, 0.06);
}
export function trafficBody(kind: Vehicle['type']): Body {
  const m = new Mesh();
  if (kind === 'truck') {
    // Nose-forward cab and a tall box that says who it works for.
    m.ink('#ffffff', { mat: PART.paint }).box(0, 0.62, -2.9, 2.2, 1.3, 1.7, { ao: 0.8 }).box(0, 1.92, -2.72, 2.1, 0.86, 1.34, { ao: 1, taper: 0.88 });
    m.ink('#ffffff', { mat: PART.glass }).box(0, 1.98, -3.36, 1.8, 0.62, 0.16, { ao: 1, taper: 0.92 });
    for (const s of [-1, 1]) m.ink('#ffffff', { mat: PART.glass }).box(s * 1.0, 1.98, -2.8, 0.12, 0.56, 0.8, { ao: 1, taper: 0.9 });
    m.ink('#fff3da', { mat: PART.rubber }).box(0, 0.86, 0.85, 2.3, 2.5, 5.3, { ao: 0.82, under: true });
    m.ink('#ffffff', { mat: PART.paint }).box(0, 1.5, 0.85, 2.33, 0.6, 5.32, { ao: 1 });
    m.ink('#c9bfa6', { mat: PART.rubber });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) m.box(s * 1.16, 0.9, -1.7 + i * 0.64, 0.03, 2.42, 0.05, { ao: 1 });
    for (const x of [-1.05, 0, 1.05]) m.box(x, 0.9, 3.52, 0.05, 2.4, 0.03, { ao: 1 });
    m.ink(BLACK, { mat: PART.black }).box(0, 0.42, 0.2, 1.7, 0.42, 6.6, { ao: 1, under: true }).box(0, 0.5, -3.76, 2.2, 0.26, 0.16, { ao: 1 }).box(0, 0.95, -3.77, 1.2, 0.5, 0.05, { ao: 1 });
    lens(m, PART.lamp, WARM, 0.82, 0.98, -3.76, 0.16);
    glow(m, PART.tail, RED, 0.92, 0.6, 3.54, 0.26, 0.2);
    m.ink('#ffae45', { mat: PART.lamp });
    for (const x of [-0.7, 0, 0.7]) m.box(x, 2.8, -2.9, 0.16, 0.08, 0.1, { ao: 1 });
    return { mesh: m, axles: [2.3, -2.7], wheel: 0.46, track: 0.96, livery: 0, pipes: [], tail: [[-0.92, 0.7, 3.56], [0.92, 0.7, 3.56]] };
  }
  const shell = SHELLS[kind];
  skin(m, shell);
  const z = shell.keys[0][0], n = shell.keys[shell.keys.length - 1][0], van = kind === 'van';
  lens(m, PART.lamp, WARM, 0.62, van ? 0.72 : 0.62, n + 0.1, 0.13, 0.08);
  m.ink(BLACK, { mat: PART.black }).box(0, 0.4, n + 0.02, 1.4, 0.1, 0.08, { ao: 1 }).box(0, 0.4, z, 1.5, 0.12, 0.08, { ao: 1 });
  glow(m, PART.tail, RED, van ? 0.84 : 0.62, van ? 0.86 : 0.66, z + 0.02, van ? 0.13 : 0.26, van ? 0.4 : 0.14);
  plate(m, van ? 0.62 : 0.56, z + 0.04);
  if (van) m.ink('#ffffff', { mat: PART.glass }).box(0, 1.28, z + 0.01, 1.4, 0.56, 0.04, { ao: 1 }).ink('#8a5a3a', { mat: PART.rubber }).box(0, 2.16, 0.5, 1.4, 0.16, 2.4, { ao: 1 }).ink('#e0a02f', { mat: PART.rubber }).bar([-0.4, 2.42, 1.6], [-0.4, 2.42, -0.6], 0.1, 6).bar([0.1, 2.42, 1.6], [0.1, 2.42, -0.6], 0.1, 6);
  mirrors(m, 0.88, van ? 1.2 : 0.98, van ? -1.35 : -0.7);
  return raise({ mesh: m, axles: shell.axles, wheel: shell.wheel, track: 0.8, livery: 0, pipes: [], tail: [[-0.7, 0.75, z + 0.05], [0.7, 0.75, z + 0.05]] }, 0.05);
}
/** Up on bigger wheels, so the tyres show under the bumper from behind. */
function raise(body: Body, by: number): Body {
  for (let i = 1; i < body.mesh.pos.length; i += 3) body.mesh.pos[i] += by;
  for (const p of [...body.pipes, ...body.tail]) p[1] += by;
  body.wheel += by * 0.75;
  return body;
}
/** One wheel of radius 1, axle along x, face towards +x. */
export function wheelMesh() {
  const m = new Mesh();
  m.at(0, 0, 0, () => {
    // Lathe stands on y, so lay it down.
    m.ink(RUBBER, { mat: PART.rubber }).lathe([[0.62, 0.36], [0.93, 0.38], [1, 0.28], [1, -0.28], [0.93, -0.38], [0.5, -0.36]], 18, { ao: 1 });
    m.ink('#0e1213', { mat: PART.black }).lathe([[0.64, 0.1], [0, 0.1]], 16, { ao: 1 });
    m.ink('#ffffff', { mat: PART.trim }).lathe([[0.62, 0.37], [0.68, 0.39], [0.72, 0.37]], 18, { ao: 1 }).lathe([[0.62, 0.1], [0.62, 0.37]], 18, { ao: 0.6 });
    for (let i = 0; i < 5; i++) m.at(0, 0, 0, () => m.ink('#ffffff', { mat: PART.trim }).box(0.36, 0.2, 0, 0.58, 0.13, 0.17, { ao: 0.7, taper: 0.9 }), (i / 5) * Math.PI * 2);
    m.ink(CHROME, { mat: PART.chrome }).lathe([[0.16, 0.2], [0.13, 0.38], [0, 0.4]], 8, { ao: 1 });
  }, 0, 1, 0, -Math.PI / 2);
  return m;
}
