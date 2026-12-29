// The printing tools behind Tansy's Trail: cached sheets, inks, and the scenery that more
// than one land uses. See art.ts for how it all goes together.
import { type Brush, type Ink, cut, glow, grain, line, oval, poly, wash } from '../../runner/ink';

const { ceil, cos, hypot, max, min, PI, round, sin, sqrt } = Math;
const TAU = PI * 2;
// How far a painted map runs on past its 640 x 480, so that any screen is filled.
export const EDGE = { left: 270, right: 270, top: 150, bottom: 290 };
export const clamp = (v: number, low = 0, high = 1) => max(low, min(high, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const plum = '#3b1c26', paper = '#fff3d6', gold = '#ffc83d', straw = '#ffe58f', honey = '#e8932b';

// ── Printing ────────────────────────────────────────────────────────────────

// Device pixels per world unit, as of the last backdrop.
export let zoom = 2;
export const prints = new Map<string, HTMLCanvasElement>();

export function sheet(w: number, h: number, scale: number) {
  const s = document.createElement('canvas');
  s.width = max(1, ceil(w * scale));
  s.height = max(1, ceil(h * scale));
  return s;
}

// Only the backdrop sets the size prints are made at: the map paints at another scale in
// the same frame, and must not throw them away.
export function tune(c: Brush) {
  const m = c.getTransform();
  const now = clamp(ceil(hypot(m.a, m.b) * 2) / 2, 1, 4);
  if (now === zoom) return;
  zoom = now;
  prints.clear();
}

// Stamps a cached drawing whose local box is (x, y, w, h), at the current origin.
export function print(c: Brush, key: string, x: number, y: number, w: number, h: number, draw: (g: Brush) => void) {
  let p = prints.get(key);
  if (!p) {
    p = sheet(w, h, zoom);
    const g = p.getContext('2d')!;
    g.scale(zoom, zoom);
    g.translate(-x, -y);
    g.lineJoin = g.lineCap = 'round';
    draw(g);
    prints.set(key, p);
  }
  c.drawImage(p, x, y, p.width / zoom, p.height / zoom);
}

export function at(c: Brush, x: number, y: number, angle: number, sx: number, sy: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  draw();
  c.restore();
}

// Draws at a fraction of whatever strength is already in force (a blinking hero, say).
export function faint(c: Brush, k: number, draw: () => void) {
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp(k);
  draw();
  c.globalAlpha = was;
}


export const KEY = 6; // key line, in those quarter units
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

// A soft light, printed once per colour and stretched to fit.
export function halo(c: Brush, ink: string, x: number, y: number, r: number) {
  at(c, x, y, 0, r / 32, r / 32, () => print(c, `halo${ink}`, -32, -32, 64, 64, (g) => glow(g, 0, 0, 32, ink + '99')));
}

export const quarter = (draw: (g: Brush) => void) => (g: Brush) => {
  g.scale(0.25, 0.25);
  draw(g);
};

export function cut2d(g: Brush, ink: string, w: number, h: number, seed: number, hard: boolean) {
  g.fillStyle = ink;
  g.beginPath();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, k = 0.75 + 0.35 * grain(seed * 9 + i);
    const x = cos(a) * w * k, y = sin(a) * h * k;
    if (hard || !i) g.lineTo(x, y);
    else {
      const b = ((i - 0.5) / n) * TAU;
      g.quadraticCurveTo(cos(b) * w * k * 1.1, sin(b) * h * k * 1.2, x, y);
    }
  }
  g.fill();
}
export function mixInk(a: string, b: string, k: number) {
  const u = parseInt(a.slice(1), 16), v = parseInt(b.slice(1), 16);
  let out = 0;
  for (const s of [16, 8, 0]) out |= round(mix((u >> s) & 255, (v >> s) & 255, k)) << s;
  return '#' + out.toString(16).padStart(6, '0');
}

// The outline of a one-tile box. Filling anything else replaces the current path, so ask again.
export function crate(g: Brush, corner: number) {
  g.beginPath();
  g.roundRect(0.6, 0.6, 30.8, 30.8, corner);
}
export function keyline(g: Brush, corner: number) {
  crate(g, corner);
  g.lineWidth = 1.8;
  g.strokeStyle = plum;
  g.stroke();
}

export interface Earth {
  make: 'earth' | 'bark' | 'stone' | 'ice' | 'sand' | 'coral' | 'timber';
  soil: string; dark: string; light: string; chip: string; // body, shade, fleck, stones
  lip: string; lipLight: string; lipDark: string; ink: string; // what grows on top
  deep: string; // far underground
  block: string; blockDark: string; blockLight: string;
  wood: string; woodDark: string; woodLight: string;
  water: string; waterDeep: string; foam: string;
}
export const wrapAt = (v: number, span: number) => ((v % span) + span) % span;

// ── Scenery ─────────────────────────────────────────────────────────────────
// Heights are measured up from the foot of the level, so -64 is the usual ground.
// Each scene is a stack of strips that repeat every WIDE units; the farther ones
// slide more slowly and are printed in paler ink.

export const WIDE = 1024;
let loops = true; // off while a map is drawn: maps have no join
export const looping = (on: boolean) => void (loops = on);
export interface Scene {
  sky: string[];
  bands: string;
  // `fine` is the most device pixels per unit worth keeping.
  strips: { pace: number; tall: number; fine: number; draw: (g: Brush) => void }[];
}

// Draws something that may straddle the join, on both sides of it.
export function put(g: Brush, x: number, y: number, reach: number, draw: () => void) {
  if (!loops) return at(g, x, y, 0, 1, 1, draw);
  for (const u of [-WIDE, 0, WIDE]) if (x + u > -reach && x + u < WIDE + reach) at(g, x + u, y, 0, 1, 1, draw);
}
export const roll = (seed: number, base: number, swell: number) => (x: number) => {
  const a = (x / WIDE) * TAU;
  return base - swell * (0.55 * sin(a + seed) + 0.3 * sin(a * 3 + seed * 2.3) + 0.15 * sin(a * 7 + seed * 4.1));
};
export let footing = ''; // what the strip being printed looks like along its lower edge
export const setFooting = (ink: string) => void (footing = ink);
export function hill(g: Brush, ink: string, top: (x: number) => number) {
  footing = ink;
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(-8, 60);
  for (let x = -8; x <= WIDE + 8; x += 8) g.lineTo(x, top(x));
  g.lineTo(WIDE + 8, 60);
  g.fill();
}
// Flecks of missing ink, only where something has been printed.
export function fleck(g: Brush, ink: string, n: number, top: number, seed = 0) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = ink;
  for (let i = 0; i < n; i++) {
    const s = 0.5 + grain(i + seed) * 1.1;
    g.fillRect(grain(i * 3 + seed) * WIDE, top * grain(i * 5 + seed + 1), s * (1 + grain(i) * 2), s);
  }
  g.restore();
}
// Mist lies on whatever is printed so far, thickest at the bottom.
export function haze(g: Brush, ink: string, top: number, bottom: number, strength = 'd8') {
  footing = mixInk(footing, ink, (clamp(-top / (bottom - top)) * parseInt(strength, 16)) / 255);
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = wash(g, top, bottom, ink + '00', ink + strength);
  g.fillRect(-8, top, WIDE + 16, 60 - top);
  g.restore();
}

