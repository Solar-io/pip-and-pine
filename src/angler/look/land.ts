import type { Mood } from '../model';
import { WATER } from '../types';
import { at, clamp, coal, cream, cut, dice, glow, ground, limb, line, mix, oval, poly, stipple, tau, veil, wash, type Brush } from './ink';
import type { Inks } from './moods';

export const SHORE = 151; // where the far bank meets the pond
export interface Plot {
  a: number; // painted from here…
  b: number; // …to here, past both edges of the sea
  w: number;
  top: number; // the top of the paper, zero or less
}
type Roll = ReturnType<typeof dice>;

export function sky(c: Brush, p: Plot, m: Inks) {
  c.fillStyle = wash(c, Math.min(-20, p.top * 0.7), SHORE + 4, ...m.sky);
  c.fillRect(p.a, p.top, p.b - p.a, SHORE + 50 - p.top);
  const roll = dice(m.seed);
  // Long flat streaks, one ink over the next.
  for (let i = 0; i < (p.b - p.a) / 34; i++) {
    const x = p.a + roll() * (p.b - p.a),
      y = 14 + roll() * 118,
      len = 40 + roll() * 150;
    c.fillStyle = (i % 3 ? m.cloud : m.under) + veil(0.1 + roll() * 0.13);
    c.beginPath();
    c.moveTo(x - len, y);
    c.quadraticCurveTo(x - len * 0.2, y - 1.5 - roll() * 4, x + len, y + roll(-1, 1));
    c.quadraticCurveTo(x, y + 2 + roll() * 3, x - len, y);
    c.fill();
  }
  stipple(c, m.cloud + '50', p.a, p.b, 96, SHORE, roll, 0.35);
  if (!m.moon) return;
  for (let i = 0; i < (p.b - p.a) / 9; i++) {
    const x = p.a + roll() * (p.b - p.a),
      y = p.top + roll() ** 1.4 * (124 - p.top),
      r = 0.5 + roll() * 0.9;
    if (i % 11) oval(c, i % 4 ? '#fff6d6b0' : '#b9f0e6', x, y, r);
    else for (const [a, b] of [[r * 4.6, 0.6], [0.6, r * 4.6]]) poly(c, '#fff6d6', x - a, y, x, y - b, x + a, y, x, y + b);
  }
  // One soft curtain of northern light.
  for (let i = 0; i < 3; i++) {
    c.fillStyle = wash(c, 8, 128, '#7fe3c000', '#7fe3c01f', '#7fe3c000');
    c.beginPath();
    const x = p.a + (p.b - p.a) * (0.12 + i * 0.33);
    c.moveTo(x, 6);
    c.bezierCurveTo(x + 60, 40, x + 20, 80, x + 110, 128);
    c.lineTo(x + 190, 128);
    c.bezierCurveTo(x + 90, 80, x + 150, 40, x + 74, 6);
    c.fill();
  }
}

const puffs = [
  'M-62 0Q-60-10-46-10-42-25-25-22-16-40 4-34 20-46 32-27 50-28 50-12 64-11 66 0Z',
  'M-50 0Q-47-9-35-8-30-21-14-17 0-32 16-19 32-20 34-8 48-8 50 0Z',
  'M-80 0Q-70-7-54-6-46-18-28-14-14-27 4-18 18-30 38-17 54-18 58-7 76-6 82 0Z',
];
const bellies = [
  'M-62 0Q-60-7-48-6-30-12-14-6 6-14 24-6 44-11 66 0Z',
  'M-50 0Q-40-7-26-5-6-12 10-5 30-9 50 0Z',
  'M-80 0Q-60-6-40-4-20-11 0-4 26-11 48-4 66-6 82 0Z',
];
/** Clouds drift, so they are inked fresh over the cached sky. */
export function clouds(c: Brush, p: Plot, m: Inks, kind: Mood, t: number) {
  const span = p.b - p.a + 260,
    heavy = kind === 'storm',
    n = Math.max(3, Math.round(span / (heavy ? 92 : m.moon ? 300 : 190))),
    roll = dice(m.seed + 5);
  for (let i = 0; i < n; i++) {
    const depth = roll(),
      y = heavy ? 6 + depth * 56 : 30 + depth * 74,
      s = (heavy ? 1.5 : 0.95) - depth * (heavy ? 0.55 : 0.5),
      x = p.a - 130 + (((i * span) / n + roll() * 60 + t * (heavy ? 9 : 3.2) * (1.3 - depth)) % span),
      k = i % puffs.length;
    at(c, x, y, 0, s, () => {
      cut(c, m.cloud + (heavy ? 'e6' : m.moon ? 'a0' : 'ee'), puffs[k]);
      cut(c, m.under + (heavy ? 'f0' : 'b8'), bellies[k]);
    });
  }
}

