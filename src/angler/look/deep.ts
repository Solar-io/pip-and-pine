import type { Mood } from '../model';
import { BED, WATER } from '../types';
import { at, clamp, coal, cream, cut, dice, glow, ground, limb, line, mix, oval, poly, stipple, tau, veil, wash, type Brush } from './ink';
import { reed, type Plot } from './land';
import type { Inks } from './moods';

type Roll = ReturnType<typeof dice>;
export interface Deep extends Plot {
  foot: number; // the bottom of the paper, 720 or more
}

/** The body of water: one gradient, then stepped bands like successive pulls of ink. */
export function water(c: Brush, p: Deep, m: Inks) {
  const roll = dice(m.seed + 9);
  c.fillStyle = m.water[0];
  c.fillRect(p.a, WATER, p.b - p.a, 20);
  c.fillStyle = wash(c, WATER + 14, 705, ...m.water);
  c.fillRect(p.a, WATER + 14, p.b - p.a, p.foot - WATER - 14);
  c.save();
  c.beginPath();
  c.rect(p.a, WATER, p.b - p.a, p.foot - WATER);
  c.clip();
  const x = p.w * m.sunX;
  glow(c, x, WATER - 10, 330, m.ray + '5c');
  glow(c, x, WATER - 6, 130, m.ray + '52');
  c.restore();
  for (let i = 0; i < 5; i++) {
    const y = 262 + i * 84,
      a = roll() * 9,
      edge = (u: number) => y + Math.sin(u / 118 + a) * 11 + Math.sin(u / 47 + a * 2) * 4.5;
    ground(c, mix(m.water[Math.min(4, i + 1)], '#04121c', 0.35) + '2b', p.a, p.b, p.foot, 11, edge);
    // A thin catch of light rides the top of each band.
    c.strokeStyle = m.water[0] + '2e';
    c.lineWidth = 1.4;
    c.beginPath();
    for (let u = p.a; u < p.b; u += 11) c.lineTo(u, edge(u) - 1);
    c.stroke();
    stipple(c, mix(m.water[Math.min(4, i + 1)], '#04121c', 0.3) + '60', p.a, p.b, y - 14, y - 60, roll, 0.42);
  }
}

const steep = (w: number, x: number, reach: number) => Math.max(clamp(1 - x / reach), clamp(1 - (w - x) / reach));