export function peak(g: Brush, x: number, y: number, w: number, h: number, seed: number, rock: string, lit: string, snow: string) {
  put(g, x, y, w * 1.2, () => {
    const L: number[] = [], R: number[] = [], S: number[] = [];
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const u = i / n, j = (k: number) => (i && i < n ? (grain(seed + i * 5 + k) - 0.5) * 0.13 : 0);
      L.push(-w * (u ** 1.12 + j(0)), -h + h * u);
      R.push(w * (u ** 1.05 + j(1)) * 1.06, -h + h * (u + j(4) * 0.4));
      S.push(w * (i ? (i % 2 ? 0.16 : -0.02) * (0.4 + u) + 0.05 * u : 0), -h + h * u * 1.02);
    }
    const flip = (p: number[]) => {
      const out: number[] = [];
      for (let i = p.length - 2; i >= 0; i -= 2) out.push(p[i], p[i + 1]);
      return out;
    };
    poly(g, rock, ...L, ...flip(R));
    poly(g, lit, ...L, ...flip(S));
    // Gullies on the sunny face, buttresses on the other.
    for (let i = 2; i < n; i++) {
      const a = mix(L[i * 2], S[i * 2], 0.2 + 0.5 * grain(seed + i)), b = L[i * 2 + 1];
      poly(g, rock, a, b, a - w * 0.05, b + h * 0.13, a - w * 0.14, b + h * 0.24, a - w * 0.02, b + h * 0.15);
      const q = mix(S[i * 2], R[i * 2], 0.35 + 0.4 * grain(seed + i + 9));
      poly(g, lit, q, b - h * 0.03, q + w * 0.12, b + h * 0.16, q + w * 0.04, b + h * 0.1);
    }
    if (!snow) return;
    // Snow holds on the crown and runs down the gullies in tongues.
    const hem = 3, cap: number[] = [0, -h];
    for (let i = 1; i <= hem; i++) cap.push(R[i * 2], R[i * 2 + 1]);
    for (let i = 1; i < 10; i++) {
      const x = mix(R[hem * 2], L[hem * 2], i / 10);
      cap.push(x, mix(R[hem * 2 + 1], L[hem * 2 + 1], i / 10) + (i % 2 ? h * (0.05 + 0.13 * grain(seed + i)) : -h * (0.04 + 0.07 * grain(seed + i))));
    }
    for (let i = hem; i >= 1; i--) cap.push(L[i * 2], L[i * 2 + 1]);
    poly(g, snow, ...cap);
    g.globalAlpha = 0.34;
    poly(g, rock, 0, -h, R[2], R[3], R[4], R[5], R[6], R[7], S[6] + w * 0.12, S[7] + h * 0.05, S[6] + w * 0.03, S[7] - h * 0.04, S[4], S[5], S[2], S[3]);
    g.globalAlpha = 1;
  });
}

