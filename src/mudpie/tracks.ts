// Six dirt circuits, drawn as corners with a radius. Metres; the field is always 130 x 84.
import { makeTrack, onFork, pointAt, project, type Fork, type Track, type Vec } from '../trucks';

export const FIELD = { w: 130, h: 84 };
export type Place = 'orchard' | 'pond' | 'kiln' | 'bog' | 'frost' | 'night';
type Corner = [x: number, y: number, radius: number];
/** How far round the lap (0-1), how far across the lane (-1 to 1), and a size where it needs one. */
type Spot = [along: number, across: number, size?: number];
/** Rocks and logs tip a truck over, oil spins it round, a painted pad shoves it forward. */
export type HazardKind = 'rock' | 'log' | 'oil' | 'pad';
export interface Hazard extends Vec {
  kind: HazardKind;
  r: number;
  angle: number; // the way the lane runs there
}
export interface Circuit extends Track {
  forks: Fork[];
  hazards: Hazard[];
}
interface Plan {
  id: Place;
  name: string;
  note: string; // one line on the race card
  trim: number; // added to the rivals' engines here: mud and tight bends hold them up unevenly
  laps: number;
  width: number;
  corners: Corner[]; // the start line sits part way along the last side
  start: number;
  /** Short cuts: leave the lane at the first point, rejoin it at the last. */
  forks?: [x: number, y: number][][];
  mud?: Spot[];
  water?: Spot[];
  ramps?: [along: number, length: number, height: number][];
  nitro?: Spot[];
  coins?: Spot[];
  crates?: Spot[]; // knock-down clutter
  rocks?: Spot[];
  logs?: Spot[];
  oil?: Spot[];
  pads?: Spot[];
}

