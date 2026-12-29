// Eight stadium layouts. Metres, y down, start line at the first point, drawn as a smooth closed curve.
// Jumps and hazards are listed in the order you meet them; `course` finds each one a straight
// enough stretch, so a jump never lands you in a wall.
import { alongCut, makeTrack, pointAt, project, wrapAngle, type Cut, type Ramp, type Track, type Truck, type Vec } from '../trucks';

type Point = readonly [number, number];
export type Feature =
  | 'kicker' // one ramp
  | 'sky' // one big ramp
  | 'table' // up, along and off
  | 'double' // two humps
  | 'gap' // clear the junk or land in it
  | 'carjump' // a ramp over parked cars
  | 'cars'
  | 'barrels'
  | 'fire' // flame jets that come and go
  | 'ball' // a wrecking ball swinging across
  | 'roller' // a giant tyre rolling across
  | 'oil'
  | 'mud'
  | 'water';
interface Layout {
  name: string;
  road: string; // one line for the tour
  width: number;
  points: readonly Point[];
  features: readonly Feature[];
  cut: { points: readonly Point[]; feature: 'barrels' | 'oil' | 'mud' | 'gap' | 'fire' };
}
export type HazardKind = 'barrel' | 'fire' | 'ball' | 'roller' | 'oil';
/** A fixed hazard sits at (x, y). A moving one crosses the road: `angle` is the road's, `reach` each way. */
export interface Hazard extends Vec {
  kind: HazardKind;
  r: number;
  angle: number;
  reach: number;
  period: number;
  phase: number;
}
/** A hole full of junk under a gap jump: a box along `angle` from (x, y). */
export interface Pit extends Vec {
  angle: number;
  length: number;
  width: number;
}
export interface Course extends Track {
  hazards: Hazard[];
  pits: Pit[];
  rings: (Vec & { angle: number; z: number })[]; // fire hoops over a gap, for show and crowd money
}