function towers(c: Brush, roll: Roll, x: number, y: number, h: number, ink: string, lit: string) {
  // A head of table coral: a stem and stacked plates.
  limb(c, ink, x, y, x + roll(-4, 4), y - h * 0.5, x + roll(-3, 3), y - h, h * 0.2, 0.7);
  for (let i = 0; i < 3; i++) {
    const v = y - h * (0.42 + i * 0.27),
      r = h * (0.4 - i * 0.07) * (0.8 + roll() * 0.4),
      u = x + roll(-0.1, 0.1) * h;
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(u - r, v - 3);
    c.quadraticCurveTo(u, v - 9, u + r, v - 3);
    c.quadraticCurveTo(u + r * 0.4, v + 5, u, v + h * 0.12);
    c.quadraticCurveTo(u - r * 0.4, v + 5, u - r, v - 3);
    c.fill();
    c.strokeStyle = lit;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(u - r, v - 3.4);
    c.quadraticCurveTo(u, v - 9.4, u + r, v - 3.4);
    c.stroke();
  }
}
/** Drowned country in the distance. Quiet inks: fish must read against it. */
export function hinterland(c: Brush, p: Deep, m: Inks, kind: Mood) {
  const roll = dice(m.seed + 13),
    { w } = p,
    wide = clamp((w - 420) / 700),
    reach = 120 + wide * 330;
  for (const layer of [0, 1]) {
    // Far hills hold more of the light than the deep behind them; near ones stand dark.
    const ink = layer ? mix(m.water[3], m.water[4], 0.55) : mix(m.water[2], m.water[3], 0.5),
      foot = layer ? mix(m.water[4], '#04121c', 0.25) : mix(m.water[3], m.water[4], 0.5),
      lit = mix(ink, m.water[1], layer ? 0.3 : 0.4),
      k1 = roll() * 9,
      base = 640 + layer * 34,
      climb = kind === 'night' ? 300 : kind === 'storm' ? 210 : kind === 'reef' ? 150 : 128;
    const y = (x: number) =>
      base - steep(w, x, reach * (1 - layer * 0.25)) ** 1.5 * climb * (1 - layer * 0.3) - Math.sin(x / 71 + k1) * 13 - Math.sin(x / 29 + k1) * 5 - (kind === 'night' || kind === 'storm' ? Math.abs(((x / 41 + k1) % 2) - 1) * 24 : 0);
    if (kind === 'reeds')
      for (let i = 0; i < (p.b - p.a) / 21; i++) {
        const x = p.a + roll() * (p.b - p.a);
        if (Math.abs(x / w - 0.5) < 0.17 && w > 600) continue;
        limb(c, ink, x, p.foot, x + roll(-9, 9), 460, x + roll(-16, 16), WATER + 10, 4 + layer * 3, 0.5);
      }
    if (kind === 'day' && !layer)
      for (let i = 0; i < 4 + wide * 5; i++) {
        const x = w * 0.58 + i * 34;
        poly(c, ink, x, p.foot, x, WATER + 8, x + 8, WATER + 8, x + 9, p.foot);
        if (i) line(c, ink, 3, x - 28, 330 - (i % 2) * 40, x + 4, 290 + (i % 2) * 40);
      }
    if (kind === 'reef')
      for (let i = 0; i < (p.b - p.a) / (layer ? 74 : 60); i++) {
        const x = p.a + roll() * (p.b - p.a);
        towers(c, roll, x, y(x) + 14, 44 + roll() * 62, ink, lit);
      }
    ground(c, wash(c, base - climb * 0.7, p.foot - 30, ink, foot), p.a, p.b, p.foot, 9, y);
    c.strokeStyle = lit + '9c';
    c.lineWidth = 1.6;
    c.beginPath();
    for (let x = p.a; x < p.b; x += 9) c.lineTo(x, y(x));
    c.stroke();
    stipple(c, lit + '80', p.a, p.b, base - 26, base + 40, roll, 0.5);
    if (kind === 'storm' && !layer) wreck(c, w * (0.31 - wide * 0.03), y(w * 0.3) + 26, 0.94 + wide * 0.3, mix(m.water[2], m.water[3], 0.25), mix(m.water[1], m.water[2], 0.4));
    if (kind === 'night' && layer) ribs(c, w * (0.6 + wide * 0.04), base + 16, 0.8 + wide * 0.35, mix(m.water[2], '#9fc4b6', 0.36));
  }
}

function wreck(c: Brush, x: number, y: number, s: number, ink: string, lit: string) {
  at(c, x, y, 0.16, s, () => {
    cut(c, ink, 'M-104-40-84-46-80-30H56Q82-34 104-58L110-50Q100 0 70 22H-66Q-94 4-104-40Z');
    line(c, ink, 7, -36, -30, -48, -150);
    line(c, ink, 5, 26, -30, 22, -112);
    line(c, ink, 4, -82, -104, -14, -116);
    line(c, ink, 1.6, -48, -148, -98, -40);
    line(c, ink, 1.6, -48, -148, 24, -110, 92, -48);
    cut(c, ink, 'M-78-103Q-72-84-80-66-66-72-60-60-50-74-38-62-34-84-18-114Z');
    for (let i = 0; i < 4; i++) c.strokeStyle = lit, c.lineWidth = 1.5, c.beginPath(), c.moveTo(-96 + i * 4, -20 + i * 11), c.quadraticCurveTo(0, -14 + i * 11, 100 - i * 9, -34 + i * 13), c.stroke();
    cut(c, lit, 'M-14-12 8-15 18 0 8 12-12 10-20-2Z');
    cut(c, mix(ink, '#02090f', 0.5), 'M-10-9 7-11 14 0 6 9-10 7-15-2Z');
    for (const u of [-58, -40, 44, 60]) oval(c, lit, u, -14 - Math.abs(u) * 0.06, 4), oval(c, mix(ink, '#02090f', 0.5), u, -14 - Math.abs(u) * 0.06, 2.6);
  });
}
function ribs(c: Brush, x: number, y: number, s: number, ink: string) {
  at(c, x, y, 0, s, () => {
    c.strokeStyle = ink;
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const h = 74 * Math.sin(0.5 + i * 0.25),
        u = -84 + i * 19;
      c.lineWidth = 6 - i * 0.35;
      c.beginPath();
      c.moveTo(u, 6);
      c.bezierCurveTo(u - 17, -h * 0.5, u - 4, -h, u + 21, -h * 1.04);
      c.stroke();
    }
    c.lineCap = 'butt';
    cut(c, ink, 'M90 8Q92-26 126-32 164-34 186-2 170 6 150 2 130 12 90 8Z');
    oval(c, '#06182a', 121, -12, 7, 5);
  });
}

