import type { Ink } from '../action/kit';

// Shared brushwork. All light sources are painted into the illustration; no live blur filters.
export const dark = '#101c30', bone = '#fffae4', brass = '#ffca57', ice = '#95ffef';
export const tau = Math.PI * 2;
type Paint = string | CanvasGradient;

export function tint(c: Ink, x: number, y: number, u: number, v: number, ...colors: string[]): Paint {
  const g = c.createLinearGradient?.(x, y, u, v);
  if (!g?.addColorStop) return colors[0]; // non-DOM test canvases
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
export function light(c: Ink, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient?.(x, y, 0, x, y, r);
  if (!g?.addColorStop) return;
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function slab(c: Ink, color: Paint, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
export function cut(c: Ink, fill: Paint, edge: string, w: number, ...coords: number[]) {
  c.beginPath();
  c.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
  c.closePath();
  finish(c, fill, edge, w);
}
export function finish(c: Ink, fill: Paint, edge: string, w: number) {
  c.fillStyle = fill;
  c.fill();
  if (!w) return;
  c.strokeStyle = edge;
  c.lineJoin = 'round';
  c.lineWidth = w;
  c.stroke();
}
export function mirror(c: Ink, paint: (side: number) => void) {
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    paint(side);
    c.restore();
  }
}