// Peaks: a flat silhouette, one sunlit face with a torn edge, and snow where it lies.
function peaks(c: Brush, p: Plot, roll: Roll, o: { ink: string; lit: string; snow?: string; high: number; low: number; step: number; foot: number; side: number }) {
  const tops: [number, number, number][] = [];
  for (let x = p.a - o.step; x < p.b + o.step; x += o.step * (0.7 + roll() * 0.6)) tops.push([x, o.low + roll() * (o.high - o.low), o.step * (0.75 + roll() * 0.45)]);
  tops.sort((m, n) => n[1] - m[1]);
  for (const [x, h, r] of tops) {
    const y = o.foot - h,
      s = o.side;
    poly(c, o.ink, x - r, o.foot, x - r * 0.52, y + h * 0.58, x - r * 0.4, y + h * 0.53, x - r * 0.08, y + 3, x, y, x + r * 0.16, y + h * 0.2, x + r * 0.27, y + h * 0.25, x + r * 0.6, y + h * 0.66, x + r, o.foot);
    // The lit face falls from the summit to the foot on the sun's side.
    poly(c, o.lit, x, y, x + s * r * 0.12, y + h * 0.17, x + s * r * 0.27, y + h * 0.27, x + s * r * 0.56, y + h * 0.64, x + s * r * 0.8, o.foot, x + s * r * 0.36, o.foot, x + s * r * 0.4, y + h * 0.72, x + s * r * 0.16, y + h * 0.6, x + s * r * 0.23, y + h * 0.42, x + s * r * 0.02, y + h * 0.36);
    if (o.snow && h > o.low + (o.high - o.low) * 0.25)
      poly(c, o.snow, x, y - 0.5, x + r * 0.16, y + h * 0.2, x + r * 0.27, y + h * 0.26, x + r * 0.2, y + h * 0.3, x + r * 0.13, y + h * 0.26, x + r * 0.09, y + h * 0.37, x + r * 0.02, y + h * 0.25, x - r * 0.05, y + h * 0.33, x - r * 0.1, y + h * 0.22, x - r * 0.21, y + h * 0.31, x - r * 0.26, y + h * 0.35, x - r * 0.08, y + 3);
  }
}
const roller = (roll: Roll, base: number, high: number, long: number) => {
  const a = roll() * 9,
    b = roll() * 9;
  return (x: number) => base - high * (0.5 + 0.32 * Math.sin(x / long + a) + 0.18 * Math.sin(x / (long * 0.37) + b));
};
/** A wood seen from far off: only its spires. */
function spires(c: Brush, ink: string, p: Plot, roll: Roll, y: (x: number) => number, low: number, high: number, step: number, gap = 0) {
  c.fillStyle = ink;
  c.beginPath();
  for (let x = p.a; x < p.b; x += step * (0.6 + roll() * 0.8)) {
    if (gap && Math.sin(x / 61 + gap) > 0.35) continue;
    const h = low + (high - low) * roll() ** 1.3,
      f = y(x) + 2,
      r = h * 0.2 + 1.4;
    c.moveTo(x, f - h);
    c.lineTo(x + r * 0.55, f - h * 0.55);
    c.lineTo(x + r * 0.35, f - h * 0.55);
    c.lineTo(x + r, f);
    c.lineTo(x - r, f);
    c.lineTo(x - r * 0.35, f - h * 0.55);
    c.lineTo(x - r * 0.55, f - h * 0.55);
    c.closePath();
  }
  c.fill();
}
/** A near fir, bough by bough, each with a torn hem and a sunny lip. */
export function fir(c: Brush, roll: Roll, x: number, y: number, h: number, ink: string, lit: string, side: number, lean = 0) {
  const n = Math.max(6, Math.round(h / 10)),
    r = h * 0.25,
    top = (t: number) => x + lean * t * t * h;
  poly(c, mix(ink, '#000000', 0.25), x - h * 0.017, y, top(1), y - h, x + h * 0.017, y);
  for (let i = 0; i < n; i++) {
    const t = i / n,
      foot = y - h * (0.09 + t * 0.86),
      w = r * (1 - t) ** 0.82 * (0.84 + roll() * 0.34) + 1.6,
      rise = (h / n) * 1.75,
      x0 = top(t),
      teeth = Math.max(3, Math.round(w / 3.6)),
      left = w * (0.86 + roll() * 0.28),
      right = w * (0.86 + roll() * 0.28);
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(x0, foot - rise);
    c.quadraticCurveTo(x0 - left * 0.34, foot - rise * 0.34, x0 - left, foot + h * 0.012);
    for (let j = 1; j < teeth * 2; j++) {
      const u = j / (teeth * 2);
      c.lineTo(x0 - left + (left + right) * u, foot + (j % 2 ? -rise * 0.22 : rise * 0.1 * roll()) - Math.sin(u * Math.PI) * -h * 0.012);
    }
    c.lineTo(x0 + right, foot + h * 0.012);
    c.quadraticCurveTo(x0 + right * 0.34, foot - rise * 0.34, x0, foot - rise);
    c.fill();
    if (h < 34) continue;
    // Light catches the upper side of the bough.
    const reach = side > 0 ? right : left;
    c.fillStyle = lit;
    c.beginPath();
    c.moveTo(x0 + side * reach * 0.14, foot - rise * 0.68);
    c.quadraticCurveTo(x0 + side * reach * 0.42, foot - rise * 0.24, x0 + side * reach * 0.97, foot);
    c.quadraticCurveTo(x0 + side * reach * 0.52, foot - rise * 0.06, x0 + side * reach * 0.3, foot - rise * 0.2);
    c.fill();
  }
}
function broadleaf(c: Brush, roll: Roll, x: number, y: number, h: number, ink: string, lit: string, side: number) {
  poly(c, mix(ink, '#000000', 0.3), x - h * 0.05, y, x - h * 0.02, y - h * 0.5, x + h * 0.02, y - h * 0.5, x + h * 0.05, y);
  for (const [layer, col] of [[0, ink], [1, lit]] as const) {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        d = Math.sqrt(i / 9) * h * 0.3,
        r = h * (layer ? 0.09 : 0.18) * (0.8 + roll() * 0.4),
        u = x + Math.cos(a) * d + layer * side * h * 0.06,
        v = y - h * 0.68 + Math.sin(a) * d * 0.8 - layer * h * 0.07;
      c.moveTo(u + r, v);
      c.arc(u, v, r, 0, tau);
    }
    c.fill();
  }
}
function willow(c: Brush, roll: Roll, x: number, y: number, h: number, ink: string, lit: string) {
  limb(c, mix(ink, '#1c1208', 0.5), x, y, x + h * 0.06, y - h * 0.4, x - h * 0.04, y - h * 0.8, h * 0.13, 0.5);
  limb(c, mix(ink, '#1c1208', 0.5), x, y - h * 0.4, x + h * 0.16, y - h * 0.6, x + h * 0.26, y - h * 0.78, h * 0.07, 0.4);
  for (const [layer, col] of [[0, ink], [1, lit]] as const)
    for (let i = 0; i < (layer ? 13 : 30); i++) {
      const a = Math.PI * (1 + roll()),
        rx = h * 0.42 * (0.35 + 0.65 * Math.sqrt(roll())),
        u = x + Math.cos(a) * rx,
        v = y - h * 0.72 + Math.sin(a) * h * 0.26,
        fall = h * (0.34 + roll() * 0.34);
      limb(c, col, u, v, u + (u - x) * 0.34, v + fall * 0.3, u + (u - x) * 0.26 + 1, Math.min(y + 5, v + fall), 4.5 - layer * 1.6, 0.1);
      if (!layer) oval(c, col, u, v, h * 0.085, h * 0.06);
    }
}
export function reed(c: Brush, roll: Roll, x: number, y: number, h: number, ink: string, head: string) {
  const lean = roll(-0.16, 0.16) * h;
  limb(c, ink, x, y, x + lean * 0.2, y - h * 0.6, x + lean, y - h, 2.2, 0.5);
  limb(c, ink, x, y, x - lean * 0.6, y - h * 0.4, x - lean * 1.7 - 3, y - h * 0.66, 3, 0.1);
  if (roll() < 0.62)
    at(c, x + lean * 0.86, y - h * 0.9, lean / h, 1, () => cut(c, head, 'M-2.3 6Q-2.8-6 0-8 2.8-6 2.3 6 0 8-2.3 6ZM-.5-8 0-15 .5-8Z'));
}
function palm(c: Brush, roll: Roll, x: number, y: number, h: number, ink: string, lit: string, lean: number) {
  const tx = x + lean * h,
    ty = y - h;
  limb(c, ink, x, y, x + lean * h * 0.15, y - h * 0.55, tx, ty, h * 0.085, 0.55);
  for (const [layer, col] of [[0, ink], [1, lit]] as const)
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * (0.04 + i * 0.131) + roll(-0.1, 0.1),
        r = h * (0.4 + roll() * 0.1) * (layer ? 0.82 : 1),
        ex = tx + Math.cos(a) * r,
        ey = ty + Math.sin(a) * r * 0.5 + r * 0.42;
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(tx, ty);
      c.quadraticCurveTo(tx + Math.cos(a) * r * 0.6, ty + Math.sin(a) * r * 0.75 - 2, ex, ey);
      c.quadraticCurveTo(tx + Math.cos(a) * r * 0.55, ty + Math.sin(a) * r * 0.5 + (layer ? 1 : 4), tx, ty + (layer ? 0 : 2));
      c.fill();
    }
}
function rock(c: Brush, roll: Roll, x: number, y: number, w: number, h: number, ink: string, lit: string, side: number) {
  const k = roll(-0.1, 0.1);
  poly(c, ink, x - w, y, x - w * 0.86, y - h * 0.45, x - w * (0.46 + k), y - h * 0.86, x + w * k, y - h, x + w * 0.5, y - h * 0.8, x + w * 0.84, y - h * 0.38, x + w, y);
  poly(c, lit, x + w * k, y - h, x + side * w * 0.48, y - h * 0.81, x + side * w * 0.8, y - h * 0.38, x + side * w * 0.46, y - h * 0.52, x + side * w * 0.12, y - h * 0.62);
}
const cottage = (wall: string, dim: string, roof: string, shade: string, glass: string) => (c: Brush, x: number, y: number, s: number) =>
  at(c, x, y, 0, s, () => {
    poly(c, wall, -15, 0, -15, -13, 15, -13, 15, 0);
    poly(c, dim, 3, 0, 3, -13, 15, -13, 15, 0);
    poly(c, roof, -18, -12, -11, -24, 8, -24, 3, -12);
    poly(c, shade, 3, -12, 8, -24, 18, -12);
    poly(c, dim, -9, -22, -9, -30, -5, -30, -5, -22);
    c.fillStyle = glass;
    c.fillRect(-10, -9, 4, 4.5);
    c.fillRect(-3, -9, 4, 4.5);
    c.fillRect(8, -8, 3.4, 8);
  });

