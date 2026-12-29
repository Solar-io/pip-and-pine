// Everything round the circuit. Each prop stands on the origin and is measured in metres,
// so the same orchard dresses a phone, a turned phone and a desk.
import { type Brush, TAU, blob, darker, disc, fade, key, lighter, mix, oval, pond, shape } from './ink';
import type { Theme } from './themes';

export type Draw = (c: Brush, next: () => number, theme: Theme) => void;
export interface Prop {
  w: number; // the room it takes on screen, up from its feet
  h: number;
  draw: Draw;
}
const shade = (c: Brush, x: number, y: number, rx: number, ry: number, deep = 0.26) => oval(c, x, y, rx, ry, `rgba(24,16,22,${deep})`);
const slab = (c: Brush, x: number, y: number, w: number, h: number, ink: string, round = 0) => {
  c.fillStyle = ink;
  c.beginPath();
  c.roundRect(x, y, w, h, round);
  c.fill();
};
const stroke = (c: Brush, ink: string, width: number, points: number[]) => {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
};
/** Bunting on a sagging line. */
export function bunting(c: Brush, x0: number, y0: number, x1: number, y1: number, sag: number, size: number, inks: string[], cord = '#4a2c20') {
  const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / (size * 1.25)));
  const at = (t: number) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag];
  c.strokeStyle = cord;
  c.lineWidth = size * 0.14;
  c.beginPath();
  for (let i = 0; i <= n; i++) c.lineTo(...(at(i / n) as [number, number]));
  c.stroke();
  // Flags hang down; on a line running up the screen the breeze holds them out to the side.
  const long = Math.hypot(x1 - x0, y1 - y0) || 1;
  const blown = Math.abs(y1 - y0) / long;
  const fx = size * blown,
    fy = size * (1 - blown * 0.65);
  for (let i = 0; i < n; i++) {
    const [ax, ay] = at((i + 0.14) / n),
      [bx, by] = at((i + 0.86) / n);
    shape(c, [ax, ay, bx, by, (ax + bx) / 2 + fx, (ay + by) / 2 + fy], inks[i % inks.length]);
  }
}

