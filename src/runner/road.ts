import type { Run } from './model';

export const far = 65,
  stride = 1.28,
  ground = 658; // the runner's feet; the horizon is 438 above, which is also the camera's height
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export interface Plane {
  x: number;
  y: number;
  k: number;
  lane: number;
}
export type Camera = ReturnType<typeof camera>;

// Project the road once per slice. Width, props, pick-ups and the courier all
// use the same local units; lateral motion remains one lane even on a curve.
export function camera(s: Run, width: number) {
  const lane = Math.min(width, 520) * 0.283;
  const turn = s.road === 'grove' ? -1 : 1;
  const fork = s.rows.find((r) => r.fork && r.at >= s.distance);
  const split = fork ? fork.at - s.distance : Infinity;
  const chosen = s.lane < 0 ? -1 : 1;
  const follow = clamp(1 - split / 12);
  const pan = lane * (0.53 * Math.sin(s.distance / 31 + 0.7) + 0.26 * (turn * (1 - follow) + chosen * follow));
  function project(z: number): Plane {
    const k = 13 / (13 + z);
    const u = 1 - k;
    const sweep = Math.sin((s.distance + z) / 21) - Math.sin(s.distance / 21);
    const x = u * u * (pan + sweep * lane * 0.47);
    const y = ground - 438 * u + u * 12 * Math.sin((s.distance + z) / 17);
    return { x, y, k, lane: k * lane };
  }
  function exit(p: Plane, z: number, side: number) {
    if (!side) return p;
    const road = branch(p, z, split, side);
    // Pan into the chosen exit, bringing its full width back under the runner
    // before the simulation retires the fork row.
    const blend = follow * follow * (3 - 2 * follow);
    if (side !== chosen) return { ...road, x: road.x + side * blend * p.lane * (1.5 - chosen * 0.5) };
    return { ...road, x: road.x + (p.x - road.x) * blend, lane: road.lane + (p.lane - road.lane) * blend };
  }
  /** The road the runner will be on at depth `z`. */
  const along = (z: number) => (z > split ? exit(project(z), z, chosen) : project(z));
  return { project, pan, split, lane, exit, chosen, along };
}

// Taper the one-lane left and two-lane right exits out of a common deck.
function branch(p: Plane, z: number, split: number, side: number): Plane {
  const u = clamp((z - split) / 15);
  const spread = (z - split) * 0.169 * u;
  const offset = side < 0 ? -1 - spread : 0.5 + spread;
  return { ...p, x: p.x + offset * p.lane, lane: (p.lane * (side < 0 ? 1 + 2 * u : 2 + u)) / 3 };
}
