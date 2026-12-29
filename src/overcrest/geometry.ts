// The road as points in space. Heading 0 looks down -z; turning right is positive.
import type { Shortcut, Track } from './contract';

export const STEP_M = 4;
export const RUNOFF = 80; // road drawn past the finish
export interface Point {
  x: number;
  y: number;
  z: number;
  heading: number;
  width: number;
  curve: number; // radians per metre, positive bends right
  grade: number; // height per metre
  kind: 'open' | 'bridge' | 'tunnel';
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const cache = new WeakMap<Track, Point[]>();

export function road(track: Track): Point[] {
  let out = cache.get(track);
  if (out) return out;
  out = [];
  const total = track.length + RUNOFF;
  let x = 0, y = 0, z = 0, heading = 0, index = 0, start = 0, base = 0, width = 16;
  for (let s = 0; s <= total; s += STEP_M) {
    while (index < track.sections.length && s >= start + track.sections[index].length) {
      start += track.sections[index].length;
      base += track.sections[index].rise ?? 0;
      index++;
    }
    const part = track.sections[index];
    const t = part ? (s - start) / part.length : 0;
    // Curvature swells and fades inside a bend, so it integrates to exactly `turn`.
    const curve = part ? ((part.turn ?? 0) / part.length) * (1 - Math.cos(2 * Math.PI * t)) : 0;
    const height = base + (part?.rise ?? 0) * smooth(t);
    const grade = part ? ((part.rise ?? 0) / part.length) * 6 * t * (1 - t) : 0;
    width += ((part?.width ?? 16) - width) * 0.25;
    y = height;
    out.push({ x, y, z, heading, width, curve, grade, kind: part?.kind ?? 'open' });
    heading += curve * STEP_M;
    x += Math.sin(heading) * STEP_M;
    z -= Math.cos(heading) * STEP_M;
  }
  cache.set(track, out);
  return out;
}

export function at(track: Track, s: number): Point {
  const points = road(track);
  const f = Math.max(0, Math.min(points.length - 1.001, s / STEP_M));
  const i = Math.floor(f), t = f - i;
  const a = points[i], b = points[i + 1];
  const mix = (p: number, q: number) => p + (q - p) * t;
  return {
    x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z),
    heading: mix(a.heading, b.heading), width: mix(a.width, b.width),
    curve: mix(a.curve, b.curve), grade: mix(a.grade, b.grade), kind: a.kind,
  };
}

/** World position of a spot `x` metres right of the centre line, `up` above the road. */
export function place(track: Track, s: number, x: number, up = 0): [number, number, number] {
  const p = at(track, s);
  return [p.x + Math.cos(p.heading) * x, p.y + up, p.z + Math.sin(p.heading) * x];
}

// A shortcut's centre line swings out from the shoulder and back again.
export const LANE = 7; // full width of a side road
export function shortcutX(track: Track, cut: Shortcut, s: number) {
  const t = Math.max(0, Math.min(1, (s - cut.from) / (cut.to - cut.from)));
  const ease = smooth(Math.min(1, Math.min(t, 1 - t) / 0.22));
  const edge = at(track, s).width / 2;
  return cut.side * (edge - LANE / 2 + ease * (LANE + 5));
}
