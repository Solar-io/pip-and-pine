// The pens Timber Climb is drawn with. Paths written out in full are parsed once and kept, so
// a frame costs strokes and fills only. Landscapes are printed to a sheet and need no keeping.
export type Brush = CanvasRenderingContext2D;
export type Ink = string | CanvasGradient;
export type Spot = readonly [number, number];
export const outline = '#291f25';

const kept = new Map<string, Path2D>();
let printing = false;
/** Print something that is drawn once and then copied. */
export function once(print: () => void) {
  printing = true;
  try {
    print();
  } finally {
    printing = false;
  }
}
function trace(d: string) {
  let path = kept.get(d);
  if (path) return path;
  path = new Path2D(d);
  if (!printing) {
    if (kept.size > 900) kept.clear();
    kept.set(d, path);
  }
  return path;
}
/** A cut paper shape, with an inked edge if it stands in front of the scenery. */
export function cut(c: Brush, ink: Ink, d: string, edge?: string, width = 1) {
  const path = trace(d);
  c.fillStyle = ink;
  c.fill(path);
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke(path);
  }
}
export function line(c: Brush, ink: Ink, width: number, d: string) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.stroke(trace(d));
}
/** For shapes that bend from frame to frame: no text to parse. */
export function poly(c: Brush, ink: Ink, spots: readonly Spot[], edge?: string, width = 1) {
  c.beginPath();
  spots.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = ink;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke();
  }
}
/** One straight stroke between two places that move. */
export function rule(c: Brush, ink: Ink, width: number, x0: number, y0: number, x1: number, y1: number) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}
export function bend(c: Brush, ink: Ink, width: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(cx, cy, x1, y1);
  c.stroke();
}
export function oval(c: Brush, ink: Ink, x: number, y: number, rx: number, ry = rx) {
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
  c.fill();
}
export function ring(c: Brush, ink: Ink, width: number, x: number, y: number, r: number, from = 0, to = Math.PI * 2) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), from, to);
  c.stroke();
}
export function wash(c: Brush, from: number, to: number, ...inks: string[]) {
  const g = c.createLinearGradient(0, from, 0, to);
  inks.forEach((ink, i) => g.addColorStop(i / (inks.length - 1), ink));
  return g;
}
export function halo(c: Brush, x: number, y: number, r: number, ink: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, ink);
  g.addColorStop(1, ink.slice(0, 7) + '00');
  oval(c, g, x, y, r);
}
/** Draw in a corner of its own, then put the paper back. */
export function placed(c: Brush, x: number, y: number, draw: () => void, sx = 1, sy = sx, turn = 0) {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  draw();
  c.restore();
}
/** The same number from 0 to 1 for the same place, wherever painting starts. */
export function rnd(n: number, salt = 0) {
  let h = (Math.imul(n | 0, 374761393) + Math.imul(salt | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const ease = (t: number) => t * t * (3 - 2 * t);
export const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