function branch(c: Brush, roll: Roll, x: number, y: number, a: number, len: number, width: number, ink: string, tip: string, depth: number) {
  const tx = x + Math.cos(a) * len,
    ty = y + Math.sin(a) * len;
  limb(c, ink, x, y, (x + tx) / 2 + roll(-0.12, 0.12) * len, (y + ty) / 2, tx, ty, width, 0.76);
  oval(c, depth ? ink : tip, tx, ty, width * 0.45);
  if (!depth) return;
  for (const d of [-1, 1]) branch(c, roll, tx, ty, a + d * roll(0.28, 0.62), len * roll(0.62, 0.84), width * 0.72, ink, tip, depth - 1);
}
export function coral(c: Brush, roll: Roll, x: number, y: number, s: number, kind: number, ink: string, tip: string) {
  const dim = mix(ink, coal, 0.32);
  if (kind === 0) {
    branch(c, roll, x + 2, y + 2, -Math.PI / 2 - 0.1, 17 * s, 8 * s, dim, dim, 3);
    branch(c, roll, x, y, -Math.PI / 2 + 0.06, 18 * s, 6.5 * s, ink, tip, 3);
  } else if (kind === 1) {
    // Brain coral.
    oval(c, dim, x, y, 22 * s, 17 * s);
    oval(c, ink, x - 1.5 * s, y - 2 * s, 20 * s, 15 * s);
    c.strokeStyle = tip;
    c.lineWidth = 1.5 * s;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      const u = x + (i - 2.6) * 6.2 * s;
      c.moveTo(u, y - Math.sqrt(Math.max(0, 1 - ((i - 2.6) / 3.3) ** 2)) * 14 * s);
      c.bezierCurveTo(u + 5 * s, y - 9 * s, u - 5 * s, y - 6 * s, u + 1.5 * s, y);
      c.stroke();
    }
  } else if (kind === 2) {
    // A sea fan, ribbed like a leaf.
    at(c, x, y, roll(-0.2, 0.2), s, () => {
      cut(c, dim, 'M-2 2Q-6-14-26-26-34-48-14-58 4-68 22-54 36-38 22-20 6-12 3 2Z');
      cut(c, ink, 'M-1 2Q-6-14-23-26-30-46-13-54 4-63 19-51 32-37 20-21 6-12 2 2Z');
      for (let i = -3; i < 4; i++) limb(c, tip, 0, -4, i * 3, -24, i * 7, -48 + Math.abs(i) * 5, 1.8, 0.4);
    });
  } else {
    // Tube sponges.
    for (const [d, h] of [[-9, 0.72], [8, 0.86], [0, 1.1]]) {
      const u = x + d * s,
        v = y - 36 * h * s;
      limb(c, d ? dim : ink, u * 0.96 + x * 0.04, y + 2, u, (y + v) / 2, u + d * 0.2, v, 10 * s, 1.08);
      oval(c, tip, u + d * 0.2, v, 5.6 * s, 2.5 * s);
      oval(c, mix(ink, coal, 0.6), u + d * 0.2, v + 0.3, 3.6 * s, 1.5 * s);
    }
  }
}
function boulder(c: Brush, roll: Roll, x: number, y: number, r: number, ink: string, lit: string) {
  const h = r * roll(0.7, 1);
  poly(c, ink, x - r, y + 4, x - r * 0.9, y - h * 0.4, x - r * 0.4, y - h * 0.9, x + r * 0.2, y - h, x + r * 0.8, y - h * 0.55, x + r, y + 4);
  poly(c, lit, x - r * 0.84, y - h * 0.42, x - r * 0.38, y - h * 0.88, x + r * 0.18, y - h * 0.97, x + r * 0.05, y - h * 0.7, x - r * 0.4, y - h * 0.6);
}
const star = 'M0-7 1.9-2.2 7-2.1 3 1.2 4.4 6.2 0 3.4-4.4 6.2-3 1.2-7-2.1-1.9-2.2Z';

