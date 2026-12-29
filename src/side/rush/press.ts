// The press and the toolbox: inks, key line, stamps and the pike's tin-toy parts, shared by
// everything drawn in Pearl Rush.
import { type Brush, type Ink, cut, glow, line, oval, poly } from '../../runner/ink';

export const { abs, atan2, ceil, cos, exp, floor, hypot, max, min, PI, round, sign, sin, sqrt } = Math;
export const TAU = PI * 2;
export const clamp = (v: number, low = 0, high = 1) => max(low, min(high, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const wrap = (v: number, span: number) => ((v % span) + span) % span;
export const smooth = (v: number) => v * v * (3 - 2 * v);

export const plum = '#3b1c26', paper = '#fff3d6', gold = '#ffc83d';
export const aqua = '#7ff0e4', foam = '#f2fffb', danger = '#ff3a5c';

// ── Printing ────────────────────────────────────────────────────────────────
// Anything that keeps its shape is drawn once into an offscreen sheet and stamped after that.

export let zoom = 2; // device pixels per world unit, at the closest the camera has been
const prints = new Map<string, HTMLCanvasElement>();
// A new size of glass: everything is printed again, each thing when it is next wanted.
export function reprint(size: number) {
  if (size !== zoom) prints.clear();
  zoom = size;
}

export function sheet(w: number, h: number, scale: number) {
  const s = document.createElement('canvas');
  s.width = max(1, ceil(w * scale));
  s.height = max(1, ceil(h * scale));
  return s;
}
export function pen(p: HTMLCanvasElement, scale: number, x = 0, y = 0) {
  const g = p.getContext('2d')!;
  g.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
  g.lineJoin = g.lineCap = 'round';
  return g;
}
// Stamps a cached drawing whose box, in the units now in force, is (x, y, w, h).
// `unit` is how many world units one of those is worth.
export function print(c: Brush, key: string, x: number, y: number, w: number, h: number, draw: (g: Brush) => void, unit = 1) {
  const scale = zoom * unit;
  let p = prints.get(key);
  if (!p) {
    p = sheet(w, h, scale);
    draw(pen(p, scale, x, y));
    prints.set(key, p);
  }
  c.drawImage(p, x, y, p.width / scale, p.height / scale);
}
export function at(c: Brush, x: number, y: number, angle: number, sx: number, sy: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  draw();
  c.restore();
}
export function faint(c: Brush, k: number, draw: () => void) {
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp(k);
  draw();
  c.globalAlpha = was;
}
const blends = new Map<string, string>();
export function mixInk(a: string, b: string, k: number) {
  const key = a + b + round(k * 64);
  const known = blends.get(key);
  if (known) return known;
  const u = parseInt(a.slice(1, 7), 16), v = parseInt(b.slice(1, 7), 16);
  let out = 0;
  for (const s of [16, 8, 0]) out |= round(mix((u >> s) & 255, (v >> s) & 255, k)) << s;
  const made = '#' + out.toString(16).padStart(6, '0');
  blends.set(key, made);
  return made;
}
// A soft light, printed once per colour and stretched to fit.
export function halo(c: Brush, ink: string, x: number, y: number, r: number) {
  at(c, x, y, 0, r / 32, r / 32, () => print(c, `halo${ink}`, -32, -32, 64, 64, (g) => glow(g, 0, 0, 32, ink + 'aa')));
}

export const KEY = 6; // key line, in quarter units
export const inked = (c: Brush, ink: Ink, d: string, width = KEY, edge = plum) => cut(c, ink, d, edge, width);
export function limb(c: Brush, ink: string, width: number, ...points: number[]) {
  line(c, plum, width + KEY * 1.7, ...points);
  line(c, ink, width, ...points);
}
export function ring(c: Brush, ink: Ink, x: number, y: number, rx: number, ry = rx, width = KEY) {
  oval(c, ink, x, y, rx, ry);
  c.lineWidth = width;
  c.strokeStyle = plum;
  c.stroke();
}
export const fourPoint = 'M0-10Q1.6-1.6 10 0 1.6 1.6 0 10-1.6 1.6-10 0-1.6-1.6 0-10Z';
export function glint(c: Brush, x: number, y: number, r: number, ink = '#fffbe2') {
  at(c, x, y, 0, r / 10, r / 10, () => cut(c, ink, fourPoint));
}
export function arc(c: Brush, ink: Ink, width: number, x: number, y: number, r: number, a: number, b: number) {
  c.lineWidth = width;
  c.strokeStyle = ink;
  c.beginPath();
  c.arc(x, y, r, a, b);
  c.stroke();
}
// The house mark: a stem that winds up into a curl. Thick at the foot, a point at the heart.
// `dir` is the way it leans; `turns` how far it winds.
export function curl(g: Brush, ink: Ink, h: number, r: number, thick: number, dir = 1, turns = 1.35) {
  const L: number[] = [], R: number[] = [], n = r > 11 ? 64 : 30;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    let x: number, y: number, a: number;
    if (u < 0.36) {
      const k = u / 0.36;
      x = 0.32 * r * sin(k * PI) * -1;
      y = -h * k;
      a = -PI / 2;
    } else {
      const k = (u - 0.36) / 0.64, q = r * (1 - k * 0.84), b = PI + k * turns * TAU;
      x = r + cos(b) * q;
      y = -h + sin(b) * q;
      a = b + PI / 2;
    }
    const w = thick * (u < 0.36 ? mix(1, 0.8, u / 0.36) : mix(0.8, 0.28, (u - 0.36) / 0.64)) * 0.5;
    L.push(dir * (x + sin(a) * w), y - cos(a) * w);
    R.unshift(dir * (x - sin(a) * w), y + cos(a) * w);
  }
  poly(g, ink, ...L, ...R);
}

export function gear(g: Brush, x: number, y: number, r: number, n: number, ink: string, dark: string, hole = 0.5) {
  at(g, x, y, 0, 1, 1, () => {
    for (const [k, i] of [[1, dark], [0.87, ink]] as const) {
      g.fillStyle = i;
      g.beginPath();
      for (let j = 0; j < n; j++) for (const [u, q] of [[0.1, 0.78], [0.24, 1], [0.6, 1], [0.76, 0.78]]) {
        const a = ((j + u) / n) * TAU;
        g.lineTo(cos(a) * r * q * k, sin(a) * r * q * k);
      }
      g.fill();
    }
    oval(g, dark, 0, 0, r * hole);
    oval(g, ink, 0, 0, r * hole * 0.62);
    for (let i = 0; i < 4; i++) line(g, ink, r * 0.13, 0, 0, cos(i * PI * 0.5 + 0.4) * r * hole, sin(i * PI * 0.5 + 0.4) * r * hole);
    oval(g, dark, 0, 0, r * hole * 0.26);
  });
}

// ── Clockwork ───────────────────────────────────────────────────────────────
// The pike's machines are tin toys: bright enamel, a riveted seam, one brass key that never
// stops turning. The key and the yellow lamp of an eye are how you know one at a glance.

export type Paint = readonly [body: string, shade: string, light: string];
export const brass: Paint = ['#e9a432', '#9c5424', '#ffe48c'], steel: Paint = ['#b9d0d2', '#6d8b98', '#f6fffb'], iron: Paint = ['#4b5b6e', '#2f3548', '#8ea6b4'];
export const lamp = '#ffe45c';

const shapes = new Map<string, Path2D>();
export function shape(d: string) {
  let p = shapes.get(d);
  if (!p) shapes.set(d, (p = new Path2D(d)));
  return p;
}
// A lit solid: shade low on the right, light high on the left, then the key line. For prints.
export function solid(c: Brush, [body, dark, lit]: Paint, d: string, width = KEY, s = 9) {
  const p = shape(d), around = shape('M-3000-3000H3000V3000H-3000Z' + d);
  c.fillStyle = body;
  c.fill(p);
  c.save();
  c.clip(p);
  for (const [dx, dy, ink] of [[-s, -s * 0.8, dark], [s * 0.4 + width * 0.5, s * 0.45 + width * 0.5, lit]] as const) {
    c.save();
    c.translate(dx, dy);
    c.fillStyle = ink;
    c.fill(around, 'evenodd');
    c.restore();
  }
  c.restore();
  c.lineWidth = width;
  c.strokeStyle = plum;
  c.stroke(p);
}
export function rivets(c: Brush, r: number, ...points: number[]) {
  for (let i = 0; i < points.length; i += 2) {
    oval(c, '#3b1c2688', points[i] + r * 0.3, points[i + 1] + r * 0.4, r * 1.15);
    oval(c, '#fff3d6d8', points[i], points[i + 1], r * 0.8);
  }
}
// The key, seen edge-on and then flat as it winds.
export function key(c: Brush, x: number, y: number, a: number, size: number, turn: number) {
  at(c, x, y, a, size, size, () => {
    line(c, plum, 14, 0, 8, 0, -10);
    line(c, brass[1], 6, 0, 8, 0, -10);
    const k = cos(turn), flat = max(0.16, abs(k));
    at(c, 0, -12, 0, flat, 1, () => {
      cut(c, plum, 'M-8 5C-24 12-36 2-35-10-34-23-16-27 0-15 16-27 34-23 35-10 36 2 24 12 8 5Z');
      cut(c, k > 0 ? brass[0] : brass[1], 'M-6-1C-20 5-29 0-29-9-28-18-14-20 0-9 14-20 28-18 29-9 29 0 20 5 6-1Z');
      if (k > 0) cut(c, brass[2], 'M-27-11C-25-19-12-18-2-9-14-14-22-14-27-11Z');
      oval(c, plum, -18, -8, 5);
      oval(c, plum, 18, -8, 5);
    });
  });
}
export function lampEye(c: Brush, x: number, y: number, r: number, mood: 'cross' | 'mild' | 'out' | 'wild', look = 0.25) {
  ring(c, mood === 'out' ? '#8d9296' : mood === 'wild' ? '#fff2b0' : lamp, x, y, r, r, KEY * 0.9);
  if (mood === 'out') {
    line(c, plum, KEY * 0.8, x - r * 0.45, y - r * 0.45, x + r * 0.45, y + r * 0.45);
    line(c, plum, KEY * 0.8, x + r * 0.45, y - r * 0.45, x - r * 0.45, y + r * 0.45);
    return;
  }
  oval(c, '#fffce0', x - r * 0.2, y - r * 0.24, r * 0.52);
  oval(c, plum, x + r * look, y + r * 0.12, r * (mood === 'wild' ? 0.24 : 0.36), r * (mood === 'wild' ? 0.3 : 0.5));
  if (mood === 'cross') line(c, plum, KEY * 1.35, x - r * 1.02, y - r * 1.05, x + r * 1.05, y - r * 0.36);
}
// Eight prints to a cycle is as smooth as it needs to be at this size.
export const beat = (u: number, n = 8) => floor(wrap(u, 1) * n) / n;
