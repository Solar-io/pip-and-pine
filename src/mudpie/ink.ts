// Paper, grain and colour. Every picture here is drawn in code at the size it is shown.
import { sow } from '../surround';

export type Brush = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const LIFT = 0.56; // how far a metre of height climbs the screen, in metres
export const key = '#2b1812'; // the dark line round anything that matters

const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const pad = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
export function mix(a: string, b: string, t: number): string {
  const [p, q] = [parse(a), parse(b)];
  return '#' + p.map((v, i) => pad(v + (q[i] - v) * t)).join('');
}
export const darker = (hex: string, t: number) => mix(hex, '#1c0f14', t);
export const lighter = (hex: string, t: number) => mix(hex, '#fff6dc', t);
export const fade = (hex: string, alpha: number) => hex + pad(alpha * 255);

export function sheet(width: number, height: number): [HTMLCanvasElement, Brush] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return [canvas, canvas.getContext('2d')!];
}
export function disc(c: Brush, x: number, y: number, r: number, ink?: string) {
  if (ink) c.fillStyle = ink;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fill();
}
export function oval(c: Brush, x: number, y: number, rx: number, ry: number, ink?: string, turn = 0) {
  if (ink) c.fillStyle = ink;
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU);
  c.fill();
}
export function shape(c: Brush, points: number[], ink?: string) {
  if (ink) c.fillStyle = ink;
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
}
/** A lumpy closed outline, the way a puddle or a treetop is never a circle. */
export function blob(c: Brush, x: number, y: number, rx: number, ry: number, rough: number, seed: number, ink?: string) {
  if (ink) c.fillStyle = ink;
  const next = sow(seed * 7919 + 13);
  const n = 11;
  const rim = Array.from({ length: n }, (_, i) => {
    const r = 1 + (next() - 0.5) * rough,
      a = (i / n) * TAU;
    return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r];
  });
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const [ax, ay] = rim[i % n],
      [bx, by] = rim[(i + 1) % n];
    if (i) c.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
    else c.moveTo((ax + bx) / 2, (ay + by) / 2);
  }
  c.closePath();
  c.fill();
}

/** Standing water finds a level: a slow, smooth outline with no corners in it. */
export function pond(c: Brush, x: number, y: number, rx: number, ry: number, rough: number, seed: number, ink?: string) {
  if (ink) c.fillStyle = ink;
  const next = sow(seed * 7919 + 13);
  const [a, b, d] = [next() * TAU, next() * TAU, next() * TAU];
  c.beginPath();
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * TAU;
    const r = 1 + rough * (Math.sin(t * 2 + a) * 0.3 + Math.sin(t * 3 + b) * 0.26 + Math.sin(t * 5 + d) * 0.12);
    c.lineTo(x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r);
  }
  c.closePath();
  c.fill();
}

// Two seamless tiles of light and shade, laid over flat colour: one like coarse earth, one like slow cloud.
const tiles = new Map<string, HTMLCanvasElement>();
export function tile(kind: 'grit' | 'cloud'): HTMLCanvasElement {
  const found = tiles.get(kind);
  if (found) return found;
  const size = 192;
  const [canvas, c] = sheet(size, size);
  const image = c.createImageData(size, size);
  const next = sow(kind === 'grit' ? 41 : 97);
  const layers = (kind === 'grit' ? [[96, 0.5], [48, 0.3], [24, 0.3]] : [[3, 0.6], [6, 0.35], [12, 0.18]]).map(([cells, weight]) => ({
    cells, weight, field: Float32Array.from({ length: cells * cells }, () => next() * 2 - 1),
  }));
  const ease = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let v = kind === 'grit' ? (next() - 0.5) * 0.55 : 0;
      for (const { cells, weight, field } of layers) {
        const fx = (x / size) * cells,
          fy = (y / size) * cells;
        const ix = Math.floor(fx),
          iy = Math.floor(fy),
          tx = ease(fx - ix),
          ty = ease(fy - iy);
        const at = (a: number, b: number) => field[(a % cells) + (b % cells) * cells];
        v += weight * ((at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty);
      }
      const i = (x + y * size) * 4;
      const light = v > 0;
      image.data[i] = light ? 255 : 38;
      image.data[i + 1] = light ? 236 : 18;
      image.data[i + 2] = light ? 200 : 16;
      image.data[i + 3] = Math.min(255, Math.abs(v) * (kind === 'grit' ? 150 : 170));
    }
  c.putImageData(image, 0, 0);
  tiles.set(kind, canvas);
  return canvas;
}
/** Lay a tile over whatever is painted already; `scale` is CSS pixels to the texel. */
export function weave(c: Brush, kind: 'grit' | 'cloud', scale: number, alpha: number, w: number, h: number) {
  const pattern = c.createPattern(tile(kind), 'repeat');
  if (!pattern) return;
  c.save();
  c.globalAlpha = alpha;
  c.scale(scale, scale);
  c.fillStyle = pattern;
  c.fillRect(-1, -1, w / scale + 2, h / scale + 2);
  c.restore();
}
/** A soft round smudge of one colour, kept for reuse. */
const smudges = new Map<string, HTMLCanvasElement>();
export function smudge(ink: string): HTMLCanvasElement {
  const found = smudges.get(ink);
  if (found) return found;
  const [canvas, c] = sheet(48, 48);
  const next = sow(parse(ink)[0] * 31 + parse(ink)[2]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU,
      d = i ? 5 + next() * 7 : 0;
    const x = 24 + Math.cos(a) * d,
      y = 24 + Math.sin(a) * d,
      r = 9 + next() * 4;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, fade(ink, 0.5));
    g.addColorStop(1, fade(ink, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, 48, 48);
  }
  smudges.set(ink, canvas);
  return canvas;
}