/** The most distant layer. */
export function far(c: Brush, p: Plot, m: Inks, kind: Mood) {
  const roll = dice(m.seed + 1),
    side = m.sunX > 0.5 ? 1 : -1;
  if (kind === 'night') {
    peaks(c, p, roll, { ink: m.far, lit: m.lit, snow: '#bfe0d6', high: 100, low: 52, step: 116, foot: SHORE + 2, side });
    peaks(c, p, roll, { ink: mix(m.far, m.mid, 0.6), lit: mix(m.lit, m.mid, 0.62), high: 58, low: 26, step: 76, foot: SHORE + 2, side });
  } else if (kind === 'dawn') {
    peaks(c, p, roll, { ink: m.far, lit: m.lit, snow: '#fff0d0', high: 82, low: 40, step: 124, foot: SHORE + 2, side });
    ground(c, mix(m.far, m.mid, 0.5), p.a, p.b, SHORE + 2, 12, roller(roll, SHORE, 40, 90));
  } else if (kind === 'day') {
    ground(c, mix(m.far, m.sky[2], 0.5), p.a, p.b, SHORE + 2, 12, roller(roll, SHORE - 6, 44, 130));
    ground(c, m.far, p.a, p.b, SHORE + 2, 12, roller(roll, SHORE - 2, 32, 84));
  } else if (kind === 'reeds') {
    ground(c, mix(m.far, m.sky[2], 0.45), p.a, p.b, SHORE + 2, 14, roller(roll, SHORE - 10, 26, 150));
    spires(c, mix(m.far, m.mid, 0.35), p, roll, () => SHORE - 8, 5, 14, 9);
  } else if (kind === 'reef') {
    // Two sleeping volcanoes, whatever the width.
    for (const [u, h, r] of [[0.16, 78, 120], [0.86, 60, 104], [0.5, 34, 90]]) {
      const x = p.w * u;
      poly(c, m.far, x - r, SHORE + 2, x - r * 0.5, SHORE - h * 0.42, x - r * 0.15, SHORE - h, x - r * 0.05, SHORE - h + 5, x + r * 0.09, SHORE - h + 1, x + r * 0.46, SHORE - h * 0.46, x + r, SHORE + 2);
      poly(c, m.lit, x + side * r * 0.12, SHORE - h + 2, x + side * r * 0.46, SHORE - h * 0.45, x + side * r * 0.86, SHORE + 2, x + side * r * 0.4, SHORE + 2, x + side * r * 0.3, SHORE - h * 0.36, x + side * r * 0.16, SHORE - h * 0.42);
    }
  } else {
    peaks(c, p, roll, { ink: m.far, lit: mix(m.far, m.lit, 0.35), high: 60, low: 24, step: 150, foot: SHORE + 2, side });
  }
  c.fillStyle = wash(c, SHORE - 46, SHORE + 2, m.mist + '00', m.mist + 'c8');
  c.fillRect(p.a, SHORE - 46, p.b - p.a, 50);
}