export const layouts = {
  skillet: {
    name: 'The Skillet',
    road: 'Big sweepers, a shortcut, gentle jumps',
    width: 18,
    points: [[-45, 66], [10, 66], [65, 66], [112, 62], [148, 40], [158, 0], [142, -45], [102, -68], [60, -68], [42, -58], [38, -18], [0, 2], [-38, -18], [-42, -58], [-60, -68], [-102, -68], [-145, -45], [-158, 0], [-145, 45], [-100, 66]],
    features: ['kicker', 'cars', 'table', 'mud', 'barrels', 'double', 'oil', 'gap', 'cars', 'ball', 'sky'],
    cut: { points: [[62, -68], [30, -66], [-30, -66], [-62, -68]], feature: 'barrels' },
  },
  bean: {
    name: 'Bean Field Mile',
    road: 'Long straight, tight dip, hay-field shortcut',
    width: 17,
    points: [[-60, 86], [20, 86], [100, 86], [150, 72], [166, 38], [146, 10], [102, 4], [62, 0], [48, -24], [66, -48], [120, -54], [160, -70], [148, -100], [100, -106], [30, -102], [-12, -88], [-28, -42], [-58, -20], [-90, -42], [-104, -92], [-142, -102], [-172, -72], [-176, -10], [-170, 40], [-140, 80]],
    features: ['table', 'cars', 'kicker', 'mud', 'double', 'barrels', 'gap', 'oil', 'carjump', 'roller', 'mud', 'sky'],
    cut: { points: [[10, -101], [-25, -96], [-80, -96], [-120, -99]], feature: 'mud' },
  },
  capstan: {
    name: 'The Capstan',
    road: 'Figure of eight, hairpins, fire jets',
    width: 16,
    points: [[-88, 54], [-48, 26], [0, 0], [48, -26], [94, -56], [146, -54], [172, -32], [134, -12], [118, 6], [134, 24], [172, 34], [142, 58], [92, 56], [48, 26], [0, 0], [-48, -26], [-94, -56], [-146, -54], [-172, -32], [-134, -12], [-118, 6], [-134, 24], [-172, 34], [-142, 58]],
    features: ['kicker', 'water', 'cars', 'gap', 'barrels', 'ball', 'table', 'water', 'fire', 'double', 'cars', 'sky'],
    cut: { points: [[167, -40], [178, -10], [178, 12], [167, 40]], feature: 'oil' },
  },
  breakwater: {
    name: 'Breakwater',
    road: 'Hairpins, standing water, swinging ball',
    width: 15,
    points: [[0, 96], [60, 96], [128, 94], [166, 74], [148, 50], [92, 46], [40, 40], [20, 16], [44, -8], [100, -10], [152, -18], [170, -52], [150, -86], [90, -96], [0, -96], [-90, -96], [-150, -86], [-170, -54], [-140, -36], [-84, -38], [-46, -16], [-56, 16], [-100, 24], [-148, 30], [-168, 64], [-132, 92], [-60, 96]],
    features: ['table', 'water', 'ball', 'gap', 'barrels', 'carjump', 'water', 'oil', 'double', 'roller', 'cars', 'fire', 'sky', 'kicker'],
    cut: { points: [[-92, -38], [-90, -14], [-92, 10], [-96, 24]], feature: 'barrels' },
  },
  gulch: {
    name: 'Dry Gulch',
    road: 'Into the gully and out, or jump it',
    width: 15.5,
    points: [[-30, 96], [40, 96], [110, 92], [156, 70], [172, 20], [162, -42], [122, -78], [78, -74], [60, -34], [46, 8], [10, 30], [-26, 10], [-36, -40], [-56, -80], [-102, -94], [-152, -76], [-172, -32], [-158, 6], [-114, 10], [-90, 36], [-108, 62], [-158, 66], [-146, 92], [-92, 96]],
    features: ['kicker', 'mud', 'roller', 'gap', 'cars', 'fire', 'table', 'barrels', 'carjump', 'oil', 'ball', 'mud', 'sky', 'double'],
    cut: { points: [[96, -82], [64, -82], [-42, -82], [-78, -90]], feature: 'gap' },
  },
  rattler: {
    name: 'The Rattler',
    road: 'Switchbacks from end to end',
    width: 15,
    points: [[0, 108], [70, 108], [140, 102], [172, 78], [148, 56], [80, 54], [0, 54], [-60, 56], [-92, 36], [-64, 16], [0, 14], [90, 14], [150, 10], [174, -16], [150, -40], [80, -40], [14, -38], [-14, -58], [14, -76], [90, -78], [146, -88], [128, -112], [40, -112], [-60, -110], [-138, -106], [-172, -78], [-152, -48], [-112, -40], [-102, -14], [-130, 6], [-170, 22], [-176, 72], [-140, 104], [-70, 108]],
    features: ['table', 'ball', 'cars', 'gap', 'fire', 'water', 'double', 'barrels', 'roller', 'carjump', 'oil', 'kicker', 'fire', 'sky', 'mud', 'gap'],
    cut: { points: [[-166, -84], [-180, -55], [-181, -5], [-170, 30]], feature: 'fire' },
  },
  belt: {
    name: 'Champion’s Belt',
    road: 'Fast out, twisty home',
    width: 17,
    points: [[-40, 92], [40, 92], [118, 90], [164, 68], [172, 34], [134, 20], [86, 16], [68, -10], [96, -32], [150, -36], [170, -62], [140, -90], [90, -94], [30, -92], [-6, -88], [-20, -56], [-26, -20], [-50, -4], [-74, -20], [-82, -56], [-100, -88], [-140, -90], [-174, -60], [-154, -28], [-116, -10], [-112, 18], [-150, 32], [-176, 62], [-144, 90], [-96, 92]],
    features: ['sky', 'cars', 'gap', 'barrels', 'fire', 'table', 'ball', 'oil', 'carjump', 'roller', 'double', 'mud', 'fire', 'kicker'],
    cut: { points: [[16, -92], [-14, -90], [-80, -90], [-112, -90]], feature: 'gap' },
  },
  crown: {
    name: 'The Crown',
    road: 'Figure of eight, the biggest air',
    width: 16,
    points: [[-100, 68], [-52, 36], [0, 0], [52, -36], [100, -70], [154, -70], [180, -42], [138, -24], [128, 0], [142, 18], [180, 26], [168, 62], [116, 80], [64, 44], [0, 0], [-60, -38], [-82, -86], [-134, -100], [-176, -68], [-178, -40], [-136, -24], [-122, -2], [-136, 20], [-178, 28], [-158, 70]],
    features: ['sky', 'water', 'gap', 'fire', 'cars', 'ball', 'table', 'barrels', 'roller', 'carjump', 'oil', 'double', 'fire', 'sky', 'water'],
    cut: { points: [[-172, -74], [-186, -46], [-187, 2], [-174, 40]], feature: 'fire' },
  },
} as const satisfies Record<string, Layout>;
export type LayoutId = keyof typeof layouts;

