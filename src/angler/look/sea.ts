import type { Mood } from '../model';
import { WATER } from '../types';
import { clamp, dice, glow, line, oval, tau, veil, wash, type Brush } from './ink';
import type { Deep } from './deep';
import { SHORE } from './land';
import type { Inks } from './moods';

/** The height of the surface: three swells that never fall into step. */
export const swell = (m: Inks, t: number) => (x: number) =>
  WATER - m.swell * (0.56 * Math.sin(x * 0.019 + t * 1.05) + 0.3 * Math.sin(x * 0.043 - t * 1.6) + 0.14 * Math.sin(x * 0.103 + t * 2.4));

export function shafts(c: Brush, p: Deep, m: Inks, t: number, strength: number) {
  const n = Math.round(4 + (p.b - p.a) / 190),
    sun = p.w * m.sunX;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = wash(c, WATER, 600, m.ray + '24', m.ray + '12', m.ray + '00');
  for (let i = 0; i < n; i++) {
    const x = p.a + ((i + 0.5) * (p.b - p.a)) / n + Math.sin(t * 0.13 + i * 2.1) * 20,
      lean = (x - sun) * 0.22 + 26,
      r = 9 + ((i * 37) % 23),
      fade = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.21 + i * 1.7));
    // Three nested blades, so the light has a heart and no hard edge.
    c.globalAlpha = strength * fade;
    for (let j = 1; j < 4; j++) {
      const q = (r * j) / 2.6;
      c.beginPath();
      c.moveTo(x - q, WATER + 2);
      c.lineTo(x + q, WATER + 2);
      c.lineTo(x + q * 2.5 + lean, 600);
      c.lineTo(x - q * 1.7 + lean, 600);
      c.fill();
    }
  }
  c.restore();
}
/** The skin of the water: the bright living line the whole picture hangs from. */
export function surface(c: Brush, p: Deep, m: Inks, t: number) {
  const y = swell(m, t),
    foot = WATER + 15,
    step = 7;
  c.fillStyle = m.water[0];
  c.beginPath();
  c.moveTo(p.a, foot);
  for (let x = p.a; x <= p.b + step; x += step) c.lineTo(x, y(x));
  c.lineTo(p.b + step, foot);
  c.fill();
  // Light folding just under the skin.
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = m.ray + ['4a', '30', '1c'][i];
    c.lineWidth = 2.6 - i * 0.5;
    c.beginPath();
    for (let x = p.a; x <= p.b + step; x += step * 1.5)
      c.lineTo(x, y(x) + 7 + i * 8 + Math.sin(x * (0.052 - i * 0.008) + t * (1.2 - i * 0.3) + i * 2) * (2.4 + i * 1.6));
    c.stroke();
  }
  c.restore();
  for (const [ink, width, d] of [[m.water[2] + '66', 3, 3.4], [m.crest, 2.8, 0]] as const) {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.lineJoin = 'round';
    c.beginPath();
    for (let x = p.a; x <= p.b + step; x += step) c.lineTo(x, y(x) + d);
    c.stroke();
  }
}
/** Sun or moon on the pond, broken into dashes. */
export function glints(c: Brush, p: Deep, m: Inks, t: number, sunX: number) {
  const roll = dice(m.seed + 51);
  c.fillStyle = m.moon ? '#fff6d6' : m.sun;
  for (let i = 0; i < 30; i++) {
    const u = roll(),
      y = SHORE + 5 + u * 32,
      x = sunX + roll(-1, 1) * (7 + u * 28),
      shine = Math.sin(t * (1.4 + roll()) + i * 2.4);
    if (shine < -0.2) continue;
    c.globalAlpha = 0.35 + 0.6 * shine * shine;
    c.beginPath();
    c.ellipse(x + Math.sin(t + i) * 2, y, 3 + u * 9 * (0.5 + shine * 0.5), 0.6 + u * 0.7, 0, 0, tau);
    c.fill();
  }
  c.fillStyle = m.crest;
  const n = (p.b - p.a) / 26;
  for (let i = 0; i < n; i++) {
    const u = roll(),
      x = p.a + roll() * (p.b - p.a),
      shine = Math.sin(t * (0.9 + roll()) + i * 1.9);
    if (shine < 0.35) continue;
    c.globalAlpha = (shine - 0.35) * 0.9;
    c.beginPath();
    c.ellipse(x, SHORE + 6 + u * 33, 3 + u * 9, 0.5 + u * 0.5, 0, 0, tau);
    c.fill();
  }
  c.globalAlpha = 1;
}
export function motes(c: Brush, p: Deep, m: Inks, kind: Mood, t: number) {
  const roll = dice(m.seed + 61),
    span = p.b - p.a;
  c.fillStyle = m.crest;
  for (let i = 0; i < span / 22; i++) {
    const v = roll(),
      x = p.a + ((roll() * span + t * (3 + v * 5) + Math.sin(t * 0.6 + i) * 6) % span),
      y = WATER + 26 + ((roll() * 480 + t * (2 + v * 3)) % 480);
    c.globalAlpha = 0.14 + v * 0.2;
    c.beginPath();
    c.arc(x, y, 0.7 + v * 1.1, 0, tau);
    c.fill();
  }
  c.globalAlpha = 1;
  // Strings of bubbles from a few fixed holes in the floor.
  const holes = 2 + Math.round(p.w / 380);
  for (let i = 0; i < holes; i++) {
    const x = p.w * (0.09 + (i * 0.83) / Math.max(1, holes - 1)) + roll(-14, 14);
    for (let j = 0; j < 7; j++) {
      const u = (t * (0.07 + roll() * 0.03) + j / 7 + roll()) % 1,
        r = 1.4 + u * 3.4 * roll(0.6, 1.1),
        bx = x + Math.sin(u * 21 + i + j) * (3 + u * 7),
        by = 690 - u * 486;
      bubble(c, bx, by, r, m, Math.min(1, u * 8, (1 - u) * 8));
    }
  }
  if (kind !== 'night') return;
  // Plankton in the trench.
  for (let i = 0; i < span / 34; i++) {
    const x = p.a + ((roll() * span + t * 2) % span),
      y = 380 + roll() * 300,
      s = 0.5 + 0.5 * Math.sin(t * (0.8 + roll()) + i);
    oval(c, '#8dffdb' + veil(0.12 + s * 0.5), x, y + Math.sin(t * 0.4 + i) * 6, 1.1 + s * 0.7);
  }
}
export function bubble(c: Brush, x: number, y: number, r: number, m: Pick<Inks, 'crest'>, fade = 1) {
  c.globalAlpha = 0.75 * clamp(fade);
  c.strokeStyle = m.crest;
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.stroke();
  oval(c, m.crest, x - r * 0.34, y - r * 0.36, r * 0.24);
  c.globalAlpha = 1;
}
export function rain(c: Brush, p: Deep, t: number, surface: (x: number) => number) {
  const roll = dice(77),
    span = p.b - p.a + 80,
    drop = 215 - p.top;
  c.strokeStyle = '#dcebdd66';
  c.lineWidth = 1.1;
  c.beginPath();
  for (let i = 0; i < span / 9; i++) {
    const u = (roll() + t * (1.5 + roll() * 0.5)) % 1,
      x = p.a + ((roll() * span + 60 - u * 60 + span) % span),
      y = p.top + u * drop,
      len = 11 + roll() * 12;
    if (y > surface(x)) continue;
    c.moveTo(x, y - len);
    c.lineTo(x - len * 0.26, y);
  }
  c.stroke();
  c.lineWidth = 1.2;
  c.strokeStyle = '#eef6e4';
  for (let i = 0; i < span / 46; i++) {
    const beat = t * 1.9 + roll(),
      u = beat % 1,
      x = p.a + (((roll() + Math.floor(beat) * 0.381) % 1) * span);
    c.globalAlpha = (1 - u) * 0.8;
    c.beginPath();
    c.ellipse(x, surface(x) - 1, 1 + u * 8, 0.6 + u * 1.7, 0, 0, tau);
    c.stroke();
  }
  c.globalAlpha = 1;
}
/** Sheet lightning, far away and slow: a swell of light and never a flicker. */
export function lightning(c: Brush, p: Deep, t: number) {
  const beat = t / 9,
    u = (beat % 1) * 9,
    x = p.w * (0.15 + ((Math.floor(beat) * 0.37) % 0.7));
  if (u > 1.1) return;
  const shine = Math.sin((u / 1.1) * Math.PI);
  glow(c, x, 70, 190, '#fff3c4' + veil(shine * 0.5));
  c.strokeStyle = '#fffbe2' + veil(shine * 0.95);
  c.lineWidth = 2.2;
  c.lineJoin = 'miter';
  line(c, c.strokeStyle, 2.2, x, 34, x - 9, 62, x + 3, 74, x - 12, 104, x - 2, 112, x - 14, SHORE - 6);
  line(c, c.strokeStyle, 1.2, x + 3, 74, x + 20, 92, x + 16, 106);
}
