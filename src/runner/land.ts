import type { Brush, Ink } from './ink';
import type { Plane } from './road';

/** What a place is painted into: the visible half width, the bleed above and below, and the road. */
export interface View {
  half: number;
  top: number;
  bottom: number;
  t: number;
  pan: number;
  lane: number;
  hour: number; // the forest's time of day
}
/** One cross-section of the road. `a` is the near edge and `b` the far one. */
export interface Slice {
  a: Plane;
  b: Plane;
  n: number;
  side: number;
  bare?: number; // an outer lane (-1 or 1) that has fallen away here
}

// A place supplies its own sky, scenery and road. All share one projection, so the same gate
// is always the same size and distance whatever it is dressed as.
export interface Land {
  far(c: Brush, v: View): void; // everything behind the road
  every: number; // metres between pieces of scenery beside the road
  prop(c: Brush, v: View, at: Plane, side: number, i: number): void;
  slab(c: Brush, s: Slice, v: View): void;
  strips(c: Brush, run: Slice[], v: View): void; // lines along the road, drawn once per run of slices
  trim(c: Brush, s: Slice, edge: number, v: View): void; // the road's edges, above everything on it
  brink?(c: Brush, p: Plane, v: View): void; // the far wall of a gap across the whole road
  streak: string;
  shade: [string, string]; // vignette under the runner
}

export const deck = 1.56; // half the road, in lanes

/** A band along the road, `off` lanes from the middle and `wide` lanes across, `up` units above it. */
export function strip(c: Brush, ink: Ink, run: Slice[], off: number, wide: number, up = 0) {
  const first = run[0]!.b,
    l = off - wide / 2,
    r = off + wide / 2;
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(first.x + l * first.lane, first.y - up * first.k);
  for (const { a } of run) c.lineTo(a.x + l * a.lane, a.y - up * a.k);
  for (let i = run.length - 1; i >= 0; i--) {
    const { a } = run[i]!;
    c.lineTo(a.x + r * a.lane, a.y - up * a.k);
  }
  c.lineTo(first.x + r * first.lane, first.y - up * first.k);
  c.fill();
}

/** One flat slice of road between two offsets in lanes; `u` and `w` crop it front to back. */
export function slab(c: Brush, ink: Ink, { a, b }: Slice, l: number, r: number, u = 0, w = 1) {
  const y = a.y + (b.y - a.y) * u,
    z = a.y + (b.y - a.y) * w;
  const x = a.x + (b.x - a.x) * u,
    p = a.x + (b.x - a.x) * w;
  const m = a.lane + (b.lane - a.lane) * u,
    q = a.lane + (b.lane - a.lane) * w;
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(x + l * m, y);
  c.lineTo(p + l * q, z);
  c.lineTo(p + r * q, z);
  c.lineTo(x + r * m, y);
  c.fill();
}

// Haze by distance in sixteen steps. Each mix is worked out once and kept.
const mixes = new Map<string, string[]>();
export function haze(near: string, back: string, u: number): string {
  let steps = mixes.get(near + back);
  if (!steps) {
    const [p, q] = [near, back].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    steps = Array.from({ length: 17 }, (_, i) =>
      '#' + p!.map((v, j) => Math.round(v + (q![j]! - v) * (i / 16)).toString(16).padStart(2, '0')).join(''));
    mixes.set(near + back, steps);
  }
  return steps[Math.round(Math.min(1, Math.max(0, u)) * 16)]!;
}
