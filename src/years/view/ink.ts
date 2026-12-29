// The runner's drawing helpers, plus what these pictures add: outlines without a fill and turned ovals.
import { cut as fill, type Brush, type Ink } from '../../runner/ink';

export { glow, grain, line, poly, wash } from '../../runner/ink';
export type { Brush, Ink };

const outlines = new Map<string, Path2D>();
/** A fixed SVG path, filled, outlined or both. */
export function cut(c: Brush, ink: Ink | null, d: string, edge?: string, width = 1) {
  if (ink) return fill(c, ink, d, edge, width);
  let p = outlines.get(d);
  if (!p) outlines.set(d, (p = new Path2D(d)));
  c.lineWidth = width;
  c.strokeStyle = edge!;
  c.stroke(p);
}
export function oval(c: Brush, ink: Ink, x: number, y: number, rx: number, ry = rx, turn = 0) {
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fill();
}
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => t * t * (3 - 2 * t);