export const plans: Plan[] = [
  {
    id: 'orchard',
    name: 'Windfall Orchard',
    note: 'Wide and friendly. A windfall log or two, and a muddy short cut.',
    laps: 3,
    trim: -0.22,
    width: 12.5,
    corners: [[12, 12, 12], [38, 12, 9], [38, 46, 11], [62, 46, 11], [62, 12, 9], [118, 12, 13], [118, 73, 13], [101, 73, 8], [101, 38, 10.5], [80, 38, 10.5], [80, 73, 9], [12, 73, 13]],
    start: 0.52,
    forks: [[[101, 70], [99, 63], [94, 60], [87, 60], [82, 63], [80, 70]]],
    ramps: [[0.34, 5, 1], [0.476, 5, 1.1], [0.825, 5, 1.1]],
    mud: [[0.2, 0.45, 3.8], [0.69, -0.4, 3.6]],
    water: [[0.565, 0.35, 3.6]],
    logs: [[0.435, 0.04]],
    rocks: [[0.15, -0.5], [0.755, 0.5]],
    oil: [[0.91, -0.45]],
    pads: [[0.01, 0], [0.865, 0.25]],
    nitro: [[0.11, 0.4], [0.525, -0.45], [0.785, -0.3]],
    coins: [[0.06, 0.4], [0.245, -0.3], [0.3, 0.2], [0.415, -0.3], [0.62, 0], [0.655, 0.4], [0.93, 0.35]],
    crates: [[0.075, -0.7], [0.6, 0.7], [0.945, -0.7]],
  },
  {
    id: 'pond',
    name: 'Duckpond Eight',
    note: 'The lanes cross in the middle. Jump it, or look both ways.',
    laps: 3,
    trim: 0.05,
    width: 11.5,
    corners: [[12, 12, 12], [38, 12, 10], [76, 73, 11], [118, 73, 12], [118, 12, 9], [106, 12, 8], [106, 48, 8], [89, 48, 8], [89, 12, 8], [76, 12, 9], [40, 73, 11], [12, 73, 10], [12, 53, 7], [27, 53, 7], [27, 35, 7], [12, 35, 7]],
    start: 0.5,
    forks: [[[106, 15], [104, 22], [97, 25], [91, 22], [89, 15]]],
    ramps: [[0.1, 5, 1.3], [0.352, 5, 1.2], [0.682, 5, 1.55]],
    mud: [[0.3, 0.4, 3.4], [0.87, -0.35, 3.6]],
    water: [[0.235, 0.35, 3.4], [0.625, -0.35, 3.4]],
    logs: [[0.43, -0.06]],
    rocks: [[0.545, 0.5], [0.945, -0.07]],
    oil: [[0.815, 0.4]],
    pads: [[0.02, 0], [0.175, -0.25]],
    nitro: [[0.07, -0.4], [0.4, 0.45], [0.74, -0.4]],
    coins: [[0.045, 0.4], [0.145, 0], [0.205, -0.4], [0.27, -0.35], [0.325, -0.3], [0.465, 0.3], [0.575, -0.3], [0.66, 0.3], [0.775, 0.3], [0.905, 0.35]],
    crates: [[0.51, -0.7], [0.855, 0.7]],
  },
  {
    id: 'kiln',
    name: 'Kiln Yard',
    note: 'Jump after jump between the brick stacks. Line up before you fly.',
    laps: 3,
    trim: 0.07,
    width: 11.5,
    corners: [[12, 12, 11], [38, 12, 9], [38, 44, 10], [62, 44, 10], [62, 12, 9], [118, 12, 12], [118, 73, 12], [97, 73, 8], [97, 30, 8], [79, 30, 8], [79, 73, 10], [48, 73, 8], [48, 57, 7], [30, 57, 7], [30, 73, 8], [12, 73, 10]],
    start: 0.52,
    forks: [[[97, 66], [95, 55], [88, 51], [81, 55], [79, 66]]],
    ramps: [[0.305, 5, 1.5], [0.428, 5, 1.4], [0.578, 5, 1.1], [0.7, 5, 1.2]],
    mud: [[0.14, 0.4, 3.6], [0.865, -0.4, 3.4]],
    water: [[0.545, 0.35, 3.2]],
    rocks: [[0.235, -0.5], [0.655, 0.06]],
    logs: [[0.785, 0.05]],
    oil: [[0.385, 0.45], [0.925, 0.4]],
    pads: [[0.012, 0], [0.5, -0.3]],
    nitro: [[0.11, -0.4], [0.515, 0.4], [0.815, 0.4]],
    coins: [[0.05, 0.4], [0.19, 0.3], [0.275, -0.35], [0.345, 0], [0.47, 0.3], [0.62, -0.3], [0.75, 0.3], [0.9, 0]],
    crates: [[0.17, 0.72], [0.84, -0.7], [0.955, 0.7]],
  },
  {
    id: 'bog',
    name: 'Bogbottom',
    note: 'More mud than road. Good tyres pay for themselves.',
    laps: 3,
    trim: 0.15,
    width: 11,
    corners: [[11, 11, 11], [58, 11, 11], [62, 73, 11], [119, 73, 12], [119, 11, 9], [104, 11, 8], [104, 42, 8], [90, 42, 8], [90, 11, 8], [76, 11, 8], [76, 43, 9], [40, 43, 9], [40, 73, 9], [11, 73, 10], [11, 50, 7], [26, 50, 7], [26, 34, 7], [11, 34, 7]],
    start: 0.5,
    forks: [[[104, 12], [102, 19], [97, 22], [92, 19], [90, 12]]],
    ramps: [[0.14, 5, 1.2], [0.374, 5, 1.3]],
    mud: [[0.07, 0.4, 3.8], [0.235, -0.35, 3.8], [0.45, 0.4, 3.6], [0.66, -0.4, 3.6], [0.8, 0.35, 3.8]],
    water: [[0.285, 0.35, 3.4], [0.925, -0.3, 3.4]],
    rocks: [[0.325, -0.5], [0.6, -0.05]],
    logs: [[0.53, -0.05], [0.75, -0.5]],
    oil: [[0.87, 0.4]],
    pads: [[0.012, 0], [0.205, 0.3]],
    nitro: [[0.11, -0.4], [0.5, 0.4], [0.775, -0.4]],
    coins: [[0.04, -0.4], [0.175, -0.3], [0.26, 0.4], [0.41, -0.35], [0.57, -0.3], [0.63, 0.35], [0.71, 0], [0.84, -0.3], [0.96, 0.4]],
    crates: [[0.35, 0.7], [0.695, 0.7]],
  },
  {
    id: 'frost',
    name: 'Frostfair',
    note: 'Meltwater and black ice. Steer early, slide late.',
    laps: 3,
    trim: -0.11,
    width: 11,
    corners: [[12, 12, 11], [118, 12, 12], [118, 73, 11], [100, 73, 8], [100, 38, 9], [82, 38, 9], [82, 73, 9], [63, 73, 8], [63, 38, 9], [45, 38, 9], [45, 73, 9], [12, 73, 11]],
    start: 0.52,
    forks: [[[100, 69], [98, 61], [91, 58], [84, 61], [82, 69]], [[63, 69], [61, 61], [54, 58], [47, 61], [45, 69]]],
    ramps: [[0.11, 5, 1.3], [0.19, 5, 1.3], [0.342, 5, 1.4]],
    water: [[0.05, 0.4, 3.4], [0.275, -0.35, 3.6], [0.515, 0.35, 3.4], [0.76, -0.35, 3.4], [0.915, 0.35, 3.4]],
    rocks: [[0.58, -0.5]],
    logs: [[0.8, 0.06]],
    oil: [[0.465, 0.45], [0.66, 0.45], [0.89, -0.45]],
    pads: [[0.012, 0], [0.245, 0.3]],
    nitro: [[0.075, -0.4], [0.432, -0.3], [0.71, 0.4]],
    coins: [[0.155, 0.3], [0.305, 0.3], [0.395, -0.3], [0.55, 0], [0.62, 0.3], [0.735, -0.3], [0.835, -0.3], [0.945, -0.3]],
    crates: [[0.095, 0.72], [0.485, 0.7], [0.96, 0.7]],
  },
  {
    id: 'night',
    name: 'Lantern Night',
    note: 'The final. Two crossings, everybody watching.',
    laps: 3,
    trim: 0.06,
    width: 11,
    corners: [[101, 42, 8], [101, 73, 8], [118, 73, 9], [118, 11, 12], [83, 11, 11], [83, 73, 11], [47, 73, 11], [47, 11, 11], [12, 11, 12], [12, 73, 10], [30, 73, 8], [30, 42, 8]],
    start: 0.6,
    forks: [[[12, 50], [15, 59], [21, 62], [27, 59], [30, 50]]],
    ramps: [[0.175, 5, 1.35], [0.365, 5, 1.35], [0.555, 5, 1.35], [0.742, 5, 1.2]],
    mud: [[0.465, -0.4, 3.4], [0.84, 0.35, 3.4]],
    water: [[0.265, 0.35, 3.2], [0.665, -0.35, 3.4]],
    rocks: [[0.12, -0.5], [0.7, 0.05]],
    logs: [[0.305, -0.04]],
    oil: [[0.505, 0.45], [0.89, -0.45]],
    pads: [[0.012, 0], [0.62, 0.3]],
    nitro: [[0.09, 0.4], [0.425, 0.45], [0.78, -0.4]],
    coins: [[0.055, -0.4], [0.145, 0.3], [0.23, -0.3], [0.335, 0.3], [0.53, -0.3], [0.59, 0], [0.645, 0.35], [0.815, -0.3], [0.945, 0.3]],
    crates: [[0.21, 0.72], [0.405, -0.7], [0.96, 0.7]],
  },
];

