// The lie of the land: where the road runs beyond its ends, what is nearest, how high the ground stands.
import type { Shortcut, Track } from '../contract';
import { at, LANE, road, RUNOFF, shortcutX, type Point } from '../geometry';
import { clamp, fbm, mix, smooth, type V3 } from './math';

export const STEP = 4;
export const BEFORE = 200, AFTER = 720; // road drawn behind the start line and past the finish
export type Side = -1 | 1;
export interface Span { from: number; to: number }
/** Absolute height of open ground `e` metres outside the road edge, whose road surface is at `y`. */
export type Shape = (e: number, side: Side, s: number, y: number, x: number, z: number) => number;
export interface Row extends Point { s: number }

export class Land {
  rows: Row[] = [];
  bridges: Span[] = [];
  tunnels: Span[] = [];
  end: number;
  private coarse: Row[];
  constructor(readonly track: Track, private shape: Shape, private under: (s: number) => number, readonly hill = 13) {
    this.end = track.length + RUNOFF + AFTER;
    for (let s = -BEFORE; s <= this.end; s += STEP) this.rows.push({ ...this.spot(s), s });
    this.coarse = this.rows.filter((_, i) => i % 8 === 0);
    let s = 0;
    for (const part of track.sections) {
      const list = part.kind === 'bridge' ? this.bridges : part.kind === 'tunnel' ? this.tunnels : undefined;
      const last = list?.[list.length - 1];
      if (last && last.to === s) last.to = s + part.length;
      else list?.push({ from: s, to: s + part.length });
      s += part.length;
    }
  }
  /** Like `at`, but the road goes on, straight and level, past both ends. */
  spot(s: number): Point {
    if (s >= 0 && s <= this.track.length + RUNOFF - STEP) return at(this.track, s);
    const points = road(this.track);
    const p = s < 0 ? points[0] : points[points.length - 1];
    const over = s < 0 ? s : s - (points.length - 1) * STEP;
    return { ...p, x: p.x + Math.sin(p.heading) * over, z: p.z - Math.cos(p.heading) * over, curve: 0, grade: 0, kind: 'open' };
  }
  place(s: number, x: number, up = 0): V3 {
    const p = this.spot(s);
    return [p.x + Math.cos(p.heading) * x, p.y + up, p.z + Math.sin(p.heading) * x];
  }
  in(list: Span[], s: number, slack = 0) {
    return list.some((b) => s > b.from - slack && s < b.to + slack);
  }
  cut(s: number, side: Side, slack = 0): Shortcut | undefined {
    return this.track.shortcuts.find((c) => c.side === side && s > c.from - slack && s < c.to + slack);
  }
  /** How far outside the road edge everything must stand to clear a side road. */
  clear(s: number, side: Side) {
    const c = this.cut(s, side, 8);
    if (!c) return 0;
    return Math.max(0, shortcutX(this.track, c, clamp(s, c.from, c.to)) * side - this.spot(s).width / 2 + LANE / 2 + 0.6);
  }
  near(x: number, z: number) {
    let best = 1e18, row = 0;
    for (let i = 0; i < this.coarse.length; i++) {
      const p = this.coarse[i], d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best) (best = d), (row = i * 8);
    }
    best = 1e18;
    let s = 0, side: Side = 1;
    for (let i = Math.max(0, row - 8); i < Math.min(this.rows.length - 1, row + 9); i++) {
      const a = this.rows[i], b = this.rows[i + 1];
      const ux = b.x - a.x, uz = b.z - a.z;
      const t = clamp(((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz));
      const dx = x - a.x - ux * t, dz = z - a.z - uz * t, d = dx * dx + dz * dz;
      if (d < best) {
        best = d;
        s = a.s + t * STEP;
        side = ux * dz - uz * dx >= 0 ? 1 : -1;
      }
    }
    return { s, d: Math.sqrt(best), side };
  }
  /** Height beside the road at `s`, `e` metres outside its edge. */
  private kicks = new Map<number, { x: number; w: number }>();
  /** A tilted ramp is straight and the barrier is not: how wide it may be before the two meet. */
  kick(r: Track['ramps'][number]) {
    let k = this.kicks.get(r.s);
    if (!k) {
      const p = this.spot(r.s), c = Math.cos(p.heading), n = Math.sin(p.heading), inner = r.x * r.side - r.width / 2 - 0.4;
      let outer = inner + r.width + 1.2;
      for (let d = 0; d <= 13; d++) {
        const q = this.place(r.s - d, r.side * (this.spot(r.s - d).width / 2 - 0.45));
        outer = Math.min(outer, ((q[0] - p.x) * c + (q[2] - p.z) * n) * r.side);
      }
      this.kicks.set(r.s, (k = { x: ((inner + outer) / 2) * r.side, w: outer - inner }));
    }
    return k;
  }
  beside(e: number, side: Side, s: number, x: number, z: number, inside = this.in(this.tunnels, s)) {
    const p = this.spot(s);
    const room = this.clear(s, side);
    let h = this.shape(Math.max(0, e - room), side, s, p.y, x, z);
    for (const b of this.bridges) {
      const k = smooth(b.from - 2, b.from + 26, s) * (1 - smooth(b.to - 26, b.to + 2, s));
      if (k > 0) h = mix(h, Math.min(h, this.under(s)), k);
    }
    const crown = p.y + this.hill + fbm(x * 0.03, z * 0.03) * 7 + Math.min(e, 90) * 0.12;
    if (inside) return Math.max(crown, h);
    for (const t of this.tunnels) {
      const k = Math.max(smooth(t.from - 120, t.from, s) * (s <= t.from ? 1 : 0), (1 - smooth(t.to, t.to + 120, s)) * (s >= t.to ? 1 : 0));
      if (k > 0) h = mix(h, Math.max(h, crown), k * smooth(2 + room + (1 - k) * 14, 13 + room + (1 - k) * 34, e));
    }
    return h;
  }
  height(x: number, z: number) {
    const n = this.near(x, z);
    const base = this.beside(Math.max(0, n.d - this.spot(n.s).width / 2), n.side, n.s, x, z);
    const far = smooth(64, 118, n.d);
    if (!far) return base;
    // Between two stretches of road the ground belongs a little to both.
    let sum = 0, all = 0;
    for (const p of this.coarse) {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      if (d > n.d * 1.7 + 20) continue;
      const w = (n.d / Math.max(d, 1)) ** 7;
      const side: Side = Math.sin(p.heading) * dz + Math.cos(p.heading) * dx >= 0 ? 1 : -1;
      sum += w * this.beside(Math.max(0, d - 8), side, p.s, x, z);
      all += w;
    }
    return mix(base, all ? sum / all : base, far);
  }
}