/** An even, smooth line through the control points, closed into a loop unless `open`. */
export function smooth(points: readonly Point[], gap = 3, open = false): Vec[] {
  const n = points.length;
  const pick = (i: number) => points[open ? Math.max(0, Math.min(n - 1, i)) : (i + n) % n];
  const fine: Vec[] = [];
  for (let i = 0; i < n - Number(open); i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => pick(i + k));
    for (let j = 0; j < 24; j++) {
      const t = j / 24;
      const at = (k: 0 | 1) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      fine.push({ x: at(0), y: at(1) });
    }
  }
  if (open) fine.push({ x: points[n - 1][0], y: points[n - 1][1] });
  const rough = makeTrack({ points: fine, width: 1 });
  const length = open ? rough.starts[rough.starts.length - 1] : rough.length;
  const count = Math.round(length / gap);
  return Array.from({ length: count + Number(open) }, (_, i) => {
    const { x, y } = pointAt(rough, (i / count) * length);
    return { x, y };
  });
}

// Metres of road each thing needs, and how much it may bend under it (radians over 12 m).
const needs: Record<Feature, [length: number, bend: number]> = {
  kicker: [40, 0.3], sky: [52, 0.3], table: [48, 0.3], double: [46, 0.3], gap: [52, 0.3], carjump: [46, 0.3],
  cars: [24, 0.45], barrels: [16, 0.6], fire: [18, 0.7], ball: [18, 0.6], roller: [18, 0.6], oil: [14, 0.8], mud: [18, 0.8], water: [18, 0.8],
};

