// Where everything stands. One drawing, 1000 wide and HEIGHT tall; the page scales it to fit.
// Corner 0 is the near left, and play runs clockwise from there.
import type { Corner, Progress, Seat, Shown } from '../types';

export interface Spot {
  x: number;
  y: number;
}
export const WIDTH = 1000;
export const HEIGHT = 1110;
/** The middle of the loop, and so of the dome. */
export const HUB: Spot = { x: 500, y: 652 };

const LEG = 7;
export const LOOP = 4 * LEG;
export const NEST = LOOP; // progress of the first nest place
export const PIECES = 4;

const RX = 410;
const RY = 336;
const SQUARE = 2 / 2.5; // 1 would be an ellipse; smaller pushes the corners out

const curve = (angle: number): Spot => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: Math.sign(c) * Math.abs(c) ** SQUARE, y: Math.sign(s) * Math.abs(s) ** SQUARE };
};
const FINE = 240;
// Each side of the loop is walked in even steps, so every stone is the same hop from the next.
const sides = [0, 1, 2, 3].map((corner) => {
  const points: (Spot & { along: number })[] = [];
  for (let i = 0; i <= FINE; i++) {
    const p = curve((0.75 + corner / 2 + i / FINE / 2) * Math.PI);
    const last = points[i - 1];
    points.push({ ...p, along: last ? last.along + Math.hypot((p.x - last.x) * RX, (p.y - last.y) * RY) : 0 });
  }
  return points;
});
/** A point on the loop, `t` sides on from corner 0, drawn in towards the dome by `reach`. */
function around(t: number, reach = 1): Spot {
  const turn = ((t % 4) + 4) % 4;
  const side = sides[Math.floor(turn)];
  const want = (turn % 1) * side[FINE].along;
  const p = side.find((q) => q.along >= want)!;
  return { x: HUB.x + p.x * RX * reach, y: HUB.y + p.y * RY * reach };
}

export const STONES: Spot[] = Array.from({ length: LOOP }, (_, i) => around(i / LEG));
/** Each nest curls in towards the dome from the last stone of its road. */
export const NESTS: Spot[][] = [0, 1, 2, 3].map((corner) =>
  Array.from({ length: PIECES }, (_, i) => around(corner - 0.1 + i * 0.165, 0.775 - i * 0.052)),
);
const mirrored = (spots: Spot[]) => spots.map((p) => ({ x: WIDTH - p.x, y: p.y }));
const near = [{ x: 47, y: 978 }, { x: 128, y: 996 }, { x: 52, y: 1064 }, { x: 136, y: 1080 }];
const far = [{ x: 142, y: 236 }, { x: 58, y: 246 }, { x: 134, y: 318 }, { x: 48, y: 330 }];
export const CAMPS: Spot[][] = [near, far, mirrored(far), mirrored(near)];

export const stoneAt = (corner: Corner, at: Progress) => (corner * LEG + at) % LOOP;
/** Where a piece's feet go. In camp every piece keeps its own place. */
export function spot(corner: Corner, piece: number, at: Progress): Spot {
  if (at < 0) return CAMPS[corner][piece];
  return at < NEST ? STONES[stoneAt(corner, at)] : NESTS[corner][at - NEST];
}
export const nested = (board: Shown, seat: Seat) => board.pieces[seat].filter((at) => at >= NEST).length;
