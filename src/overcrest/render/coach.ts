// The coachbuilder's tools: fair curves, rounded shells with real wheel arches, and glass, lamps,
// shut lines and lettering laid on whatever surface is underneath.
// Local frame as in bodies.ts: x right, y up, nose towards -z, wheels on y = 0.
import { PART } from './bodies';
import { clamp, cross, dot, mix, norm, sub, type V3 } from './math';
import { ears, type Mesh } from './mesh';

export type P2 = [number, number];
export type Line = (z: number) => number;
export interface Spot { p: V3; n: V3 }
export type Map2 = (a: number, b: number) => Spot;
/** What a surface is made of. `uv` finds its place on the sheet of racing art. */
export interface Coat { color: string; part: number; uv?: (p: V3, n: V3) => P2 }

const coat = (color: string, part: number): Coat => ({ color, part });
export const PAINT = coat('#ffffff', PART.gloss), TRIM = coat('#ffffff', PART.trim), GLASS = coat('#ffffff', PART.pane);
export const BLACK = coat('#1b2224', PART.black), DARK = coat('#0a0e0f', PART.black), CARBON = coat('#2a3134', PART.black);
export const SHADE = coat('#0b0f10', PART.rubber);
export const CHROME = coat('#dfe3e2', PART.mirror), STEEL = coat('#9aa2a3', PART.mirror), RUBBER = coat('#2f3537', PART.rubber);
export const LAMP = coat('#fff0c8', PART.lamp), TAIL = coat('#ff3a24', PART.tail), AMBER = coat('#ffae45', PART.tail);
export const SATIN = coat('#ffffff', PART.satin), GOLD = coat('#ffba62', PART.mirror);
export const matt = (color: string) => coat(color, PART.rubber);
const pen = (m: Mesh, c: Coat) => m.ink(c.color, { mat: c.part });

/** A fair curve through its marks, never bulging past them. */
export function line(...marks: P2[]): Line {
  const k = [...marks].sort((a, b) => a[0] - b[0]), n = k.length;
  if (n < 2) return () => k[0][1];
  const grade = k.slice(1).map((p, i) => (p[1] - k[i][1]) / (p[0] - k[i][0]));
  const slope = k.map((_, i) => (!i ? grade[0] : i === n - 1 ? grade[n - 2] : grade[i - 1] * grade[i] <= 0 ? 0 : (2 * grade[i - 1] * grade[i]) / (grade[i - 1] + grade[i])));
  return (z) => {
    if (z <= k[0][0]) return k[0][1];
    if (z >= k[n - 1][0]) return k[n - 1][1];
    let i = 0;
    while (z > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], t = (z - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return k[i][1] * (2 * t3 - 3 * t2 + 1) + slope[i] * h * (t3 - 2 * t2 + t) + k[i + 1][1] * (3 * t2 - 2 * t3) + slope[i + 1] * h * (t3 - t2);
  };
}
/** Straight from mark to mark, for folded panels. */
export function bent(...marks: P2[]): Line {
  const k = [...marks].sort((a, b) => a[0] - b[0]);
  return (z) => {
    let i = 0;
    while (i < k.length - 2 && z > k[i + 1][0]) i++;
    return mix(k[i][1], k[i + 1][1], clamp((z - k[i][0]) / (k[i + 1][0] - k[i][0])));
  };
}
export const still = (v: number): Line => () => v;

// ---- Loose pieces ----
/** One triangle, wound to agree with the light its corners carry. */
function tri(m: Mesh, a: number, b: number, c: number) {
  const p = (i: number): V3 => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], q = (i: number): V3 => [m.nrm[i * 4], m.nrm[i * 4 + 1], m.nrm[i * 4 + 2]];
  const f = cross(sub(p(b), p(a)), sub(p(c), p(a)));
  if (dot(f, f) < 1e-12) return;
  const n = q(a), k = q(b), l = q(c);
  if (dot(f, [n[0] + k[0] + l[0], n[1] + k[1] + l[1], n[2] + k[2] + l[2]]) < 0) m.idx.push(a, c, b);
  else m.idx.push(a, b, c);
}
/** A sheet of quads that bring their own light. */
export function sheet(m: Mesh, grid: Spot[][], c: Coat) {
  pen(m, c);
  const id = grid.map((row) => row.map((s) => m.v(s.p, s.n, ...(c.uv?.(s.p, s.n) ?? [0, 0] as P2))));
  for (let i = 0; i + 1 < id.length; i++)
    for (let j = 0; j + 1 < id[i].length; j++) {
      tri(m, id[i][j], id[i + 1][j], id[i + 1][j + 1]);
      tri(m, id[i][j], id[i + 1][j + 1], id[i][j + 1]);
    }
}
const flip = (s: Spot, side: number): Spot => ({ p: [s.p[0] * side, s.p[1], s.p[2]], n: [s.n[0] * side, s.n[1], s.n[2]] });
export const mirrored = (map: Map2, side: number): Map2 => (a, b) => flip(map(a, b), side);
export const BOTH = [1, -1] as const;