function crown(c: Brush, next: () => number, x: number, y: number, r: number, dark: string, mid: string, sun: string) {
  const seed = Math.floor(next() * 900);
  blob(c, x, y, r, r * 0.92, 0.3, seed, dark);
  blob(c, x - r * 0.1, y - r * 0.14, r * 0.88, r * 0.78, 0.34, seed + 1, mid);
  for (let i = 0; i < 6; i++) {
    const a = 2.4 + i * 0.52,
      d = r * (0.3 + next() * 0.34);
    blob(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9 - r * 0.08, r * (0.2 + next() * 0.12), r * (0.16 + next() * 0.08), 0.5, seed + i + 2, i % 2 ? sun : mix(mid, sun, 0.55));
  }
  for (let i = 0; i < 5; i++) {
    const a = -0.3 + i * 0.5,
      d = r * (0.52 + next() * 0.26);
    blob(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.88, r * 0.16, r * 0.12, 0.5, seed + i + 9, dark);
  }
}
const apple: Draw = (c, next, t) => {
  shade(c, 1.1, -0.5, 2.7, 1.5);
  slab(c, -0.35, -2.2, 0.7, 2, '#5b3524', 0.2);
  const dark = t.dark > 0.2 ? '#16393a' : '#2f6b3a',
    mid = t.dark > 0.2 ? '#265b4c' : '#4b8f3f',
    sun = t.dark > 0.2 ? '#3f7d5b' : '#8dbb4c';
  crown(c, next, 0, -3.5, 2.6, dark, mid, sun);
  for (let i = 0; i < 7; i++) {
    const a = next() * TAU,
      d = 0.6 + next() * 1.4;
    const x = Math.cos(a) * d,
      y = -3.5 + Math.sin(a) * d * 0.85;
    disc(c, x, y, 0.3, '#8f2418');
    disc(c, x - 0.05, y - 0.06, 0.23, '#e94c2f');
    disc(c, x - 0.1, y - 0.13, 0.08, '#ffc7a0');
  }
};
const round: Draw = (c, next, t) => {
  shade(c, 1, -0.4, 2.3, 1.3);
  slab(c, -0.3, -1.8, 0.6, 1.6, '#54331f', 0.2);
  if (t.dark > 0.2) crown(c, next, 0, -3, 2.2, '#163538', '#235148', '#3b7459');
  else if (t.fence === 'brick') crown(c, next, 0, -3, 2.2, '#5c6b33', '#83924a', '#b9bd68');
  else crown(c, next, 0, -3, 2.2, darker(t.shade, 0.35), darker(t.grass, 0.12), lighter(t.sun, 0.05));
};
const willow: Draw = (c, next) => {
  shade(c, 1.2, -0.4, 3.4, 1.5);
  slab(c, -0.4, -3, 0.8, 2.8, '#5a3e2a', 0.3);
  crown(c, next, 0, -4.9, 3, '#2c6b4b', '#4d9458', '#96c46a');
  for (let i = 0; i < 15; i++) {
    const x = -2.9 + i * 0.41,
      top = -5.2 + Math.abs(i - 7) * 0.13;
    stroke(c, i % 3 ? '#4d9458' : '#86b862', 0.26, [x, top, x * 1.08, top + 2 + next() * 0.4, x * 1.05, top + 3 + next() * 1.1]);
  }
};
const pine: Draw = (c, next, t) => {
  const snowy = t.fence === 'snow',
    night = t.dark > 0.2;
  shade(c, 1, -0.3, 2.1, 1.1);
  slab(c, -0.28, -1.2, 0.56, 1.1, '#4a2c20', 0.1);
  const [dark, mid] = night ? ['#122f33', '#1f4c47'] : ['#1f5348', '#2f7a5f'];
  const lean = (next() - 0.5) * 0.2;
  for (let i = 0; i < 4; i++) {
    const y = -0.8 - i * 1.35,
      r = 2 - i * 0.44,
      x = lean * i;
    shape(c, [x - r, y, x - r * 0.62, y - 0.22, x - r * 0.3, y + 0.24, x, y - 0.06, x + r * 0.34, y + 0.24, x + r * 0.64, y - 0.2, x + r, y, x + 0.16, y - 2.1, x - 0.16, y - 2.1], dark);
    shape(c, [x - r * 0.92, y - 0.12, x - r * 0.55, y - 0.34, x - r * 0.26, y + 0.06, x + 0.1, y - 0.2, x, y - 2.1, x - 0.16, y - 2.05], mid);
    if (snowy) shape(c, [x - r * 0.78, y - 0.5, x - r * 0.34, y - 0.44, x + 0.1, y - 0.8, x + r * 0.4, y - 0.56, x + r * 0.62, y - 0.62, x + 0.16, y - 2.1, x - 0.16, y - 2.1], i % 2 ? '#dfecef' : '#fbfdf9');
  }
};
const cypress: Draw = (c, next) => {
  shade(c, 0.9, -0.3, 1.5, 0.7);
  const h = 5 + next();
  c.fillStyle = '#3e5a36';
  c.beginPath();
  c.moveTo(0, -h);
  c.bezierCurveTo(1.5, -h * 0.5, 1.2, -0.4, 0.2, 0);
  c.bezierCurveTo(-1.4, -0.4, -1.4, -h * 0.5, 0, -h);
  c.fill();
  c.fillStyle = '#6c8646';
  c.beginPath();
  c.moveTo(0, -h);
  c.bezierCurveTo(0.2, -h * 0.5, -0.1, -0.6, -0.5, -0.3);
  c.bezierCurveTo(-1.35, -0.8, -1.25, -h * 0.5, 0, -h);
  c.fill();
};
const crooked: Draw = (c, next) => {
  shade(c, 0.9, -0.2, 1.9, 0.7);
  const flip = next() < 0.5 ? -1 : 1;
  const bark = '#33291f',
    lit = '#6b5a45';
  for (const [ink, w, dx] of [[bark, 0.8, 0], [lit, 0.24, -0.16]] as const) {
    stroke(c, ink, w, [dx, 0, 0.2 * flip + dx, -1.8, -0.3 * flip + dx, -3.4]);
    stroke(c, ink, w * 0.6, [0.1 * flip + dx, -2.1, 1.4 * flip + dx, -3.2, 1.9 * flip + dx, -4.6]);
    stroke(c, ink, w * 0.5, [-0.3 * flip + dx, -3.3, -1.5 * flip + dx, -4.4, -1.4 * flip + dx, -5.3]);
    stroke(c, ink, w * 0.42, [-0.2 * flip + dx, -3.2, 0.3 * flip + dx, -4.7, 0.2 * flip + dx, -5.6]);
  }
  for (let i = 0; i < 6; i++) blob(c, (next() - 0.5) * 3.4, -4.2 - next() * 1.3, 0.7, 0.36, 0.6, i + 40, i % 2 ? '#7c8f4e' : '#546f43');
};
const stump: Draw = (c) => {
  shade(c, 0.4, -0.2, 1.3, 0.7);
  slab(c, -0.9, -1.1, 1.8, 1.1, '#4d3526', 0.3);
  oval(c, 0, -1.1, 0.9, 0.5, '#d9b27a');
  oval(c, 0, -1.1, 0.58, 0.3, '#b98a52');
  oval(c, 0, -1.1, 0.24, 0.12, '#d9b27a');
};
const reeds: Draw = (c, next) => {
  shade(c, 0.4, -0.1, 1.3, 0.4, 0.18);
  for (let i = 0; i < 9; i++) {
    const x = (next() - 0.5) * 2.2,
      h = 1.5 + next() * 1.5,
      lean = (next() - 0.5) * 0.8;
    stroke(c, i % 2 ? '#5d7f3e' : '#93a957', 0.17, [x, 0, x + lean * 0.4, -h * 0.6, x + lean, -h]);
    if (i % 3 === 0) stroke(c, '#6b3d22', 0.32, [x + lean * 0.86, -h * 0.84, x + lean, -h]);
  }
};
const bush: Draw = (c, next, t) => {
  shade(c, 0.5, -0.2, 1.5, 0.7);
  const base = t.fence === 'brick' ? '#8b9a4c' : t.fence === 'snow' ? '#d3e2e7' : t.grass;
  crown(c, next, 0, -0.9, 1.25, darker(base, 0.42), darker(base, 0.16), lighter(base, 0.25));
};
const rock: Draw = (c, next, t) => {
  shade(c, 0.4, -0.2, 1.2, 0.6);
  const ink = t.fence === 'snow' ? '#9fb3bf' : t.fence === 'brick' ? '#b77a4c' : t.dark > 0.2 ? '#50696b' : '#a8a48f';
  const s = 0.7 + next() * 0.4;
  shape(c, [-1.1 * s, 0, -1.2 * s, -0.6 * s, -0.5 * s, -1.3 * s, 0.5 * s, -1.2 * s, 1.1 * s, -0.5 * s, 1 * s, 0], darker(ink, 0.3));
  shape(c, [-1.2 * s, -0.6 * s, -0.5 * s, -1.3 * s, 0.5 * s, -1.2 * s, 0.1 * s, -0.7 * s, -0.7 * s, -0.4 * s], t.fence === 'snow' ? '#fdfefb' : lighter(ink, 0.35));
};
const bales: Draw = (c) => {
  const bale = (x: number, y: number) => {
    slab(c, x - 1.1, y - 1.3, 2.2, 1.3, '#a9782f', 0.12);
    slab(c, x - 1.1, y - 1.9, 2.2, 0.8, '#f0cd6c', 0.12);
    for (const d of [-0.5, 0.5]) slab(c, x + d - 0.05, y - 1.9, 0.1, 1.9, '#8a5a24');
    for (let i = 0; i < 5; i++) slab(c, x - 0.95 + i * 0.42, y - 1 + (i % 2) * 0.35, 0.26, 0.07, '#e2b552');
  };
  shade(c, 0.6, -0.2, 2.9, 1);
  bale(-1.15, 0);
  bale(1.15, 0);
  bale(0, -1.35);
};
const pumpkins: Draw = (c) => {
  shade(c, 0.3, -0.1, 2, 0.6);
  for (const [x, y, r] of [[-1.1, -0.5, 0.62], [0.2, -0.6, 0.78], [1.25, -0.42, 0.5]]) {
    oval(c, x, y, r, r * 0.82, '#a83d17');
    oval(c, x - r * 0.06, y - r * 0.08, r * 0.86, r * 0.72, '#ec7a26');
    oval(c, x - r * 0.1, y - r * 0.1, r * 0.36, r * 0.7, '#ffa84a');
    slab(c, x - 0.07, y - r * 1.05, 0.15, 0.3, '#5a6b2c');
  }
};
const barn: Draw = (c, _next, t) => {
  shade(c, 1.4, -0.5, 6.6, 2);
  const wall = '#b8402b';
  slab(c, -5, -5, 10, 5, wall);
  for (let i = 0; i < 10; i++) slab(c, -5 + i, -5, 0.12, 5, darker(wall, 0.25));
  shape(c, [-5.7, -4.7, -4.6, -8.2, 4.6, -8.2, 5.7, -4.7], t.fence === 'snow' ? '#eef5f4' : '#5f3a35');
  for (let i = 0; i < 7; i++) stroke(c, '#7c4f46', 0.16, [-5.1 + i * 0.13, -5 - i * 0.48, 5.1 - i * 0.13, -5 - i * 0.48]);
  shape(c, [-5.7, -4.7, 5.7, -4.7, 5.6, -4.3, -5.6, -4.3], '#fff0cf');
  slab(c, -1.7, -3.6, 3.4, 3.6, '#fff0cf');
  slab(c, -1.45, -3.35, 2.9, 3.35, darker(wall, 0.45));
  stroke(c, '#fff0cf', 0.24, [-1.4, -3.3, 1.4, 0]);
  stroke(c, '#fff0cf', 0.24, [1.4, -3.3, -1.4, 0]);
  for (const x of [-3.5, 3.5]) {
    slab(c, x - 0.7, -3.3, 1.4, 1.3, '#fff0cf');
    slab(c, x - 0.5, -3.1, 1, 0.9, '#3b2a33');
  }
};
const kiln: Draw = (c) => {
  shade(c, 1.6, -0.4, 3.8, 1.6);
  const brick = '#b4583a';
  c.fillStyle = brick;
  c.beginPath();
  c.moveTo(-3, 0);
  c.bezierCurveTo(-3.5, -4, -1.6, -6, -1, -10);
  c.lineTo(1, -10);
  c.bezierCurveTo(1.6, -6, 3.5, -4, 3, 0);
  c.fill();
  c.save();
  c.clip();
  slab(c, 0.9, -11, 4, 12, 'rgba(70,20,20,.32)');
  slab(c, -3.6, -11, 1.5, 12, 'rgba(255,214,160,.28)');
  for (let y = -10; y < 0; y += 0.62) for (let x = -3.6 + (Math.round(y / 0.62) % 2 ? 0.45 : 0); x < 3.6; x += 0.95) slab(c, x, y, 0.84, 0.1, 'rgba(74,22,18,.38)');
  c.restore();
  slab(c, -1.3, -10.5, 2.6, 0.8, '#7c3222', 0.15);
  oval(c, 0, -10.4, 1, 0.3, '#2c1517');
  c.fillStyle = '#3a1716';
  c.beginPath();
  c.moveTo(-1, 0);
  c.lineTo(-1, -1.4);
  c.arc(0, -1.4, 1, Math.PI, 0);
  c.lineTo(1, 0);
  c.fill();
  c.fillStyle = '#ff9a3d';
  c.beginPath();
  c.moveTo(-0.66, 0);
  c.lineTo(-0.66, -1.2);
  c.arc(0, -1.2, 0.66, Math.PI, 0);
  c.lineTo(0.66, 0);
  c.fill();
  oval(c, 0, -0.3, 0.4, 0.5, '#ffe28a');
};
const bricks: Draw = (c) => {
  shade(c, 0.7, -0.2, 2.6, 0.9);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 4; i++) {
      const x = -2 + i * 1.02,
        y = -0.6 - row * 0.62;
      slab(c, x, y, 0.96, 0.56, (i + row) % 3 ? '#a64a2e' : '#c4623d', 0.06);
    }
  slab(c, -2, -2.95, 4.05, 0.5, '#e08a5c', 0.06);
};
const pots: Draw = (c) => {
  shade(c, 0.4, -0.1, 1.9, 0.6);
  for (const [x, s] of [[-1, 1], [0.35, 1.3], [1.4, 0.8]]) {
    c.fillStyle = '#c2683e';
    c.beginPath();
    c.ellipse(x, -0.7 * s, 0.66 * s, 0.72 * s, 0, 0, TAU);
    c.fill();
    oval(c, x - 0.18 * s, -0.8 * s, 0.22 * s, 0.45 * s, '#eba06d');
    slab(c, x - 0.4 * s, -1.55 * s, 0.8 * s, 0.3 * s, '#8b3e26', 0.08);
    oval(c, x, -1.5 * s, 0.3 * s, 0.1 * s, '#3a1716');
  }
};
/** Awnings are striped with cream, so the other stripe never is. */
const cloth = (next: () => number, t: Theme) => {
  const inks = t.flags.filter((f) => parseInt(f.slice(5), 16) < 0xb0);
  return inks[Math.floor(next() * inks.length)];
};
const stall: Draw = (c, next, t) => {
  shade(c, 0.9, -0.3, 3.2, 1.1);
  const ink = cloth(next, t);
  slab(c, -2.4, -1.7, 4.8, 1.7, '#7a4a2e');
  slab(c, -2.4, -1.9, 4.8, 0.4, '#e2b57a');
  for (const x of [-2.3, 2.1]) slab(c, x, -3.6, 0.2, 3.5, '#54301f');
  slab(c, -2.1, -3.2, 4.2, 1.3, '#3f2521');
  const wares = ['#f0a63c', '#d8482c', '#fff0cf', '#7ba14a'];
  for (let i = 0; i < 9; i++) disc(c, -1.9 + i * 0.47, -2.1, 0.24, wares[i % 4]);
  for (let i = 0; i < 6; i++) {
    const x = -2.9 + i * 0.97;
    shape(c, [x + 0.12, -5, x + 0.93, -5, x + 1.05, -3.5, x - 0.02, -3.5], i % 2 ? '#fff3d8' : ink);
    c.fillStyle = i % 2 ? '#e8d6b4' : darker(ink, 0.2);
    c.beginPath();
    c.arc(x + 0.51, -3.5, 0.53, 0, Math.PI);
    c.fill();
  }
  if (t.fence === 'snow') slab(c, -2.8, -5.3, 5.7, 0.5, '#fbfdf9', 0.25);
};
const tent: Draw = (c, next, t) => {
  shade(c, 1.2, -0.3, 4.6, 1.5);
  const ink = cloth(next, t),
    pale = '#fff1d0';
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = -4 + (8 * i) / n,
      b = -4 + (8 * (i + 1)) / n;
    shape(c, [a, -2.6, b, -2.6, b * 0.97, 0, a * 0.97, 0], i % 2 ? darker(pale, 0.12) : darker(ink, 0.16));
    shape(c, [a * 1.12, -2.4, b * 1.12, -2.4, b * 0.1, -6.8, a * 0.1, -6.8], i % 2 ? pale : ink);
    c.fillStyle = i % 2 ? '#efdcb4' : darker(ink, 0.1);
    c.beginPath();
    c.arc(((a + b) / 2) * 1.12, -2.45, 0.74, 0, Math.PI);
    c.fill();
  }
  shape(c, [-0.9, 0, 0, -2.3, 0.9, 0], '#33201f');
  stroke(c, '#54301f', 0.16, [0, -6.6, 0, -8]);
  shape(c, [0.05, -8, 1.5, -7.55, 0.05, -7.1], t.flags[1]);
};
const hut: Draw = (c) => {
  shade(c, 0.9, -0.2, 3.2, 1);
  for (const x of [-2, 0, 1.9]) slab(c, x, -1.5, 0.3, 1.5, '#3b281e');
  slab(c, -2.6, -4, 5.2, 2.7, '#76563d');
  for (let i = 0; i < 6; i++) slab(c, -2.6, -4 + i * 0.45, 5.2, 0.09, '#523a2a');
  shape(c, [-3.2, -3.8, -2, -6.2, 2, -6.2, 3.2, -3.8], '#5c6b45');
  for (let i = 0; i < 5; i++) stroke(c, '#7f8d59', 0.16, [-2.9 + i * 0.24, -4.1 - i * 0.44, 2.9 - i * 0.24, -4.1 - i * 0.44]);
  slab(c, -0.6, -3.3, 1.2, 2, '#2c201b');
  slab(c, 1.2, -3.2, 0.9, 0.8, '#ffd277');
};
const pool = (kind: 'ducks' | 'lilies' | 'ice'): Draw => (c, next, t) => {
  const [deep, lit] = t.water;
  const rx = 7.2,
    ry = 3.5;
  pond(c, 0.1, -3.9, rx * 1.09, ry * 1.14, 0.36, 61, fade(darker(t.verge, 0.25), 0.75));
  pond(c, 0, -4, rx * 1.02, ry * 1.04, 0.36, 61, kind === 'ice' ? '#a5cbd8' : darker(deep, 0.28));
  pond(c, 0.1, -3.8, rx * 0.98, ry * 0.95, 0.36, 61, kind === 'ice' ? '#d4ecf1' : deep);
  pond(c, -0.9, -4.5, rx * 0.66, ry * 0.5, 0.5, 64, fade(kind === 'ice' ? '#f4fbfa' : lit, kind === 'ice' ? 0.8 : 0.36));
  c.strokeStyle = fade('#ffffff', 0.5);
  c.lineWidth = 0.12;
  for (let i = 0; i < 7; i++) {
    const x = (next() - 0.5) * 9,
      y = -4 + (next() - 0.5) * 3.8;
    c.beginPath();
    if (kind === 'ice') c.arc(x, y, 0.8 + next(), next() * 6, next() * 6 + 1.4);
    else c.ellipse(x, y, 1 + next() * 0.6, 0.28, 0, 3.3, 5.9);
    c.stroke();
  }
  if (kind === 'ducks')
    for (const [x, y, f] of [[-2.4, -4.6, 1], [-0.7, -3.4, 1], [2.6, -4.3, -1]]) {
      oval(c, x, y + 0.24, 1, 0.3, fade('#0f3f4c', 0.45));
      oval(c, x, y, 0.85, 0.5, '#fff8e6');
      shape(c, [x - 0.8 * f, y - 0.1, x - 1.2 * f, y - 0.5, x - 0.4 * f, y - 0.3], '#fff8e6');
      disc(c, x + 0.66 * f, y - 0.6, 0.38, '#fff8e6');
      shape(c, [x + 0.95 * f, y - 0.7, x + 1.5 * f, y - 0.5, x + 0.95 * f, y - 0.42], '#f08a2c');
      disc(c, x + 0.74 * f, y - 0.68, 0.09, key);
    }
  if (kind === 'lilies')
    for (let i = 0; i < 9; i++) {
      const x = (next() - 0.5) * 10,
        y = -4 + (next() - 0.5) * 4;
      oval(c, x, y, 0.72, 0.42, i % 2 ? '#5f8a4d' : '#83a558');
      if (i % 3 === 0) {
        disc(c, x, y - 0.12, 0.3, '#ffe9ea');
        disc(c, x, y - 0.12, 0.13, '#ffbf43');
      }
    }
  if (kind !== 'ice') {
    for (const [x, y] of [[-6.6, -2.4], [6.2, -2.9], [-5.4, -6], [5, -5.9]]) {
      c.save();
      c.translate(x, y);
      reeds(c, next, t);
      c.restore();
    }
  }
};
const snowman: Draw = (c) => {
  shade(c, 0.6, -0.1, 1.4, 0.5);
  for (const [y, r] of [[-0.9, 1.05], [-2.2, 0.78], [-3.2, 0.56]]) {
    disc(c, 0, y, r, '#b8cfdb');
    disc(c, -r * 0.08, y - r * 0.08, r * 0.92, '#fcfefb');
  }
  slab(c, -0.62, -2.85, 1.25, 0.3, '#d8432e', 0.12);
  shape(c, [0.05, -3.25, 0.85, -3.05, 0.05, -3], '#f08a2c');
  for (const x of [-0.18, 0.2]) disc(c, x, -3.4, 0.09, key);
  slab(c, -0.6, -3.9, 1.2, 0.2, '#33211f', 0.05);
  slab(c, -0.4, -4.6, 0.8, 0.8, '#33211f', 0.05);
};
const floodlight: Draw = (c) => {
  shade(c, 0.5, -0.1, 1, 0.4);
  stroke(c, '#3a2a2c', 0.42, [-0.7, 0, 0, -6.6, 0.7, 0]);
  stroke(c, '#3a2a2c', 0.24, [-0.5, -2, 0.36, -3.4]);
  slab(c, -1.8, -8.2, 3.6, 1.8, '#2b1f25', 0.2);
  for (let i = 0; i < 6; i++) disc(c, -1.2 + (i % 3) * 1.2, -7.75 + Math.floor(i / 3) * 0.86, 0.36, '#fff3bf');
};
const lantern: Draw = (c, _next, t) => {
  shade(c, 0.4, 0, 0.8, 0.3);
  stroke(c, '#4a2c24', 0.26, [0, 0, 0, -3.8, 0.9, -4.1]);
  oval(c, 0.95, -3.3, 0.55, 0.68, '#a8442a');
  oval(c, 0.95, -3.3, 0.42, 0.6, t.dark > 0.2 ? '#ffd46b' : '#ef8242');
};
const flowers: Draw = (c, next, t) => {
  for (let i = 0; i < 9; i++) {
    const x = (next() - 0.5) * 2.6,
      y = -next() * 1.8;
    const ink = t.fence === 'brick' ? ['#fff0cf', '#e2502f'][i % 2] : ['#fff6dc', '#ffc45e', '#f0714a'][i % 3];
    disc(c, x, y, 0.17, darker(ink, 0.25));
    disc(c, x, y - 0.05, 0.14, ink);
  }
};

