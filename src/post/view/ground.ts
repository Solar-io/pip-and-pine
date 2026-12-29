// Where everything stands, in hundredths of a square. (0, 0) is the top left corner of the grid,
// the trail is 800 by 800, the sky is above it and the depot below.
import type { Spot } from '../types';

export const SIZE = 800;
export const SUMMIT = 64;
export const SAFE = 59;
export const SKY = 128;
export const DEPOT = 116;

export interface Point { x: number; y: number }
export const cell = (spot: Spot) => {
  const row = Math.floor((spot - 1) / 8);
  const step = (spot - 1) % 8;
  return { row, col: row % 2 ? 7 - step : step };
};
/** Top left corner of a square. */
export const corner = (spot: Spot): Point => {
  const { row, col } = cell(spot);
  return { x: col * 100, y: (7 - row) * 100 };
};
/** Where a courier's feet go: right of the number, which stays readable. */
export const foot = (spot: Spot): Point => {
  const { x, y } = corner(spot);
  return { x: x + 57, y: y + 73 };
};
/** Where ladders and chutes begin and end. */
export const anchor = (spot: Spot): Point => {
  const { x, y } = corner(spot);
  return { x: x + 57, y: y + 47 };
};

/** Points down a chute, evenly spaced: a lazy S that stays on the board. */
export function curve(top: Spot, bottom: Spot): Point[] {
  const a = anchor(top);
  const b = anchor(bottom);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const long = Math.hypot(dx, dy);
  // A steep chute snakes; a long shallow one bows once and rolls out.
  const bend = Math.min(130, 62 + long * 0.12) * (top % 2 ? 1 : -1);
  const nx = (-dy / long) * bend;
  const ny = (dx / long) * bend;
  const keep = (v: number) => Math.min(SIZE - 34, Math.max(34, v));
  const c1 = { x: keep(a.x + dx * 0.3 + nx), y: a.y + dy * 0.3 + ny };
  const c2 = { x: keep(a.x + dx * 0.7 - nx), y: a.y + dy * 0.7 - ny };
  return Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    const u = 1 - t;
    const at = (p: number, q: number, r: number, s: number) => u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * r + t * t * t * s;
    return { x: at(a.x, c1.x, c2.x, b.x), y: at(a.y, c1.y, c2.y, b.y) };
  });
}
export function along(points: Point[], part: number): Point & { lean: number } {
  const at = Math.min(0.9999, Math.max(0, part)) * (points.length - 1);
  const i = Math.floor(at);
  const [p, q] = [points[i], points[i + 1]];
  const t = at - i;
  return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, lean: Math.atan2(q.x - p.x, q.y - p.y) };
}