/** Rounded corners, eased in and out, resampled about every two metres from the start line. */
export function outline(corners: Corner[], start: number): Vec[] {
  const n = corners.length;
  const path: Vec[] = [];
  corners.forEach(([x, y, r], i) => {
    const [px, py] = corners[(i + n - 1) % n],
      [qx, qy] = corners[(i + 1) % n];
    const a = Math.atan2(py - y, px - x),
      b = Math.atan2(qy - y, qx - x);
    const half = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / 2;
    const reach = r / Math.tan(half);
    const from = { x: x + Math.cos(a) * reach, y: y + Math.sin(a) * reach },
      to = { x: x + Math.cos(b) * reach, y: y + Math.sin(b) * reach };
    const mid = Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b));
    const cx = x + (Math.cos(mid) * r) / Math.sin(half),
      cy = y + (Math.sin(mid) * r) / Math.sin(half);
    const s = Math.atan2(from.y - cy, from.x - cx);
    let turn = Math.atan2(to.y - cy, to.x - cx) - s;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    for (let k = 0; k <= 12; k++) path.push({ x: cx + Math.cos(s + (turn * k) / 12) * r, y: cy + Math.sin(s + (turn * k) / 12) * r });
  });
  const last = corners[n - 1],
    first = corners[0];
  const line = { x: last[0] + (first[0] - last[0]) * start, y: last[1] + (first[1] - last[1]) * start };
  const even = (points: Vec[], step: number) => {
    const lengths = points.map((p, i) => Math.hypot(points[(i + 1) % points.length].x - p.x, points[(i + 1) % points.length].y - p.y));
    const total = lengths.reduce((a, b) => a + b);
    const count = Math.round(total / step);
    const out: Vec[] = [];
    let i = 0,
      done = 0;
    for (let k = 0; k < count; k++) {
      const want = (total * k) / count;
      while (done + lengths[i] < want) done += lengths[i++];
      const p = points[i],
        q = points[(i + 1) % points.length],
        t = lengths[i] ? (want - done) / lengths[i] : 0;
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
    return out;
  };
  let fine = even([line, ...path], 1);
  for (let pass = 0; pass < 2; pass++)
    fine = fine.map((_, i) => {
      let x = 0,
        y = 0;
      for (let k = -3; k <= 3; k++) {
        const p = fine[(i + k + fine.length) % fine.length];
        x += p.x / 7;
        y += p.y / 7;
      }
      return { x, y };
    });
  const tidy = (v: number) => Math.round(v * 1000) / 1000;
  return even(fine, 2).map((p) => ({ x: tidy(p.x), y: tidy(p.y) }));
}