export function fir(g: Brush, x: number, y: number, h: number, ink: string, lit: string, seed: number, snow = '') {
  const w = h * (0.2 + grain(seed) * 0.05), n = h > 90 ? 8 : h > 46 ? 6 : 4;
  put(g, x, y, w * 2, () => {
    g.fillStyle = ink;
    g.fillRect(-h * 0.018, -h * 0.2, h * 0.036, h * 0.24);
    const side = (s: number) => {
      const out: number[] = [];
      for (let i = 1; i <= n; i++) {
        const u = i / n, reach = s * w * u ** 0.86 * (0.86 + 0.28 * grain(seed + i * 3 + (s > 0 ? 50 : 0)));
        const v = -h + h * 0.92 * u;
        out.push(reach, v + h * 0.012, reach * 0.52, v - h * 0.012);
      }
      return out;
    };
    const l = side(-1), r = side(1), back: number[] = [];
    for (let i = r.length - 2; i >= 0; i -= 2) back.push(r[i], r[i + 1]);
    poly(g, ink, 0, -h, ...l, 0, -h * 0.05, ...back);
    if (!lit) return;
    for (let i = 0; i < n; i++) {
      const a = l[i * 4], b = l[i * 4 + 1], up = -h + h * 0.92 * (i / n);
      poly(g, lit, a, b, a * 0.4, mix(up, b, 0.12), a * 0.18, mix(up, b, 0.5), a * 0.42, b - h * 0.035);
      if (snow) {
        poly(g, snow, a * 1.02, b, a * 0.62, mix(up, b, 0.42), a * 0.2, mix(up, b, 0.3), a * 0.3, b - h * 0.05);
        const q = r[i * 4], v = r[i * 4 + 1];
        poly(g, snow, q * 0.96, v - h * 0.004, q * 0.5, mix(up, v, 0.5), q * 0.34, mix(up, v, 0.62), q * 0.6, v - h * 0.04);
      }
    }
  });
}

// A leafy crown: scalloped mass, sunlit clumps, a few pencilled leaves.
export function crown(g: Brush, x: number, y: number, r: number, ink: string, lit: string, dark: string, seed: number, trunk = '') {
  put(g, x, y, r * 1.7, () => {
    if (trunk) {
      cut(g, trunk, `M${round(-r * 0.12)} 4L${round(-r * 0.07)} ${round(-r * 1.1)}H${round(r * 0.07)}L${round(r * 0.13)} 4Z`);
      line(g, trunk, r * 0.07, 0, -r * 0.7, -r * 0.4, -r * 1.2);
      line(g, trunk, r * 0.07, 0, -r * 0.8, r * 0.4, -r * 1.25);
    }
    const cy = trunk ? -r * 1.45 : 0;
    const blobs: number[][] = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, k = 0.6 + 0.18 * grain(seed + i);
      blobs.push([cos(a) * r * k, cy + sin(a) * r * k * 0.8, r * (0.4 + 0.14 * grain(seed + i + 20))]);
    }
    for (const [u, v, s] of blobs) oval(g, dark, u + r * 0.05, v + r * 0.08, s);
    oval(g, ink, 0, cy, r * 0.84, r * 0.7);
    for (const [u, v, s] of blobs) oval(g, ink, u - r * 0.03, v - r * 0.04, s * 0.93);
    // Clumps of leaf, brightest where the light comes from.
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4 + seed + grain(seed + i * 11) * 1.1, k = r * 0.82 * sqrt((i + 0.6) / 15);
      const u = cos(a) * k, v = sin(a) * k * 0.78, sunny = -u * 0.6 - v > r * 0.16, s = r * (0.15 + 0.07 * grain(seed + i));
      if (sunny) (oval(g, lit, u, cy + v, s * 1.25, s), oval(g, ink, u + s * 0.35, cy + v + s * 0.62, s * 1.15, s * 0.8));
      else if (grain(seed + i * 3) > 0.42) {
        g.strokeStyle = dark;
        g.lineWidth = max(0.8, r * 0.035);
        g.beginPath();
        g.arc(u, cy + v, s, 0.35, PI - 0.5);
        g.stroke();
      }
    }
  });
}