/** The floor itself, with everything that lies on it. */
export function floor(c: Brush, p: Deep, m: Inks, kind: Mood) {
  const roll = dice(m.seed + 17),
    { w } = p,
    wide = clamp((w - 420) / 700),
    reach = 60 + wide * 130;
  const y = (x: number) => BED + 3 - steep(w, x, reach) ** 1.6 * 44 - Math.sin(x / 53 + m.seed) * 2.6 - Math.sin(x / 19) * 1.1;
  const dim = mix(m.bed, m.water[4], 0.42),
    side = (d: number) => (roll() < 0.5 ? d : w - d);
  // Bigger pieces keep to the banks, so the middle stays clear water.
  if (kind === 'reef') {
    for (let i = 0; i < (p.b - p.a) / 30; i++) {
      const x = p.a + roll() * (p.b - p.a);
      coral(c, roll, x, y(x) + 6, 0.62 + roll() * 0.6, i % 4, mix(['#ef5a4c', '#ffa13d', '#e8488a', '#f6cf5b', '#38b7a2'][i % 5], m.water[3], 0.28), ['#ffd3a0', '#fff0c4', '#ffc0cf', '#fff6d8', '#c4f7dc'][i % 5]);
    }
  } else {
    for (let i = 0; i < 4 + wide * 9; i++) {
      const x = side(-14 + roll() * reach * 1.1);
      boulder(c, roll, x, y(x) + 6, 11 + roll() * 25, mix(dim, '#0a1c26', 0.25), mix(m.sand, m.water[2], 0.4));
    }
  }
  if (kind === 'dawn') {
    at(c, w * (0.8 - wide * 0.04), BED + 1, -0.3, 1, () => {
      oval(c, mix('#6f6a58', m.water[4], 0.4), 1, -13, 24, 22);
      oval(c, mix('#a39c7d', m.water[3], 0.3), 0, -15, 23, 21);
      for (let i = 0; i < 8; i++) line(c, mix('#6f6a58', m.water[4], 0.4), 1.8, Math.cos(i * 0.785) * 7, -15 + Math.sin(i * 0.785) * 6.5, Math.cos(i * 0.785 + 0.24) * 21, -15 + Math.sin(i * 0.785 + 0.24) * 19);
      oval(c, m.water[4], 0, -15, 5.4, 5);
    });
    at(c, w * 0.2, BED + 2, 0.34, 1, () => {
      cut(c, '#5b4634', 'M-11-20H11L8 1H-8Z');
      cut(c, '#8b6a48', 'M-11-20H11L10-14H-10ZM-8.6-5H8.6L8 1H-8Z');
      line(c, '#c9b27c', 1.4, -11, -20, 0, -33, 11, -20);
    });
  }
  if (kind === 'reeds')
    for (const [u, s] of [[0.1, 1], [0.9, -1.2], [0.42, 0.7]]) {
      const x = w * u;
      for (let i = 0; i < 5; i++) limb(c, mix('#5b4227', m.water[4], 0.36), x + i * 5 * s, BED + 8, x + (18 + i * 13) * s, BED - 30 - i * 6, x + (44 + i * 15) * s, BED + 6, 7, 0.6);
      limb(c, mix('#6d5130', m.water[4], 0.28), x, BED + 6, x + 6 * s, BED - 26, x + 24 * s, BED - 54, 17, 0.6);
    }
  if (kind === 'storm') anchor(c, w * (0.74 - wide * 0.05), BED + 4, 1, mix('#7a6a58', m.water[4], 0.4), mix('#c4633a', m.water[3], 0.3));
  if (kind === 'night')
    for (const u of wide > 0.4 ? [0.13, 0.46, 0.86] : [0.16, 0.85]) {
      const x = w * u;
      poly(c, '#10222f', x - 24, BED + 8, x - 14, BED - 16, x - 9, BED - 40, x - 2, BED - 38, x + 3, BED - 58, x + 11, BED - 55, x + 14, BED - 20, x + 26, BED + 8);
      poly(c, '#2c4a54', x - 14, BED - 16, x - 9, BED - 40, x - 5, BED - 39, x - 7, BED - 12, x + 1, BED + 4, x - 18, BED + 4);
      oval(c, '#ff9a4a', x + 7, BED - 56, 4, 1.6);
      glow(c, x + 7, BED - 58, 34, '#ff9a4a4a');
    }
  ground(c, dim, p.a, p.b, p.foot, 7, y);
  ground(c, mix(m.bed, m.water[4], 0.16), p.a, p.b, p.foot, 7, (x) => y(x) + 5 + Math.sin(x / 31) * 1.6);
  c.strokeStyle = mix(m.sand, m.water[2], 0.22);
  c.lineWidth = 2;
  c.beginPath();
  for (let x = p.a; x < p.b; x += 7) c.lineTo(x, y(x));
  c.stroke();
  // Ripples, grit and small finds.
  for (let i = 0; i < (p.b - p.a) / 15; i++) {
    const x = p.a + roll() * (p.b - p.a),
      v = y(x) + 9 + roll() * (p.foot - BED - 8);
    c.fillStyle = m.sand + (i % 2 ? '66' : '8c');
    c.beginPath();
    c.ellipse(x, v, 5 + roll() * 15, 1 + roll() * 0.8, 0, 0, tau);
    c.fill();
  }
  stipple(c, m.shell + '9a', p.a, p.b, BED + 2, p.foot, roll, 0.7);
  for (let i = 0; i < (p.b - p.a) / 44; i++) {
    const x = p.a + roll() * (p.b - p.a),
      v = y(x) + 6 + roll() * 9,
      k = Math.floor(roll() * 5);
    if (k < 2) {
      oval(c, mix(m.bed, coal, 0.4), x + 1, v + 1, 4 + k * 3, 3 + k);
      oval(c, mix(m.sand, m.shell, roll()), x, v, 4 + k * 3, 2.7 + k);
    } else if (k === 2) at(c, x, v, roll(-0.5, 0.5), 0.86, () => cut(c, m.shell, 'M-6 2Q-6-6 0-7 6-6 6 2L2 4H-2Z', mix(m.bed, coal, 0.3), 0.9));
    else if (k === 3 && (kind === 'reef' || kind === 'day')) at(c, x, v, roll() * 6, 0.9, () => cut(c, '#ef6a45', star, '#8a3226', 1));
  }
}
function anchor(c: Brush, x: number, y: number, s: number, ink: string, rust: string) {
  at(c, x, y, 0.5, s, () => {
    c.lineCap = 'round';
    line(c, ink, 6, 0, 0, 0, -56);
    line(c, ink, 5, -15, -46, 15, -46);
    c.beginPath();
    c.arc(0, -63, 6, 0, tau);
    c.lineWidth = 3.6;
    c.stroke();
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, -22, 25, 0.2, Math.PI - 0.2);
    c.stroke();
    c.lineCap = 'butt';
    for (const d of [-1, 1]) poly(c, rust, d * 25, -28, d * 33, -10, d * 17, -14);
    line(c, rust, 2, -2, -50, -2, -4);
  });
}