const built = new Map<string, Course>();
/** `mirror` flips the layout, which turns every left into a right. `grade` 0..3 sharpens the hazards. */
export function course(id: LayoutId, mirror = false, grade = 0): Course {
  const key = `${id}${mirror}${grade}`;
  let done = built.get(key);
  if (done) return done;
  const plan: Layout = layouts[id];
  const flip = mirror ? -1 : 1;
  const turned = (list: readonly Point[]) => list.map(([x, y]) => [x, y * flip] as const);
  const points = smooth(turned(plan.points));
  const W = plan.width;
  const bare = makeTrack({ points, width: W });
  const L = bare.length;

  const road = smooth(turned(plan.cut.points), 3, true);
  const cut: Cut = { points: road, width: 9.5, from: project(bare, road[0]).s, to: project(bare, road[road.length - 1]).s };

  const ramps: Ramp[] = [],
    obstacles: (Vec & { r: number })[] = [],
    patches: (Vec & { r: number; kind: 'mud' | 'water' })[] = [],
    hazards: Hazard[] = [],
    pits: Pit[] = [],
    rings: Course['rings'] = [];
  const beside = (p: Vec & { angle: number }, off: number) => ({ x: p.x - Math.sin(p.angle) * off, y: p.y + Math.cos(p.angle) * off });

  /** Put one feature down, on a road `wide` across whose line is `at(d)`. */
  function lay(feature: Feature, at: (d: number) => Vec & { angle: number }, wide: number, n: number) {
    const side = (n % 2 ? 1 : -1) * flip;
    const ramp = (d: number, length: number, height: number, back: number, top = 0) => {
      const foot = at(d),
        lip = at(d + length);
      ramps.push({ x: foot.x, y: foot.y, angle: Math.atan2(lip.y - foot.y, lip.x - foot.x), length, width: wide + 1, height, back, top });
    };
    const spot = (d: number, across: number) => beside(at(d), (across * wide) / 2);
    const car = (d: number, across: number) => obstacles.push({ ...spot(d, across), r: 1.7 });
    const hazard = (kind: HazardKind, d: number, across: number, r: number, reach = 0, period = 0) =>
      hazards.push({ kind, ...spot(d, across), r, angle: at(d).angle, reach, period, phase: (n * 1.37) % Math.max(1, period) });
    switch (feature) {
      case 'kicker':
        return ramp(2, 9, 2.8, 8);
      case 'sky':
        return ramp(2, 12, 4.2, 11);
      case 'table':
        return ramp(2, 9, 3, 10, 14);
      case 'double':
        ramp(2, 7, 2.2, 4);
        return ramp(19, 7, 2.4, 9);
      case 'carjump':
        ramp(2, 9, 2.8, 2);
        for (const k of [0, 1, 2]) car(17 + k * 4.5, [-0.4, 0.05, 0.45][k] * side);
        return;
      case 'gap': {
        const long = 13 + grade;
        ramp(2, 11, 3.2, 0);
        const lip = at(13);
        pits.push({ x: lip.x + Math.cos(lip.angle) * 0.4, y: lip.y + Math.sin(lip.angle) * 0.4, angle: lip.angle, length: long, width: wide });
        ramp(13 + long, 1.2, 2.2, 11);
        rings.push({ ...spot(13 + long / 2, 0), angle: at(13 + long / 2).angle, z: 2.6 });
        return;
      }
      case 'cars':
        car(4, 0.55 * side);
        car(11, -0.1 * side);
        car(18, -0.6 * side);
        return;
      case 'barrels':
        // A pair together on one side, so there is one obvious way past.
        hazard('barrel', 5, 0.62 * side, 1.1);
        if (wide > 12) hazard('barrel', 7, 0.36 * side, 1.1);
        if (grade > 1) hazard('barrel', 15, -0.62 * side, 1.1);
        return;
      case 'fire':
        hazard('fire', 9, 0.42 * side, Math.min(3.2, wide * 0.24), 0, 4.2 - grade * 0.25);
        return;
      case 'ball':
        return void hazard('ball', 9, 0, 1.9, wide / 2 - 1.6, 5.4 - grade * 0.5);
      case 'roller':
        return void hazard('roller', 9, 0, 1.7, wide / 2 - 1.6, 6.4 - grade * 0.6);
      case 'oil':
        return void hazard('oil', 7, 0.38 * side, 3.2);
      case 'mud':
      case 'water':
        patches.push({ ...spot(9, 0.45 * side), r: wide * 0.3, kind: feature });
    }
  }

  // ---- The side road, with its one surprise in the middle.
  const shortcut = makeTrack({ points: road, width: cut.width });
  const length = shortcut.starts[road.length - 1];
  const long = plan.cut.feature === 'gap' ? 46 : needs[plan.cut.feature][0];
  lay(plan.cut.feature, (d) => pointAt(shortcut, (length - long) / 2 + d), cut.width, 1);

  // ---- Everything else, spread round the loop in the order listed.
  const bendAt = (s: number) => Math.abs(wrapAngle(pointAt(bare, s + 6).angle - pointAt(bare, s - 6).angle));
  const step = 2,
    cells = Math.floor(L / step);
  const bend = Array.from({ length: cells }, (_, i) => bendAt(i * step));
  // Keep clear: the grid, the mouths of the side road and anywhere another stretch comes through.
  const taken = Array.from({ length: cells }, (_, i) => {
    const s = i * step;
    if (s < 36 || s > L - 34) return true;
    if (Math.abs(s - cut.from) < 12 || Math.abs(s - cut.to) < 12) return true;
    const p = pointAt(bare, s);
    return points.some((q, k) => Math.hypot(q.x - p.x, q.y - p.y) < W * 0.75 && Math.min(Math.abs(bare.starts[k] - s), L - Math.abs(bare.starts[k] - s)) > 45);
  });
  const fits = (from: number, long: number, most: number) => {
    for (let i = from; i <= from + Math.ceil(long / step); i++) if (i >= cells || taken[i] || bend[i] > most) return false;
    return true;
  };
  // Longest first, so the jumps get the straights and the rest goes where it can.
  const order = plan.features.map((feature, n) => ({ feature, n })).sort((a, b) => needs[b.feature][0] - needs[a.feature][0]);
  for (const { feature, n } of order) {
    const [long, most] = needs[feature];
    const want = Math.round((36 + ((L - 100) * n) / plan.features.length) / step);
    let found: number | undefined;
    for (let off = 0; off < cells && found === undefined; off++) found = [want + off, want - off].find((i) => i >= 0 && fits(i, long, most));
    if (found === undefined) continue;
    for (let i = found - 2; i <= found + Math.ceil(long / step) + 2; i++) if (i >= 0 && i < cells) taken[i] = true;
    lay(feature, (d) => pointAt(bare, found * step + d), W, n);
  }

  // Cans and coins along the lap and down the side road.
  const pickups = Array.from({ length: 18 }, (_, i) => {
    const p = pointAt(bare, L * ((i + 0.6) / 18.5));
    return { ...beside(p, (((i * 7) % 5) - 2) * W * 0.17), kind: i % 3 === 1 ? ('nitro' as const) : ('cash' as const) };
  });
  pickups.push({ ...beside(pointAt(shortcut, length * 0.2), 0), kind: 'cash' }, { ...beside(pointAt(shortcut, length * 0.8), 0), kind: 'nitro' });

  done = { ...makeTrack({ points, width: W, ramps, obstacles, patches, pickups, cuts: [cut] }), hazards, pits, rings };
  built.set(key, done);
  return done;
}

