// Where the 110 spaces lie, from the first gate to the lodge. A space is about 1.3 units long.
// x runs left to right; z runs up the map and forward in time.
import type { Kind, Space } from '../types';
import { clamp, mix } from './ink';
import type { Icon } from './icons';

export const HALF = 0.66; // half the width of the road
export interface Mark {
  x: number;
  z: number;
  s: number;
} // s: how far along the leg
function spline(points: number[][], step = 0.05): Mark[] {
  const out: number[][] = [],
    p = [points[0], ...points, points[points.length - 1]];
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]],
      n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
    for (let k = 0; k < n; k++) {
      const t = k / n,
        f = (j: number) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(points[points.length - 1]);
  let s = 0;
  return out.map((q, i) => {
    if (i) s += Math.hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1]);
    return { x: q[0], z: q[1], s };
  });
}
/** The point at distance `s` along a leg, and the way the road runs there. */
export function along(path: Mark[], s: number) {
  let lo = 0,
    hi = path.length - 1;
  s = clamp(s, 0, path[hi].s);
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (path[m].s <= s) lo = m;
    else hi = m;
  }
  const a = path[lo],
    b = path[hi],
    t = (s - a.s) / (b.s - a.s || 1),
    l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), dx: (b.x - a.x) / l, dz: (b.z - a.z) / l };
}
type LegName = 'college' | 'market' | 'summer' | 'family' | 'night' | 'autumn' | 'meadow' | 'ridge' | 'winter';
export interface Leg {
  from: number;
  to: number;
  path: Mark[];
  last?: boolean;
}
export const LEGS: Record<LegName, Leg> = {
  // from and to are space numbers on the real board
  college: {
    from: 1,
    to: 11,
    path: spline([
      [-6.9, 0.8],
      [-7.2, 2.4],
      [-5.7, 3.7],
      [-3.4, 3.5],
      [-1.2, 3.9],
      [1, 3.5],
      [2.9, 3.8],
      [4.5, 3],
      [5.4, 1.5],
    ]),
  },
  market: {
    from: 12,
    to: 21,
    path: spline([
      [-6.9, 0.8],
      [-5.2, -0.3],
      [-3, 0.2],
      [-0.9, -0.4],
      [1.2, 0.2],
      [3.4, -0.2],
      [5.4, 1.5],
    ]),
  },
  summer: {
    from: 23,
    to: 49,
    path: spline([
      [5.4, 1.5],
      [7.1, 2.6],
      [7.3, 4.8],
      [6, 6.6],
      [3.6, 7.2],
      [1.2, 6.9],
      [-1.2, 7.3],
      [-3.6, 6.9],
      [-5.6, 7.3],
      [-7, 8.6],
      [-7, 10.1],
      [-5.7, 11.1],
      [-3.4, 10.8],
      [-1, 11.2],
      [1.4, 10.8],
      [3.6, 11],
      [5.6, 11.2],
      [6.9, 12.5],
      [6.6, 14.4],
    ]),
  },
  family: {
    from: 51,
    to: 59,
    path: spline([
      [6.6, 14.4],
      [4.7, 14],
      [2.4, 14.5],
      [0, 14.1],
      [-2.4, 14.4],
      [-4.3, 14.6],
      [-5.6, 15.9],
    ]),
  },
  night: {
    from: 60,
    to: 68,
    path: spline([
      [6.6, 14.4],
      [6.2, 16.2],
      [4.4, 17.6],
      [2, 17.3],
      [-0.4, 17.7],
      [-2.6, 17.4],
      [-4.4, 17.2],
      [-5.6, 15.9],
    ]),
  },
  autumn: {
    from: 70,
    to: 84,
    path: spline([
      [-5.6, 15.9],
      [-7, 17],
      [-7.3, 19],
      [-6, 20.7],
      [-3.6, 21.1],
      [-1.2, 20.7],
      [1.2, 21.1],
      [3.4, 20.8],
      [5.2, 21],
      [6.6, 22.3],
      [6.3, 24.2],
    ]),
  },
  meadow: {
    from: 86,
    to: 92,
    path: spline([
      [6.3, 24.2],
      [4.4, 23.8],
      [2.2, 24.3],
      [0, 23.9],
      [-1.9, 24.3],
      [-3.3, 25.6],
    ]),
  },
  ridge: {
    from: 93,
    to: 99,
    path: spline([
      [6.3, 24.2],
      [5.7, 26],
      [3.9, 27.2],
      [1.7, 26.9],
      [-0.4, 27.2],
      [-2.1, 26.9],
      [-3.3, 25.6],
    ]),
  },
  winter: {
    from: 101,
    to: 109,
    last: true,
    path: spline([
      [-3.3, 25.6],
      [-5.2, 26],
      [-6.7, 27.3],
      [-6.6, 29.2],
      [-5.2, 30.4],
      [-3, 30.6],
      [-0.9, 30.3],
      [0.7, 30.6],
    ]),
  },
};
export const SKYLINE = 34; // the land ends in a ridge here
/** Where roads part or meet there is one round space, so no two spaces overlap. */
export const PLAZA = 0.86;
const ROUNDS: Record<number, [number, number]> = {
  0: [-6.9, 0.8],
  22: [5.4, 1.5],
  50: [6.6, 14.4],
  69: [-5.6, 15.9],
  85: [6.3, 24.2],
  100: [-3.3, 25.6],
};
export const riverAt = (x: number) => 9 + 0.42 * Math.sin(x * 0.55 + 0.6) + 0.02 * x;