// --- What sways. ---
export interface Weed {
  x: number;
  y: number;
  h: number;
  k: number;
  ink: string;
  beat: number;
}
/** Where the plants stand; worked out once per scene. */
export function garden(p: Deep, m: Inks, kind: Mood): Weed[] {
  const roll = dice(m.seed + 21),
    list: Weed[] = [],
    { w } = p,
    wide = clamp((w - 420) / 700);
  const n = Math.round((p.b - p.a) / (kind === 'reef' ? 30 : 17));
  for (let i = 0; i < n; i++) {
    const clump = p.a + (Math.floor(roll() * (n / 4)) + 0.5) * ((p.b - p.a) / (n / 4)),
      x = clump + roll(-15, 15),
      bank = steep(w, x, 60 + wide * 170),
      tall = kind === 'storm' ? 150 : kind === 'dawn' ? 104 : kind === 'day' ? 88 : kind === 'reef' ? 46 : kind === 'reeds' ? 96 : 74;
    list.push({
      x,
      y: BED + 9 - steep(w, x, 60 + wide * 130) ** 1.6 * 44 + roll() * 5,
      h: tall * (0.3 + 0.32 * roll() + bank * 0.75),
      k: kind === 'storm' ? (roll() < 0.6 ? 1 : 0) : kind === 'dawn' ? (roll() < 0.4 ? 1 : 0) : kind === 'reef' ? 2 : kind === 'night' ? 3 : 0,
      ink: mix(m.weed[Math.floor(roll() * 3)], m.water[3], 0.16 + (1 - bank) * 0.2),
      beat: roll() * tau,
    });
  }
  return list.sort((a, b) => b.h - a.h);
}
export function sway(c: Brush, g: Weed, t: number, rough: number) {
  const a = Math.sin(t * 0.9 + g.beat + g.x / 90) * rough,
    b = Math.sin(t * 0.9 + g.beat + g.x / 90 - 1) * rough,
    { x, y, h, k, ink } = g;
  if (k === 0) return limb(c, ink, x, y, x - a * h * 0.1, y - h * 0.55, x + b * h * 0.17, y - h, 7.5, 0.12);
  if (k === 1) {
    const mx = x + a * h * 0.1,
      tx = x - b * h * 0.14;
    limb(c, ink, x, y, mx, y - h * 0.5, tx, y - h, 3, 0.4);
    c.fillStyle = ink;
    c.beginPath();
    for (let i = 1; i < 8; i++) {
      const u = i / 8,
        px = (1 - u) * (1 - u) * x + 2 * u * (1 - u) * mx + u * u * tx,
        py = y - h * u,
        d = i % 2 ? 1 : -1,
        r = 15 * (1.15 - u * 0.6);
      c.moveTo(px, py);
      c.quadraticCurveTo(px + d * r * 0.5, py - r * 0.75 + a * 3, px + d * r, py - r * 0.34 + b * 4);
      c.quadraticCurveTo(px + d * r * 0.55, py + 1, px, py);
    }
    return c.fill();
  }
  if (k === 2) {
    // Anemone fingers.
    for (let i = -3; i < 4; i++) limb(c, ink, x + i * 2.4, y, x + i * 4.5 + a * 3, y - h * 0.5, x + i * 6.2 + b * 7 + i * a, y - h * (0.92 - Math.abs(i) * 0.07), 4.4, 0.7);
    return oval(c, mix(ink, coal, 0.35), x, y + 1, 11, 6);
  }
  // Deep fronds carry a bead of their own light.
  limb(c, ink, x, y, x - a * h * 0.12, y - h * 0.5, x + b * h * 0.16, y - h, 3.4, 0.3);
  const shine = 0.55 + 0.45 * Math.sin(t * 1.7 + g.beat * 3);
  oval(c, '#7dffd6' + veil(0.16 * shine), x + b * h * 0.16, y - h, 8);
  oval(c, '#c9fff0' + veil(0.5 + 0.5 * shine), x + b * h * 0.16, y - h, 2.1);
}