export const props = {
  apple: { w: 5.6, h: 6.4, draw: apple }, round: { w: 4.8, h: 5.4, draw: round }, willow: { w: 7, h: 8, draw: willow }, pine: { w: 4.4, h: 7, draw: pine },
  cypress: { w: 2.8, h: 6, draw: cypress }, crooked: { w: 4, h: 6, draw: crooked }, stump: { w: 2.2, h: 1.8, draw: stump }, reeds: { w: 2.8, h: 3, draw: reeds },
  bush: { w: 2.9, h: 2.4, draw: bush }, rock: { w: 2.6, h: 1.6, draw: rock }, bales: { w: 5, h: 3.5, draw: bales }, pumpkins: { w: 4, h: 1.6, draw: pumpkins },
  barn: { w: 12, h: 8.8, draw: barn }, kiln: { w: 7.6, h: 11, draw: kiln }, bricks: { w: 4.6, h: 3.2, draw: bricks }, pots: { w: 4, h: 2.4, draw: pots },
  stall: { w: 6.2, h: 5.4, draw: stall }, tent: { w: 9.4, h: 8.2, draw: tent }, hut: { w: 6.6, h: 6.4, draw: hut }, ducks: { w: 16.4, h: 8.2, draw: pool('ducks') },
  lilies: { w: 16.4, h: 8.2, draw: pool('lilies') }, ice: { w: 16.4, h: 8.2, draw: pool('ice') }, snowman: { w: 2.6, h: 4.8, draw: snowman },
  floodlight: { w: 4, h: 8.4, draw: floodlight }, lantern: { w: 2.2, h: 4.4, draw: lantern }, flowers: { w: 2.8, h: 2, draw: flowers },
} satisfies Record<string, Prop>;
export type PropName = keyof typeof props;

