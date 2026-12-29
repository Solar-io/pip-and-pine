// The pass itself: rock shapes, fitting, clearing and the pack. Shared by the player and the computer.
import { range, seeded } from './grid';

export const cols = 9,
  rows = 15;
export type Point = [number, number];
export const rock = [
  ['##', '#.'],
  ['###', '..#', '..#'],
  ['##.', '.##', '.#.'],
  ['#.#', '###'],
  ['##'],
  ['.##', '##.', '#..'],
  ['.#.', '###', '.#.'],
];
/** The cell value of a row sent over in a race; rocks are 1 to rock.length. */
export const RUBBLE = rock.length + 1;
// Rotate inside a tight bounding box, then try small corrections at walls and ledges.
export const shapes = rock.map((pattern) => {
  let cells: Point[] = [];
  pattern.forEach((row, y) =>
    [...row].forEach((v, x) => {
      if (v === '#') cells.push([x, y]);
    }),
  );
  return range(4).map(() => {
    const current = cells;
    const bottom = Math.max(...cells.map((p) => p[1]));
    cells = current.map(([x, y]) => [bottom - y, x]);
    return current;
  });
});
export interface Side {
  board: number[];
  piece: number;
  bag: number[];
  seed: number;
}
export function fits(board: number[], piece: number, rotation: number, x: number, y: number) {
  return shapes[piece][rotation].every(
    ([u, v]) => x + u >= 0 && x + u < cols && y + v < rows && !board[(y + v) * cols + x + u],
  );
}
export function drop(board: number[], piece: number, rotation: number, x: number, y = 0) {
  while (fits(board, piece, rotation, x, y + 1)) y++;
  return y;
}
/** Sets a rock into the board, removes full rows and says how many went. */
export function settle(board: number[], piece: number, rotation: number, x: number, y: number) {
  for (const [u, v] of shapes[piece][rotation]) board[(y + v) * cols + x + u] = piece + 1;
  let cleared = 0;
  for (let row = 0; row < rows; row++) {
    if (board.slice(row * cols, (row + 1) * cols).every(Boolean)) {
      board.splice(row * cols, cols);
      board.unshift(...Array(cols).fill(0));
      cleared++;
    }
  }
  return cleared;
}
export function refill(s: Pick<Side, 'seed' | 'bag'>) {
  const rng = seeded(s.seed);
  const pool = range(rock.length);
  while (pool.length) s.bag.push(...pool.splice(rng.roll(pool.length), 1));
  s.seed = rng.seed;
}
export function draw(s: Side) {
  s.piece = s.bag.shift()!;
  if (!s.bag.length) refill(s);
}
