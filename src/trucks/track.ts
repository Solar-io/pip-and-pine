// Track geometry: a closed centerline polyline with a width, plus things placed on it.
export interface Vec {
  x: number;
  y: number;
}
export type Surface = 'dirt' | 'mud' | 'water';
export interface Patch extends Vec {
  r: number;
  kind: 'mud' | 'water';
}
/** Directional jump. (x, y) is the foot, `angle` points up the ramp towards the lip. */
export interface Ramp extends Vec {
  angle: number;
  length: number;
  width: number;
  height: number;
  back?: number; // length of a down-slope behind the lip, so slow trucks roll off instead of dropping
  top?: number; // flat run between the lip and the down-slope: a tabletop
}
/** A side road from one point of the loop to a later one. Driving it credits the loop it skips. */
export interface Cut {
  points: Vec[]; // open line, first and last near the main road
  width: number;
  from: number; // distance along the loop where it leaves
  to: number; // and where it rejoins, always further on
}
export interface Pickup extends Vec {
  kind: 'nitro' | 'cash';
}
export interface Obstacle extends Vec {
  r: number;
}
/**
 * A second way from one place on the loop to another: an open lane leaving at distance `from`
 * and rejoining at `to`, further on. Progress along it is shared out over the stretch it skips.
 */
export interface Fork {
  points: Vec[];
  width: number;
  from: number;
  to: number;
}
export interface TrackDef {
  points: Vec[]; // closed loop, do not repeat the first point; start line is points[0]
  width: number;
  patches?: Patch[];
  ramps?: Ramp[];
  pickups?: Pickup[];
  obstacles?: Obstacle[]; // crushables
  cuts?: Cut[];
  forks?: Fork[];
}
export interface Track extends Required<Omit<TrackDef, 'forks'>> {
  forks?: Fork[];
  starts: number[]; // distance along the loop at each point
  length: number;
}

export const wrapAngle = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const mod = (v: number, m: number) => ((v % m) + m) % m;

export function makeTrack(def: TrackDef): Track {
  const starts: number[] = [];
  let length = 0;
  def.points.forEach((p, i) => {
    const q = def.points[(i + 1) % def.points.length];
    starts.push(length);
    length += Math.hypot(q.x - p.x, q.y - p.y);
  });
  return { patches: [], ramps: [], pickups: [], obstacles: [], cuts: [], ...def, starts, length };
}

/** Centerline position and direction at distance `s` (wraps). */
export function pointAt(track: Track, s: number): Vec & { angle: number } {
  s = mod(s, track.length);
  let i = track.starts.length - 1;
  while (i > 0 && track.starts[i] > s) i--;
  const p = track.points[i];
  const q = track.points[(i + 1) % track.points.length];
  const angle = Math.atan2(q.y - p.y, q.x - p.x);
  const d = s - track.starts[i];
  return { x: p.x + Math.cos(angle) * d, y: p.y + Math.sin(angle) * d, angle };
}

/**
 * Nearest centerline point. With `near`, only the stretch within `window` of that
 * distance is searched, so progress cannot jump to another branch at a crossing.
 */
export function project(track: Track, at: Vec, near?: number, window = track.width) {
  let best = { s: near ?? 0, dist: Infinity, x: at.x, y: at.y };
  let least = Infinity; // squared, so the root is only taken once
  const n = track.points.length;
  for (let i = 0; i < n; i++) {
    const p = track.points[i];
    const q = track.points[(i + 1) % n];
    const len = (i + 1 < n ? track.starts[i + 1] : track.length) - track.starts[i];
    let lo = 0;
    let hi = 1;
    if (near !== undefined) {
      // segment start relative to `near`, taken the short way round the loop
      const mid = mod(track.starts[i] + len / 2 - near + track.length / 2, track.length) - track.length / 2;
      const from = mid - len / 2;
      lo = Math.max(0, (-window - from) / len);
      hi = Math.min(1, (window - from) / len);
      if (lo > hi) continue;
    }
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const t = clamp(((at.x - p.x) * dx + (at.y - p.y) * dy) / (len * len || 1), lo, hi);
    const x = p.x + dx * t;
    const y = p.y + dy * t;
    const square = (at.x - x) * (at.x - x) + (at.y - y) * (at.y - y);
    if (square < least) (least = square), (best = { s: mod(track.starts[i] + len * t, track.length), dist: 0, x, y });
  }
  if (least < Infinity) best.dist = Math.hypot(at.x - best.x, at.y - best.y);
  return best;
}

/** Nearest point of a cut: how far along it, how far off it and which way it runs there. */
export function alongCut(cut: Cut, at: Vec) {
  let best = { run: 0, dist: Infinity, x: at.x, y: at.y, angle: 0 },
    gone = 0;
  for (let i = 0; i + 1 < cut.points.length; i++) {
    const p = cut.points[i],
      q = cut.points[i + 1];
    const dx = q.x - p.x,
      dy = q.y - p.y,
      len = Math.hypot(dx, dy) || 1;
    const t = clamp(((at.x - p.x) * dx + (at.y - p.y) * dy) / (len * len), 0, 1);
    const x = p.x + dx * t,
      y = p.y + dy * t;
    const dist = Math.hypot(at.x - x, at.y - y);
    if (dist < best.dist) best = { run: gone + len * t, dist, x, y, angle: Math.atan2(dy, dx) };
    gone += len;
  }
  return { ...best, length: gone };
}

/** Nearest point on a fork's own lane, and how far along it that is (0-1). */
export function onFork(fork: Fork, at: Vec) {
  let best = { dist: Infinity, x: at.x, y: at.y, u: 0, angle: 0 };
  let done = 0;
  const lengths = fork.points.slice(1).map((q, i) => Math.hypot(q.x - fork.points[i].x, q.y - fork.points[i].y));
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  lengths.forEach((len, i) => {
    const p = fork.points[i],
      q = fork.points[i + 1];
    const t = clamp(((at.x - p.x) * (q.x - p.x) + (at.y - p.y) * (q.y - p.y)) / (len * len || 1), 0, 1);
    const x = p.x + (q.x - p.x) * t,
      y = p.y + (q.y - p.y) * t;
    const dist = Math.hypot(at.x - x, at.y - y);
    if (dist < best.dist) best = { dist, x, y, u: (done + len * t) / total, angle: Math.atan2(q.y - p.y, q.x - p.x) };
    done += len;
  });
  return best;
}

export function surfaceAt(track: Track, at: Vec): Surface {
  return track.patches.find((p) => Math.hypot(at.x - p.x, at.y - p.y) < p.r)?.kind ?? 'dirt';
}

/** Ramp height under a point, for a truck travelling with velocity (vx, vy). */
export function rampHeight(track: Track, at: Vec, vx: number, vy: number): number {
  let h = 0;
  for (const r of track.ramps) {
    const c = Math.cos(r.angle);
    const s = Math.sin(r.angle);
    const u = (at.x - r.x) * c + (at.y - r.y) * s;
    const w = (at.y - r.y) * c - (at.x - r.x) * s;
    const back = r.back ?? 0,
      top = r.top ?? 0;
    if (u >= 0 && u <= r.length + top + back && Math.abs(w) <= r.width / 2 && vx * c + vy * s > 0)
      h = Math.max(h, r.height * (u <= r.length ? u / r.length : u <= r.length + top ? 1 : 1 - (u - r.length - top) / back));
  }
  return h;
}