// --- The people who came to watch. Two pictures of the same crowd, so that it can jump.
const coats = ['#e2502f', '#ffc45e', '#fff3d6', '#2f8f83', '#3c6fb8', '#8c3f5e', '#e98a3a', '#5f8f3a'];
const furs = ['#c9803f', '#e8c79a', '#7a5236', '#fff2dc', '#a9a094', '#54382c'];
function spectator(c: Brush, x: number, y: number, up: boolean, next: () => number) {
  const coat = coats[Math.floor(next() * coats.length)],
    fur = furs[Math.floor(next() * furs.length)],
    ears = Math.floor(next() * 3),
    waves = next() < 0.4;
  const rise = up ? -0.42 : 0;
  slab(c, x - 0.55, y - 1.1 + rise, 1.1, 1.3, coat, 0.4);
  if (up && waves) for (const s of [-1, 1]) stroke(c, coat, 0.26, [x + s * 0.42, y - 0.8 + rise, x + s * 0.78, y - 1.9 + rise]);
  if (ears === 0) for (const s of [-1, 1]) disc(c, x + s * 0.36, y - 1.95 + rise, 0.22, darker(fur, 0.2));
  else if (ears === 1) for (const s of [-0.24, 0.24]) oval(c, x + s, y - 2.3 + rise, 0.15, 0.46, fur);
  else for (const s of [-1, 1]) shape(c, [x + s * 0.5, y - 2.3 + rise, x + s * 0.12, y - 2 + rise, x + s * 0.52, y - 1.6 + rise], darker(fur, 0.12));
  disc(c, x, y - 1.52 + rise, 0.5, fur);
  disc(c, x + 0.13, y - 1.44 + rise, 0.08, key);
  disc(c, x - 0.17, y - 1.44 + rise, 0.08, key);
}
export const STAND = { rows: 4, deep: 1.55 };
/** A covered stand `wide` metres across. `jump` paints every other seat out of it. */
export function stand(c: Brush, wide: number, theme: Theme, jump: 0 | 1, seed: () => number) {
  const half = wide / 2,
    { rows, deep } = STAND;
  shade(c, 1.2, 0, half + 0.6, 1.4);
  slab(c, -half, -rows * deep - 3.6, wide, rows * deep + 3.6, '#4a2b26', 0.3);
  slab(c, -half + 0.4, -rows * deep - 3, wide - 0.8, 3, '#2f1c20');
  for (let r = rows - 1; r >= 0; r--) {
    const y = -0.9 - r * deep;
    slab(c, -half + 0.3, y - 0.5, wide - 0.6, deep, r % 2 ? '#a5663c' : '#8d5231');
    slab(c, -half + 0.3, y - 0.5, wide - 0.6, 0.22, '#dba067');
    const n = Math.floor((wide - 1.2) / 1.28);
    for (let i = 0; i < n; i++) {
      const next = seed;
      const empty = next() < 0.08,
        x = -half + 1.1 + i * 1.28 + (r % 2) * 0.4;
      if (!empty) spectator(c, x, y + 0.2, (i + r) % 2 === jump, next);
    }
  }
  slab(c, -half, -0.7, wide, 0.75, '#5f3526', 0.12);
  // Awning, scalloped, in the circuit's two colours.
  const n = Math.round(wide / 1.7);
  for (let i = 0; i < n; i++) {
    const a = -half - 0.3 + ((wide + 0.6) * i) / n,
      w = (wide + 0.6) / n,
      ink = i % 2 ? '#fff1d0' : theme.paint[1] === '#8d6239' ? '#b9512f' : theme.paint[1] === '#fff6e4' ? theme.paint[0] : theme.paint[1];
    const top = -rows * deep - 4.4;
    slab(c, a, top, w + 0.04, 1.7, ink);
    slab(c, a, top, w + 0.04, 0.3, lighter(ink, 0.4));
    c.fillStyle = darker(ink, 0.14);
    c.beginPath();
    c.arc(a + w / 2, top + 1.7, w / 2, 0, Math.PI);
    c.fill();
  }
  for (const x of [-half, half]) slab(c, x - 0.16, -rows * deep - 3.4, 0.32, rows * deep + 3.4, '#5f3526');
}
export const standRoom = (wide: number) => ({ w: wide + 1.4, h: STAND.rows * STAND.deep + 4.8 });