export interface Spot {
  id: number;
  look: Look;
  x: number;
  z: number;
  dx: number;
  dz: number;
  leg?: Leg; // none for a round space
  s: number;
  half: number; // half its length along the leg
}
/** name: on the key. does: what happens there. */
export type Look = Exclude<Kind, 'stop'> | 'stop' | 'fork' | 'gate';
interface Style {
  name: string;
  ink: string;
  icon: Icon;
  does: string;
  key?: boolean;
}
export const KINDS: Record<Look, Style> = {
  payday: { name: 'Payday', ink: '#ffc53d', icon: 'coin', does: 'You are paid as you pass.', key: true },
  gain: { name: 'Good news', ink: '#93cf6b', icon: 'basket', does: 'Collect money.', key: true },
  pay: { name: 'Bill', ink: '#f0896b', icon: 'bill', does: 'Pay the bank.', key: true },
  fee: { name: 'Shop', ink: '#f0896b', icon: 'stall', does: 'Pay whoever has that career.', key: true },
  tax: { name: 'Taxes', ink: '#f0896b', icon: 'hall', does: 'Pay half your salary.', key: true },
  raise: { name: 'Raise', ink: '#7ccdc2', icon: 'up', does: 'Every payday grows.', key: true },
  baby: { name: 'Baby', ink: '#f8b0c2', icon: 'cradle', does: 'A child climbs aboard.', key: true },
  card: { name: 'Mailbox', ink: '#fff6de', icon: 'letter', does: 'Draw a card.', key: true },
  keepsake: { name: 'Keepsake', ink: '#cbb8ea', icon: 'chest', does: 'Stays closed until the end.', key: true },
  stop: { name: 'Stop', ink: '#d93a2c', icon: 'stop', does: 'Everyone stops here.', key: true },
  fork: { name: 'Pick a road', ink: '#d93a2c', icon: 'fork', does: 'Stop and pick a road.' },
  gate: { name: 'Orchard Gate', ink: '#ffc53d', icon: 'gate', does: 'Every wagon sets off from here.' },
};

export const lookOf = (space: Space, id: number): Look => (space.stop === 'road' ? (id ? 'fork' : 'gate') : space.kind);

/** Every space in its place. */
export function survey(spaces: readonly Space[]): Spot[] {
  const spots: Spot[] = spaces.map((space, id) => {
    const [x, z] = ROUNDS[id] ?? [0, 0];
    return { id, look: lookOf(space, id), x, z, dx: 1, dz: 0, s: 0, half: PLAZA };
  });
  for (const leg of Object.values(LEGS)) {
    const length = leg.path[leg.path.length - 1].s;
    const from = PLAZA + 0.03;
    const gap = ((leg.last ? length : length - PLAZA - 0.03) - from) / (leg.to - leg.from + 1);
    for (let id = leg.from; id <= leg.to; id++) {
      const s = from + (id - leg.from + 0.5) * gap;
      Object.assign(spots[id], { leg, s, half: gap / 2, ...along(leg.path, s) });
    }
  }
  return spots;
}
/** Part of the way from one space to the next, along the road. */
export function between(a: Spot, b: Spot, u: number) {
  if (!u) return { x: a.x, z: a.z, dx: a.dx, dz: a.dz };
  const leg = b.leg ?? a.leg;
  if (!leg) return { x: mix(a.x, b.x, u), z: mix(a.z, b.z, u), dx: a.dx, dz: a.dz };
  const start = a.leg ? a.s : 0;
  const end = b.leg ? b.s : leg.path[leg.path.length - 1].s;
  return along(leg.path, mix(start, end, u));
}