/** The nearest point of the loop, as a distance round it. */
const alongAt = (track: Track, [x, y]: [number, number]) => project(track, { x, y });

const cache = new Map<string, Circuit>();
/** A circuit ready to race. Later seasons run it as a mirror image. */
export function circuit(round: number, mirrored = false): Circuit {
  const key = `${round}${mirrored}`;
  const found = cache.get(key);
  if (found) return found;
  const plan = plans[round];
  const flip = (p: Vec) => (mirrored ? { x: FIELD.w - p.x, y: p.y } : p);
  const points = outline(plan.corners, plan.start).map(flip);
  const bare = makeTrack({ points, width: plan.width });
  const at = ([along, across]: readonly [number, number, number?]) => {
    const p = pointAt(bare, along * bare.length);
    const side = (mirrored ? -across : across) * (plan.width / 2);
    return { x: p.x - Math.sin(p.angle) * side, y: p.y + Math.cos(p.angle) * side, angle: p.angle };
  };
  const spots = <K extends string>(list: Spot[] | undefined, kind: K, r = 1) =>
    (list ?? []).map((spot) => ({ ...at(spot), r: spot[2] ?? r, kind }));
  // A fork starts and ends on the lane itself, wherever the rounding of the corners put it.
  const forks: Fork[] = (plan.forks ?? []).map((way) => {
    const path = way.map(([x, y]) => flip({ x, y }));
    const ends = [path[0], path[path.length - 1]].map((p) => alongAt(bare, [p.x, p.y]));
    return { points: [ends[0], ...path.slice(1, -1), ends[1]].map(({ x, y }) => ({ x, y })), width: FORK, from: ends[0].s, to: ends[1].s };
  });
  const patch = <K extends 'mud' | 'water'>(list: Spot[] | undefined, kind: K) => spots(list, kind).map(({ x, y, r }) => ({ x, y, r, kind }));
  const track: Circuit = {
    ...makeTrack({
      points,
      width: plan.width,
      patches: [...patch(plan.mud, 'mud'), ...patch(plan.water, 'water')],
      ramps: (plan.ramps ?? []).map(([along, length, height]) => ({ ...at([along, 0]), length, height, width: plan.width })),
      pickups: [...spots(plan.nitro, 'nitro'), ...spots(plan.coins, 'cash')].map(({ x, y, kind }) => ({ x, y, kind })),
      obstacles: (plan.crates ?? []).map((spot) => ({ x: at(spot).x, y: at(spot).y, r: 1 })),
    }),
    forks,
    hazards: [...spots(plan.rocks, 'rock', 1.05), ...spots(plan.logs, 'log', 1.1), ...spots(plan.oil, 'oil', 1.6), ...spots(plan.pads, 'pad', 2)],
  };
  cache.set(key, track);
  return track;
}
export const FORK = 7; // metres wide: one truck and a bit

/** How far a point is outside the nearest lane, loop or short cut; negative when it is on one. */
export function outside(track: Track, at: Vec, near?: number): number {
  let best = project(track, at, near).dist - track.width / 2;
  for (const fork of track.forks ?? []) best = Math.min(best, onFork(fork, at).dist - fork.width / 2);
  return best;
}
