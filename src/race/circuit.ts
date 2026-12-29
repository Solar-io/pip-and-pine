import type { Point } from './grid';

export const lap = 960,
  finish = 3 * lap;
export type Feature = {
  at: number;
  lane: number;
  kind: 'ramp' | 'boost' | 'shield' | 'box' | 'rock' | 'pad';
};
export const reach = 0.23; // half of interaction width in normalized lanes
export interface Sample extends Point {
  heading: number; // radians, 0 faces +z, positive right turn
  grade: number; // rise/run
  bend: number; // signed curvature, positive turns right, normalized to [-1,1]
  width: number; // half width in metres
}
export interface Course {
  name: string;
  features: Feature[]; // repeat every lap
  line: Sample[]; // one sample per metre, no duplicate end
}

// A uniform cubic B-spline makes a smooth closed loop even at the timing stripe.
// Resample by horizontal arc length so bends, speed, map and camera agree.
function build(name: string, knots: number[][], features: Feature[]): Course {
  const raw: Point[] = [],
    arc = [0];
  for (let i = 0; i <= knots.length * 128; i++) {
    const k = i >> 7,
      t = (i % 128) / 128,
      u = 1 - t;
    const axis = (a: number) => {
      const v = (j: number) => knots[(k + j) % knots.length][a];
      return (
        (u ** 3 * v(0) +
          (4 - 6 * t * t + 3 * t ** 3) * v(1) +
          (4 - 6 * u * u + 3 * u ** 3) * v(2) +
          t ** 3 * v(3)) /
        6
      );
    };
    const p = { x: axis(0), y: axis(1), z: axis(2) };
    if (i) arc.push(arc[i - 1] + Math.hypot(p.x - raw[i - 1].x, p.z - raw[i - 1].z));
    raw.push(p);
  }
  const scale = lap / arc[arc.length - 1];
  let j = 1;
  const points = Array.from({ length: lap }, (_, i) => {
    const d = i / scale;
    while (arc[j] < d) j++;
    const a = raw[j - 1],
      b = raw[j],
      f = (d - arc[j - 1]) / (arc[j] - arc[j - 1]);
    return {
      x: (a.x + (b.x - a.x) * f) * scale,
      z: (a.z + (b.z - a.z) * f) * scale,
      y: a.y + (b.y - a.y) * f,
    };
  });
  const line = points.map((p, i) => {
    const a = points[(i + lap - 1) % lap],
      b = points[(i + 1) % lap];
    const heading = Math.atan2(b.x - a.x, b.z - a.z);
    const curve = (b.x + a.x - 2 * p.x) * Math.cos(heading) - (b.z + a.z - 2 * p.z) * Math.sin(heading);
    return { ...p, heading, grade: (b.y - a.y) / 2, bend: Math.max(-1, Math.min(1, curve * 32)), width: 9 };
  });
  return { name, line, features: features.sort((a, b) => a.at - b.at) };
}
export const courses: Course[] = [
  build(
    'Orchard Pass',
    [
      [0, 0, -80],
      [0, 0, 0],
      [0, 1, 105],
      [68, 14, 161],
      [173, 20, 154],
      [149, 14, 55],
      [249, 7, 79],
      [297, 1, 22],
      [266, -6, -70],
      [204, -5, -154],
      [87, 10, -115],
      [34, 5, -167],
    ],
    [
      { at: 46, lane: 0, kind: 'boost' },
      { at: 46, lane: -0.65, kind: 'shield' },
      { at: 100, lane: 0.53, kind: 'ramp' },
      { at: 116, lane: 0.53, kind: 'rock' },
      { at: 115, lane: -0.55, kind: 'box' },
      { at: 198, lane: -0.64, kind: 'pad' },
      { at: 210, lane: 0.46, kind: 'shield' },
      { at: 266, lane: 0, kind: 'rock' },
      { at: 282, lane: 0.64, kind: 'boost' },
      { at: 357, lane: -0.55, kind: 'box' },
      { at: 357, lane: 0.55, kind: 'pad' },
      { at: 421, lane: -0.48, kind: 'ramp' },
      { at: 438, lane: -0.5, kind: 'rock' },
      { at: 445, lane: 0.48, kind: 'shield' },
      { at: 510, lane: 0.4, kind: 'boost' },
      { at: 570, lane: -0.62, kind: 'pad' },
      { at: 650, lane: 0.5, kind: 'rock' },
      { at: 650, lane: -0.5, kind: 'box' },
      { at: 714, lane: 0, kind: 'ramp' },
      { at: 731, lane: 0, kind: 'rock' },
      { at: 732, lane: -0.62, kind: 'boost' },
      { at: 803, lane: 0.6, kind: 'pad' },
      { at: 873, lane: -0.6, kind: 'shield' },
      { at: 873, lane: 0.6, kind: 'box' },
      { at: 925, lane: 0, kind: 'box' },
    ],
  ),
  // Counterclockwise coastal sweep, interrupted by a return around the headland.
  build(
    'Saltwind Quay',
    [
      [0, 1, -62],
      [0, 2, 0],
      [0, 3, 105],
      [-46, 1, 149],
      [-116, 1, 143],
      [-121, 8, 44],
      [-176, 17, 4],
      [-234, 14, 84],
      [-305, 1, 81],
      [-327, 1, 3],
      [-303, 3, -92],
      [-240, 1, -113],
      [-104, 2, -115],
    ],
    [
      { at: 36, lane: -0.46, kind: 'boost' },
      { at: 36, lane: 0.5, kind: 'box' },
      { at: 102, lane: -0.58, kind: 'rock' },
      { at: 107, lane: 0.34, kind: 'shield' },
      { at: 146, lane: -0.52, kind: 'pad' },
      { at: 199, lane: 0.6, kind: 'ramp' },
      { at: 214, lane: 0.62, kind: 'rock' },
      { at: 218, lane: -0.55, kind: 'boost' },
      { at: 266, lane: 0.6, kind: 'box' },
      { at: 319, lane: -0.51, kind: 'shield' },
      { at: 362, lane: 0, kind: 'pad' },
      { at: 403, lane: -0.6, kind: 'rock' },
      { at: 456, lane: 0.56, kind: 'boost' },
      { at: 511, lane: 0, kind: 'ramp' },
      { at: 527, lane: 0, kind: 'rock' },
      { at: 531, lane: -0.58, kind: 'pad' },
      { at: 598, lane: -0.5, kind: 'shield' },
      { at: 598, lane: 0.55, kind: 'box' },
      { at: 674, lane: 0.6, kind: 'rock' },
      { at: 706, lane: 0.32, kind: 'pad' },
      { at: 762, lane: 0.5, kind: 'ramp' },
      { at: 779, lane: 0.52, kind: 'rock' },
      { at: 824, lane: -0.48, kind: 'box' },
      { at: 862, lane: 0.48, kind: 'box' },
      { at: 925, lane: -0.5, kind: 'pad' },
    ],
  ),
  // Twin switchbacks climb a high mesa, then a long descending left-hander.
  build(
    'Copper Gorge',
    [
      [0, 1, -85],
      [0, 0, 0],
      [0, 5, 95],
      [55, 12, 128],
      [125, 20, 75],
      [198, 28, 134],
      [269, 31, 81],
      [269, 20, 8],
      [158, 15, 11],
      [106, 7, -39],
      [153, 1, -113],
      [85, -4, -154],
      [12, -3, -155],
    ],
    [
      { at: 48, lane: 0.45, kind: 'pad' },
      { at: 50, lane: -0.5, kind: 'shield' },
      { at: 96, lane: 0, kind: 'rock' },
      { at: 141, lane: 0.62, kind: 'boost' },
      { at: 223, lane: -0.6, kind: 'pad' },
      { at: 248, lane: 0.59, kind: 'box' },
      { at: 286, lane: 0, kind: 'ramp' },
      { at: 301, lane: 0, kind: 'rock' },
      { at: 349, lane: 0.62, kind: 'shield' },
      { at: 389, lane: -0.62, kind: 'boost' },
      { at: 431, lane: 0.55, kind: 'ramp' },
      { at: 447, lane: 0.55, kind: 'rock' },
      { at: 456, lane: -0.42, kind: 'box' },
      { at: 514, lane: 0, kind: 'pad' },
      { at: 580, lane: -0.62, kind: 'shield' },
      { at: 617, lane: 0.61, kind: 'pad' },
      { at: 684, lane: 0, kind: 'rock' },
      { at: 732, lane: 0.52, kind: 'box' },
      { at: 767, lane: -0.64, kind: 'box' },
      { at: 813, lane: 0.62, kind: 'rock' },
      { at: 853, lane: -0.54, kind: 'ramp' },
      { at: 868, lane: -0.54, kind: 'rock' },
      { at: 909, lane: 0.52, kind: 'shield' },
      { at: 931, lane: 0, kind: 'pad' },
    ],
  ),
  // Three high points, an offset chicane and a final double-apex hairpin.
  build(
    'Aurora Ridge',
    [
      [0, 0, -77],
      [0, 0, 0],
      [0, 14, 67],
      [-64, 19, 121],
      [2, 20, 173],
      [84, 8, 177],
      [107, 1, 84],
      [184, -5, 93],
      [246, 4, 41],
      [216, 17, -40],
      [255, 22, -122],
      [163, 9, -151],
      [89, 4, -86],
      [54, 1, -159],
      [0, 2, -153],
    ],
    [
      { at: 38, lane: 0.5, kind: 'shield' },
      { at: 38, lane: -0.5, kind: 'boost' },
      { at: 86, lane: 0, kind: 'ramp' },
      { at: 102, lane: 0, kind: 'rock' },
      { at: 146, lane: 0.56, kind: 'box' },
      { at: 186, lane: -0.61, kind: 'pad' },
      { at: 243, lane: 0.51, kind: 'rock' },
      { at: 272, lane: -0.51, kind: 'boost' },
      { at: 335, lane: 0.55, kind: 'ramp' },
      { at: 349, lane: 0.55, kind: 'rock' },
      { at: 349, lane: -0.62, kind: 'shield' },
      { at: 402, lane: 0, kind: 'box' },
      { at: 451, lane: -0.53, kind: 'pad' },
      { at: 497, lane: 0.4, kind: 'boost' },
      { at: 544, lane: -0.22, kind: 'rock' },
      { at: 581, lane: 0.61, kind: 'shield' },
      { at: 628, lane: -0.57, kind: 'ramp' },
      { at: 644, lane: -0.57, kind: 'rock' },
      { at: 647, lane: 0.5, kind: 'boost' },
      { at: 701, lane: 0.61, kind: 'pad' },
      { at: 769, lane: -0.53, kind: 'box' },
      { at: 786, lane: 0.54, kind: 'rock' },
      { at: 842, lane: -0.48, kind: 'shield' },
      { at: 885, lane: 0, kind: 'ramp' },
      { at: 900, lane: 0, kind: 'rock' },
      { at: 912, lane: 0.61, kind: 'box' },
    ],
  ),
];
export function sample(course: number, distance: number): Sample {
  const d = ((distance % lap) + lap) % lap,
    i = Math.floor(d),
    f = d - i;
  const line = courses[course].line,
    a = line[i],
    b = line[(i + 1) % lap];
  let turn = b.heading - a.heading;
  if (turn > Math.PI) turn -= 2 * Math.PI;
  if (turn < -Math.PI) turn += 2 * Math.PI;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    heading: a.heading + turn * f,
    grade: a.grade + (b.grade - a.grade) * f,
    bend: a.bend + (b.bend - a.bend) * f,
    width: a.width,
  };
}