/** Lily pads and stems hang from the surface on the quiet ponds. */
export function pads(c: Brush, w: number, m: Inks, t: number, surface: (x: number) => number) {
  const roll = dice(m.seed + 31),
    n = 4 + Math.round(clamp((w - 420) / 700) * 9);
  for (let i = 0; i < n; i++) {
    const d = roll() ** 1.4 * (70 + clamp((w - 420) / 700) * 190),
      x = i % 2 ? d : w - d,
      y = surface(x),
      r = 9 + roll() * 11,
      sweep = Math.sin(t * 0.7 + i) * 7;
    limb(c, mix(m.weed[0], m.water[1], 0.3), x, y, x + sweep, y + 40, x - sweep * 0.6 + roll(-20, 20), y + 74 + roll() * 60, 2, 0.4);
    oval(c, mix(m.near, m.weed[0], 0.3), x, y + 2, r, 3);
    oval(c, mix(m.leaf, m.weed[1], 0.4), x, y - 0.4, r, 2.6);
    if (i % 3) continue;
    at(c, x + r * 0.2, y - 2, 0, 0.8, () => {
      cut(c, '#ffb7a0', 'M-9-3Q-8-9-2-7 0-13 2-7 8-9 9-3 5 1 0 1-5 1-9-3Z');
      cut(c, cream, 'M-5-1Q-4-8 0-11 4-8 5-1 2 1 0 1-2 1-5-1Z');
    });
  }
}
/** Reeds in front of the glass at the very edges: dark, soft, close to the eye. */
export function lens(c: Brush, p: Deep, m: Inks, kind: Mood) {
  const roll = dice(m.seed + 41),
    ink = mix(m.water[4], '#020a10', 0.5);
  for (const d of [-1, 1]) {
    const edge = d < 0 ? 0 : p.w;
    if (kind === 'reeds') for (let i = 0; i < 6; i++) reed(c, roll, edge + d * (22 - i * 7), p.foot, 200 + roll() * 230, ink, ink);
    else if (kind === 'reef') for (let i = 0; i < 2; i++) branch(c, roll, edge + d * (12 - i * 22), p.foot + 4, -Math.PI / 2 - d * 0.24, 38 - i * 9, 15, ink, ink, 3);
    else
      for (let i = 0; i < 6; i++) {
        const x = edge + d * (30 - i * 8);
        limb(c, ink, x, p.foot + 6, x + roll(-8, 8), p.foot - 70, x - d * roll(4, 26), p.foot - 70 - roll() * 110, 13, 0.08);
      }
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(edge + d * 26, p.foot + 8, 62, 27, 0, 0, tau);
    c.fill();
  }
}