export function cottage(g: Brush, x: number, y: number, s: number, wall: string, roof: string, dark: string, glow1: string) {
  put(g, x, y, 60 * s, () => {
    g.scale(s, s);
    cut(g, wall, 'M-20 2V-18L-2-34 24-34V2Z');
    cut(g, dark, 'M24-34V2H12V-34Z');
    cut(g, roof, 'M-26-15L-5-40H20L32-15H8L-2-28-19-9Z');
    cut(g, dark, 'M10-40V-52H17V-40Z');
    cut(g, glow1, 'M-8-18H0V-8H-8ZM14-12H20V-4H14Z');
    line(g, dark, 1.2, -4, -18, -4, -8);
  });
}

export function windmill(g: Brush, x: number, y: number, s: number, wall: string, roof: string, dark: string, sail: string) {
  put(g, x, y, 60 * s, () => {
    g.scale(s, s);
    cut(g, wall, 'M-13 2L-8-46H8L13 2Z');
    cut(g, dark, 'M3-46H8L13 2H5Z');
    cut(g, roof, 'M-12-44Q-6-60 0-62 6-60 12-44Z');
    cut(g, dark, 'M-3 2V-8Q0-12 3-8V2ZM-2-28H2V-22H-2Z');
    for (let i = 0; i < 4; i++) at(g, 0, -46, 0.4 + (i * PI) / 2, 1, 1, () => {
      line(g, dark, 1.6, 0, 0, 0, -40);
      cut(g, sail, 'M0-9H9L10-39H0Z');
      line(g, dark, 0.8, 0, -19, 9, -19);
      line(g, dark, 0.8, 0, -29, 9, -29);
    });
    oval(g, dark, 0, -46, 3);
  });
}

// Reeds, ferns and grasses along the front of a strip.
export function verge(g: Brush, top: (x: number) => number, ink: string, step: number, tall: number, seed: number) {
  g.fillStyle = ink;
  for (let i = 0; i < WIDE / step; i++) {
    const x = i * step + grain(seed + i) * step, h = tall * (0.4 + 0.6 * grain(seed + i + 90)), lean = (grain(seed + i + 40) - 0.5) * h * 0.7;
    put(g, x, top(x) + 2, tall, () => {
      g.beginPath();
      g.moveTo(-1.7, 2);
      g.quadraticCurveTo(-0.6, -h * 0.6, lean, -h);
      g.quadraticCurveTo(1.4, -h * 0.5, 1.7, 2);
      g.fill();
    });
  }
}
export function fern(g: Brush, x: number, y: number, h: number, ink: string, lit: string) {
  put(g, x, y, h * 1.4, () => {
    for (const a of [-1.15, -0.62, -0.1, 0.45, 1]) at(g, 0, 0, a, 1, 1, () => {
      line(g, ink, h * 0.03, 0, 0, 0, -h);
      for (let i = 1; i < 9; i++) {
        const v = (-h * i) / 9, r = h * 0.2 * (1 - i / 10);
        poly(g, a < 0.2 ? lit : ink, 0, v, -r, v - r * 0.5, 0, v - h * 0.06);
        poly(g, ink, 0, v, r, v - r * 0.5, 0, v - h * 0.06);
      }
    });
  });
}

// What a burrow is furnished with: see the cellar in art.ts.
export interface Den {
  g: Brush; p: Earth;
  den: string; rim: string; lamp: string; wood: string; woodLight: string; woodDark: string; linen: string; red: string; teal: string; pale: string; seam: string;
  room(x: number, y: number, w: number, h: number, seed: number, draw: () => void): void;
  lantern(x: number, y: number): void;
}
