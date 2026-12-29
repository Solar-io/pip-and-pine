// Where the ribbon runs. Two drawings of the same wood: `wide` fits a desktop in one look, `tall`
// climbs a phone screen from the meadow to the night sky. Spaces sit at equal steps along the
// ribbon, so the rules can change its length without redrawing anything here.
import type { Place, Space } from '../types';

export type Shape = 'wide' | 'tall';
export interface Point {
  x: number;
  y: number;
}
export interface Spot extends Point {
  /** Direction of travel over the ground, as a unit vector. */
  dx: number;
  dy: number;
}
export interface Way {
  shape: Shape;
  width: number;
  height: number;
  pitch: number; // ribbon from one space to the next
  at(space: number): Spot; // fractions fall between two spaces
}

/** The ground is seen from above at a slant: depth is drawn this much shorter. */
export const SLANT = 0.84;
export const RIBBON = 56;

// Corners of each path, joined into one smooth curve. The first is the start, the last the finish.
const CORNERS: Record<Shape, { size: [number, number]; path: number[] }> = {
  wide: {
    size: [1400, 1160],
    path: [
      110, 1078, 210, 1092, 318, 1062, 334, 985, 402, 942, 474, 985, 494, 1062, 590, 1098, 710, 1054, 850, 1050, 980, 1094, 1110, 1084,
      1235, 1040, 1322, 965, 1300, 872, 1190, 832, 1080, 862, 990, 850, 930, 790, 905, 712, 828, 676, 745, 682, 690, 736, 664, 812, 560, 858,
      400, 832, 240, 850, 122, 800, 88, 706, 160, 636, 310, 660, 460, 612, 620, 568, 800, 566, 960, 612, 1120, 622, 1270, 590,
      1322, 500, 1250, 434, 1110, 452, 970, 472, 850, 430, 715, 420,
    ],
  },
  tall: {
    size: [640, 2380],
    path: [
      135, 2292, 250, 2292, 370, 2268, 446, 2185, 370, 2105, 240, 2108, 120, 2080, 74, 1988, 140, 1906, 270, 1926, 400, 1888, 510, 1890,
      576, 1792, 530, 1692, 410, 1652, 290, 1704, 160, 1672, 76, 1548, 130, 1432, 270, 1404, 420, 1430, 540, 1386, 574, 1290, 500, 1208,
      360, 1236, 210, 1200, 90, 1140, 74, 1040, 150, 964, 290, 992, 440, 950, 552, 922, 574, 830, 490, 756, 340, 786, 190, 760,
      92, 710, 86, 612, 160, 546, 260, 552, 325, 505,
    ],
  },
};

/** Centripetal enough for hand-placed corners: a Catmull-Rom curve sampled into short steps. */
function curve(list: number[]): Point[] {
  const p = (i: number) => {
    const k = Math.max(0, Math.min(list.length / 2 - 1, i));
    return { x: list[k * 2], y: list[k * 2 + 1] / SLANT };
  };
  const out: Point[] = [p(0)];
  for (let i = 0; i < list.length / 2 - 1; i++) {
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    for (let s = 1; s <= 24; s++) {
      const t = s / 24;
      const mix = (k: 'x' | 'y') =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push({ x: mix('x'), y: mix('y') });
    }
  }
  return out;
}

export function lay(shape: Shape, spaces: number): Way {
  const { size, path } = CORNERS[shape];
  const line = curve(path);
  const run = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y));
  const pitch = run[run.length - 1] / (spaces - 1);
  return {
    shape,
    width: size[0],
    height: size[1],
    pitch,
    at(space) {
      const want = Math.max(0, Math.min(run[run.length - 1], space * pitch));
      let lo = 0;
      let hi = run.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (run[mid] <= want) lo = mid;
        else hi = mid;
      }
      const t = (want - run[lo]) / (run[hi] - run[lo]);
      const a = line[lo];
      const b = line[hi];
      const long = Math.hypot(b.x - a.x, b.y - a.y);
      return { x: a.x + (b.x - a.x) * t, y: (a.y + (b.y - a.y) * t) * SLANT, dx: (b.x - a.x) / long, dy: (b.y - a.y) / long };
    },
  };
}

/** A point `side` units to the right of the direction of travel, as drawn. */
export const beside = (s: Spot, side: number): Point => ({ x: s.x - s.dy * side, y: s.y + s.dx * side * SLANT });

export const placeAt = (spaces: readonly Space[], place: Place) => spaces.findIndex((s) => s.place === place);