/** Where a moving hazard is right now, and how fast it is crossing. */
export function hazardAt(h: Hazard, time: number) {
  if (!h.reach) return { x: h.x, y: h.y, side: 0, speed: 0 };
  const a = ((time + h.phase) / h.period) * Math.PI * 2;
  const side = Math.sin(a) * h.reach,
    speed = (Math.cos(a) * h.reach * Math.PI * 2) / h.period;
  return { x: h.x - Math.sin(h.angle) * side, y: h.y + Math.cos(h.angle) * side, side, speed };
}
/** 0 out, above 0 and below 1 about to light, 1 alight. */
export function fireAt(h: Hazard, time: number) {
  const t = (time + h.phase) % h.period,
    on = h.period * 0.42;
  return t < on ? 1 : t > h.period - 0.8 ? (t - (h.period - 0.8)) / 0.8 : 0;
}

/** The side road a truck is on, if it has left the main one for it. */
export function onCut(track: Track, t: Truck) {
  for (const cut of track.cuts) {
    if (t.s < cut.from - 30 || t.s > cut.to + 30) continue;
    const q = alongCut(cut, t);
    if (q.dist <= cut.width / 2 && project(track, t, t.s, track.width * 2).dist > track.width / 2 - 1) return { cut, ...q };
  }
}
/** A point `d` metres down a side road, carrying on along the loop past its end. */
export function cutPoint(track: Track, cut: Cut, run: number): Vec & { angle: number } {
  let gone = 0;
  for (let i = 0; i + 1 < cut.points.length; i++) {
    const p = cut.points[i],
      q = cut.points[i + 1];
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    if (run <= gone + len) {
      const k = Math.max(0, run - gone) / (len || 1);
      return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, angle: Math.atan2(q.y - p.y, q.x - p.x) };
    }
    gone += len;
  }
  return pointAt(track, cut.to + run - gone);
}
/** At the mouth of the side road and still lined up to take it. */
export function mouth(track: Track, t: Truck) {
  const cut = track.cuts[0];
  if (!cut) return;
  const into = cut.from - t.s;
  if (into < 26 && into > -45 && (into > 0 || alongCut(cut, t).dist < cut.width / 2 + 1)) return { cut, into };
}
/** The road `d` metres ahead of a truck, whichever one it is on. */
export function ahead(track: Track, t: Truck, d: number) {
  const side = onCut(track, t);
  return side ? cutPoint(track, side.cut, side.run + d) : pointAt(track, t.s + d);
}