/** Lay a panel on a surface: `low` and `high` are its two long edges in the surface's own measures. */
export function lay(m: Mesh, map: Map2, low: P2[], high: P2[], c: Coat, o: { rows?: number; lift?: number; sides?: readonly number[]; fine?: number } = {}) {
  const { rows = 2, lift = 0.006, sides = [1], fine = 1 } = o;
  const more = (run: P2[]) => run.flatMap((p, i): P2[] => (i + 1 < run.length ? Array.from({ length: fine }, (_, k): P2 => [mix(p[0], run[i + 1][0], k / fine), mix(p[1], run[i + 1][1], k / fine)]) : [p]));
  const a = more(low), b = more(high);
  for (const side of sides) {
    const at = mirrored(map, side);
    sheet(m, a.map((p, i) => Array.from({ length: rows + 1 }, (_, j) => {
      const s = at(mix(p[0], b[i][0], j / rows), mix(p[1], b[i][1], j / rows));
      return { p: s.p.map((v, e) => v + s.n[e] * lift) as V3, n: s.n };
    })), c);
  }
}
/** A line drawn on a surface: shut lines, mouldings. `rise` rounds it into a bead. */
export function trace(m: Mesh, map: Map2, pts: P2[], width: number, c: Coat, o: { rise?: number; lift?: number; sides?: readonly number[]; fine?: number; closed?: boolean } = {}) {
  const { rise = 0, lift = 0.005, sides = [1], fine = 1, closed = false } = o;
  const loop = closed ? [...pts, pts[0]] : pts;
  const all = loop.flatMap((p, i): P2[] => (i + 1 < loop.length ? Array.from({ length: fine }, (_, k): P2 => [mix(p[0], loop[i + 1][0], k / fine), mix(p[1], loop[i + 1][1], k / fine)]) : [p]));
  for (const side of sides) {
    const at = mirrored(map, side), spots = all.map((p) => at(p[0], p[1])), n = spots.length;
    sheet(m, spots.map((s, i) => {
      const next = spots[i + 1 < n ? i + 1 : closed ? 1 : i], last = spots[i ? i - 1 : closed ? n - 2 : 0];
      const over = norm(cross(norm(sub(next.p, last.p)), s.n));
      const put = (k: number, up: number, lean: number): Spot => ({ p: s.p.map((v, e) => v + over[e] * k * width * 0.5 + s.n[e] * up) as V3, n: norm(s.n.map((v, e) => v + over[e] * lean) as V3) });
      return rise ? [put(-1, 0, -1.2), put(-0.5, rise * 0.8, -0.6), put(0.5, rise * 0.8, 0.6), put(1, 0, 1.2)] : [put(-1, lift, 0), put(1, lift, 0)];
    }), c);
  }
}
/** A round pipe along a path. */
export function tube(m: Mesh, path: V3[], r: number | ((t: number) => number), c: Coat, n = 8, cap = true) {
  const at = path.map((_, i) => norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])));
  let up: V3 = Math.abs(at[0][1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  const size = typeof r === 'number' ? () => r : r;
  sheet(m, path.map((p, i) => {
    const s = norm(cross(at[i], up));
    up = cross(s, at[i]);
    return Array.from({ length: n + 1 }, (_, k) => {
      const t = (k / n) * Math.PI * 2, q = s.map((v, e) => v * Math.cos(t) + up[e] * Math.sin(t)) as V3, w = size(i / (path.length - 1));
      return { p: p.map((v, e) => v + q[e] * w) as V3, n: q };
    });
  }), c);
  if (cap) for (const [i, d] of [[0, -1], [path.length - 1, 1]] as const) disc(m, path[i], at[i].map((v) => v * d) as V3, size(i ? 1 : 0), c, n);
}
export function disc(m: Mesh, p: V3, n: V3, r: number, c: Coat, k = 12, from = 0) {
  const s = norm(cross(n, Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), u = cross(s, n);
  sheet(m, Array.from({ length: k + 1 }, (_, i) => [from, r].map((q) => ({ p: p.map((v, e) => v + (s[e] * Math.cos((i / k) * 6.28318) + u[e] * Math.sin((i / k) * 6.28318)) * q) as V3, n }))), c);
}
/** Turned about an axis. The profile runs [radius, out along the axis] with the surface on its left. */
export function spin(m: Mesh, p: V3, axis: V3, profile: P2[], c: Coat, n = 12) {
  const a = norm(axis), s = norm(cross(a, Math.abs(a[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), u = cross(s, a);
  const edge = profile.slice(1).map((q, i): P2 => {
    const dr = q[0] - profile[i][0], dh = q[1] - profile[i][1], l = Math.hypot(dr, dh) || 1;
    return [-dh / l, dr / l];
  });
  // Corners written twice stay sharp; the rest are rounded.
  const runs: number[][] = [[0]];
  for (let i = 1; i < profile.length; i++) {
    if (profile[i][0] === profile[i - 1][0] && profile[i][1] === profile[i - 1][1]) runs.push([i]);
    else runs[runs.length - 1].push(i);
  }
  for (const run of runs) {
    if (run.length < 2) continue;
    sheet(m, run.map((i, k) => {
      const e = k ? edge[i - 1] : edge[i], f = k + 1 < run.length ? edge[i] : edge[i - 1], q = norm([e[0] + f[0], e[1] + f[1], 0]);
      return Array.from({ length: n + 1 }, (_, j) => {
        const t = (j / n) * Math.PI * 2, d = s.map((v, x) => v * Math.cos(t) + u[x] * Math.sin(t)) as V3;
        return { p: p.map((v, x) => v + d[x] * profile[i][0] + a[x] * profile[i][1]) as V3, n: d.map((v, x) => v * q[0] + a[x] * q[1]) as V3 };
      });
    }), c);
  }
}
/** A wing across the car: rounded nose to -z, tail up by `tilt`. */
export function foil(m: Mesh, o: { half: number; y: number; z: number; chord: number; tilt: number; thick?: number; sag?: number; from?: number; sweep?: number; lift?: number; steps?: number }, c: Coat) {
  const { half, y, z, chord, tilt, thick = 0.09, sag = 0.06, from = -half, sweep = 0, lift = 0, steps = 2 } = o;
  const top: P2[] = [], s = [0, 0.04, 0.16, 0.38, 0.66, 1];
  const mean = (t: number) => -sag * 4 * t * (1 - t), fat = (t: number) => thick * (1.6 * Math.sqrt(t) - 1.2 * t - 0.4 * t * t) * 0.9;
  for (const t of s) top.push([t, mean(t) + fat(t)]);
  const loop: P2[] = [...top, ...[...s].reverse().slice(0, -1).map((t): P2 => [t, mean(t) - fat(t) - 0.004])];
  const turn = ([a, b]: P2): P2 => [(a - 0.5) * chord * Math.cos(tilt) - b * chord * Math.sin(tilt), (a - 0.5) * chord * Math.sin(tilt) + b * chord * Math.cos(tilt)];
  const pts = loop.map(turn), n = pts.length;
  const ring = (x: number): Spot[] => pts.map((q, i) => {
    const a = pts[(i + 1) % n], b = pts[(i + n - 1) % n], k = Math.abs(x) / Math.max(Math.abs(half), Math.abs(from));
    return { p: [x, y + q[1] + lift * k * k, z + q[0] + sweep * k], n: norm([0, a[0] - b[0], b[1] - a[1]]) };
  });
  const rows = Array.from({ length: steps + 1 }, (_, i) => ring(mix(from, half, i / steps)));
  for (const r of rows) r.push(r[0]);
  sheet(m, rows, c);
}
/** A flat plate standing along the car, drawn as [z, y]. */
export function plate(m: Mesh, outline: P2[], x: number, thick: number, c: Coat, edge: Coat = c) {
  const area = outline.reduce((s, p, i) => s + p[0] * outline[(i + 1) % outline.length][1] - outline[(i + 1) % outline.length][0] * p[1], 0), run = area < 0 ? [...outline].reverse() : outline;
  pen(m, c);
  for (const s of BOTH) {
    const id = run.map(([z, y]) => {
      const p: V3 = [x + (s * thick) / 2, y, z];
      return m.v(p, [s, 0, 0], ...(c.uv?.(p, [s, 0, 0]) ?? [0, 0] as P2));
    });
    for (const [a, b, d] of ears(run)) tri(m, id[a], id[b], id[d]);
  }
  run.forEach((p, i) => {
    const q = run[(i + 1) % run.length], n = norm([0, -(q[0] - p[0]), q[1] - p[1]]);
    sheet(m, [p, q].map(([z, y]) => [-1, 1].map((s): Spot => ({ p: [x + (s * thick) / 2, y, z], n }))), edge);
  });
}
/** A box with its long edges eased, so light runs along them. */
export function block(m: Mesh, x: number, y: number, z: number, w: number, h: number, d: number, c: Coat, ease = 0.02, taper = 1) {
  const a = w / 2, b = d / 2, e = Math.min(ease, w / 3, h / 3, d / 3);
  const face = (n: V3, q: V3[]) => sheet(m, [[{ p: q[0], n }, { p: q[1], n }], [{ p: q[3], n }, { p: q[2], n }]], c);
  const P = (sx: number, sy: number, sz: number, ix: number, iy: number, iz: number): V3 => {
    const k = sy > 0 ? taper : 1;
    return [x + sx * (a - ix * e) * k, y + (sy > 0 ? h - iy * e : iy * e), z + sz * (b - iz * e) * (sy > 0 ? (1 + taper) / 2 : 1)];
  };
  for (const s of BOTH) {
    face([s, 0, 0], [P(s, -1, -1, 0, 1, 1), P(s, -1, 1, 0, 1, 1), P(s, 1, 1, 0, 1, 1), P(s, 1, -1, 0, 1, 1)]);
    face([0, 0, s], [P(-1, -1, s, 1, 1, 0), P(1, -1, s, 1, 1, 0), P(1, 1, s, 1, 1, 0), P(-1, 1, s, 1, 1, 0)]);
    face([0, s, 0], [P(-1, s, -1, 1, 0, 1), P(1, s, -1, 1, 0, 1), P(1, s, 1, 1, 0, 1), P(-1, s, 1, 1, 0, 1)]);
    for (const t of BOTH) {
      face(norm([s, t, 0]), [P(s, t, -1, 0, 1, 1), P(s, t, 1, 0, 1, 1), P(s, t, 1, 1, 0, 1), P(s, t, -1, 1, 0, 1)]);
      face(norm([s, 0, t]), [P(s, -1, t, 0, 1, 1), P(s, 1, t, 0, 1, 1), P(s, 1, t, 1, 1, 0), P(s, -1, t, 1, 1, 0)]);
      face(norm([0, t, s]), [P(-1, t, s, 1, 1, 0), P(1, t, s, 1, 1, 0), P(1, t, s, 1, 0, 1), P(-1, t, s, 1, 0, 1)]);
    }
  }
}

// ---- Shells ----
export interface Arch { z: number; y: number; r: number; flare?: number }
export interface Lines {
  tail: number; nose: number;
  w: Line; // half width at the waist
  sill: Line; waist: Line; hip: Line; deck: Line; // heights: foot, widest, shoulder, middle of the top
  tuck?: Line; lean?: Line; // how far the side draws in at the foot and at the shoulder
  edge?: Line; // roundness of the shoulder
  brow?: Line; // crown of the wings above the middle
  bend?: number;
  arches?: Arch[];
  soft?: P2; // roundness of the tail and nose
  warp?: (x: number, y: number, z: number) => number; // where a point ends up along the car: raked and bowed ends
  step?: number; side?: number; round?: number; across?: number;
  marks?: number[];
  crest?: Line; // 0 to 1: how far the wings stand up as ridges of their own, with a valley between
  deep?: number; // how far a wheel well reaches in
  flat?: boolean; // folded from flat sheets: every panel catches the light on its own
  arc?: number; // straight runs in a wheel arch
}
export type Zone = 'side' | 'round' | 'top' | 'nose' | 'tail';
export type Pick = (zone: Zone, z: number, y: number, side: number, x: number) => Coat | null;

/** Ends that bow in plan and lean in side view: [where it starts, how far the corners fall back, lean by height]. */
export const ends = (half: number, nose?: [from: number, to: number, bow: number, rake?: Line], tail?: [from: number, to: number, bow: number, rake?: Line]) => (x: number, y: number, z: number) => {
  let q = z;
  if (nose && z < nose[0]) q += clamp((nose[0] - z) / (nose[0] - nose[1])) ** 1.6 * (nose[2] * (x / half) ** 2 + (nose[3]?.(y) ?? 0));
  if (tail && z > tail[0]) q -= clamp((z - tail[0]) / (tail[1] - tail[0])) ** 1.6 * (tail[2] * (x / half) ** 2 - (tail[3]?.(y) ?? 0));
  return q;
};

const ARC = 16;

export class Hull {
  private arc: number;
  constructor(readonly l: Lines) {
    this.arc = l.arc ?? ARC;
  }
  private cut(at: number) {
    const { l } = this, z = clamp(at, l.nose, l.tail);
    const inset = (d: number, r: number) => (r > 0 && d < r ? r - Math.sqrt(r * r - (r - d) ** 2) : 0);
    const q = inset(l.tail - z, l.soft?.[0] ?? 0) + inset(z - l.nose, l.soft?.[1] ?? 0);
    const sill = l.sill(z) + q, hip = l.hip(z) - q, waist = clamp(l.waist(z), sill + 0.01, Math.max(sill + 0.011, hip - 0.01));
    return { z, w: l.w(z) - q, sill, hip, waist, deck: l.deck(z) - q, tuck: l.tuck?.(z) ?? 0, lean: l.lean?.(z) ?? 0, edge: Math.min(l.edge?.(z) ?? 0.05, (hip - sill) * 0.6), brow: l.brow?.(z) ?? 0 };
  }
  private sideX(c: ReturnType<Hull['cut']>, y: number) {
    const { l } = this;
    let x = y < c.waist ? c.w - c.tuck * ((c.waist - y) / (c.waist - c.sill)) ** (l.flat ? 1 : 2) : c.w - c.lean * ((y - c.waist) / (c.hip - c.waist)) ** (l.bend ?? (l.flat ? 1 : 1.7));
    for (const a of l.arches ?? []) {
      const d = Math.abs(c.z - a.z) / (a.r * 1.75), h = clamp((y - a.y - a.r * 0.6) / Math.max(0.05, c.hip - a.y - a.r * 0.6));
      if (d < 1) x += (a.flare ?? 0) * (1 - d * d) ** 2 * (1 - h * h * 0.85);
    }
    return x;
  }
  /** Height of the top, `t` from the shoulder (0) to the middle (1). */
  private rise(c: ReturnType<Hull['cut']>, t: number) {
    const { l } = this, k = 1 - t, s = clamp((t - 0.3) / 0.36), crest = l.crest?.(c.z) ?? 0;
    return c.hip + (c.deck - c.hip) * mix(1 - (l.flat ? k : k * k), s * s * (3 - 2 * s), crest) + c.brow * 6.75 * t * k * k;
  }
  private raw(z: number, zone: 'side' | 'round' | 'top', s: number): V3 {
    const { l } = this, c = this.cut(z);
    const top = (t: number): V3 => {
      return [this.sideX(c, c.hip) * (1 - t), this.rise(c, t), c.z];
    };
    let p: V3;
    if (zone === 'side') p = [this.sideX(c, Math.min(s, c.hip)), s, c.z];
    else {
      const x = this.sideX(c, c.hip), e = Math.min(0.9, c.edge / Math.max(x, 0.01));
      if (zone === 'top') p = top(e + (1 - e) * s);
      else {
        const a: V3 = [this.sideX(c, c.hip - c.edge), c.hip - c.edge, c.z], b: V3 = [x, c.hip, c.z], d = top(e), k = 1 - s;
        p = a.map((v, i) => v * k * k + b[i] * 2 * k * s + d[i] * s * s) as V3;
      }
    }
    if (l.warp) p[2] = l.warp(p[0], p[1], p[2]);
    return p;
  }
  private spot(z: number, zone: 'side' | 'round' | 'top', s: number): Spot {
    const dz = 0.012, ds = zone === 'side' ? 0.012 : 0.04, cut = (v: number) => (zone === 'side' ? v : clamp(v));
    const { l } = this, y = clamp(z, l.nose + 0.004, l.tail - 0.004);
    const n = norm(cross(sub(this.raw(z, zone, cut(s + ds)), this.raw(z, zone, cut(s - ds))), sub(this.raw(y + dz, zone, s), this.raw(y - dz, zone, s))));
    return { p: this.raw(z, zone, s), n: n[0] === 0 && n[1] === 0 && n[2] === 0 ? [zone === 'top' ? 0 : 1, zone === 'top' ? 1 : 0, 0] : n };
  }
  /** On the right-hand side, by height. */
  side: Map2 = (z, y) => this.spot(z, 'side', y);
  /** On the right-hand side, 0 at the foot to 1 where the shoulder starts to turn. */
  flank: Map2 = (z, f) => {
    const c = this.cut(z);
    return this.spot(z, 'side', mix(c.sill, c.hip - c.edge, f));
  };
  /** On top, -1 at the left shoulder to 1 at the right. */
  top: Map2 = (z, u) => flip(this.spot(z, 'top', 1 - Math.abs(u)), u < 0 ? -1 : 1);
  /** On the nose or tail panel, by x and height. */
  end = (dir: 1 | -1): Map2 => (x, y) => {
    const { l } = this, z0 = dir < 0 ? l.nose : l.tail, at = (a: number, b: number): V3 => [a, b, l.warp ? l.warp(a, b, z0) : z0], d = 0.02;
    const n = norm(cross(sub(at(x + d, y), at(x - d, y)), sub(at(x, y + d), at(x, y - d))));
    return { p: at(x, y), n: n[2] * dir < 0 ? (n.map((v) => -v) as V3) : n };
  };
  height(z: number) {
    return this.cut(z).deck;
  }
  /** Half width at a height. */
  reach(z: number, y: number) {
    return this.sideX(this.cut(z), y);
  }
  private stations() {
    const { l } = this, set = [l.tail, l.nose, ...(l.marks ?? [])], step = l.step ?? 0.16, ARC = this.arc;
    const near = (z: number) => (l.arches ?? []).some((a) => Math.abs(z - a.z) < a.r);
    const n = Math.ceil((l.tail - l.nose) / step);
    for (let i = 1; i < n; i++) {
      const z = l.tail - ((l.tail - l.nose) * i) / n;
      if (!near(z)) set.push(z);
    }
    for (const a of l.arches ?? []) {
      for (let i = 0; i <= ARC; i++) set.push(a.z - Math.cos((i / ARC) * Math.PI) * a.r);
      set.push(a.z - a.r - 0.004, a.z + a.r + 0.004);
    }
    for (const [i, r] of (l.soft ?? [0, 0]).entries()) if (r) for (const k of [0.04, 0.16, 0.36, 0.64, 1]) set.push(i ? l.nose + r * k : l.tail - r * k);
    return set.filter((z) => z <= l.tail && z >= l.nose).sort((a, b) => b - a).filter((z, i, all) => !i || all[i - 1] - z > 0.0035);
  }
  /** Where the panel starts: the sill, or the edge of an arch. */
  private low(z: number, sill: number) {
    let y = sill;
    for (const a of this.l.arches ?? []) {
      const d = Math.abs(z - a.z) / a.r;
      if (d <= 1.0001) y = Math.max(y, a.y + Math.sqrt(Math.max(0, 1 - d * d)) * a.r);
    }
    return y;
  }
  /** Height of a row on the side. Folded sides keep a row on the crease, so the fold runs clean. */
  private row(c: ReturnType<Hull['cut']>, low: number, s: number) {
    const top = c.hip - c.edge, foot = Math.min(low, top), fold = clamp(c.waist, foot, top);
    return !this.l.flat ? mix(foot, top, s) : s < 0.5 ? mix(foot, fold, s * 2) : mix(fold, top, s * 2 - 1);
  }
  skin(m: Mesh, pick: Pick = () => PAINT, o: { floor?: boolean; caps?: boolean } = {}) {
    const { l } = this, zs = this.stations(), A = l.side ?? 4, B = l.round ?? 3, C = l.across ?? 4;
    const rows: [zone: 'side' | 'round' | 'top', s: number][] = [];
    for (let i = 0; i <= A; i++) rows.push(['side', i / A]);
    for (let i = 1; i <= B; i++) rows.push(['round', i / B]);
    for (let i = 1; i <= C; i++) rows.push(['top', i / C]);
    const cuts = zs.map((z) => this.cut(z));
    const grid = zs.map((z, i) => rows.map(([zone, s]) => {
      if (zone !== 'side') return this.spot(z, zone, s);
      return this.spot(z, 'side', this.row(cuts[i], this.low(z, cuts[i].sill), s));
    }));
    for (const side of BOTH) {
      const seen = new Map<Coat, Map<number, number>>();
      const corner = (c: Coat, i: number, k: number) => {
        let ids = seen.get(c);
        if (!ids) seen.set(c, (ids = new Map()));
        const key = i * 100 + k;
        let id = ids.get(key);
        if (id === undefined) {
          const s = flip(grid[i][k], side);
          pen(m, c);
          ids.set(key, (id = m.v(s.p, s.n, ...(c.uv?.(s.p, s.n) ?? [0, 0] as P2))));
        }
        return id;
      };
      for (let i = 0; i + 1 < zs.length; i++)
        for (let k = 0; k + 1 < rows.length; k++) {
          const p = grid[i][k].p, q = grid[i + 1][k + 1].p, c = pick(rows[k + 1][0], (p[2] + q[2]) / 2, (p[1] + q[1]) / 2, side, (p[0] + q[0]) / 2);
          if (!c) continue;
          if (l.flat) {
            const four = [grid[i][k], grid[i + 1][k], grid[i + 1][k + 1], grid[i][k + 1]].map((s) => flip(s, side).p);
            let n = norm(cross(sub(four[2], four[0]), sub(four[3], four[1])));
            if (dot(n, flip(grid[i][k], side).n) + dot(n, flip(grid[i + 1][k + 1], side).n) < 0) n = n.map((v) => -v) as V3;
            pen(m, c);
            const [a, b, d, e] = four.map((v) => m.v(v, n, ...(c.uv?.(v, n) ?? [0, 0] as P2)));
            tri(m, a, b, d);
            tri(m, a, d, e);
            continue;
          }
          const [a, b, d, e] = [corner(c, i, k), corner(c, i + 1, k), corner(c, i + 1, k + 1), corner(c, i, k + 1)];
          tri(m, a, b, d);
          tri(m, a, d, e);
        }
      if (o.caps !== false)
        for (const [i, dir, zone] of [[0, 1, 'tail'], [zs.length - 1, -1, 'nose']] as const) {
          // The end panel: from the ring in to the middle, so it meets the shell exactly.
          const z = zs[i], cap = this.end(dir), c = pick(zone, z, cuts[i].hip, side, 0);
          if (!c) continue;
          const ring = rows.map(([part, s]) => (part === 'side' ? [this.sideX(cuts[i], this.row(cuts[i], cuts[i].sill, s)), this.row(cuts[i], cuts[i].sill, s)] : (this.raw(z, part, s).slice(0, 2) as P2)));
          sheet(m, ring.map((p, k) => [0, 0.34, 0.67, 1].map((t) => flip(cap(p[0] * (1 - t), mix(p[1], mix(cuts[i].sill, cuts[i].deck, k / (rows.length - 1)), t)), side))), c);
        }
      this.wells(m, side);
    }
    if (o.floor !== false)
      sheet(m, zs.map((z, i) => {
        const inner = (l.arches ?? []).some((a) => Math.abs(z - a.z) <= a.r + 0.005) ? 0.44 : 0.02;
        const x = Math.max(0.02, this.sideX(cuts[i], cuts[i].sill) - inner), y = cuts[i].sill + 0.012, at = l.warp ? l.warp(x, y, z) : z;
        return [-x, x].map((v): Spot => ({ p: [v, y, at], n: [0, -1, 0] }));
      }), SHADE);
  }
  private wells(m: Mesh, side: number) {
    const ARC = this.arc;
    for (const a of this.l.arches ?? []) {
      const foot = (z: number) => this.cut(z).sill;
      const rim = Array.from({ length: ARC + 3 }, (_, i): P2 => {
        const t = (Math.max(0, Math.min(ARC, i - 1)) / ARC) * Math.PI;
        const z = a.z + Math.cos(t) * a.r, y = foot(z);
        return [z, i === 0 || i === ARC + 2 ? y : Math.max(y, a.y + Math.sin(t) * a.r)];
      });
      const deep = this.reach(a.z, a.y) - (this.l.deep ?? 0.44);
      // Never up through the bodywork where it dips towards the middle.
      const under = (x: number, y: number, z: number) => { const c = this.cut(z); return Math.min(y, this.rise(c, clamp(1 - x / this.sideX(c, c.hip))) - 0.012); };
      sheet(m, rim.map(([z, y]) => {
        const n = norm([0, a.y - y, a.z - z]);
        return [this.side(z, y).p[0] - 0.045, deep].map((x): Spot => ({ p: [x * side, under(x, y, z), z], n }));
      }), SHADE);
      sheet(m, rim.map(([z, y]) => [y, foot(z)].map((v, k): Spot => ({ p: [deep * side, k ? v : under(deep, v, z), k ? mix(z, a.z, 0.2) : z], n: [side, 0, 0] }))), SHADE);
    }
  }
  /** A turned-up edge across the end of the tail. */
  warpLip(m: Mesh, z: number, y: number, half: number, tall = 0.05, deep = 0.16) {
    const at = (x: number, dz: number, dy: number): V3 => [x, this.top(z - dz, Math.min(0.95, Math.abs(x) / Math.max(0.1, this.reach(z, this.l.hip(z))))).p[1] + dy, this.l.warp ? this.l.warp(x, y, z - dz) : z - dz];
    const fall = (x: number) => 1 - (Math.abs(x) / half) ** 4;
    sheet(m, Array.from({ length: 13 }, (_, i) => {
      const x = mix(-half, half, i / 12), k = fall(x);
      return [{ p: at(x, deep, -0.004), n: norm([0, 1, -0.25]) }, { p: at(x, 0.02, tall * k), n: norm([0, 1, -0.25]) }, { p: at(x, 0, tall * k - 0.006), n: norm([0, 0.6, 1]) }, { p: at(x, -0.004, -0.03), n: [0, 0, 1] as V3 }];
    }), PAINT);
  }
  /** A rolled lip round every arch. */
  lips(m: Mesh, c: Coat, wide = 0.045, out = 0.018, only?: number) {
    const ARC = this.arc;
    (this.l.arches ?? []).forEach((a, k) => {
      if (only !== undefined && only !== k) return;
      for (const side of BOTH)
        sheet(m, Array.from({ length: ARC + 1 }, (_, i) => {
          const t = (i / ARC) * Math.PI, dz = Math.cos(t), dy = Math.sin(t);
          const on = (r: number, up: number, n: V3): Spot => {
            const z = a.z + dz * r, y = a.y + dy * r, s = this.side(z, Math.min(y, this.cut(z).hip));
            return flip({ p: [s.p[0] + up, y, s.p[2]], n: norm(n) }, side);
          };
          return [on(a.r, -0.05, [0.1, -dy, -dz]), on(a.r - 0.002, out, [0.7, -dy, -dz]), on(a.r + wide * 0.45, out, [1, dy * 0.3, dz * 0.3]), on(a.r + wide, -0.003, [0.8, dy, dz])];
        }), c);
    });
  }
}
/** A cabin on a body: sides lean in by `lean` at full height and come together where the glass runs out. */
export function cabin(o: Omit<Lines, 'waist' | 'lean' | 'hip' | 'deck'> & { roof: Line; crown?: number; lean: number; tall: number }): Hull {
  const hip: Line = (z) => Math.max(o.sill(z) + 0.02, o.roof(z) - (o.crown ?? 0.03));
  return new Hull({ bend: 1.25, round: 3, across: 4, side: 3, ...o, waist: (z) => o.sill(z), hip, deck: (z) => Math.max(o.sill(z) + 0.021, o.roof(z)), lean: (z) => o.lean * clamp((hip(z) - o.sill(z)) / o.tall) });
}

// ---- Wheels, radius 1, axle along x, face towards +x ----
export type Rim = 'mesh' | 'rotor' | 'lock' | 'five' | 'dish' | 'wire' | 'blade' | 'steel' | 'slick' | 'knobby' | 'skinny';
interface WheelPlan { wide: number; rim: number; n?: number }
const PLANS: Record<Rim, WheelPlan> = {
  mesh: { wide: 0.46, rim: 0.72 }, rotor: { wide: 0.48, rim: 0.76 }, lock: { wide: 0.38, rim: 0.56 },
  five: { wide: 0.38, rim: 0.66 }, dish: { wide: 0.56, rim: 0.62 }, wire: { wide: 0.3, rim: 0.68 }, blade: { wide: 0.48, rim: 0.72 },
  steel: { wide: 0.4, rim: 0.64 }, slick: { wide: 0.48, rim: 0.65 }, knobby: { wide: 0.36, rim: 0.54 }, skinny: { wide: 0.24, rim: 0.66 },
};
/** `wide` is half the tyre's width against its radius; `band` rings the sidewall. */
export function wheel(m: Mesh, kind: Rim, o: { wide?: number; band?: string; face?: Coat } = {}) {
  const face = o.face ?? TRIM, plan = PLANS[kind], h = o.wide ?? plan.wide, R = plan.rim, n = 22, x: V3 = [1, 0, 0], O: V3 = [0, 0, 0];
  const knobs = kind === 'knobby' || kind === 'lock', top = knobs ? 0.955 : 1;
  spin(m, O, x, [[R, h * 0.9], [0.9, h * 1.02], [top - 0.022, h * 0.86], [top, h * 0.6], [top, -h * 0.6], [top - 0.022, -h * 0.86], [0.9, -h], [R, -h * 0.9]], RUBBER, 28);
  if (o.band) spin(m, O, x, [[R + 0.1, h * 1.013], [R + 0.17, h * 1.03]], matt(o.band), n);
  if (knobs)
    for (let i = 0; i < 20; i++)
      for (const s of BOTH) {
        const t = ((i + (s > 0 ? 0 : 0.5)) / 20) * Math.PI * 2;
        m.at(0, 0, 0, () => m.ink('#262b2c', { mat: PART.rubber }).box(s * h * 0.52, 0.9, 0, h * 0.86, 0.1, 0.2, { ao: 1, taper: 0.88 }), 0, 1, t);
      }
  const deep = kind === 'dish' ? h * 0.05 : kind === 'steel' ? h * 0.3 : h * 0.25;
  // Barrel, lip and the dark behind the spokes.
  spin(m, O, x, [[0, -h * 0.2], [R - 0.05, -h * 0.2], [R - 0.05, -h * 0.2], [R - 0.05, h * 0.5]], DARK, n);
  const lip = kind === 'five' || kind === 'dish' || kind === 'wire' || kind === 'skinny' ? CHROME : kind === 'slick' || kind === 'rotor' || kind === 'lock' ? CARBON : face;
  spin(m, O, x, [[R - 0.05, h * 0.5], [R - 0.05, h * 0.9], [R - 0.05, h * 0.9], [R + 0.03, h * 0.93]], lip, n);
  const spoke = (count: number, r0: number, r1: number, w0: number, w1: number, h0: number, h1: number, c: Coat, twist = 0) => {
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2, at = (r: number, w: number, up: number, turn: number): V3 => {
        const a = t + turn, y = Math.cos(a) * r - Math.sin(a) * w, z = Math.sin(a) * r + Math.cos(a) * w;
        return [up, y, z];
      };
      const run = [0, 0.5, 1].map((k) => ({ r: mix(r0, r1, k), w: mix(w0, w1, k), up: mix(h0, h1, k * k), turn: twist * k }));
      sheet(m, run.map((q) => [-1, 1].map((s): Spot => ({ p: at(q.r, s * q.w * 0.8, q.up, q.turn), n: [1, 0, 0] }))), c);
      for (const s of BOTH) sheet(m, run.map((q) => [0, 1].map((k): Spot => ({ p: at(q.r, s * q.w * (k ? 1 : 0.8), q.up - k * h * 0.4, q.turn), n: norm([0.6, -Math.sin(t) * s, Math.cos(t) * s]) }))), c);
    }
  };
  const hub = (r: number, up: number, c: Coat) => spin(m, O, x, [[0, up + 0.03], [r * 0.6, up + 0.02], [r, up - 0.04], [r, up - 0.16]], c, 9);
  const brake = () => spin(m, O, x, [[0.16, -h * 0.05], [R * 0.72, -h * 0.05]], STEEL, 16);
  if (kind === 'mesh') {
    // Ten slim spokes, each splitting in two near the rim.
    brake();
    for (const s of BOTH) spoke(10, 0.12, R - 0.03, 0.034, 0.03, h * 0.5, h * 0.8, face, s * 0.17);
    hub(0.15, h * 0.62, face);
    disc(m, [h * 0.62 + 0.035, 0, 0], x, 0.07, DARK, 8);
  } else if (kind === 'rotor') {
    // Coloured blades set in the outer ring, black spokes between them.
    for (let i = 0; i < 5; i++) {
      const at = (t: number, r: number, up: number): Spot => ({ p: [up, Math.cos(t) * r, Math.sin(t) * r], n: [1, 0, 0] }), t0 = (i / 5) * Math.PI * 2 + 0.16, t1 = t0 + 0.94;
      sheet(m, Array.from({ length: 6 }, (_, k) => [at(mix(t0 + 0.1, t1 - 0.26, k / 5), R * 0.58, h * 0.72), at(mix(t0, t1, k / 5), R - 0.05, h * 0.86)]), face);
    }
    spoke(5, 0.08, R - 0.04, 0.1, 0.06, h * 0.66, h * 0.9, CARBON);
    spin(m, O, x, [[R * 0.5, h * 0.7], [R * 0.56, h * 0.72]], CARBON, 20);
    hub(0.17, h * 0.74, BLACK);
    disc(m, [h * 0.74 + 0.035, 0, 0], x, 0.06, face, 6);
  } else if (kind === 'lock') {
    spin(m, O, x, [[0, h * 0.66], [0.13, h * 0.64], [0.17, h * 0.5], [0.34, h * 0.44], [0.4, h * 0.7], [R + 0.05, h * 0.84], [R + 0.06, h * 0.84]], CARBON, 22);
    for (let i = 0; i < 16; i++) disc(m, [h * 0.86, Math.cos((i / 16) * 6.283) * (R - 0.03), Math.sin((i / 16) * 6.283) * (R - 0.03)], x, 0.03, matt('#a9b0b0'), 6);
    for (let i = 0; i < 8; i++) disc(m, [h * 0.67, Math.cos((i / 8) * 6.283) * 0.235, Math.sin((i / 8) * 6.283) * 0.235], x, 0.045, DARK, 8);
  } else if (kind === 'five') {
    brake();
    spoke(5, 0.12, R - 0.03, 0.12, 0.085, deep + 0.05, h * 0.74, face);
    hub(0.17, deep + 0.08, CHROME);
  } else if (kind === 'dish' || kind === 'skinny') {
    spoke(5, 0.1, R - 0.04, 0.115, 0.14, deep + 0.06, deep, kind === 'dish' ? TRIM : CHROME);
    hub(0.2, deep + 0.1, CHROME);
  } else if (kind === 'blade') {
    spoke(5, 0.1, R - 0.03, 0.12, 0.27, h * 0.62, h * 0.86, TRIM, 0.18);
    hub(0.16, h * 0.7, BLACK);
  } else if (kind === 'wire') {
    for (const s of BOTH) spoke(14, 0.1, R - 0.03, 0.016, 0.016, s > 0 ? h * 1.0 : h * 0.6, h * 0.62, CHROME, s * 0.36);
    hub(0.13, h * 1.02, CHROME);
    for (let i = 0; i < 3; i++) m.at(0, 0, 0, () => block(m, h * 1.04, 0.02, 0, 0.05, 0.2, 0.07, CHROME, 0.015), 0, 1, (i / 3) * Math.PI * 2);
  } else if (kind === 'steel') {
    spin(m, O, x, [[0, h * 0.5], [0.16, h * 0.5], [0.2, h * 0.36], [0.44, h * 0.3], [0.56, h * 0.42], [R - 0.05, h * 0.5]], TRIM, 20);
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2;
      disc(m, [h * 0.35, Math.cos(t) * 0.41, Math.sin(t) * 0.41], [1, 0, 0], 0.072, DARK, 8);
    }
    for (let i = 0; i < 5; i++) {
      const t = ((i + 0.5) / 5) * Math.PI * 2;
      disc(m, [h * 0.54, Math.cos(t) * 0.12, Math.sin(t) * 0.12], [1, 0, 0], 0.032, CHROME, 6);
    }
  } else if (kind === 'slick') {
    spin(m, O, x, [[0, h * 0.62], [0.14, h * 0.6], [0.3, h * 0.5], [R - 0.06, h * 0.74]], CARBON, 24);
    spoke(9, 0.2, R - 0.07, 0.022, 0.05, h * 0.6, h * 0.76, TRIM, 0.2);
    hub(0.12, h * 0.7, coat('#ff5a3c', PART.rubber));
  } else {
    spoke(6, 0.1, R - 0.05, 0.1, 0.13, h * 0.35, h * 0.72, TRIM);
    hub(0.19, h * 0.5, BLACK);
    for (let i = 0; i < 12; i++) disc(m, [h * 0.95, Math.cos((i / 12) * 6.283) * (R - 0.02), Math.sin((i / 12) * 6.283) * (R - 0.02)], [1, 0, 0], 0.022, CHROME, 5);
  }
}