/** The near bank with its woods and buildings. */
export function near(c: Brush, p: Plot, m: Inks, kind: Mood) {
  const roll = dice(m.seed + 2),
    side = m.sunX > 0.5 ? 1 : -1,
    { w } = p,
    wide = clamp((w - 420) / 700);
  const bank = roller(roll, SHORE - 1, 15, 70);
  /** Tall trees close in from both sides and leave the middle to the boat. */
  const frame = (tall: number, draw: (x: number, h: number) => void) => {
    const reach = 46 + wide * 190;
    const spots: [number, number][] = [];
    for (let d = -26; d < reach; d += 15 + roll() * 13) {
      const h = tall * (1 - (Math.max(0, d) / reach) * 0.6) * (0.74 + roll() * 0.36);
      spots.push([d, h], [w - d + roll(-8, 8), h * (0.8 + roll() * 0.3)]);
    }
    for (let x = p.a; x < -26; x += 24) spots.push([x, tall * 0.9]);
    for (let x = w + 40; x < p.b; x += 24) spots.push([x, tall * 0.9]);
    spots.sort((i, j) => j[1] - i[1]).forEach(([x, h]) => draw(x, h));
  };
  if (kind === 'dawn') {
    spires(c, m.mid, p, roll, (x) => bank(x) - 10, 12, 30, 8);
    ground(c, m.mid, p.a, p.b, SHORE + 2, 10, (x) => bank(x) - 8);
    c.fillStyle = wash(c, SHORE - 32, SHORE, m.mist + '00', m.mist + '90');
    c.fillRect(p.a, SHORE - 32, p.b - p.a, 34);
    ground(c, m.wood, p.a, p.b, SHORE + 2, 8, bank);
    spires(c, m.wood, p, roll, bank, 16, 40, 13, 1.2);
    mill(c, w * (0.75 - wide * 0.06), SHORE + 1, 1.02);
    frame(112, (x, h) => fir(c, roll, x, SHORE + 3 + roll() * 6, h, mix(m.near, m.wood, roll() * 0.35), m.leaf, side));
    willow(c, roll, w * (0.17 + wide * 0.03), SHORE + 8, 66, '#4f7d4d', '#a7bb5f');
  } else if (kind === 'day') {
    ground(c, m.mid, p.a, p.b, SHORE + 2, 10, (x) => bank(x) - 9);
    spires(c, m.wood, p, roll, (x) => bank(x) - 8, 9, 22, 11, 2.4);
    ground(c, '#f0d49a', p.a, p.b, SHORE + 2, 9, (x) => bank(x) + 4);
    const home = [cottage('#fff6de', '#dfc9a4', '#e0603a', '#a83c28', '#2b6e78'), cottage('#ffe9c0', '#d8b586', '#2f8580', '#1c5a5c', '#2b6e78')];
    const town = w * (0.7 - wide * 0.05);
    [[-58, 0.72, 1], [-28, 0.9, 0], [6, 1.06, 1], [41, 0.86, 0], [70, 0.66, 1]].forEach(([d, s, i]) => home[i](c, town + d, SHORE - 2 + s * 2, s));
    at(c, town + 24, SHORE - 6, 0, 1, () => {
      poly(c, '#fff6de', -5, 0, -5, -40, 5, -40, 5, 0);
      poly(c, '#dfc9a4', 1, 0, 1, -40, 5, -40, 5, 0);
      poly(c, '#e0603a', -7, -39, 0, -56, 7, -39);
      oval(c, '#2b6e78', 0, -32, 2.4);
    });
    for (const [u, s, col] of [[0.12, 0.9, '#e0603a'], [0.36, 0.66, '#ffc94f'], [0.93, 1, '#fff6de']] as const) sailboat(c, w * u, SHORE + 7 + s * 4, s, col);
    // The jetty runs out over the pond.
    const j = town - 104;
    for (let i = 0; i < 6; i++) poly(c, '#6d4a34', j + i * 13, SHORE + 15, j + i * 13, SHORE - 2, j + i * 13 + 3, SHORE - 2, j + i * 13 + 3, SHORE + 15);
    poly(c, '#b78454', j - 5, SHORE - 1, j - 3, SHORE - 4, j + 84, SHORE - 4, j + 84, SHORE - 1);
    frame(62, (x, h) => (roll() < 0.42 ? fir(c, roll, x, SHORE + 3, h * 1.25, m.near, m.leaf, side) : broadleaf(c, roll, x, SHORE + 4, h, mix(m.near, m.wood, 0.3), m.leaf, side)));
  } else if (kind === 'reeds') {
    ground(c, m.mid, p.a, p.b, SHORE + 2, 9, (x) => SHORE - 6 - 4 * Math.sin(x / 33) - roll() * 3);
    windmill(c, w * (0.24 + wide * 0.03), SHORE - 4, 1, m);
    for (let x = p.a; x < p.b; x += 3.4) limb(c, mix(m.wood, m.mid, roll()), x, SHORE + 2, x + 1, SHORE - 9, x + roll(-4, 4), SHORE - 11 - roll() * 15, 2.4, 0.2);
    for (let x = p.a; x < p.b; x += 4.2) limb(c, mix(m.wood, m.near, roll() * 0.8), x, SHORE + 3, x, SHORE - 5, x + roll(-3, 3), SHORE - 5 - roll() * 11, 2.6, 0.2);
    heron(c, w * (0.8 - wide * 0.08), SHORE + 13, 0.92);
    frame(118, (x) => {
      for (let i = 0; i < 4; i++) reed(c, roll, x + roll(-9, 9), SHORE + 12 + roll() * 20, 46 + roll() * 82, mix(m.near, m.wood, roll() * 0.6), '#7a3f22');
    });
  } else if (kind === 'reef') {
    for (const [u, r, n] of [[0.03, 78, 4], [0.66 + wide * 0.02, 54, 3], [1.0, 60, 3]]) {
      const x = w * u;
      c.fillStyle = m.wood;
      c.beginPath();
      c.ellipse(x, SHORE + 3, r, 17, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = '#ffdf9d';
      c.beginPath();
      c.moveTo(x - r - 9, SHORE + 5);
      c.quadraticCurveTo(x, SHORE - 7, x + r + 9, SHORE + 5);
      c.fill();
      for (let i = 0; i < n * 3; i++) broadleaf(c, roll, x + roll(-0.7, 0.6) * r, SHORE - 2, 15 + roll() * 12, mix(m.near, m.wood, roll()), m.leaf, side);
      for (let i = 0; i < n; i++) palm(c, roll, x + (i - (n - 1) / 2) * r * 0.42 + roll(-6, 6), SHORE - 3, 48 + roll() * 34, m.near, m.leaf, roll(-0.36, 0.36));
    }
    hut(c, w * (0.36 + wide * 0.04), SHORE + 3, 1);
  } else if (kind === 'storm') {
    const crag = (x: number, dir: number, r: number, h: number) => {
      const inland = dir > 0 ? Math.min(p.a, x - r) : Math.max(p.b, x + r);
      poly(c, m.wood, inland, SHORE + 4, inland, SHORE - h * 1.12, x - dir * r * 0.4, SHORE - h * 1.04, x + dir * r * 0.05, SHORE - h * 0.94, x + dir * r * 0.24, SHORE - h * 0.55, x + dir * r * 0.5, SHORE - h * 0.4, x + dir * r * 0.62, SHORE + 4);
      for (let i = 0; i < 5; i++) {
        const u = x - dir * r * (0.7 - i * 0.24),
          v = SHORE - h * (0.96 - i * 0.12 * (i > 2 ? 1.6 : 0.4));
        poly(c, m.lit + '4d', u, v, u + dir * r * 0.13, v + h * 0.1, u + dir * r * 0.05, v + h * (0.5 - i * 0.06), u - dir * r * 0.04, v + h * 0.3);
      }
    };
    const beam = w * (0.77 - wide * 0.03);
    crag(beam + 12, -1, 78 + wide * 60, 46);
    lighthouse(c, beam + 40, SHORE - 45, 0.9);
    crag(w * 0.05, 1, 52 + wide * 70, 62);
    for (const [u, h] of [[0.33, 22], [0.4, 12], [0.58, 15]]) rock(c, roll, w * u, SHORE + 6, h * 0.8, h, m.wood, m.lit, side);
    for (let x = w * 0.05 + 6 + wide * 12; x > p.a; x -= 15 + roll() * 9) fir(c, roll, x, SHORE - 57 - roll() * 5, 34 + roll() * 26, m.near, m.leaf, side, 0.16);
    for (let x = beam + 74 - wide * 10; x < p.b; x += 16 + roll() * 12) fir(c, roll, x, SHORE - 41 - roll() * 5, 28 + roll() * 28, m.near, m.leaf, side, 0.16);
    // White water where the swell meets the rock.
    for (let i = 0; i < 26; i++) {
      const u = i % 2 ? w * 0.05 + (52 + wide * 70) * (0.62 - roll() * 1.4) : beam + 12 - (78 + wide * 60) * (0.62 - roll() * 1.4);
      oval(c, m.crest + 'b0', u, SHORE + 4 - roll() * 4, 4 + roll() * 9, 1.4 + roll() * 2);
    }
  } else {
    spires(c, m.mid, p, roll, (x) => bank(x) - 12, 16, 40, 8);
    ground(c, m.mid, p.a, p.b, SHORE + 2, 10, (x) => bank(x) - 10);
    c.fillStyle = wash(c, SHORE - 30, SHORE, m.mist + '00', m.mist + '55');
    c.fillRect(p.a, SHORE - 30, p.b - p.a, 32);
    spires(c, m.wood, p, roll, bank, 20, 50, 10, 0.4);
    ground(c, m.wood, p.a, p.b, SHORE + 2, 8, bank);
    cabin(c, w * (0.27 + wide * 0.02), SHORE + 1, 1.05);
    frame(136, (x, h) => fir(c, roll, x, SHORE + 3 + roll() * 7, h, m.near, m.leaf, side));
  }
  // A dark, wet lip where the land goes in.
  if (kind === 'reef' || kind === 'storm') return line(c, mix(m.far, m.sheet[1], 0.5) + 'a0', 1.4, p.a, SHORE + 3.4, p.b, SHORE + 3.4);
  for (let x = p.a; x < p.b; x += 7 + roll() * 9)
    oval(c, mix(m.near, m.wood, roll() * 0.6), x, SHORE + 3 + roll() * 2, 7 + roll() * 12, 2.2 + roll() * 1.6);
}

/** The pond between the far bank and the glass: the scene again, upside down and shaken. */
export function pond(c: Brush, p: Plot, m: Inks, scene: HTMLCanvasElement | null, scale: number) {
  const foot = WATER + 13;
  c.fillStyle = wash(c, SHORE + 2, WATER, ...m.sheet);
  c.fillRect(p.a, SHORE + 3, p.b - p.a, foot - SHORE - 3);
  const roll = dice(m.seed + 3);
  if (scene) {
    c.save();
    for (let y = SHORE + 3; y < WATER + 2; y += 1) {
      const d = y - SHORE - 3,
        from = SHORE - 1 - d * 1.75,
        shake = Math.sin(d * 1.3) * d * 0.09 + Math.sin(d * 0.51) * d * 0.13;
      c.globalAlpha = clamp(0.78 - d * 0.0125);
      c.drawImage(scene, 0, (from - p.top) * scale, scene.width, 1.75 * scale, p.a + shake, y, p.b - p.a, 1.06);
    }
    c.restore();
  }
  c.fillStyle = wash(c, SHORE + 14, WATER, m.sheet[1] + '00', m.sheet[1] + 'a6');
  c.fillRect(p.a, SHORE + 14, p.b - p.a, foot - SHORE - 14);
  // Flat ripples, wider as they come nearer.
  for (let i = 0; i < (p.b - p.a) / 8; i++) {
    const t = roll(),
      y = SHORE + 5 + t * t * 34,
      x = p.a + roll() * (p.b - p.a),
      r = 5 + t * 24 * (0.4 + roll());
    c.fillStyle = (i % 3 ? m.crest : mix(m.sheet[1], coal, 0.45)) + (i % 3 ? '40' : '3a');
    c.beginPath();
    c.ellipse(x, y, r, 0.45 + t * 0.7, 0, 0, tau);
    c.fill();
  }
  line(c, m.crest + '70', 0.9, p.a, SHORE + 3, p.b, SHORE + 3);
}

function mill(c: Brush, x: number, y: number, s: number) {
  at(c, x, y, 0, s, () => {
    poly(c, '#8f6a55', -26, 3, -26, -24, 28, -24, 28, 3);
    poly(c, '#6b4a42', 6, 3, 6, -24, 28, -24, 28, 3);
    for (let i = 0; i < 16; i++) oval(c, i % 3 ? '#a9836a' : '#6f5044', -23 + ((i * 17) % 29), -2 - ((i * 7) % 20), 2.6, 1.5);
    poly(c, '#f3dfb4', -28, -23, -28, -44, 30, -44, 30, -23);
    poly(c, '#cfae83', 6, -23, 6, -44, 30, -44, 30, -23);
    for (const u of [-28, -12, 4, 28]) poly(c, '#5b3a31', u, -22, u, -45, u + 2.6, -45, u + 2.6, -22);
    poly(c, '#5b3a31', -28, -33, -28, -35, 30, -35, 30, -33);
    poly(c, '#bf4f31', -34, -42, -20, -66, 13, -66, 4, -42);
    poly(c, '#87342a', 4, -42, 13, -66, 36, -42);
    for (let i = 0; i < 4; i++) line(c, '#8f3728', 1, -31 + i * 3.4, -47 - i * 5, 6 + i * 2, -47 - i * 5);
    poly(c, '#7a4a3a', -14, -60, -14, -76, -7, -76, -7, -60);
    c.fillStyle = '#ffdc79';
    for (const u of [-22, -7, 12]) c.fillRect(u, -32, 6, 6.5);
    c.fillRect(13, -14, 6, 8);
  });
}
/** The mill wheel turns with the clock, so it is drawn over the cached bank. */
export function millwheel(c: Brush, x: number, y: number, t: number) {
  at(c, x, y, 0, 1, () => {
    oval(c, '#3f2a26', 0, 0, 19);
    oval(c, '#8c5b3b', 0, 0, 18);
    oval(c, '#2f3f3c', 0, 0, 13.5);
    c.rotate(t * 0.55);
    for (let i = 0; i < 10; i++) {
      c.rotate(tau / 10);
      poly(c, '#8c5b3b', -1, 0, -1, -19, 1, -19, 1, 0);
      poly(c, '#c0834f', -4.5, -16, -4.5, -21, 4.5, -21, 4.5, -16);
    }
    oval(c, '#e9b466', 0, 0, 3.6);
  });
}
function sailboat(c: Brush, x: number, y: number, s: number, sail: string) {
  at(c, x, y, 0, s, () => {
    cut(c, '#7d3f2a', 'M-13-3H14L10 2H-9Z');
    cut(c, cream, 'M-13-3H14L13.4-1.4H-12Z');
    line(c, '#5b3a31', 1.2, 0, -3, 0, -29);
    cut(c, sail, 'M1.4-28Q13-14 12-5H1.4Z');
    cut(c, mix(sail, '#8a4a3a', 0.3), 'M-1.4-25-10-5H-1.4Z');
  });
}
function windmill(c: Brush, x: number, y: number, s: number, m: Inks) {
  at(c, x, y, 0, s, () => {
    cut(c, '#8b5a35', 'M-11 4-6.5-40H6.5L11 4Z');
    cut(c, '#5f4028', 'M1 4 1.6-40H6.5L11 4Z');
    cut(c, m.near, 'M-9-39Q-8-51 0-52 8-51 9-39Z');
    c.fillStyle = '#ffe08a';
    c.fillRect(-4.4, -30, 3.4, 4.6);
    c.fillRect(-5, -14, 3.6, 5);
  });
}
export function sails(c: Brush, x: number, y: number, t: number) {
  at(c, x, y, 0, 1, () => {
    c.rotate(t * 0.35);
    for (let i = 0; i < 4; i++) {
      c.rotate(tau / 4);
      line(c, '#4b3422', 1.5, 0, 0, 0, -35);
      cut(c, '#fff0c4e0', 'M1-33H7.5L6-9H1Z');
      cut(c, '#4b342299', 'M1-26H7V-25H1ZM1-19H6.6V-18H1Z');
    }
    oval(c, '#4b3422', 0, 0, 2.4);
  });
}
function heron(c: Brush, x: number, y: number, s: number) {
  at(c, x, y, 0, s, () => {
    line(c, '#3b3426', 1.3, -2, -14, -3, 0);
    line(c, '#3b3426', 1.3, 3, -14, 5, -7, 3, 0);
    cut(c, '#e8ddb8', 'M-15-13Q-6-29 5-26 9-30 5-40 3-51 10-52 15-52 15-48L27-45 14-44.6Q9-44 11-38 14-27 7-18 0-10-15-13Z');
    cut(c, '#6c7a72', 'M-15-13Q-8-26 4-23 4-15-4-13-10-11-15-13Z');
    cut(c, '#3b3426', 'M8-51Q3-53-3-50 4-49 9-48Z');
    oval(c, coal, 11.4, -48.6, 0.9);
  });
}
function hut(c: Brush, x: number, y: number, s: number) {
  at(c, x, y, 0, s, () => {
    for (const u of [-20, -7, 8, 22]) limb(c, '#6b3b34', u, -12, u, 0, u + 1, 12, 3, 0.8);
    poly(c, '#a5593d', -27, -11, -27, -15, 29, -15, 29, -11);
    poly(c, '#d98a54', -18, -15, -18, -32, 20, -32, 20, -15);
    poly(c, '#a85f41', 4, -15, 4, -32, 20, -32, 20, -15);
    c.fillStyle = '#ffe58f';
    c.fillRect(-13, -28, 8, 8);
    c.fillRect(9, -27, 6, 12);
    poly(c, '#7f4a36', -28, -30, -8, -51, 9, -51, 30, -30, 24, -28, 16, -31, 9, -28, 1, -31, -7, -28, -15, -31, -22, -28);
    poly(c, '#b8764a', -28, -30, -8, -51, -2, -51, -14, -31, -22, -28);
  });
}
function lighthouse(c: Brush, x: number, y: number, s: number) {
  at(c, x, y, 0, s, () => {
    cut(c, '#efe5c8', 'M-9 2-6-40H6L9 2Z');
    cut(c, '#b9b19a', 'M1 2V-40H6L9 2Z');
    cut(c, '#c4502f', 'M-8.4-7-7.5-19H7.5L8.4-7ZM-6.8-28-6.2-37H6.2L6.8-28Z');
    cut(c, '#8d3527', 'M1-7V-19H7.5L8.4-7ZM1-28V-37H6.2L6.8-28Z');
    cut(c, '#13262d', 'M-9-40H9V-43H-9ZM-6-54 0-61 6-54Z');
    cut(c, '#ffe89a', 'M-4.6-43H4.6V-54H-4.6Z');
  });
}
function cabin(c: Brush, x: number, y: number, s: number) {
  at(c, x, y, 0, s, () => {
    poly(c, '#4a2f33', -20, 2, -20, -17, 20, -17, 20, 2);
    for (let i = 0; i < 4; i++) line(c, '#2f2028', 1.2, -20, -2 - i * 4.4, 20, -2 - i * 4.4);
    poly(c, '#10253a', -26, -15, -15, -34, 9, -34, 4, -15);
    poly(c, '#0a1b2c', 4, -15, 9, -34, 26, -15);
    poly(c, '#d5ece2', -26, -15, -15, -34, 9, -34, 7.6, -30, 0, -31, -6, -28, -12, -30, -17, -24, -21, -21);
    poly(c, '#2f2028', -10, -32, -10, -42, -5, -42, -5, -32);
    c.fillStyle = '#ffd36b';
    c.fillRect(-14, -12, 9, 8);
    c.fillRect(9, -11, 6, 12);
    c.fillStyle = '#4a2f33';
    c.fillRect(-10, -12, 1.2, 8);
    c.fillRect(-14, -8.6, 9, 1.2);
  });
  glow(c, x - 10, y - 8, 30, '#ffc95f4d'.slice(0, 7) + '4d');
}
export function chimney(c: Brush, x: number, y: number, t: number, ink: string) {
  for (let i = 0; i < 5; i++) {
    const u = (t * 0.13 + i / 5) % 1;
    oval(c, ink + veil(0.34 * (1 - u) * Math.min(1, u * 6)), x + Math.sin(u * 5 + i) * 4 + u * 17, y - u * 40, 2.5 + u * 7, 2 + u * 5);
  }
}
/** Where the moving parts of a bank sit, so the painter can lay them on the cached layer. */
export const landmark = (kind: Mood, w: number) => {
  const wide = clamp((w - 420) / 700);
  return kind === 'dawn' ? { x: w * (0.75 - wide * 0.06) - 37, y: SHORE - 8 }
    : kind === 'reeds' ? { x: w * (0.24 + wide * 0.03), y: SHORE - 46 }
    : kind === 'storm' ? { x: w * (0.77 - wide * 0.03) + 40, y: SHORE - 45 - 43 }
    : kind === 'reef' ? { x: w * (0.36 + wide * 0.04), y: SHORE - 24 }
    : kind === 'night' ? { x: w * (0.27 + wide * 0.02) - 8, y: SHORE - 43 }
    : { x: w * (0.7 - wide * 0.05), y: SHORE };
};
