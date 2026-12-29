// The Fleet Hunt chart: where ships may lie, how one is moved, and what the shots have done to them.
import type { Mode, Seat } from './contract';
import { ships } from './fleet-art';

export const lengths = ships.map((ship) => ship.size);
export const label = (n: number) => 'ABCDEFGH'[n % 8] + (Math.floor(n / 8) + 1);
export type Fleet = { fleets: number[][][]; shots: number[][]; seat: Seat; setup?: Mode };
/** Move one ship during setup: `at` is its first square, running across or down from there. */
export type Berth = { ship: number; at: number; down: boolean };
export type FleetAction = number | 'ready' | 'randomize' | Berth;

export const cells = Array.from({ length: 64 }, (_, i) => i);
export const onChart = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < 64;

/** The squares a ship would cover, or null if any would leave the chart. */
export function berth(size: number, at: number, down: boolean): number[] | null {
  if (!onChart(at)) return null;
  const line = down ? Math.floor(at / 8) : at % 8;
  return line + size > 8 ? null : Array.from({ length: size }, (_, k) => at + k * (down ? 8 : 1));
}
export const isDown = (squares: number[]) => squares[1] - squares[0] === 8;
/** Room for ship `n` on these squares, ignoring where it lies now. Touching is fine; sharing a square is not. */
export const clear = (fleet: number[][], n: number, squares: number[]) =>
  fleet.every((other, i) => i === n || !other.some((v) => squares.includes(v)));
const room = (fleet: number[][], n: number, at: number, down: boolean) => {
  const squares = berth(fleet[n].length, at, down);
  return !!squares && clear(fleet, n, squares);
};

/** Turn a ship on one of its own squares, disturbing its middle as little as possible. */
export function turnShip(fleet: number[][], n: number): Berth | null {
  const now = fleet[n], down = !isDown(now), step = down ? 8 : 1;
  const middle = (squares: number[]) => [0, 1].map((axis) =>
    squares.reduce((sum, v) => sum + (axis ? v >> 3 : v % 8), 0) / squares.length);
  const [x, y] = middle(now);
  return now
    .flatMap((pivot) => now.map((_, k) => pivot - k * step))
    .filter((at) => room(fleet, n, at, down) && berth(now.length, at, down)!.some((v) => now.includes(v)))
    .map((at) => {
      const [a, b] = middle(berth(now.length, at, down)!);
      return { at, far: (a - x) ** 2 + (b - y) ** 2 };
    })
    .sort((a, b) => a.far - b.far)
    .map(({ at }) => ({ ship: n, at, down }))[0] ?? null;
}
/** One square along, or past a ship in the way to the next open water. */
export function nudgeShip(fleet: number[][], n: number, dx: number, dy: number): Berth | null {
  const [at] = fleet[n], down = isDown(fleet[n]);
  for (let k = 1; k < 8; k++) {
    const x = (at % 8) + dx * k, y = (at >> 3) + dy * k;
    if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    if (room(fleet, n, y * 8 + x, down)) return { ship: n, at: y * 8 + x, down };
  }
  return null;
}
/** Put a ship on a tapped square, bow first where it fits, turning it only if it has to. */
export function sendShip(fleet: number[][], n: number, square: number): Berth | null {
  const now = isDown(fleet[n]);
  for (const down of [now, !now])
    for (let k = 0; k < fleet[n].length; k++) {
      const at = square - k * (down ? 8 : 1);
      if (room(fleet, n, at, down) && berth(fleet[n].length, at, down)!.includes(square)) return { ship: n, at, down };
    }
  return null;
}
export const isSunk = (ship: number[], fired: number[]) => ship.every((v) => fired.includes(v));
export function afloat(s: Fleet, seat: number) {
  return s.fleets[seat].filter((ship) => !isSunk(ship, s.shots[1 - seat])).length;
}
