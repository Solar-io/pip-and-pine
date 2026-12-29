import { coal, tau, type Brush, type Ink } from './ink';

// Every creature is cut once into a strip of poses, then stamped. A sea of fifty fish
// costs fifty stamps a frame, not fifty drawings.
export type Box = [left: number, top: number, right: number, bottom: number];
export type Pose = (c: Brush, turn: number) => void; // turn runs 0 to 1 through one beat
const density = 2.5;
const sheets = new Map<string, HTMLCanvasElement>();

/** `haze` stamps the same poses sunk in one flat ink, for whatever is out of reach. */
export function stamp(c: Brush, name: string, box: Box, frames: number, turn: number, draw: Pose, haze = '') {
  const [l, t, r, b] = box,
    i = ((Math.floor(turn * frames) % frames) + frames) % frames;
  if (typeof document === 'undefined') return draw(c, i / frames);
  const w = Math.ceil((r - l) * density),
    h = Math.ceil((b - t) * density);
  const key = name + haze;
  let sheet = sheets.get(key);
  if (!sheet) {
    sheet = document.createElement('canvas');
    sheet.width = w * frames;
    sheet.height = h;
    const s = sheet.getContext('2d')!;
    for (let f = 0; f < frames; f++) {
      s.save();
      s.beginPath();
      s.rect(f * w, 0, w, h);
      s.clip();
      s.translate(f * w, 0);
      s.scale(density, density);
      s.translate(-l, -t);
      draw(s, f / frames);
      s.restore();
    }
    if (haze) {
      s.globalCompositeOperation = 'source-atop';
      s.fillStyle = haze;
      s.fillRect(0, 0, sheet.width, sheet.height);
    }
    sheets.set(key, sheet);
  }
  c.drawImage(sheet, i * w, 0, w, h, l, t, w / density, h / density);
}

export interface Move {
  x?: number;
  y?: number;
  turn?: number; // radians
  sx?: number;
  sy?: number;
}
export type Part = Path2D;
const known = new Map<string, Path2D>();
/** A knife-cut shape, moved into place. */
export function part(d: string, m?: Move): Part {
  let p = known.get(d);
  if (!p) known.set(d, (p = new Path2D(d)));
  if (!m) return p;
  const q = new Path2D();
  q.addPath(p, new DOMMatrix().translateSelf(m.x ?? 0, m.y ?? 0).rotateSelf(((m.turn ?? 0) * 360) / tau).scaleSelf(m.sx ?? 1, m.sy ?? 1));
  return q;
}
export const fill = (c: Brush, ink: Ink, ...parts: Part[]) => {
  c.fillStyle = ink;
  for (const p of parts) c.fill(p);
};
/** Pale rims are fish, hot rims are trouble: the one rule the player has to learn. */
export function rim(c: Brush, glowing: string, parts: Part[], width = 3) {
  c.lineJoin = c.lineCap = 'round';
  for (const [ink, w] of [[glowing, width + 3.4], [coal, width]] as const) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    for (const p of parts) c.stroke(p);
  }
}
export function inside(c: Brush, body: Part, draw: () => void) {
  c.save();
  c.clip(body);
  draw();
  c.restore();
}
export function strokes(c: Brush, ink: string, width: number, d: string) {
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.stroke(part(d));
}
export function eye(c: Brush, x: number, y: number, r: number, white = '#fff6da', pupil = 0.62, look = 0.18) {
  for (const [ink, u, v, s] of [[coal, 0, 0, r + 1.1], [white, 0, 0, r], [coal, r * look, 0, r * pupil], ['#ffffff', r * look - r * 0.2, -r * 0.24, r * 0.22]] as const) {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(x + u, y + v, s, 0, tau);
    c.fill();
  }
}
