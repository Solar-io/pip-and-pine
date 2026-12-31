// Traffic: outlines drawn station by station from tail to nose and skinned into one shell. The cars you race are in originals.ts.
// Local frame: x right, y up, nose towards -z, wheels on y = 0.
import type { Vehicle } from '../contract';
import { clamp, cross, mix, norm, sub, type V3 } from './math';
import { Mesh } from './mesh';

// What the car shader makes of each part.
export const PART = { paint: 0, trim: 1, glass: 2, rubber: 3, lamp: 4, tail: 5, chrome: 6, black: 7, gloss: 8, art: 9, mirror: 10, pane: 11, satin: 12 } as const;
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
}
export interface Body {
  mesh: Mesh; axles: [number, number]; wheel: number; track: number; livery: number; pipes: V3[]; tail: V3[];
  // Bodies with their own wheels: any number, each pair with its own place, size and pattern.
  wheels?: { x: number; z: number; r: number; steer?: boolean; kind: number }[];
  kinds?: Mesh[];
  rim?: string; // wheel colour when it is not the trim
  art?: () => HTMLCanvasElement; // racing art the body is wrapped in
}

const SHELLS: Record<'sedan' | 'van', Shell> = {
  sedan: {
    keys: [[2.1, 0.76, 0.4, 0.58, 0.78, 0.84, 0.4, 0.86], [1.98, 0.86, 0.32, 0.58, 0.86, 0.95, 0.5, 0.98], [1.5, 0.9, 0.26, 0.57, 0.89, 1, 0.55, 1.03], [1.25, 0.91, 0.24, 0.57, 0.89, 1, 0.6, 1.05], [0.7, 0.91, 0.22, 0.57, 0.88, 0.97, 0.62, 1.42], [0, 0.91, 0.22, 0.57, 0.87, 0.95, 0.64, 1.47], [-0.3, 0.91, 0.22, 0.57, 0.87, 0.94, 0.63, 1.44], [-0.95, 0.91, 0.22, 0.56, 0.86, 0.92, 0.66, 0.98], [-1.7, 0.89, 0.25, 0.55, 0.8, 0.85, 0.5, 0.9], [-2, 0.82, 0.32, 0.52, 0.7, 0.74, 0.45, 0.77], [-2.1, 0.72, 0.4, 0.5, 0.62, 0.65, 0.4, 0.67]],
    cowl: -0.93, front: -0.3, rear: 0.72, deck: 1.27, pillars: [0.2], axles: [1.26, -1.3], wheel: 0.33, flare: 0.02,
  },
  van: {
    keys: [[2.34, 0.9, 0.42, 0.7, 1.05, 1.15, 0.78, 1.98], [2.28, 0.97, 0.34, 0.7, 1.1, 1.2, 0.84, 2.06], [1.5, 0.98, 0.28, 0.7, 1.1, 1.2, 0.86, 2.1], [0, 0.98, 0.26, 0.7, 1.1, 1.2, 0.86, 2.12], [-0.9, 0.98, 0.26, 0.69, 1.08, 1.18, 0.84, 2.06], [-1.65, 0.97, 0.26, 0.68, 1, 1.08, 0.8, 1.16], [-2.05, 0.94, 0.3, 0.64, 0.88, 0.95, 0.6, 1], [-2.24, 0.84, 0.4, 0.58, 0.74, 0.79, 0.5, 0.82]],
    cowl: -1.63, front: -0.92, rear: 2.29, deck: 2.34, pillars: [-0.1, 0.3, 0.7, 1.1, 1.5, 1.9], axles: [1.42, -1.42], wheel: 0.35, flare: 0.02,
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

const plate = (m: Mesh, y: number, z: number) => m.ink('#fff3da', { mat: PART.rubber }).box(0, y, z, 0.44, 0.13, 0.03, { ao: 1 }).ink('#24403c', { mat: PART.rubber }).box(0, y + 0.035, z + 0.012, 0.32, 0.06, 0.02, { ao: 1 });
const mirrors = (m: Mesh, x: number, y: number, z: number) => {
  for (const s of [-1, 1]) m.ink('#ffffff', { mat: PART.paint }).box(s * (x + 0.1), y, z, 0.2, 0.12, 0.13, { ao: 1, under: true }).ink('#9fc4cc', { mat: PART.chrome }).box(s * (x + 0.1), y + 0.02, z + 0.07, 0.16, 0.08, 0.01, { ao: 1 });
};
const glow = (m: Mesh, part: number, color: string, x: number, y: number, z: number, w: number, h: number, d = 0.05) => {
  for (const s of [-1, 1]) m.ink(color, { mat: part }).box(s * x, y, z, w, h, d, { ao: 1, under: true });
};
const lens = (m: Mesh, part: number, color: string, x: number, y: number, z: number, r: number, deep = 0.06) => {
  for (const s of [-1, 1]) m.ink(CHROME, { mat: PART.chrome }).ball(s * x, y, z, r * 1.22, r * 1.22, deep * 0.8, { ao: 1 }).ink(color, { mat: part }).ball(s * x, y, z + (part === PART.lamp ? -0.03 : 0.03), r, r, deep, { ao: 1 });
};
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
