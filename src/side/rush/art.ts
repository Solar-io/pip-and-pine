// Every picture in Pearl Rush. The shelf's screenprint, wet: saturated flat inks, a plum key
// line round anything you can touch, light from the upper left, and one shape everywhere, the
// curl, in the waves, the ferns, the shells and the road itself.
// The country is curves, not tiles. It is printed in square cells as it comes over the horizon
// and stamped from then on, so a flat-out run costs no more to draw than standing still.
import type { View } from '../art';
import { type Brush, cut, glow, grain, line, oval, poly, wash } from '../../runner/ink';
import type { Loop, RushActor, RushArt, RushTheme, Track } from './contract';
import {
  abs, atan2, ceil, cos, exp, floor, hypot, max, min, PI, round, sign, sin, sqrt, TAU, aqua, arc, at, beat, brass, clamp, curl, danger, faint, foam, gear, glint,
  gold, halo, inked, iron, KEY, key, lampEye, limb, mix, mixInk, paper, pen, plum, print, reprint, ring, rivets, sheet, smooth, solid, steel, wrap, zoom, type Paint,
} from './press';
import { second } from './machines';

let clock = 0; // and its time and theme, for the calls that are not told
let theme: RushTheme = 'lagoon';
let late = false; // the second act of a place, later the same day
let eye: View = { x: 0, y: 0, w: 384, h: 832, t: 0 };
const screen = { a: 1, d: 1, e: 0, f: 0 };
const snapX = (x: number) => (round(x * screen.a + screen.e) - screen.e) / screen.a;
const snapY = (y: number) => (round(y * screen.d + screen.f) - screen.f) / screen.d;

// ── The road ────────────────────────────────────────────────────────────────

type Hem = 'scallop' | 'blade' | 'rail' | 'moss';
type Earth = 'sand' | 'mud' | 'rock' | 'brick' | 'crystal';
interface Land {
  hem: Hem;
  make: Earth;
  turf: string;
  lit: string;
  dark: string;
  body: readonly [string, string, string, string];
  deep: string; // where it all goes dark, and the thumbs rest
  seam: string; // the light broken lines that run with the hill
  stone: string;
  bloom: string;
  heart: string;
  wood: readonly [string, string, string];
}
const lands: Record<RushTheme, Land> = {
  lagoon: {
    hem: 'scallop', make: 'sand', turf: '#3cc24f', lit: '#c2f04e', dark: '#12875a',
    body: ['#ffb23e', '#f2843a', '#d95c3f', '#a5404a'], deep: '#47213a', seam: '#ffe08a', stone: '#ffd694', bloom: '#ff6f5e', heart: '#fff0a8',
    wood: ['#f0b25c', '#b46a35', '#ffe0a0'],
  },
  reeds: {
    hem: 'blade', make: 'mud', turf: '#93d936', lit: '#f0fa7a', dark: '#2f8f3f',
    body: ['#1f9c93', '#177d86', '#135f78', '#114763'], deep: '#0c2a45', seam: '#7fe0c0', stone: '#69cbb4', bloom: '#ff8aa0', heart: '#fff3c0',
    wood: ['#d9a552', '#946030', '#f7dc93'],
  },
  cliffs: {
    hem: 'blade', make: 'rock', turf: '#ffc32e', lit: '#fff48f', dark: '#dd7a1c',
    body: ['#ee6a45', '#d24a41', '#a93347', '#7d2747'], deep: '#3a1733', seam: '#ffb685', stone: '#ff9d73', bloom: '#ff4f3d', heart: '#ffe88a',
    wood: ['#e8935a', '#97432f', '#ffc995'],
  },
  millworks: {
    hem: 'rail', make: 'brick', turf: '#f3a637', lit: '#ffe795', dark: '#a9552a',
    body: ['#2f8d72', '#247462', '#1b5a56', '#164348'], deep: '#0d2530', seam: '#74cfa0', stone: '#58b28c', bloom: '#ff7a45', heart: '#ffe28a',
    wood: ['#e3963c', '#8f4a2a', '#ffd47c'],
  },
  moonfalls: {
    hem: 'moss', make: 'crystal', turf: '#4fdcc0', lit: '#e2fff0', dark: '#178a96',
    body: ['#3f6fc0', '#2f549f', '#233f80', '#1a2e63'], deep: '#0e193c', seam: '#9cc8ff', stone: '#8db6f2', bloom: '#ffa0b0', heart: '#fff0a0',
    wood: ['#6f9ad6', '#30508f', '#c6e4ff'],
  },
};

const STEP = 8; // between samples of the height of the ground
const PACE = 2.5; // between samples along the turf
const CELL = 192;
const depths = [0, 20, 48, 88, 138, 200, 276, 370];

interface Lie {
  id: string;
  seed: number;
  px: Float32Array; // the surface as given, from its own first point
  py: Float32Array;
  floor: number;
  wide: number;
  cut: boolean; // its left end shows; the first of all runs on out of sight
  tops: Float32Array; // height at every STEP
  strata: Float32Array[]; // the same, ironed flatter with depth
  sx: Float32Array; // points and headings at every PACE along the turf
  sy: Float32Array;
  sa: Float32Array;
  cols: Float32Array; // highest point in each column of cells
}
const lies = new Map<string, Lie>();

function survey(id: string, track: Track): Lie {
  const n = track.points.length, x0 = track.points[0].x, y0 = track.points[0].y;
  const px = new Float32Array(n), py = new Float32Array(n);
  let long = 0, seed = 7;
  track.points.forEach((p, i) => {
    px[i] = p.x - x0;
    py[i] = p.y - y0;
    if (i) long += hypot(px[i] - px[i - 1], py[i] - py[i - 1]);
    seed = (seed * 31 + round(p.x - x0) * 7 + round(p.y - y0) * 13) % 9973;
  });
  const wide = px[n - 1], count = max(2, ceil(wide / STEP) + 1);
  const tops = new Float32Array(count);
  for (let i = 0, k = 0; i < count; i++) {
    const x = min(wide, i * STEP);
    while (k < n - 2 && px[k + 1] < x) k++;
    const run = px[k + 1] - px[k];
    tops[i] = run > 0.01 ? mix(py[k], py[k + 1], clamp((x - px[k]) / run)) : py[k + 1];
  }
  // Two passes of a wide average for each seam: the lower it lies, the calmer it runs.
  const strata = depths.map((d) => {
    let line = tops;
    const reach = round((d * 0.55) / STEP);
    for (let pass = 0; pass < 2 && reach; pass++) {
      const sum = new Float64Array(count + 1), next = new Float32Array(count);
      for (let i = 0; i < count; i++) sum[i + 1] = sum[i] + line[i];
      for (let i = 0; i < count; i++) {
        const a = max(0, i - reach), b = min(count, i + reach + 1);
        next[i] = (sum[b] - sum[a]) / (b - a);
      }
      line = next;
    }
    return line;
  });
  const m = ceil(long / PACE) + 1, sx = new Float32Array(m), sy = new Float32Array(m), sa = new Float32Array(m);
  for (let i = 0, k = 0, gone = 0; i < m; i++) {
    const s = min(long, i * PACE);
    let leg = hypot(px[k + 1] - px[k], py[k + 1] - py[k]);
    while (k < n - 2 && gone + leg < s) {
      gone += leg;
      k++;
      leg = hypot(px[k + 1] - px[k], py[k + 1] - py[k]);
    }
    const u = leg ? clamp((s - gone) / leg) : 0;
    sx[i] = mix(px[k], px[k + 1], u);
    sy[i] = mix(py[k], py[k + 1], u);
    sa[i] = atan2(py[k + 1] - py[k], px[k + 1] - px[k]);
  }
  // Ease the corners between legs, so the turf bends instead of kinking.
  for (let pass = 0; pass < 2; pass++) for (let i = 1; i < m - 1; i++) sa[i] = (sa[i - 1] + sa[i] * 2 + sa[i + 1]) / 4;
  const cols = new Float32Array(ceil((wide + 1) / CELL) + 2).fill(Infinity);
  for (let i = 0; i < n; i++) {
    const at0 = floor(px[i] / CELL) + 1;
    for (let k = max(0, at0 - 1); k <= min(cols.length - 1, at0 + 1); k++) cols[k] = min(cols[k], py[i]);
  }
  for (let i = 0; i < count; i++) {
    const k = floor((i * STEP) / CELL) + 1;
    if (k < cols.length) cols[k] = min(cols[k], tops[i]);
  }
  for (let k = 0; k < cols.length; k++) if (cols[k] === Infinity) cols[k] = 0;
  return { id, seed, px, py, floor: track.kind === 'ledge' ? 60 : track.floor - y0, wide, cut: x0 > 0, tops, strata, sx, sy, sa, cols };
}

const slopeAt = (L: Lie, x: number) => {
  const i = clamp(round(x / STEP), 1, L.tops.length - 2);
  return atan2(L.tops[i + 1] - L.tops[i - 1], STEP * 2) || 0;
};
const topAt = (L: Lie, x: number) => {
  const u = clamp(x / STEP, 0, L.tops.length - 1.001), i = floor(u);
  return mix(L.tops[i], L.tops[min(i + 1, L.tops.length - 1)], u - i);
};
const stratum = (L: Lie, k: number, x: number) => {
  const s = L.strata[k], u = clamp(x / STEP, 0, s.length - 1.001), i = floor(u);
  const w = k ? 3.2 * sin(x * 0.021 + k * 2.1 + L.seed) + 2 * sin(x * 0.053 + k * 4.4) : 0;
  return mix(s[i], s[min(i + 1, s.length - 1)], u - i) + depths[k] + w;
};

// Everything below is drawn from numbers fixed to the ground, so a thing that straddles two
// cells comes out the same in both.
function each(L: Lie, a: number, b: number, gap: number, salt: number, draw: (x: number, seed: number) => void) {
  for (let i = max(0, floor(a / gap) - 1); i <= b / gap + 1; i++) {
    const seed = i * 7 + salt + L.seed, x = (i + 0.15 + 0.7 * grain(seed)) * gap;
    if (x < L.wide) draw(x, seed);
  }
}

function outline(g: Brush, L: Lie, a: number, b: number) {
  const { px, py } = L;
  let i = 0;
  while (i < px.length - 2 && px[i + 1] < a) i++;
  g.beginPath();
  g.moveTo(px[i], L.floor);
  for (; i < px.length; i++) {
    g.lineTo(px[i], py[i]);
    if (px[i] > b) break;
  }
  g.lineTo(px[min(i, px.length - 1)], L.floor);
  g.closePath();
}

function paintGround(g: Brush, L: Lie, p: Land, cx: number, cy: number) {
  const a = cx - 100, b = cx + CELL + 100, low = cy + CELL + 40, high = cy - 60;
  // Growth that stands behind the line of the road.
  props(g, L, p, a, b);
  outline(g, L, a, b);
  g.fillStyle = p.body[0];
  g.fill();
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const inks = [...p.body, mixInk(p.body[3], p.deep, 0.42), mixInk(p.body[3], p.deep, 0.74), p.deep, mixInk(p.deep, '#0c0a16', 0.3)];
  for (let k = 1; k < depths.length; k++) {
    let near = Infinity;
    for (let x = a; x <= b; x += 40) near = min(near, stratum(L, k, x));
    if (near > low) break;
    g.beginPath();
    g.moveTo(a, low + 60);
    for (let x = a; x <= b; x += 8) g.lineTo(x, stratum(L, k, x));
    g.lineTo(b, low + 60);
    g.fillStyle = inks[k];
    g.fill();
    // Broken lines of light that run with the hill, like the grain in a plank.
    const ink = mixInk(inks[k - 1], p.seam, k === 1 ? 0.62 : k < 4 ? 0.36 : 0.16);
    each(L, a, b, 74, k * 101, (x, s) => {
      const long = 22 + 58 * grain(s + 1), w = 1.2 + 1.7 * grain(s + 2), drop = 5 + (depths[min(k + 1, 7)] - depths[k]) * (0.1 + 0.62 * grain(s + 3));
      g.beginPath();
      for (let u = 0; u <= long; u += 6) g.lineTo(x + u, stratum(L, k, x + u) + drop);
      g.lineWidth = w;
      g.strokeStyle = ink;
      g.stroke();
    });
  }
  earths[p.make](g, L, p, a, b, low, high);
  // Stones, bigger and dimmer the lower they lie.
  each(L, a, b, 27, 900, (x, s) => {
    const y = topAt(L, x), room = min(330, L.floor - y - 16), d = 26 + grain(s + 5) ** 1.3 * (room - 26);
    if (room < 40 || y + d > low || y + d < high) return;
    const dim = clamp(d / 260), size = 2 + 5 * grain(s + 6) * (0.6 + 0.6 * dim);
    stone(g, x, y + d, size, slopeAt(L, x) * (1 - dim * 0.7) + grain(s) - 0.5, mixInk(p.stone, inks[5], 0.12 + dim * 0.8), mixInk(p.body[2], p.deep, dim), p.make);
  });
  each(L, a, b, 196, 1300, (x, s) => {
    const y = topAt(L, x), d = 62 + 90 * grain(s + 5);
    if (y + d + 40 > L.floor || y + d - 40 > low || y + d + 40 < high) return;
    const dim = 0.18 + 0.4 * clamp((d - 60) / 100);
    at(g, x, y + d, slopeAt(L, x) * 0.6 + (grain(s + 6) - 0.5) * 0.9, 1, 1, () => {
      const k = 0.85 + 0.45 * grain(s + 7);
      g.scale(k, k);
      relic(g, p, floor(grain(s + 8) * 3), dim);
    });
  });
  // And a long way down, under the thumbs, somebody's lamp.
  each(L, a, b, 470, 1700, (x, s) => {
    const d = 330 + 150 * grain(s + 5), y = topAt(L, x) * 0.3 + (L.strata[7][clamp(round(x / STEP), 0, L.tops.length - 1)] ?? 0) * 0.7 + d;
    if (y + 80 > L.floor || y - 70 > low || y + 70 < high) return;
    at(g, x, y, 0, 1, 1, () => den(g, p, floor(grain(s + 8) * 3)));
  });
  const deepest = (x: number) => L.strata[7][clamp(round(x / STEP), 0, L.tops.length - 1)] + 400;
  each(L, a, b, 64, 1900, (x, s) => {
    const y = deepest(x) + 460 * grain(s + 5), long = 20 + 60 * grain(s + 1);
    if (y > low || y < high) return;
    line(g, mixInk(inks[7], p.seam, 0.13), 1.2 + 1.2 * grain(s + 2), x, y, x + long * 0.5, y + 2 * sin(x), x + long, y - 1);
  });
  each(L, a, b, 230, 1950, (x, s) => {
    const y = deepest(x) + 20 + 420 * grain(s + 5);
    if (y + 40 > L.floor || y - 40 > low || y + 40 < high) return;
    at(g, x, y, grain(s + 6) * 2 - 1, 1.3, 1.3, () => faint(g, 0.34, () => relic(g, p, floor(grain(s + 8) * 3), 0.6)));
  });
  each(L, a, b, 390, 1980, (x, s) => {
    const y = deepest(x) + 190 + 190 * grain(s + 5);
    if (y + 80 > L.floor || y - 70 > low || y + 70 < high) return;
    at(g, x, y, 0, 0.86, 0.86, () => den(g, p, floor(grain(s + 8) * 3)));
  });
  // Print grain.
  each(L, a, b, 5, 2100, (x, s) => {
    const y = cy - 20 + grain(s + 3) * (CELL + 40);
    g.fillStyle = grain(s + 4) > 0.5 ? '#ffffff1c' : '#1a07201c';
    g.fillRect(x, y, 0.8 + grain(s + 9) * 1.8, 0.9);
  });
  // The turf throws a shadow, and the light leaves a rim just under it.
  g.beginPath();
  trail(g, L, a, b, 9);
  g.lineWidth = 15;
  g.strokeStyle = mixInk(p.body[2], p.deep, 0.5) + '78';
  g.stroke();
  // Down at the foot everything meets the same dark.
  const foot = mixInk(p.deep, '#0c0a16', 0.18);
  if (L.floor - 90 < low) {
    g.fillStyle = wash(g, L.floor - 90, L.floor, foot + '00', foot);
    g.fillRect(a, L.floor - 90, b - a, 200);
  }
  // Cut ends: lit on the left, shaded on the right.
  if (L.cut && a < 10) (g.fillStyle = mixInk(p.body[0], p.seam, 0.5) + '88'), g.fillRect(0, L.py[0], 5, L.floor - L.py[0]);
  if (b > L.wide - 14) (g.fillStyle = p.deep + '66'), g.fillRect(L.wide - 11, L.py[L.py.length - 1], 12, L.floor - L.py[L.py.length - 1]);
  g.restore();
  for (const [x, y] of [[0, L.py[0]], [L.wide, L.py[L.py.length - 1]]]) if ((x || L.cut) && x >= a && x <= b) line(g, plum, 1.7, x, y, x, L.floor);
  turf(g, L, p, a, b);
}

// The surface, pushed `drop` into the ground.
function trail(g: Brush, L: Lie, a: number, b: number, drop: number) {
  const { sx, sy, sa } = L;
  for (let i = 0; i < sx.length; i += 2) if (sx[i] > a && sx[i] < b) g.lineTo(sx[i] - sin(sa[i]) * drop, sy[i] + cos(sa[i]) * drop);
}

function stone(g: Brush, x: number, y: number, s: number, angle: number, ink: string, dark: string, make: Earth) {
  at(g, x, y, angle, s / 5, s / 5, () => {
    if (make === 'rock' || make === 'crystal') {
      cut(g, dark, 'M-6 2L-3-4 3-5 7 0 4 5-3 5Z');
      cut(g, ink, 'M-6 1L-3-5 3-5.500 6-1 3 3-3 4Z');
      cut(g, '#ffffff38', 'M-6 1L-3-5 3-5.500 0-1Z');
    } else {
      cut(g, dark, 'M-6 1Q-5-4 1-4.500 7-4 7 1.500 6 5 0 5-6 5-6 1Z');
      cut(g, ink, 'M-6 0Q-5-5 1-5.500 6-5 6 0 5 3.500 0 3.600-6 4-6 0Z');
      cut(g, '#ffffff4a', 'M-4-1Q-3-4 1-4 3-4 3-3-1-3-2 0-3 1-4-1Z');
    }
  });
}

const earths: Record<Earth, (g: Brush, L: Lie, p: Land, a: number, b: number, low: number, high: number) => void> = {
  // Old beaches: long ripples, one under the other.
  sand(g, L, p, a, b) {
    each(L, a, b, 58, 400, (x, s) => {
      const k = 1 + floor(grain(s + 1) * 3), long = 40 + 50 * grain(s + 2), drop = 9 + 16 * grain(s + 3), ink = mixInk(p.body[k - 1], p.body[k], 0.45);
      for (const off of [0, 5]) {
        g.beginPath();
        for (let u = off; u <= long - off; u += 5) g.lineTo(x + u, stratum(L, k, x + u) + drop + off + 1.6 * sin((x + u) * 0.42));
        g.lineWidth = 1.7;
        g.strokeStyle = ink;
        g.stroke();
      }
    });
  },
  // Wet ground: roots feeling their way down, and air held in the clay.
  mud(g, L, p, a, b) {
    each(L, a, b, 46, 420, (x, s) => {
      const y = topAt(L, x), h = 26 + 74 * grain(s + 1), lean = (grain(s + 2) - 0.5) * 50;
      for (const [k, w, d] of [[1, 3.2, 0], [0.62, 2, 11]] as const) {
        g.beginPath();
        g.moveTo(x + d * 0.4, y);
        g.bezierCurveTo(x + d, y + h * 0.4 * k, x + lean * k - d, y + h * 0.5 * k, x + lean * k + d, y + h * k);
        g.lineWidth = w;
        g.strokeStyle = mixInk(p.body[1], '#d8f0a0', 0.42);
        g.stroke();
      }
    });
    each(L, a, b, 52, 460, (x, s) => {
      const y = topAt(L, x) + 40 + 170 * grain(s + 1);
      for (let i = 0; i < 3; i++) arc(g, mixInk(p.body[2], p.seam, 0.4), 1.2, x + i * 8 - 3 * (i % 2), y - i * 7, 4 - i, 0, TAU);
    });
  },
  // Cliff: slabs with a lit face, split by cracks.
  rock(g, L, p, a, b) {
    each(L, a, b, 50, 440, (x, s) => {
      const k = 1 + floor(grain(s + 1) * 4), y = stratum(L, k, x) + 7 + 14 * grain(s + 2), w = 24 + 34 * grain(s + 3), h = 8 + 13 * grain(s + 4), t = slopeAt(L, x) * 0.7;
      at(g, x, y, t, 1, 1, () => {
        poly(g, mixInk(p.body[min(3, k)], p.seam, 0.24 / k + 0.08), -w * 0.5, 2, -w * 0.34, -h * 0.5, w * 0.3, -h * 0.62, w * 0.5, 0, w * 0.3, h * 0.3, -w * 0.28, h * 0.42);
        poly(g, mixInk(p.body[min(3, k)], p.deep, 0.34), -w * 0.5, 2, -w * 0.28, h * 0.42, w * 0.3, h * 0.3, w * 0.5, 0, w * 0.34, h * 0.62, -w * 0.26, h * 0.8);
      });
    });
    each(L, a, b, 120, 480, (x, s) => {
      const y = topAt(L, x) + 14, h = 40 + 60 * grain(s + 1);
      line(g, mixInk(p.body[2], p.deep, 0.5), 1.8, x, y, x - 5, y + h * 0.3, x + 4, y + h * 0.55, x - 3, y + h, x - 1, y + h * 1.16);
      line(g, mixInk(p.body[2], p.deep, 0.5), 1.4, x + 4, y + h * 0.55, x + 15, y + h * 0.76);
    });
  },
  // Built, not dug: courses of glazed brick laid to the curve of the hill.
  brick(g, L, p, a, b, low) {
    for (let row = 0; row < 13; row++) {
      const d = 15 + row * 16, k = min(3, floor(row / 3)), dim = clamp(row / 13);
      const y = (x: number) => mix(topAt(L, x), stratum(L, 5, x) - depths[5], dim) + d;
      let near = Infinity;
      for (let x = a; x <= b; x += 40) near = min(near, y(x));
      if (near > low) break;
      const first = floor(a / 32), last = ceil(b / 32);
      for (let i = first; i <= last; i++) {
        const x = i * 32 + (row % 2) * 16, s = grain(i * 13 + row * 57 + L.seed);
        if (s > 0.52) continue;
        g.beginPath();
        for (let u = 1.5; u <= 30.5; u += 7.25) g.lineTo(x + u, y(x + u) + 1.6);
        for (let u = 30.5; u >= 1.5; u -= 7.25) g.lineTo(x + u, y(x + u) + 14.6);
        g.fillStyle = mixInk(mixInk(p.body[k], s < 0.17 ? p.seam : s < 0.34 ? p.deep : '#e0804a', s < 0.17 ? 0.4 : 0.26), p.deep, dim * 0.62);
        g.fill();
      }
      const ink = mixInk(p.body[min(3, k + 1)], p.deep, 0.45 + dim * 0.3);
      g.beginPath();
      for (let x = a; x <= b; x += 8) g.lineTo(x, y(x));
      for (let i = first; i <= last; i++) {
        const x = i * 32 + (row % 2) * 16;
        g.moveTo(x, y(x));
        g.lineTo(x, y(x) + 16);
      }
      g.lineWidth = 1.6;
      g.strokeStyle = ink;
      g.stroke();
      g.beginPath();
      for (let i = first; i <= last; i++) {
        const x = i * 32 + (row % 2) * 16;
        g.moveTo(x + 4, y(x + 4) + 3);
        g.lineTo(x + 18, y(x + 18) + 3);
      }
      g.lineWidth = 1.1;
      g.strokeStyle = mixInk(p.body[k], p.seam, 0.5 * (1 - dim)) + '9c';
      g.stroke();
    }
  },
  // Moonstone: facets that hold a little of the light.
  crystal(g, L, p, a, b) {
    each(L, a, b, 44, 440, (x, s) => {
      const k = 1 + floor(grain(s + 1) * 4), y = stratum(L, k, x) + 6 + 22 * grain(s + 2), w = 15 + 30 * grain(s + 3), h = 10 + 16 * grain(s + 4);
      at(g, x, y, slopeAt(L, x) * 0.7 + grain(s + 5) - 0.5, 1, 1, () => {
        poly(g, mixInk(p.body[min(3, k)], p.seam, 0.3 / k), -w * 0.5, 0, -w * 0.1, -h * 0.6, w * 0.1, h * 0.1);
        poly(g, mixInk(p.body[min(3, k)], p.seam, 0.14 / k), -w * 0.1, -h * 0.6, w * 0.5, -h * 0.1, w * 0.1, h * 0.1);
        poly(g, mixInk(p.body[min(3, k)], p.deep, 0.4), -w * 0.5, 0, w * 0.1, h * 0.1, w * 0.5, -h * 0.1, w * 0.05, h * 0.7);
      });
    });
    each(L, a, b, 24, 480, (x, s) => {
      const y = topAt(L, x) + 26 + 210 * grain(s + 1);
      glint(g, x, y, 1.4 + 2.6 * grain(s + 2) ** 3, mixInk(p.seam, '#ffffff', 0.4) + (grain(s + 3) > 0.5 ? 'cc' : '77'));
    });
  },
};

// Things the river left behind, long ago.
function relic(g: Brush, p: Land, which: number, dim: number) {
  const ink = mixInk(p.make === 'mud' ? '#f7e3b0' : p.make === 'crystal' ? '#c9f3ff' : '#fff0c4', p.body[2], dim), dark = mixInk(p.body[3], p.deep, 0.3), mid = mixInk(ink, dark, 0.45);
  if (p.make === 'brick') {
    if (which === 0) return gear(g, 0, 0, 21, 10, mid, dark);
    if (which === 1) {
      // A pipe surfacing between the courses.
      line(g, dark, 21, -26, 12, -10, 12);
      g.beginPath();
      g.moveTo(-34, 12);
      g.lineTo(-8, 12);
      g.quadraticCurveTo(12, 12, 12, -12);
      g.lineTo(12, -26);
      for (const [w, i] of [[19, dark], [14, mid], [4, ink]] as const) (g.lineWidth = w), (g.strokeStyle = i), g.stroke();
      for (const [x, y, w, h] of [[-26, 2, 6, 20], [2, -18, 20, 6]]) (g.fillStyle = dark), g.fillRect(x - 1.5, y - 1.5, w + 3, h + 3), (g.fillStyle = ink), g.fillRect(x, y, w, h);
      return;
    }
    oval(g, dark, 0, 0, 20);
    oval(g, mid, 0, 0, 16.5);
    oval(g, dark, 0, 0, 12.5);
    for (const x of [-7, 0, 7]) line(g, mid, 2.6, x, -13, x, 13);
    return;
  }
  if (which === 0) {
    // The great snail shell. Everything in this country comes back to it.
    oval(g, dark, 1, 2, 24, 23);
    oval(g, ink, 0, 0, 22, 21);
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = i * 0.36, r = 21 - i * 0.5;
      g.lineTo(cos(a) * r, sin(a) * r * 0.95);
    }
    g.lineWidth = 3;
    g.strokeStyle = dark;
    g.stroke();
    for (let i = 0; i < 15; i++) {
      const a = i * 0.42, r = 20 - i * 0.44;
      line(g, mid, 1.6, cos(a) * r, sin(a) * r * 0.95, cos(a + 0.14) * r * 0.72, sin(a + 0.14) * r * 0.68);
    }
  } else if (which === 1) {
    if (p.make === 'crystal' || p.make === 'rock') {
      for (const [r, h, w] of [[-0.62, 26, 6], [0.58, 30, 7], [0, 42, 8.5]]) at(g, 0, 14, r, 1, 1, () => {
        poly(g, dark, -w - 2, 2, -w - 2, -h + 6, 0, -h - 4, w + 2, -h + 6, w + 2, 2);
        poly(g, mid, -w, 0, -w, -h + 7, 0, -h, w, -h + 7, w, 0);
        poly(g, ink, -w, 0, -w, -h + 7, 0, -h, -w * 0.15, 0);
      });
    } else {
      // Fishbone.
      line(g, ink, 3, -26, 0, 15, 0);
      for (let i = 0; i < 7; i++) line(g, ink, 2.2, -19 + i * 5, -8 + abs(i - 4) * 1.3, -16 + i * 5, 0, -19 + i * 5, 8 - abs(i - 4) * 1.3);
      cut(g, ink, 'M14-9Q30-10 34 1 25 10 14 8ZM-24 0L-36-10-32 0-36 10Z');
      oval(g, dark, 24, -2, 2.4);
    }
  } else {
    // Scallop.
    cut(g, dark, 'M-5 20L-8 14Q-28 2-23-12-14-26 0-24 14-26 23-12 28 2 8 14L5 20Z');
    cut(g, ink, 'M-4 17L-6 12Q-25 1-20-11-12-23 0-21 12-23 20-11 25 1 6 12L4 17Z');
    for (const x of [-15, -8, 0, 8, 15]) line(g, mid, 2, x * 0.2, 11, x, -15 + abs(x) * 0.36);
  }
}
// A pocket of the old river, still wet. Dim, because this is where thumbs rest.
function den(g: Brush, p: Land, which: number) {
  const rock = mixInk(p.deep, '#0c0a16', 0.55), wet = mixInk(p.deep, '#22a0b4', 0.36), lit = mixInk(wet, '#9ff5e6', 0.3), pale = mixInk(p.body[3], p.deep, 0.25);
  const hole = (k: number) => `M${-74 * k} ${10 * k}C${-84 * k} ${-22 * k} ${-42 * k} ${-46 * k} ${-4 * k} ${-42 * k} ${40 * k} ${-50 * k} ${86 * k} ${-20 * k} ${74 * k} ${12 * k} ${58 * k} ${36 * k} ${-52 * k} ${38 * k} ${-74 * k} ${10 * k}Z`;
  cut(g, rock, hole(1.1));
  cut(g, wet, hole(1));
  g.save();
  g.clip(new Path2D(hole(1)));
  cut(g, mixInk(wet, rock, 0.5), 'M-90 6Q-50-4-10 6T90 4V60H-90Z');
  line(g, lit, 2.4, -60, 4, -40, 0, -22, 2);
  line(g, lit, 2, 20, 6, 38, 3, 56, 5);
  for (const [x, h] of [[-46, 18], [-20, 26], [30, 22], [52, 14]]) cut(g, rock, `M${x - 7}-50Q${x - 2} ${-34 + h * 0.4} ${x} ${-38 + h} ${x + 2} ${-34 + h * 0.4} ${x + 7}-50Z`);
  if (which === 0) {
    glow(g, 0, 8, 44, '#ffe9b066');
    cut(g, pale, 'M-24 14Q-28-12-9-10 0-19 9-10 28-12 24 14 0 21-24 14Z');
    cut(g, rock, 'M-22 13Q0 20 22 13 18 5 0 6-18 5-22 13Z');
    cut(g, pale, 'M-26 14Q0 23 26 14 24 30 0 31-24 30-26 14Z');
    oval(g, '#fff0cf', 0, 10, 6);
  } else if (which === 1) {
    // A catfish who has seen it all.
    cut(g, pale, 'M-44 12Q-30-6 0-8 34-8 40 8 34 24 0 24-26 24-34 16L-52 28-48 12-54-2Z');
    cut(g, mixInk(pale, rock, 0.4), 'M-34 16Q-8 22 40 10 32 24 0 24-26 24-34 16Z');
    oval(g, '#ffe9b0', 26, 2, 2.6);
    for (const v of [6, 14]) line(g, pale, 1.8, 38, 10, 52, v, 60, v + 6);
  } else for (const [x, h, r, d] of [[-34, 26, 11, 1], [-10, 40, 14, -1], [30, 30, 12, 1]] as const) at(g, x, 34, 0, 1, 1, () => {
    curl(g, pale, h, r, 6, d);
    glow(g, d * r, -h, 18, '#9ff5e677');
    oval(g, '#d9fff4', d * r, -h, 2.4);
  });
  g.restore();
}

// How far the turf hangs down at `s` along the road.
function hang(hem: Hem, s: number, seed: number) {
  if (hem === 'rail') return 7.5;
  if (hem === 'scallop') {
    const w = 17, i = floor(s / w), u = s / w - i;
    return 5.5 + (5 + 5.5 * grain(i + seed)) * sqrt(max(0, 1 - (u * 2 - 1) ** 2));
  }
  if (hem === 'moss') {
    const w = 22, i = floor(s / w), u = s / w - i;
    return 5 + (3 + 13 * grain(i + seed) ** 2) * sin(u * PI) ** 1.7 + 1.5;
  }
  const w = 8.5, i = floor(s / w), u = s / w - i;
  return 5 + (6 + 6.5 * grain(i + seed)) * (u < 0.7 ? u / 0.7 : (1 - u) / 0.3);
}
function turf(g: Brush, L: Lie, p: Land, a: number, b: number) {
  const { sx, sy, sa, seed } = L;
  // Runs of the road that are flat enough to grow on.
  let i = 0;
  while (i < sx.length - 1 && sx[i] < a) i++;
  const from = max(0, i - 2);
  let to = from;
  while (to < sx.length - 1 && sx[to] < b) to++;
  const hold = (j: number) => smooth(clamp((cos(sa[j]) - 0.16) / 0.3));
  const strip = (up: number, depth: (j: number) => number) => {
    g.beginPath();
    for (let j = from; j <= to; j++) g.lineTo(sx[j] + sin(sa[j]) * up, sy[j] - cos(sa[j]) * up);
    for (let j = to; j >= from; j--) {
      const d = depth(j) * hold(j);
      g.lineTo(sx[j] - sin(sa[j]) * d, sy[j] + cos(sa[j]) * d);
    }
    g.closePath();
  };
  const rail = p.hem === 'rail';
  if (!rail) {
    // Grass that stands up over the edge, leaning the way the wind blows.
    each(L, a, b, 23, 3100, (x, s) => {
      const y = topAt(L, x), t = slopeAt(L, x);
      if (abs(t) > 0.9 || x < 8 || x > L.wide - 8) return;
      at(g, x, y + 1.5, t, 1, 1, () => {
        const n = 2 + floor(grain(s + 1) * 4);
        for (let k = 0; k < n; k++) {
          const h = (p.hem === 'moss' ? 3 : 4.5) + 6 * grain(s + k + 2), u = (k - n / 2) * 3.4;
          g.fillStyle = k % 2 ? p.turf : p.dark;
          g.beginPath();
          g.moveTo(u - 1.7, 0);
          g.quadraticCurveTo(u - 1, -h * 0.7, u + h * 0.5, -h);
          g.quadraticCurveTo(u + 1.2, -h * 0.5, u + 1.8, 0);
          g.fill();
        }
      });
    });
  }
  strip(0, (j) => hang(p.hem, j * PACE, seed) + 1.8);
  g.fillStyle = plum;
  g.fill();
  strip(0, (j) => hang(p.hem, j * PACE, seed) + 0.2);
  g.fillStyle = p.dark;
  g.fill();
  strip(0, (j) => hang(p.hem, j * PACE + 5, seed + 40) * 0.62);
  g.fillStyle = p.turf;
  g.fill();
  strip(0, () => 3.1);
  g.fillStyle = p.lit;
  g.fill();
  if (rail) {
    for (let j = ceil(from / 13) * 13; j <= to; j += 13) if (hold(j) > 0.5) {
      const x = sx[j] - sin(sa[j]) * 5.4, y = sy[j] + cos(sa[j]) * 5.4;
      oval(g, p.dark, x + 0.3, y + 0.5, 1.7);
      oval(g, p.lit, x, y, 1.2);
    }
    // Moss has got into the joints.
    each(L, a, b, 64, 3300, (x, s) => {
      const j = clamp(round(x / PACE), from, to), t = sa[j], w = 12 + 16 * grain(s + 1);
      if (abs(t) > 1) return;
      at(g, sx[j], sy[j], t, 1, 1, () => {
        g.fillStyle = plum;
        g.beginPath();
        g.moveTo(-w - 1.6, -1);
        for (let k = 0; k <= 12; k++) g.lineTo(mix(-w - 1.6, w + 1.6, k / 12), 9.6 + (k % 2 ? 7 : 1) * sin((k / 12) * PI));
        g.lineTo(w + 1.6, -1);
        g.fill();
        g.fillStyle = '#4f9f4a';
        g.beginPath();
        g.moveTo(-w, -1);
        for (let k = 0; k <= 12; k++) g.lineTo(mix(-w, w, k / 12), 8 + (k % 2 ? 7 : 1) * sin((k / 12) * PI));
        g.lineTo(w, -1);
        g.fill();
        g.fillStyle = '#b6dd58';
        g.fillRect(-w, -0.6, w * 2, 2.8);
      });
    });
  }
  // The line he runs on: the one edge that must read at any speed.
  g.beginPath();
  for (let j = from; j <= to; j++) g.lineTo(sx[j], sy[j]);
  g.lineWidth = 1.9;
  g.strokeStyle = plum;
  g.stroke();
}

// Flowers and furniture along the road. Flat, and never in key line: nothing here can be touched.
function props(g: Brush, L: Lie, p: Land, a: number, b: number) {
  each(L, a, b, 88, 5000, (x, s) => {
    const t = slopeAt(L, x), y = topAt(L, x) + 2;
    if (abs(t) > 0.42 || x < 26 || x > L.wide - 26 || grain(s + 1) < 0.2) return;
    at(g, x, y, t * 0.5, grain(s + 2) > 0.5 ? 1 : -1, 1, () => {
      const k = 0.8 + 0.4 * grain(s + 3);
      g.scale(k, k);
      growth[theme](g, p, floor(grain(s + 4) * 4), s);
    });
  });
}
function bloom(g: Brush, x: number, y: number, r: number, ink: string, heart: string, n = 5, tilt = 0) {
  const lit = mixInk(ink, '#fff6e0', 0.42);
  for (let i = 0; i < n; i++) at(g, x, y, tilt + (i * TAU) / n, r / 10, r / 10, () => {
    cut(g, ink, 'M0 0C-7-3-7-11 0-12 7-11 7-3 0 0Z');
    cut(g, lit, 'M0-3C-4-5-4-10-1-10.500 1-9 0-6 0-3Z');
  });
  oval(g, heart, x, y, r * 0.32);
}
function blades(g: Brush, ink: string, lit: string, n: number, h: number, spread: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) - 0.5 : 0, tall = h * (0.55 + 0.45 * grain(seed + i)), lean = u * spread * 1.6 + 4;
    g.fillStyle = i % 2 ? ink : lit;
    g.beginPath();
    g.moveTo(u * spread - 2.4, 2);
    g.quadraticCurveTo(u * spread - 1, -tall * 0.6, u * spread + lean, -tall);
    g.quadraticCurveTo(u * spread + 2.4, -tall * 0.5, u * spread + 2.4, 2);
    g.fill();
  }
}
const growth: Record<RushTheme, (g: Brush, p: Land, which: number, s: number) => void> = {
  lagoon(g, p, which, s) {
    if (which === 0) {
      blades(g, '#1f9a5a', '#2fb75c', 7, 34, 26, s);
      for (const [x, y, r] of [[-9, -30, 8.5], [10, -37, 10], [20, -19, 7]]) line(g, '#1f9a5a', 2, x * 0.3, 0, x, y), bloom(g, x, y, r, p.bloom, p.heart, 5, x);
    } else if (which === 1) {
      for (const [x, h, r, d] of [[-10, 20, 7, -1], [2, 34, 10, 1], [15, 14, 6, 1]]) at(g, x, 2, 0, 1, 1, () => curl(g, d > 0 ? '#2fb75c' : '#1f9a5a', h, r, 6, d));
    } else if (which === 2) {
      // Pink conch on the bank.
      at(g, 0, -8, 0, 1, 1, () => {
        cut(g, '#e0685c', 'M-20 9Q-22-4-8-8L-12-14-3-11-2-19 5-11 14-12 11-5Q22 0 20 9Z');
        cut(g, '#ff9d86', 'M-18 7Q-18-3-6-6 6-8 10-3-2-3-6 8Z');
        cut(g, '#ffe3c4', 'M2 9Q4-1 14-1 19 2 19 9Z');
      });
    } else blades(g, '#1f9a5a', '#5fd35a', 9, 26, 34, s);
  },
  reeds(g, p, which, s) {
    if (which === 0 || which === 3) {
      blades(g, '#2f8f4a', '#63b83c', 6, 52, 22, s);
      for (const [x, h] of [[-6, 58], [5, 72], [15, 48]]) {
        line(g, '#3b9a45', 2.2, x * 0.5, 0, x, -h);
        cut(g, '#a65a2e', `M${x - 3.4} ${-h}Q${x - 3.6} ${-h - 17} ${x} ${-h - 18}T${x + 3.4} ${-h}Q${x} ${-h + 3} ${x - 3.4} ${-h}Z`);
        cut(g, '#d58a45', `M${x - 2} ${-h - 2}Q${x - 2.4} ${-h - 13} ${x - 0.6} ${-h - 15}L${x - 0.6} ${-h - 2}Z`);
        line(g, '#3b9a45', 1.4, x, -h - 18, x + 0.6, -h - 24);
      }
    } else if (which === 1) {
      for (const [x, h, r, d] of [[-9, 38, 9, -1], [3, 54, 12, 1], [14, 24, 7, 1]]) at(g, x, 2, 0, 1, 1, () => curl(g, d > 0 ? '#6cc23e' : '#2f8f4a', h, r, 6, d));
    } else {
      line(g, '#2f8f4a', 2.6, 0, 2, 2, -22);
      at(g, 2, -24, 0, 1, 1, () => {
        for (const [r, k] of [[-1, 0.9], [1, 0.9], [-0.5, 1], [0.5, 1], [0, 1.1]]) at(g, 0, 0, r, k, k, () => (cut(g, p.bloom, 'M0 4C-8-3-6-15 0-20 6-15 8-3 0 4Z'), cut(g, '#ffd3d3', 'M0 2C-5-3-4-12 0-17 0-10 1-4 0 2Z')));
      });
      blades(g, '#2f8f4a', '#63b83c', 4, 18, 26, s);
    }
  },
  cliffs(g, p, which, s) {
    if (which === 0) {
      blades(g, '#e8952a', '#ffd34a', 8, 34, 26, s);
      for (const [x, y, r] of [[-8, -26, 7], [7, -36, 8.5], [18, -22, 6.5]]) line(g, '#e8952a', 1.8, x * 0.3, 0, x, y), bloom(g, x, y, r, p.bloom, '#5a2030', 4, 0.6);
    } else if (which === 1) {
      cut(g, '#c74f45', 'M-24 4L-20-12-8-20 6-17 16-9 22 4Z');
      cut(g, '#ff9a6e', 'M-20-12L-8-20 6-17-2-9-12-6Z');
      blades(g, '#e8952a', '#ffd34a', 4, 16, 40, s);
    } else if (which === 2) {
      // Pinwheels, left out for whoever comes by.
      line(g, '#a8483a', 2.4, 0, 2, 0, -38);
      for (let i = 0; i < 4; i++) at(g, 0, -40, 0.3 + (i * PI) / 2, 1, 1, () => (cut(g, i % 2 ? '#3fc4cf' : '#fff0cf', 'M0 0L0-15Q11-13 12-5Z'), cut(g, i % 2 ? '#2390a5' : '#ffcf9a', 'M0 0L12-5Q8 0 0 0Z')));
      oval(g, '#a8483a', 0, -40, 2.4);
      blades(g, '#e8952a', '#ffd34a', 4, 14, 20, s);
    } else blades(g, '#e8952a', '#ffe06a', 9, 28, 36, s);
  },
  millworks(g, p, which, s) {
    if (which === 0) {
      // Barrel of fittings.
      cut(g, '#8f4a2a', 'M-13 2Q-17-14-13-30H13Q17-14 13 2Z');
      cut(g, '#d58238', 'M-11 1Q-15-14-11-29H-3Q-6-14-3 1Z');
      cut(g, '#b5662f', 'M-3 1Q-6-14-3-29H7Q10-14 7 1Z');
      for (const y of [-25, -5]) line(g, '#ffd47c', 2.6, -14.5, y, 0, y + 1.6, 14.5, y);
      gear(g, 6, -34, 9, 8, '#ffcf6b', '#8f4a2a');
    } else if (which === 1) {
      line(g, '#8f4a2a', 3.4, 0, 2, 0, -50, 9, -56);
      halo(g, '#ffd36b', 12, -48, 26);
      cut(g, '#8f4a2a', 'M5-55L12-60 19-55ZM6-41H18V-39H6Z');
      cut(g, '#fff0ae', 'M7-55H17L18-41H6Z');
    } else if (which === 2) {
      // A valve on a bent pipe.
      g.beginPath();
      g.moveTo(-18, 6);
      g.lineTo(-18, -8);
      g.quadraticCurveTo(-18, -17, -8, -17);
      g.lineTo(6, -17);
      g.quadraticCurveTo(15, -17, 15, -8);
      g.lineTo(15, 6);
      for (const [w, i] of [[11, '#8f4a2a'], [7, '#e8943a'], [2, '#ffdf94']] as const) (g.lineWidth = w), (g.strokeStyle = i), g.stroke();
      arc(g, '#e04a35', 3.4, -1, -30, 8, 0, TAU);
      line(g, '#e04a35', 2.4, -9, -30, 7, -30);
      line(g, '#8f4a2a', 3, -1, -17, -1, -30);
    } else {
      for (const [x, h, r, d] of [[-7, 18, 7, -1], [5, 30, 9, 1]]) at(g, x, 2, 0, 1, 1, () => curl(g, d > 0 ? '#6db653' : '#3a8a4f', h, r, 5.4, d));
    }
  },
  moonfalls(g, p, which, s) {
    if (which === 0) {
      blades(g, '#1c7f96', '#2fa9ab', 6, 26, 24, s);
      for (const [x, y, r] of [[-8, -30, 7], [8, -42, 9], [19, -24, 6]]) {
        g.beginPath();
        g.moveTo(x * 0.3, 0);
        g.quadraticCurveTo(x * 0.4, y * 1.1, x, y);
        g.lineWidth = 2;
        g.strokeStyle = '#2fa9ab';
        g.stroke();
        halo(g, '#fff0a0', x, y + r * 0.6, r * 2.6);
        at(g, x, y, 0, r / 8, r / 8, () => (cut(g, '#ffe08a', 'M-8 10Q-7-4 0-5 7-4 8 10L4 7 0 11-4 7Z'), cut(g, '#fffbe0', 'M-5 6Q-5-2 0-3 0 4-1 7Z')));
      }
    } else if (which === 1) {
      for (const [x, h, r, d] of [[-9, 28, 9, -1], [3, 44, 12, 1], [15, 16, 7, 1]]) at(g, x, 2, 0, 1, 1, () => {
        curl(g, d > 0 ? '#2fa9ab' : '#1c7f96', h, r, 6, d);
        halo(g, '#8ffff0', d * r, -h, 9);
        oval(g, '#e4fff6', d * r, -h, 2.2);
      });
    } else if (which === 2) {
      for (const [r, h, w] of [[-0.5, 24, 5], [0.45, 28, 6], [0, 42, 8]]) at(g, 0, 4, r, 1, 1, () => {
        poly(g, '#4a86d6', -w, 0, -w, -h + 7, 0, -h, w, -h + 7, w, 0);
        poly(g, '#bfe8ff', -w, 0, -w, -h + 7, 0, -h, -w * 0.15, 0);
      });
    } else blades(g, '#1c7f96', '#46c7b8', 8, 24, 32, s);
  },
};

// A thin platform: drop through it, land on it. Same timber everywhere, dressed for the country.
function paintLedge(g: Brush, L: Lie, p: Land, cx: number) {
  const { sx, sy, sa } = L, a = cx - 60, b = cx + CELL + 60, last = sx.length - 1, [wood, dark, lit] = p.wood;
  const along = (j: number, d: number) => [sx[j] - sin(sa[j]) * d, sy[j] + cos(sa[j]) * d] as const;
  const path = (d: number, from = 0, to = last) => {
    g.beginPath();
    for (let j = from; j <= to; j++) g.lineTo(...along(j, d));
  };
  // Whatever hangs off it.
  for (const [j, dir] of [[min(4, last), 1], [max(0, last - 4), -1]] as const) {
    const [x, y] = along(j, 9);
    if (x < a || x > b) continue;
    at(g, x, y, 0, dir, 1, () => {
      if (p.make === 'brick') {
        poly(g, plum, -4, -2, 20, -2, -4, 21);
        poly(g, dark, -2, -1, 14, -1, -2, 15);
      } else {
        cut(g, plum, 'M-5-2H19Q17 7 11 6 10 15 4 11 2 21-4 15Z');
        cut(g, p.dark, 'M-3-2H17Q15 5 10 4 9 12 4 9 1 17-3 12Z');
        cut(g, p.turf, 'M-1-2H15Q13 2 9 1 8 7 3 5 1 10-1 7Z');
      }
    });
  }
  g.lineCap = 'round';
  path(6);
  g.lineWidth = 15;
  g.strokeStyle = plum;
  g.stroke();
  g.lineWidth = 11.4;
  g.strokeStyle = dark;
  g.stroke();
  path(4.6);
  g.lineWidth = 8;
  g.strokeStyle = wood;
  g.stroke();
  path(2);
  g.lineWidth = 2.4;
  g.strokeStyle = lit;
  g.stroke();
  const gap = round(18 / PACE);
  for (let j = round(gap * 0.5); j <= last; j += gap) {
    const [x0, y0] = along(j, 0.6), [x1, y1] = along(min(last, j + (p.make === 'brick' ? 3 : 0)), 11.4);
    line(g, plum + 'cc', 1.3, x0, y0, x1, y1);
    const [u, v] = along(min(last, j + 3), 5.4);
    if (p.make === 'brick') oval(g, lit, u, v, 1.1);
  }
  if (p.make !== 'brick') {
    // Bound with cord near both ends.
    for (const j0 of [6, last - 9]) if (j0 > 0 && j0 + 3 <= last) for (const k of [0, 1.6, 3.2]) {
      const [x0, y0] = along(j0 + round(k), -0.6), [x1, y1] = along(j0 + round(k), 12.4);
      line(g, plum, 3.4, x0, y0, x1, y1);
      line(g, p.make === 'crystal' ? aqua : paper, 1.7, x0, y0, x1, y1);
    }
  }
  path(0);
  g.lineWidth = 1.7;
  g.strokeStyle = plum;
  g.stroke();
}

// ── Cells ───────────────────────────────────────────────────────────────────

let beds: { L: Lie; x: number; y: number }[] = []; // ground laid since the last backdrop
const cells = new Map<string, HTMLCanvasElement>();
const blank = new Set<string>();
const spare: HTMLCanvasElement[] = [];
let fresh = 1; // cells that may still be printed ahead of time this frame
let speed = 0; // of the camera, units a second, eased
let last = { x: 0, t: 0 };

const HOLD = 400; // cells kept, times the square of their scale: about 60 MB whatever the screen
const cellScale = () => min(3, zoom);
function cell(L: Lie, i: number, j: number, ledge: boolean, wanted: boolean): HTMLCanvasElement | null {
  const key = `${L.id}:${i}:${j}`;
  let p = cells.get(key);
  if (p) {
    cells.delete(key);
    cells.set(key, p);
    return p;
  }
  if (blank.has(key)) return null;
  // Nothing of the road, or anything growing on it, reaches this far.
  if ((j + 1) * CELL < (L.cols[clamp(i + 1, 0, L.cols.length - 1)] ?? 0) - 96 || j * CELL > L.floor || (i + 1) * CELL < -60 || i * CELL > L.wide + 60) {
    blank.add(key);
    return null;
  }
  if (!wanted) {
    if (fresh < 1) return null;
    fresh--;
  }
  const s = cellScale(), size = round(CELL * s);
  p = spare.pop();
  if (!p || p.width !== size) {
    p = document.createElement('canvas');
    p.width = p.height = size;
  }
  const g = p.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, size, size);
  const k = size / CELL;
  g.setTransform(k, 0, 0, k, -i * CELL * k, -j * CELL * k);
  g.lineJoin = g.lineCap = 'round';
  g.save();
  if (ledge) paintLedge(g, L, lands[theme], i * CELL);
  else paintGround(g, L, lands[theme], i * CELL, j * CELL);
  g.restore();
  if (late) dip(p, hours[theme].road);
  cells.set(key, p);
  if (cells.size > HOLD / (s * s)) {
    const old = cells.keys().next().value!;
    spare.push(cells.get(old)!);
    cells.delete(old);
  }
  return p;
}

function track(c: Brush, which: RushTheme, road: Track, view: View) {
  const n = road.points.length;
  if (n < 2) return;
  theme = which;
  const a = road.points[0], z = road.points[n - 1], ahead = CELL * 2;
  if (z.x < view.x - ahead || a.x > view.x + view.w + ahead) return;
  const ledge = road.kind === 'ledge';
  if (ledge && (a.x > view.x + view.w + 40 || z.x < view.x - 40)) return;
  // Known by its shape, not its place, so that a platform can move without being printed again.
  let id = `${which}${road.kind}${n}:${ledge ? round(z.x - a.x) : round(road.floor - a.y)}`;
  for (let i = 1; i <= 7; i++) {
    const p = road.points[floor(((n - 1) * i) / 7)];
    id += `,${round((p.x - a.x) * 2)},${round((p.y - a.y) * 2)}`;
  }
  let L = lies.get(id);
  if (!L) {
    L = survey(id, road);
    lies.set(id, L);
    if (lies.size > 60) lies.delete(lies.keys().next().value!);
  }
  if (!ledge) beds.push({ L, x: a.x, y: a.y });
  const i0 = floor((view.x - a.x) / CELL), i1 = floor((view.x + view.w - a.x) / CELL);
  const j0 = floor((view.y - a.y) / CELL), j1 = floor((view.y + view.h - a.y) / CELL);
  for (let i = max(-1, i0); i <= i1; i++) {
    const x0 = snapX(a.x + i * CELL), x1 = snapX(a.x + (i + 1) * CELL);
    for (let j = j0; j <= j1; j++) {
      const p = cell(L, i, j, ledge, true);
      if (!p) continue;
      const y0 = snapY(a.y + j * CELL), y1 = snapY(a.y + (j + 1) * CELL);
      c.drawImage(p, x0, y0, x1 - x0, y1 - y0);
    }
  }
  // Print a little of what is coming.
  if (fresh > 0 && !ledge) {
    const way = speed < 0 ? -1 : 1, edge = way > 0 ? i1 : i0;
    for (let k = 1; k <= 2; k++) for (let j = j0; j <= j1; j++) if (fresh > 0 && edge + k * way >= -1) cell(L, edge + k * way, j, false, false);
  }
}

// ── The loop ────────────────────────────────────────────────────────────────
// The river, flung over on itself. Its bed is water all the way round; what holds the water in
// changes with the country. The far wall and the right side are `back`, the left side `front`.

const swell = (a: number) => {
  // Nothing at the very bottom, where the loop lies down into the road.
  const off = abs(wrap(a - PI / 2 + PI, TAU) - PI);
  return smooth(clamp((off - 0.34) / 0.62));
};
const RIM = 17;
function band(g: Brush, r: number, a: number, b: number, inner: number, outer: number, step = 0.05) {
  g.beginPath();
  const n = max(2, ceil(abs(b - a) / step));
  for (let i = 0; i <= n; i++) {
    const u = mix(a, b, i / n), q = r + outer * swell(u);
    g.lineTo(cos(u) * q, sin(u) * q);
  }
  for (let i = n; i >= 0; i--) {
    const u = mix(a, b, i / n), q = r + inner * swell(u);
    g.lineTo(cos(u) * q, sin(u) * q);
  }
  g.closePath();
}
function edgeLine(g: Brush, r: number, a: number, b: number, off: number, width: number, ink: string) {
  g.beginPath();
  const n = ceil(abs(b - a) / 0.05);
  for (let i = 0; i <= n; i++) {
    const u = mix(a, b, i / n), k = swell(u), q = r + off * k;
    if (k > 0.004) g.lineTo(cos(u) * q, sin(u) * q);
  }
  g.lineWidth = width;
  g.strokeStyle = ink;
  g.stroke();
}
function rim(g: Brush, r: number, a: number, b: number) {
  const p = lands[theme], from = min(a, b), to = max(a, b);
  const spots = (gap: number, draw: (u: number, i: number) => void, shy = 0.6) => {
    const n = max(8, round((TAU * r) / gap));
    for (let i = 0; i < n; i++) {
      const u = (i / n) * TAU - PI / 2;
      for (const v of [u, u + TAU]) if (v > from && v < to && swell(v) > shy) draw(v, i);
    }
  };
  const lean = (u: number, off: number, draw: () => void) => at(g, cos(u) * (r + off), sin(u) * (r + off), u + PI / 2, 1, 1, draw);
  // What stands on the outside of the rim.
  if (theme === 'millworks') spots(44, (u) => lean(u, RIM, () => {
    cut(g, '#c9752e', 'M-7 5V-11H7V5Z', plum, 2);
    cut(g, '#ffc163', 'M-5 3V-9.500H-1V3Z');
  }), 0.9);
  if (theme === 'moonfalls') spots(30, (u, i) => lean(u, RIM - 2, () => {
    const h = 9 + 10 * grain(i + 3), t = (grain(i + 9) - 0.5) * 0.7;
    at(g, 0, 0, t, 1, 1, () => {
      poly(g, plum, -6, 4, -6, -h + 4, 0, -h - 3, 6, -h + 4, 6, 4);
      poly(g, '#6fa6ee', -4, 3, -4, -h + 5, 0, -h, 4, -h + 5, 4, 3);
      poly(g, '#e0fbff', -4, 3, -4, -h + 5, 0, -h, -0.6, 3);
    });
  }), 0.9);
  if (theme === 'cliffs' || theme === 'reeds') spots(theme === 'reeds' ? 21 : 26, (u, i) => sin(u) < 0.5 && lean(u, RIM - 1, () => {
    for (let k = -1; k <= 1; k++) at(g, k * 4, 2, k * 0.42 + (grain(i + k) - 0.5) * 0.5, 1, 1, () => cut(g, k ? p.dark : p.turf, `M-2.600 0Q-2.200-6 1-${round(8 + 7 * grain(i * 3 + k))} 2-5 2.600 0Z`, plum, 1.2));
  }), 0.85);
  if (theme === 'lagoon') spots(20, (u, i) => lean(u, RIM - 1, () => ring(g, i % 2 ? '#fff0d0' : '#ff7e63', 0, 0, 7.5, 7, 1.8)), 0.8);

  band(g, r, from, to, 0, RIM);
  g.fillStyle = theme === 'lagoon' ? '#ff8f6e' : theme === 'reeds' ? '#dba03c' : theme === 'cliffs' ? '#ea6c48' : theme === 'millworks' ? '#d5853a' : '#4f82d2';
  g.fill();
  g.save();
  g.clip();
  if (theme === 'lagoon') {
    // Ribs of a shell.
    spots(20, (u, i) => {
      if (i % 2) return;
      const d = (10 / (r + 8)) * 1.02;
      g.beginPath();
      g.moveTo(cos(u - d) * r, sin(u - d) * r);
      g.lineTo(cos(u - d * 0.7) * (r + 20), sin(u - d * 0.7) * (r + 20));
      g.lineTo(cos(u + d * 1.3) * (r + 20), sin(u + d * 1.3) * (r + 20));
      g.lineTo(cos(u + d) * r, sin(u + d) * r);
      g.fillStyle = '#ffe9c6';
      g.fill();
    }, 0);
  } else if (theme === 'reeds') {
    // Split willow, over and under.
    spots(9, (u, i) => {
      const d = 9 / r, q = i % 2;
      line(g, q ? '#a86c28' : '#f7d877', q ? 2.2 : 3, cos(u) * (r + 1), sin(u) * (r + 1), cos(u + d) * (r + 16), sin(u + d) * (r + 16));
      line(g, '#a86c2888', 1.4, cos(u + d) * (r + 1), sin(u + d) * (r + 1), cos(u) * (r + 16), sin(u) * (r + 16));
    }, 0);
  } else if (theme === 'cliffs') {
    spots(27, (u, i) => {
      const d = 25 / (r + 8);
      if (i % 3 === 0) {
        g.beginPath();
        g.moveTo(cos(u) * r, sin(u) * r);
        g.lineTo(cos(u) * (r + 20), sin(u) * (r + 20));
        g.lineTo(cos(u + d) * (r + 20), sin(u + d) * (r + 20));
        g.lineTo(cos(u + d) * r, sin(u + d) * r);
        g.fillStyle = i % 2 ? '#ff9a6a' : '#c9493f';
        g.fill();
      }
      line(g, plum, 1.7, cos(u) * r, sin(u) * r, cos(u) * (r + 20), sin(u) * (r + 20));
    }, 0);
  } else if (theme === 'millworks') {
    spots(11, (u, i) => line(g, i % 3 ? '#a85c2a77' : '#8f4a2a', i % 3 ? 1.2 : 2, cos(u) * r, sin(u) * r, cos(u) * (r + 20), sin(u) * (r + 20)), 0);
  } else {
    spots(23, (u, i) => {
      const d = 14 / r;
      g.beginPath();
      g.moveTo(cos(u) * r, sin(u) * r);
      g.lineTo(cos(u + d * (i % 2 ? 1 : 0.4)) * (r + 20), sin(u + d * (i % 2 ? 1 : 0.4)) * (r + 20));
      g.lineTo(cos(u + d * 1.5) * r, sin(u + d * 1.5) * r);
      g.fillStyle = i % 2 ? '#8fbcff' : '#2f58ab';
      g.fill();
    }, 0);
  }
  // Lit from the upper left, shaded opposite.
  for (let i = 0; i < 48; i++) {
    const u = (i / 48) * TAU, k = cos(u - PI * 1.25);
    if (abs(k) < 0.3) continue;
    g.beginPath();
    g.arc(0, 0, r + RIM * (k > 0 ? 0.84 : 0.2), u, u + TAU / 48 + 0.01);
    g.lineWidth = k > 0 ? 4 : 7;
    g.strokeStyle = (k > 0 ? '#fffbe6' : '#4a1230') + floor(clamp(abs(k) - 0.3) * (k > 0 ? 190 : 110)).toString(16).padStart(2, '0');
    g.lineCap = 'butt';
    g.stroke();
  }
  g.lineCap = 'round';
  g.restore();
  if (theme === 'millworks') for (const off of [4, RIM - 4]) spots(22, (u) => (oval(g, '#8f4a2a', cos(u) * (r + off) + 0.4, sin(u) * (r + off) + 0.6, 1.8), oval(g, '#ffe59a', cos(u) * (r + off), sin(u) * (r + off), 1.2)), 0.8);
  if (theme === 'moonfalls') spots(46, (u) => (halo(g, '#8ffff0', cos(u) * (r + 9), sin(u) * (r + 9), 13), oval(g, '#e8fff8', cos(u) * (r + 9), sin(u) * (r + 9), 2.6)), 0.9);
  if (theme === 'reeds') spots(r * 0.78, (u) => lean(u, 0, () => {
    for (const k of [-3.6, 0, 3.6]) line(g, plum, 4.4, k, 2, k, -RIM - 2), line(g, '#7ccb3c', 2.4, k, 1.6, k, -RIM - 1.6);
  }), 0.9);
  edgeLine(g, r, from, to, RIM, 2.1, plum);
  edgeLine(g, r, from, to, 0, 2.3, plum);
}
function loop(c: Brush, which: RushTheme, l: Loop, half: 'back' | 'front') {
  const reach = l.r + 46;
  if (l.x + reach < eye.x || l.x - reach > eye.x + eye.w || l.y + reach < eye.y || l.y - reach > eye.y + eye.h) return;
  theme = which;
  const r = round(l.r), key = `loop${which}${late}${r}`;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.translate(l.x, l.y);
  if (half === 'back') {
    print(c, key + 'b', -reach, -reach, reach * 2, reach * 2, (g) => {
      const deep = theme === 'moonfalls' ? '#1c7fb8' : '#17a3c4', mid = theme === 'moonfalls' ? '#36b6dc' : '#3fd0dc';
      band(g, r, PI / 2, PI / 2 + TAU, -11, 0.5);
      g.fillStyle = deep;
      g.fill();
      band(g, r, PI / 2, PI / 2 + TAU, -11, -5);
      g.fillStyle = mid;
      g.fill();
      edgeLine(g, r, PI / 2, PI / 2 + TAU, -9.4, 2.4, foam);
      edgeLine(g, r, PI / 2, PI / 2 + TAU, -11.4, 1.7, plum);
      rim(g, r, PI / 2, -PI / 2);
    });
    // Water going round, faster than you are.
    for (const [off, w, on, gap, k] of [[-4, 1.8, 26, 40, 210], [-7, 1.3, 12, 47, 260]]) {
      c.setLineDash([on, gap]);
      c.lineDashOffset = clock * k;
      c.lineWidth = w;
      c.strokeStyle = '#e8fffbcc';
      c.beginPath();
      c.arc(0, 0, r + off, PI / 2 + 0.75, PI / 2 + TAU - 0.75);
      c.stroke();
    }
    c.setLineDash([]);
  } else {
    print(c, key + 'f', -reach, -reach, reach + 24, reach * 2, (g) => {
      rim(g, r, PI / 2, PI * 1.5);
      // It goes to ground in a tuft of something.
      const p = lands[theme], x = -sin(0.62) * r, y = cos(0.62) * r + 13;
      at(g, x - 4, y, 0.3, 1, 1, () => blades(g, p.dark, p.turf, 7, 17, 26, 5));
    });
  }
  c.restore();
}

// ── Water ───────────────────────────────────────────────────────────────────

const pools: Record<RushTheme, [top: string, low: string, lit: string]> = {
  lagoon: ['#39dbe0', '#0b7fae', '#d6fff4'],
  reeds: ['#4fd6b4', '#0f7a86', '#efffd2'],
  cliffs: ['#4fe0dc', '#1577a6', '#eafffb'],
  millworks: ['#58d3bd', '#126a78', '#fff3c4'],
  moonfalls: ['#4fc9ee', '#1a4fa0', '#e4fbff'],
};
// Water is laid last, over everything, and would wash the colour out of whoever is swimming. So
// a pool seen in one frame has its depth laid behind the road in the next, and only a thin veil
// goes in front.
interface Pool { x: number; y: number; w: number; h: number; seen: number; laid: number }
const known = new Map<string, Pool>();
function depth(c: Brush, view: View) {
  const [top, low] = pools[theme];
  for (const [id, p] of known) {
    const gone = view.t - p.seen;
    if (gone < 0 || gone > 0.4) {
      known.delete(id);
      continue;
    }
    p.laid = view.t;
    const x = max(p.x, view.x), y = max(p.y, view.y);
    c.fillStyle = wash(c, p.y, p.y + min(p.h, 260), top + '8c', top + 'a0', low + 'b8');
    c.fillRect(x, y, min(p.x + p.w, view.x + view.w) - x, min(p.y + p.h, view.y + view.h) - y);
  }
}
function water(c: Brush, x: number, y: number, w: number, h: number, t: number) {
  const a = max(x, eye.x - 8), b = min(x + w, eye.x + eye.w + 8);
  if (b <= a || h <= 0 || y > eye.y + eye.h || y + h < eye.y) return;
  const [top, low, lit] = pools[theme], end = min(y + h, eye.y + eye.h + 8);
  const wave = (u: number, k = 1) => 1.7 * sin(u * 0.047 + t * 2.1 * k) + 1.1 * sin(u * 0.113 - t * 3.2 * k);
  const crest = (off: number, k: number) => {
    c.beginPath();
    for (let u = a; u < b; u += 7) c.lineTo(u, y + off + wave(u, k));
    c.lineTo(b, y + off + wave(b, k));
  };
  const id = `${x},${y},${w}`, pool = known.get(id), backed = pool?.laid === eye.t;
  if (pool) pool.seen = eye.t;
  else known.set(id, { x, y, w, h, seen: eye.t, laid: -1 });
  c.save();
  c.lineJoin = c.lineCap = 'round';
  // Only as far down as the bed. The box he is given cuts across the banks.
  const bed = (u: number) => {
    let low = Infinity;
    for (const { L, x: x0, y: y0 } of beds) if (u >= x0 && u <= x0 + L.wide) low = min(low, y0 + topAt(L, u - x0));
    return low === Infinity ? end : clamp(low + 2, y - 12, end);
  };
  c.beginPath();
  c.moveTo(a, y - 12);
  c.lineTo(b, y - 12);
  for (let u = b; u > a; u -= 12) c.lineTo(u, bed(u));
  c.lineTo(a, bed(a));
  c.clip();
  crest(0, 1);
  c.lineTo(b, end);
  c.lineTo(a, end);
  c.closePath();
  c.fillStyle = backed ? wash(c, y, y + min(h, 260), top + '24', low + '3a') : wash(c, y, y + min(h, 260), top + '70', top + '8c', low + 'a6');
  c.fill();
  // Shafts of day coming down through it.
  c.fillStyle = wash(c, y, y + min(h, 190), lit + '5a', lit + '00');
  for (let i = floor(a / 92) - 1; i <= b / 92 + 1; i++) {
    const u = i * 92 + 40 * grain(i), s = 12 + 18 * grain(i + 7), drop = min(h, 190), sway = 9 * sin(t * 0.6 + i);
    faint(c, 0.55 + 0.45 * sin(t * 0.9 + i * 2.2), () => {
      c.beginPath();
      c.moveTo(u, y + 3);
      c.lineTo(u + s, y + 3);
      c.lineTo(u + s * 2 - drop * 0.42 + sway, y + drop);
      c.lineTo(u - s * 0.5 - drop * 0.42 + sway, y + drop);
      c.fill();
    });
  }
  // Light broken on the underside of the surface.
  c.lineWidth = 1.5;
  c.strokeStyle = lit + 'a0';
  c.beginPath();
  for (let i = floor(a / 34) - 1; i <= b / 34 + 1; i++) {
    const u = i * 34 + 22 * grain(i + 31) + 7 * sin(t * 0.8 + i), v = y + 9 + 17 * grain(i + 37), s = 5 + 9 * grain(i + 41);
    c.moveTo(u, v);
    c.quadraticCurveTo(u + s * 0.5, v + 3 + sin(t * 2 + i), u + s, v);
  }
  c.stroke();
  for (let i = floor(a / 61); i <= b / 61; i++) {
    const run = max(20, h - 14), u = wrap(t * (17 + 12 * grain(i + 3)) + grain(i) * 900, run + 60);
    if (u < run) arc(c, foam + 'b4', 1, i * 61 + 50 * grain(i + 9) + 4 * sin(t * 2.4 + i), y + h - 4 - u, 1.4 + 2.2 * grain(i + 5), 0, TAU);
  }
  crest(4.6, 0.8);
  c.lineWidth = 1.6;
  c.strokeStyle = lit + '96';
  c.stroke();
  crest(0, 1);
  c.lineWidth = 3;
  c.strokeStyle = foam;
  c.stroke();
  // Foam rides the crest in pieces.
  c.lineWidth = 5.4;
  c.beginPath();
  for (let i = floor(a / 74) - 1; i <= b / 74 + 1; i++) {
    const u = i * 74 + 40 * grain(i + 51) + 10 * sin(t * 0.7 + i * 2), s = 5 + 14 * grain(i + 57);
    c.moveTo(u, y + 0.6 + wave(u));
    c.lineTo(u + s, y + 0.6 + wave(u + s));
  }
  c.stroke();
  c.restore();
}

// ── Scenery ─────────────────────────────────────────────────────────────────
// Each country is a stack of strips that repeat every WIDE units, printed once; the far ones
// slide slowly and in paler ink. Heights are measured up from the strip's own base line.
// Between the first strip and the second runs the river, which is always moving.

const WIDE = 1024;
// The country is there to be run past, not watched: it slides by at this share of its true pace,
// and what moves in it moves this slowly.
const SOFT = 0.55, HUSH = 0.4;
interface Plan {
  pace: number; // 0 fixed to the glass, 1 fixed to the road
  base: number; // below the horizon
  tall: number;
  fine: number; // the most device pixels per unit worth keeping
  draw: (g: Brush) => void;
  live?: (c: Brush, t: number, near: (x: number, reach: number) => boolean) => void;
}
interface Scene {
  sky: string[];
  bands: string;
  disc: { x: number; up: number; r: number; ink: string; ray: string };
  cloud: [lit: string, dim: string, strength: number];
  river: { inks: string[]; glint: string; deep: number };
  strips: Plan[];
}
interface Strip { plan: Plan; sheet: HTMLCanvasElement; foot: string }
const DEEP = 96; // printed below each base line

function put(g: Brush, x: number, y: number, reach: number, draw: () => void) {
  for (const u of [-WIDE, 0, WIDE]) if (x + u > -reach && x + u < WIDE + reach) at(g, x + u, y, 0, 1, 1, draw);
}
const roll = (seed: number, base: number, high: number) => (x: number) => {
  const a = (x / WIDE) * TAU;
  return base - high * (0.55 * sin(a + seed) + 0.3 * sin(a * 3 + seed * 2.3) + 0.15 * sin(a * 7 + seed * 4.1));
};
let footing = '';
function hill(g: Brush, ink: string, top: (x: number) => number) {
  footing = ink;
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(-8, DEEP + 8);
  for (let x = -8; x <= WIDE + 8; x += 8) g.lineTo(x, top(x));
  g.lineTo(WIDE + 8, DEEP + 8);
  g.fill();
}
// A ribbon of ink laid along a hill, thick and thin, the way a wet brush runs downhill.
function swoosh(g: Brush, ink: string, top: (x: number) => number, drop: number, wide: number, turns: number, seed: number) {
  g.fillStyle = ink;
  const w = (x: number) => wide * max(0, sin((x / WIDE) * TAU * turns + seed));
  let on = false;
  const edge: number[] = [];
  const close = () => {
    for (let i = edge.length - 2; i >= 0; i -= 2) g.lineTo(edge[i], edge[i + 1]);
    g.fill();
    edge.length = 0;
    on = false;
  };
  for (let x = -8; x <= WIDE + 8; x += 6) {
    const k = w(x), y = top(x) + drop;
    if (k > 0.05) {
      if (!on) g.beginPath(), (on = true);
      g.lineTo(x, y - k * 0.5);
      edge.push(x, y + k * 0.5);
    } else if (on) close();
  }
  if (on) close();
}
function fleck(g: Brush, ink: string, n: number, top: number, seed = 0) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = ink;
  for (let i = 0; i < n; i++) {
    const s = 0.5 + grain(i + seed) * 1.1;
    g.fillRect(grain(i * 3 + seed) * WIDE, top + (DEEP - top) * grain(i * 5 + seed + 1), s * (1 + grain(i) * 2), s);
  }
  g.restore();
}
function haze(g: Brush, ink: string, top: number, bottom: number, strength = 'd8') {
  footing = mixInk(footing, ink, parseInt(strength, 16) / 255);
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = wash(g, top, bottom, ink + '00', ink + strength);
  g.fillRect(-8, top, WIDE + 16, DEEP - top);
  g.restore();
}
// Leaves, drawn as a scalloped mass with the sun on one shoulder.
function leafage(g: Brush, x: number, y: number, rx: number, ry: number, ink: string, lit: string, dark: string, seed: number) {
  put(g, x, y, rx * 1.6, () => {
    const n = 9, blobs: number[][] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, k = 0.62 + 0.16 * grain(seed + i);
      blobs.push([cos(a) * rx * k, sin(a) * ry * k, ry * (0.42 + 0.16 * grain(seed + i + 20))]);
    }
    for (const [u, v, s] of blobs) oval(g, dark, u + rx * 0.05, v + ry * 0.12, s * 1.15, s);
    oval(g, ink, 0, 0, rx * 0.84, ry * 0.74);
    for (const [u, v, s] of blobs) oval(g, ink, u - rx * 0.03, v - ry * 0.05, s * 1.08, s * 0.92);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + seed, k = 0.84 * sqrt((i + 0.6) / 13), u = cos(a) * k * rx, v = sin(a) * k * ry * 0.8, s = ry * (0.2 + 0.1 * grain(seed + i));
      if (-(u / rx) * 0.6 - v / ry > 0.16) oval(g, lit, u, v, s * 1.5, s), oval(g, ink, u + s * 0.4, v + s * 0.6, s * 1.4, s * 0.8);
      else if (grain(seed + i * 3) > 0.45) arc(g, dark, max(0.8, ry * 0.05), u, v, s, 0.35, PI - 0.5);
    }
  });
}
// An umbrella pine, leaning out over the water.
function parasol(g: Brush, x: number, y: number, h: number, lean: number, inks: [string, string, string, string], seed: number) {
  const [bark, ink, lit, dark] = inks, tx = lean * h * 0.42;
  put(g, x, y, h, () => {
    for (const [w, i, off] of [[h * 0.075, bark, 0], [h * 0.02, lit, -h * 0.018]] as const) {
      g.beginPath();
      g.moveTo(off, 4);
      g.bezierCurveTo(lean * h * 0.02 + off, -h * 0.4, tx * 0.4 + off, -h * 0.5, tx + off, -h * 0.86);
      g.lineWidth = w;
      g.strokeStyle = i;
      g.stroke();
    }
    line(g, bark, h * 0.035, tx * 0.6, -h * 0.62, tx - h * 0.24, -h * 0.82);
    line(g, bark, h * 0.035, tx * 0.6, -h * 0.62, tx + h * 0.26, -h * 0.8);
  });
  for (const [dx, dy, r] of [[-0.27, 0.8, 0.22], [0.28, 0.79, 0.23], [0.02, 0.93, 0.33]]) leafage(g, x + tx + dx * h, y - dy * h, r * h, r * h * 0.44, ink, lit, dark, seed + dx * 9);
}
// Waterfall: a bright sheet with darker threads, and mist where it lands.
function falls(g: Brush, x: number, y: number, w: number, h: number, inks: [string, string], mist = '#ffffff') {
  put(g, x, y, w * 3, () => {
    g.fillStyle = wash(g, -h, 0, inks[0], inks[1]);
    g.beginPath();
    g.moveTo(-w * 0.5, -h);
    g.quadraticCurveTo(-w * 0.46, -h * 0.5, -w * 0.62, 0);
    g.lineTo(w * 0.62, 0);
    g.quadraticCurveTo(w * 0.46, -h * 0.5, w * 0.5, -h);
    g.fill();
    for (let i = 0; i < 4; i++) line(g, inks[0], w * 0.06, w * (-0.32 + i * 0.2), -h * 0.98, w * (-0.36 + i * 0.23), -h * (0.1 + 0.3 * grain(i + x)));
    for (let i = 0; i < 9; i++) oval(g, mist + (i % 2 ? '66' : '99'), w * (-0.9 + i * 0.22), -3 + 3 * sin(i * 2), w * (0.16 + 0.12 * grain(i + 3)), w * (0.13 + 0.09 * grain(i + 5)));
  });
}
// The same falls, running.
function pour(c: Brush, x: number, y: number, w: number, h: number, t: number, ink = '#ffffff') {
  c.lineWidth = w * 0.085;
  c.strokeStyle = ink;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const u = wrap(t * (0.62 + 0.3 * grain(i + 3)) + grain(i + x), 1), q = w * (-0.38 + 0.155 * i), long = h * 0.17;
    const a = -h + u * (h - long);
    c.moveTo(x + q, y + a);
    c.lineTo(x + q * (1 + 0.16 * u), y + a + long * sin(clamp(u * 1.2) * PI));
  }
  c.stroke();
}
function stack(g: Brush, x: number, y: number, w: number, h: number, seed: number, rock: [string, string, string], green: [string, string, string]) {
  put(g, x, y, w * 1.4, () => {
    const q = (k: number) => grain(seed + k) * 0.16 - 0.08;
    const body = new Path2D(`M${-w * 0.5} 6C${-w * (0.4 + q(1))} ${-h * 0.3} ${-w * (0.66 + q(2))} ${-h * 0.62} ${-w * 0.42} ${-h * 0.95}Q0 ${-h * 1.1} ${w * 0.4} ${-h * 0.93}C${w * (0.62 + q(3))} ${-h * 0.6} ${w * (0.36 + q(4))} ${-h * 0.32} ${w * 0.54} 6Z`);
    g.fillStyle = rock[0];
    g.fill(body);
    g.save();
    g.clip(body);
    cut(g, rock[1], `M${-w} 6V${-h * 1.2}H${-w * 0.1}C${-w * 0.3} ${-h * 0.7} ${-w * 0.02} ${-h * 0.45} ${-w * 0.2} 6Z`);
    for (let i = 0; i < 4; i++) {
      const u = w * (-0.36 + i * 0.24 + q(i)), v = -h * (0.86 - 0.12 * grain(seed + i + 9));
      line(g, i < 2 ? rock[0] : rock[2], w * 0.03, u, v, u + w * 0.05, v * 0.72, u - w * 0.02, v * 0.4);
    }
    cut(g, rock[2], `M${w * 0.7} 6V${-h}Q${w * 0.2} ${-h * 0.6} ${w * 0.3} 6Z`);
    g.restore();
  });
  for (const [u, v, k] of [[-0.24, 0.96, 0.3], [0.2, 0.95, 0.32], [0, 1.04, 0.36]]) leafage(g, x + u * w, y - v * h, k * w, k * w * 0.46, green[0], green[1], green[2], seed + u * 7);
}
// A house on legs, with a roof like a breaking wave.
function hut(g: Brush, x: number, y: number, s: number, wall: string, roof: string, lit: string, dark: string, lamp: string) {
  put(g, x, y, 60 * s, () => {
    g.scale(s, s);
    for (const u of [-20, -8, 8, 20]) line(g, dark, 2.6, u, 20, u * 0.92, -10);
    line(g, dark, 1.6, -20, 12, -8, -6);
    line(g, dark, 1.6, 20, 12, 8, -6);
    cut(g, dark, 'M-29-11H29V-7H-29Z');
    cut(g, wall, 'M-20-11V-29H20V-11Z');
    cut(g, dark + '55', 'M7-11V-29H20V-11Z');
    cut(g, lamp, 'M-14-25H-6V-17H-14ZM11-25H17V-18H11Z');
    cut(g, dark, 'M-3-11V-22Q1-26 5-22V-11Z');
    cut(g, roof, 'M-31-25Q-16-29-7-45-5-52 3-52 13-51 12-43 9-47 5-45 6-34 31-25Z');
    cut(g, lit, 'M-31-25Q-16-29-7-45-5-52 3-52-3-46-3-37-6-29-31-25Z');
  });
}
function reedbed(g: Brush, top: (x: number) => number, ink: string, step: number, tall: number, seed: number) {
  for (let i = 0; i < WIDE / step; i++) {
    const x = i * step + grain(seed + i) * step, h = tall * (0.4 + 0.6 * grain(seed + i + 90)), lean = (grain(seed + i + 40) - 0.3) * h * 0.5;
    put(g, x, top(x) + 3, tall, () => {
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(-1.9, 2);
      g.quadraticCurveTo(-0.8, -h * 0.6, lean, -h);
      g.quadraticCurveTo(1.6, -h * 0.5, 1.9, 2);
      g.fill();
    });
  }
}
function rush(g: Brush, x: number, y: number, h: number, lean: number, stem: string, head: string, lit: string) {
  put(g, x, y, h, () => {
    g.beginPath();
    g.moveTo(0, 4);
    g.quadraticCurveTo(lean * 0.2, -h * 0.6, lean, -h);
    g.lineWidth = h * 0.024 + 0.8;
    g.strokeStyle = stem;
    g.stroke();
    at(g, lean, -h, lean / h, h / 100, h / 100, () => {
      line(g, stem, 1.6, 0, 0, 0, -12);
      cut(g, head, 'M-5 24Q-6 2 0 0 6 2 5 24 0 29-5 24Z');
      cut(g, lit, 'M-3.600 22Q-4 4-0.600 3L-1 24Z');
    });
  });
}
function fiddle(g: Brush, x: number, y: number, h: number, r: number, dir: number, ink: string, lit: string) {
  put(g, x, y, h + r * 2, () => {
    curl(g, ink, h, r, r * 0.62, dir);
    at(g, -0.6 * dir, -0.8, 0, 1, 1, () => curl(g, lit, h, r, r * 0.17, dir));
  });
}
function lily(g: Brush, x: number, y: number, s: number, ink: string, lit: string, flower = '') {
  put(g, x, y, 30 * s, () => {
    g.scale(s, s);
    cut(g, ink, 'M-20 0Q-18-6 0-6 19-6 20 0 18 6 2 6L6 1-6 5.500Q-18 5-20 0Z');
    cut(g, lit, 'M-17-1Q-14-4.500 0-4.500 10-4.500 14-2.500 0-3-17-1Z');
    if (flower) {
      for (const [r, k] of [[-1.1, 0.8], [1.1, 0.8], [-0.55, 1], [0.55, 1], [0, 1.05]]) at(g, 1, -3, r, k * 0.7, k * 0.7, () => cut(g, flower, 'M0 2C-6-3-5-12 0-16 5-12 6-3 0 2Z'));
      oval(g, '#fff3c0', 1, -4, 2.6, 2);
    }
  });
}

// Moving parts, printed once and turned. `r` is the outer reach.
function millWheel(c: Brush, x: number, y: number, r: number, a: number, inks: [string, string, string], key: string) {
  at(c, x, y, a, r / 60, r / 60, () => print(c, `wheel${key}`, -64, -64, 128, 128, (g) => {
    const [ink, dark, lit] = inks, n = 12;
    for (let i = 0; i < n; i++) at(g, 0, 0, (i / n) * TAU, 1, 1, () => {
      line(g, dark, 4.4, 0, 0, 0, -44);
      cut(g, dark, 'M-9-60H7L4-40H-6Z');
      cut(g, lit, 'M-7-58H0L-1-42H-5Z');
    });
    arc(g, dark, 11, 0, 0, 46, 0, TAU);
    arc(g, ink, 7.4, 0, 0, 46, 0, TAU);
    arc(g, lit, 1.8, 0, 0, 48.5, 0, TAU);
    arc(g, dark, 4, 0, 0, 25, 0, TAU);
    oval(g, dark, 0, 0, 10);
    oval(g, lit, 0, 0, 5.500);
  }, (r / 60) * 1.5));
}
function sailboat(c: Brush, x: number, y: number, s: number, t: number, sail: string, hull: string) {
  at(c, x, y + 1.4 * sin(t * 1.1 + x), 0.05 * sin(t * 0.9 + x), s, s, () => {
    cut(c, sail, 'M-1-34Q-16-20-15-6H-1ZM2-30Q14-18 13-6H2Z');
    cut(c, hull, 'M-18-3H17Q13 5 5 5H-9Q-16 4-18-3Z');
  });
}
function balloon(c: Brush, x: number, y: number, s: number, inks: [string, string, string]) {
  at(c, x, y, 0, s, s, () => print(c, `balloon${inks[0]}`, -26, -34, 52, 78, (g) => {
    const [a, b, d] = inks;
    cut(g, a, 'M0-32C-20-32-25-14-22-4-18 10-8 18-5 24H5C8 18 18 10 22-4 25-14 20-32 0-32Z');
    cut(g, b, 'M0-32C-10-32-15-14-12-2-8 12-4 20-3 24H-5C-8 18-18 10-22-4-25-14-20-32 0-32ZM0-32C6-30 8-14 6-2 4 12 2 20 1 24H3C6 16 13 10 14-2 16-16 10-30 0-32Z');
    line(g, d, 1, -5, 24, -3.4, 32);
    line(g, d, 1, 5, 24, 3.4, 32);
    cut(g, d, 'M-4.500 32H4.500L3.500 40H-3.500Z');
  }));
}
// Too much wind for balloons: somebody has got the kites out, and is only just holding on.
function kite(c: Brush, x: number, y: number, s: number, t: number, which: number) {
  const sway = sin(t * 1.3 + x), u = x + 16 * sway, v = y + 10 * sin(t * 1.9 + x), [a, b] = [['#ff6a52', '#fff0cf'], ['#ffd04a', '#ff7f4a'], ['#43c0c8', '#fff0cf']][which];
  c.lineWidth = 1;
  c.strokeStyle = '#fff3d6a0';
  c.beginPath();
  c.moveTo(u, v);
  c.quadraticCurveTo(x - 20, y * 0.4, x - 74, 8);
  c.stroke();
  at(c, u, v, 0.55 + 0.16 * sway, s * 1.15, s * 1.15, () => {
    c.lineWidth = 2.4;
    c.strokeStyle = b;
    c.beginPath();
    for (let i = 0; i <= 14; i++) c.lineTo((4 + i * 0.5) * sin(t * 7 - i * 0.8) * (i / 14), 22 + i * 4.4);
    c.stroke();
    cut(c, a, 'M0-26L17-4 0 24-17-4Z');
    cut(c, b, 'M0-26L17-4H0ZM0 24L-17-4H0Z');
  });
}
function steam(c: Brush, x: number, y: number, s: number, t: number, ink: string) {
  for (let i = 0; i < 5; i++) {
    const u = wrap(t * 0.16 + i / 5, 1);
    faint(c, sin(u * PI) * 0.75, () => oval(c, ink, x + u * u * 46 * s, y - u * 62 * s, (4 + 13 * u) * s, (3.6 + 10 * u) * s));
  }
}

const scenes: Record<RushTheme, () => Scene> = {
  // Noon on the great lagoon: green stacks standing in bright water, and a light at the point.
  lagoon: () => ({
    sky: ['#0a86c8', '#1fb2d8', '#6fdcdc', '#d2f6d0', '#fff4bb'],
    bands: '#fffbe0',
    disc: { x: 0.73, up: 150, r: 25, ink: '#fffdf0', ray: '#fff6c4' },
    cloud: ['#ffffff', '#bfeeea', 1],
    river: { inks: ['#a9f2dc', '#37ccd6', '#0f9cc0', '#0b7fae'], glint: '#ffffff', deep: 78 },
    strips: [
      {
        pace: 0.05, base: 4, tall: 210, fine: 2.2,
        draw(g) {
          const far: [string, string, string] = ['#7fd8d6', '#a8ebdc', '#66c6cc'], leaf: [string, string, string] = ['#6fd0b4', '#a5e6b8', '#57bba8'];
          for (const [x, w, h, s] of [[60, 74, 92, 3], [210, 50, 64, 9], [505, 92, 118, 17], [598, 44, 70, 21], [800, 66, 88, 29], [975, 40, 56, 33]]) stack(g, x, 2, w, h, s, far, leaf);
          const near: [string, string, string] = ['#4dbfc8', '#8be3d4', '#36a8bb'], moss: [string, string, string] = ['#3fbf9a', '#86dc9c', '#2ea690'];
          for (const [x, w, h, s] of [[132, 84, 148, 41], [330, 58, 96, 47], [700, 104, 172, 53], [896, 62, 108, 61]]) stack(g, x, 3, w, h, s, near, moss);
          // One of them the sea has gone right through.
          put(g, 414, 3, 90, () => {
            cut(g, '#4dbfc8', 'M-62 4C-60-40-66-86-34-104 2-122 44-108 56-78 66-50 54-22 60 4H34C36-20 40-44 28-60 10-78-20-74-30-52-38-34-34-14-36 4Z');
            cut(g, '#8be3d4', 'M-62 4C-60-40-66-86-34-104-14-114 6-114 22-110-20-100-46-84-48-50-50-30-46-12-48 4Z');
          });
          leafage(g, 396, -106, 36, 15, moss[0], moss[1], moss[2], 71);
          leafage(g, 438, -99, 27, 12, moss[0], moss[1], moss[2], 75);
          haze(g, '#e9fbd6', -120, 10, '9c');
          footing = '#a9f2dc';
          fleck(g, '#ffffff40', 500, -200, 5);
        },
        live(c, t, near) {
          for (const [x, s] of [[262, 0.62], [566, 0.42], [768, 0.5], [940, 0.7]]) if (near(x, 30)) sailboat(c, x + 14 * sin(t * 0.06 + x), 7 + s * 6, s, t, farInk('#fff8e6'), farInk('#ff7a62'));
        },
      },
      {
        pace: 0.15, base: 44, tall: 180, fine: 2.6,
        draw(g) {
          const back = (x: number) => -18 - 34 * max(0, sin((x / WIDE) * TAU * 2 + 0.6)) - 12 * sin((x / WIDE) * TAU * 3 + 2);
          // Headlands, with the beach drawn in one stroke along the foot.
          hill(g, '#ffe7a8', (x) => back(x) * 0.62 + 6);
          hill(g, '#37c08a', (x) => back(x) + (back(x) > -14 ? 40 : 0));
          swoosh(g, '#7ddf8c', back, 9, 11, 4, 1);
          swoosh(g, '#25a582', back, 24, 9, 5, 3);
          for (let i = 0; i < 26; i++) {
            const x = grain(i + 12) * WIDE;
            if (back(x) < -26) leafage(g, x, back(x) + 2, 12 + grain(i) * 13, 8 + grain(i + 4) * 7, '#2fb386', '#7fe08e', '#1f967f', i * 5);
          }
          // The light at the point.
          put(g, 172, back(172) + 2, 40, () => {
            cut(g, '#e9d3a4', 'M-20 4L-16-8H16L20 4Z');
            cut(g, '#fff8e4', 'M-10-6L-6.500-72H6.500L10-6Z');
            cut(g, '#ff6f5a', 'M-9.200-20L-8.400-36H8.400L9.200-20ZM-7.700-50L-7-64H7L7.700-50Z');
            cut(g, '#d9c79f', 'M3-72H6.500L10-6H4.500Z');
            cut(g, '#21627a', 'M-9-72H9V-75H-9ZM-5.500-75V-87H5.500V-75Z');
            cut(g, '#fff3ac', 'M-4-76V-86H4V-76Z');
            cut(g, '#ff6f5a', 'M-8-87Q0-101 8-87Z');
          });
          hut(g, 250, 6, 0.72, '#fff2d6', '#ff7d5e', '#ffb087', '#2a7f8c', '#ffd35e');
          hut(g, 296, 12, 0.86, '#ffe9c2', '#f2654c', '#ff9c74', '#2a7f8c', '#ffd35e');
          hut(g, 750, 8, 0.8, '#fff2d6', '#ff7d5e', '#ffb087', '#2a7f8c', '#ffd35e');
          for (const [x0, x1] of [[262, 340], [762, 830]]) for (let x = x0; x < x1; x += 12) put(g, x, 6, 20, () => (cut(g, '#c98f55', 'M-1-2H13V2H-1Z'), line(g, '#2a7f8c', 2, 4, 1, 4, 16)));
          parasol(g, 90, back(90) + 4, 78, 0.8, ['#5a7f7a', '#2aa884', '#77dc8c', '#1b8f7c'], 7);
          parasol(g, 560, back(560) + 6, 88, -0.7, ['#5a7f7a', '#2aa884', '#77dc8c', '#1b8f7c'], 13);
          parasol(g, 640, back(640) + 6, 66, 0.6, ['#5a7f7a', '#2aa884', '#77dc8c', '#1b8f7c'], 19);
          haze(g, '#d8f7d2', -90, 30, '66');
          footing = '#0f9cc0';
          fleck(g, '#ffffff38', 500, -180, 9);
        },
      },
      {
        pace: 0.33, base: 66, tall: 230, fine: 3,
        draw(g) {
          const back = roll(1.9, -16, 26), front = roll(4.6, 12, 18);
          const pine: [string, string, string, string] = ['#8a5a44', '#12996f', '#5fd676', '#0c7a66'];
          parasol(g, 120, back(120) + 6, 176, 0.75, pine, 5);
          parasol(g, 232, back(232) + 6, 128, -0.8, pine, 23);
          parasol(g, 610, back(610) + 6, 196, -0.6, pine, 31);
          parasol(g, 930, back(930) + 6, 150, 0.9, pine, 43);
          for (const [x, r, s] of [[330, 46, 3], [400, 36, 7], [470, 30, 11], [720, 48, 17], [790, 38, 21], [30, 34, 27]]) leafage(g, x, back(x) - r * 0.35, r, r * 0.8, '#ff8f7c', '#ffc4ac', '#e36a68', s);
          hill(g, '#1fb87c', back);
          swoosh(g, '#8be86a', back, 10, 15, 3, 0.4);
          swoosh(g, '#12a077', back, 30, 15, 4, 2.2);
          hill(g, '#12a077', front);
          swoosh(g, '#4fd07a', front, 9, 12, 5, 1);
          swoosh(g, '#0c8a72', front, 34, 18, 3, 4);
          for (const [x, h, r, d] of [[70, 34, 15, 1], [270, 26, 12, -1], [520, 40, 17, 1], [545, 22, 10, -1], [855, 36, 15, -1], [1000, 24, 11, 1]]) fiddle(g, x, front(x) + 6, h, r, d, '#0c8a72', '#4fd07a');
          reedbed(g, front, '#0f9674', 9, 17, 40);
          fleck(g, '#eaffc02c', 700, -220, 21);
        },
      },
      {
        pace: 0.6, base: 96, tall: 130, fine: 3,
        draw(g) {
          const top = roll(2.7, 0, 13);
          for (let i = 0; i < 15; i++) leafage(g, i * 70 + grain(i) * 40, top(i * 70) - 4, 34 + grain(i + 4) * 18, 22 + grain(i + 9) * 12, '#0b7a68', '#1ea878', '#075f5e', i * 3);
          for (const [x, h, r, d] of [[46, 58, 20, 1], [330, 50, 18, -1], [366, 34, 13, 1], [640, 62, 21, 1], [905, 48, 17, -1]]) fiddle(g, x, top(x) + 8, h, r, d, '#0a6e62', '#27b47e');
          for (let i = 0; i < 16; i++) {
            const x = 20 + i * 64 + grain(i + 2) * 30;
            put(g, x, top(x) - 20 - 18 * grain(i + 6), 20, () => bloom(g, 0, 0, 8 + 4 * grain(i), i % 3 ? '#ff7d6a' : '#ffd05c', '#fff6cf', 5, i));
          }
          hill(g, '#086a62', top);
          reedbed(g, top, '#0b7a68', 6, 26, 80);
          fleck(g, '#b9ffd02a', 500, -130, 31);
        },
      },
    ],
  }),
  // First light in the reed beds. Everything taller than you are, and all of it leaning your way.
  reeds: () => ({
    sky: ['#25a59a', '#6fd0a0', '#cdee9a', '#fff7b5', '#ffe6a0'],
    bands: '#fffbd0',
    disc: { x: 0.36, up: 62, r: 44, ink: '#fffce0', ray: '#fff6a8' },
    cloud: ['#fffde4', '#d3efad', 0.85],
    river: { inks: ['#fff3b0', '#c3ec9c', '#63cda0', '#2a9f90'], glint: '#fffff0', deep: 74 },
    strips: [
      {
        pace: 0.05, base: 4, tall: 190, fine: 2.2,
        draw(g) {
          hill(g, '#bfe6a0', roll(0.8, -34, 30));
          for (let i = 0; i < 12; i++) leafage(g, i * 88 + 30 * grain(i), roll(0.8, -34, 30)(i * 88) - 2, 20 + 18 * grain(i + 3), 13 + 10 * grain(i + 5), '#a9dc98', '#cdeea6', '#90cb90', i * 7);
          hill(g, '#97d596', roll(3.1, -16, 20));
          // Wind pumps, keeping the lanes open.
          for (const [x, s] of [[150, 1], [470, 0.76], [815, 0.9]]) put(g, x, -18, 50, () => {
            g.scale(s, s);
            cut(g, '#6fbf96', 'M-12 14L-6-52H6L12 14Z');
            cut(g, '#fff6d0', 'M-12 14L-6-52H-1L-4 14Z');
            cut(g, '#ff8f6a', 'M-9-50Q0-66 9-50Z');
          });
          haze(g, '#fff6b8', -90, 6, 'a8');
          footing = '#fff3b0';
          fleck(g, '#ffffff48', 500, -190, 5);
        },
        live(c, t, near) {
          for (const [x, s] of [[150, 1], [470, 0.76], [815, 0.9]]) if (near(x, 50)) at(c, x, -18 - 54 * s, t * 0.7 + x, s, s, () => print(c, `vane${late}`, -46, -46, 92, 92, (g) => {
            for (let i = 0; i < 4; i++) at(g, 0, 0, (i * PI) / 2, 1, 1, () => (line(g, '#5aa98c', 2, 0, 0, 0, -43), cut(g, '#fffbe4', 'M1-8H11L13-42H1Z'), line(g, '#9fd3a8', 1, 1, -20, 12, -20), line(g, '#9fd3a8', 1, 1, -31, 12, -31)));
            oval(g, '#ff8f6a', 0, 0, 4);
            if (late) dip(g.canvas, hours.reeds.far);
          }));
        },
      },
      {
        pace: 0.15, base: 42, tall: 190, fine: 2.6,
        draw(g) {
          const top = (x: number) => 2 - 24 * max(0, sin((x / WIDE) * TAU * 2 + 1.2)) - 7 * sin((x / WIDE) * TAU * 5);
          // Willows, combed by the wind.
          for (const [x, h, s] of [[120, 118, 3], [196, 88, 9], [600, 128, 15], [700, 94, 19]]) {
            put(g, x, top(x) + 4, 90, () => {
              g.beginPath();
              g.moveTo(0, 4);
              g.quadraticCurveTo(-6, -h * 0.4, 6, -h * 0.72);
              g.lineWidth = h * 0.09;
              g.strokeStyle = '#6f9a5c';
              g.stroke();
            });
            leafage(g, x + 4, top(x) - h * 0.76, h * 0.42, h * 0.27, '#6cc46a', '#b9e86c', '#4eab66', s);
            for (let i = 0; i < 15; i++) put(g, x + 4 + (i - 7) * h * 0.057, top(x) - h * (0.72 - 0.006 * abs(i - 7) ** 2 * 0.5), 60, () => {
              const long = h * (0.34 + 0.26 * grain(s + i));
              g.beginPath();
              g.moveTo(-h * 0.03, 0);
              g.quadraticCurveTo(-h * 0.01 + 3, long * 0.6, h * 0.05, long);
              g.quadraticCurveTo(h * 0.045, long * 0.5, h * 0.03, 0);
              g.fillStyle = i % 3 ? '#6cc46a' : '#a3de66';
              g.fill();
            });
          }
          hut(g, 392, 4, 0.98, '#ffeec4', '#e0913c', '#ffc868', '#47805e', '#fff0a0');
          hut(g, 452, 9, 0.72, '#ffeec4', '#cf7a35', '#f2b256', '#47805e', '#fff0a0');
          hut(g, 900, 6, 0.84, '#ffeec4', '#e0913c', '#ffc868', '#47805e', '#fff0a0');
          for (let x = 404; x < 470; x += 12) put(g, x, 2, 20, () => (cut(g, '#c98f4a', 'M-1-2H13V2H-1Z'), line(g, '#47805e', 2, 4, 1, 4, 14)));
          hill(g, '#5fc07a', (x) => top(x) + (top(x) > -6 ? 26 : 0));
          swoosh(g, '#a8e36c', top, 8, 8, 4, 1.4);
          for (let i = 0; i < 64; i++) {
            const x = grain(i + 70) * WIDE;
            rush(g, x, top(x) + 12, 34 + 32 * grain(i + 9), 4 + 6 * grain(i), '#4fae70', '#b98042', '#e0b060');
          }
          reedbed(g, (x) => top(x) + 12, '#56b674', 7, 38, 120);
          haze(g, '#f3f7b0', -80, 40, '60');
          footing = '#63cda0';
          fleck(g, '#ffffff38', 500, -180, 9);
        },
      },
      {
        pace: 0.34, base: 70, tall: 250, fine: 3,
        draw(g) {
          const top = roll(2.2, 2, 15);
          // Ferns like cathedral windows.
          for (const [x, h, r, d] of [[86, 150, 40, 1], [132, 96, 28, -1], [400, 172, 44, -1], [438, 104, 30, 1], [690, 140, 38, 1], [880, 160, 42, -1], [916, 92, 26, 1]]) fiddle(g, x, top(x) + 8, h, r, d, '#2c9f5e', '#93dc58');
          for (let i = 0; i < 38; i++) {
            const x = grain(i + 170) * WIDE;
            rush(g, x, top(x) + 8, 100 + 90 * grain(i + 9), 6 + 16 * grain(i), '#2f9f62', '#b5682f', '#ef9f4c');
          }
          reedbed(g, top, '#2b9a60', 8, 88, 220);
          reedbed(g, top, '#4fb95e', 13, 66, 260);
          hill(g, '#1c8a62', top);
          swoosh(g, '#5cc562', top, 8, 11, 4, 0.7);
          swoosh(g, '#137560', top, 32, 16, 3, 3);
          for (const [x, y, s, f] of [[250, 14, 1.2, '#ff9fb0'], [300, 24, 0.9, ''], [560, 16, 1.3, '#ffb7bd'], [610, 28, 0.9, ''], [800, 18, 1.1, '#ff9fb0'], [980, 22, 1, '']] as const) lily(g, x, top(x) + y, s, '#0f6e5a', '#5cc562', f);
          fleck(g, '#f8ffb02c', 700, -240, 21);
        },
      },
      {
        pace: 0.6, base: 98, tall: 190, fine: 3,
        draw(g) {
          const top = roll(5.1, 0, 11);
          for (const [x, h, r, d] of [[40, 84, 24, 1], [310, 74, 22, -1], [560, 92, 26, 1], [600, 54, 17, -1], [850, 78, 23, 1]]) fiddle(g, x, top(x) + 8, h, r, d, '#0e6a55', '#2fa35c');
          for (let i = 0; i < 17; i++) {
            const x = 14 + i * 60 + 30 * grain(i);
            rush(g, x, top(x) + 8, 74 + 60 * grain(i + 30), 6 + 14 * grain(i + 2), '#0f6f58', '#8a4a2c', '#c9763a');
          }
          reedbed(g, top, '#0d6552', 5, 74, 320);
          reedbed(g, top, '#17805a', 11, 54, 360);
          for (const x of [130, 440, 720, 960]) lily(g, x, top(x) - 8, 1.9, '#0d6552', '#2fa35c', '#ff93a6');
          hill(g, '#0b5a4e', top);
          fleck(g, '#d6ff9a24', 500, -180, 31);
        },
      },
    ],
  }),
  // High noon in the falls country. Rose cliffs, blue shade, and somebody up there with a balloon.
  cliffs: () => ({
    sky: ['#1a74d2', '#3f9fe8', '#94d5f2', '#e2f3e6', '#ffe9c4'],
    bands: '#fffbe8',
    disc: { x: 0.28, up: 172, r: 22, ink: '#fffef2', ray: '#fff4cf' },
    cloud: ['#ffffff', '#ffd9c0', 1],
    river: { inks: ['#ffe2bd', '#ffb893', '#4fd0d2', '#1aa3bd'], glint: '#ffffff', deep: 76 },
    strips: [
      {
        pace: 0.05, base: 4, tall: 230, fine: 2.2,
        draw(g) {
          const mesa = (x: number, w: number, h: number, seed: number, inks: [string, string, string]) => put(g, x, 4, w * 1.6, () => {
            const [rock, lit, cap] = inks, e: number[] = [], f: number[] = [];
            for (let i = 0; i <= 6; i++) {
              const u = i / 6, k = 0.36 + 0.2 * u + (i % 2 ? 0.05 : 0) + 0.04 * grain(seed + i);
              e.push(-w * k, -h * (1 - u));
              f.unshift(w * (k + 0.03 * grain(seed + i + 8)), -h * (1 - u));
            }
            const back: number[] = [];
            for (let i = 0; i < f.length; i += 2) back.push(f[i], f[i + 1]);
            poly(g, rock, ...e, ...back);
            poly(g, lit, ...e, -w * 0.02, 0, w * 0.06, -h * 0.4, -w * 0.06, -h * 0.62, w * 0.04, -h);
            for (const v of [0.24, 0.46, 0.74]) poly(g, cap, -w * 0.44, -h * (1 - v), w * 0.02, -h * (1 - v) + 3, w * 0.4, -h * (1 - v) - 2, w * 0.38, -h * (1 - v) + 3, 0, -h * (1 - v) + 8, -w * 0.44, -h * (1 - v) + 5);
            poly(g, cap, -w * 0.37, -h, w * 0.38, -h, w * 0.4, -h + 7, -w * 0.4, -h + 7);
          });
          const haz: [string, string, string] = ['#efb3a4', '#ffd0b4', '#ffe6c8'], mid: [string, string, string] = ['#dd8f8c', '#ffb898', '#ffe0bd'];
          for (const [x, w, h, s] of [[80, 120, 96, 3], [292, 88, 128, 9], [560, 150, 108, 13], [790, 96, 140, 19], [960, 110, 92, 23]]) mesa(x, w, h, s, haz);
          for (const [x, w, h, s] of [[182, 74, 172, 31], [420, 60, 118, 37], [668, 92, 196, 41], [884, 66, 150, 47]]) mesa(x, w, h, s, mid);
          haze(g, '#fff0cc', -130, 8, 'b4');
          footing = '#ffe2bd';
          fleck(g, '#ffffff48', 500, -220, 5);
        },
        live(c, t, near) {
          for (const [x, y, s, i] of [[250, 176, 0.8, 0], [520, 150, 0.6, 1], [745, 214, 0.5, 2], [1000, 186, 0.7, 1]] as const) if (near(x, 40)) late ? kite(c, x, -y, s, t, i) : balloon(c, x + 12 * sin(t * 0.11 + x), -y + 6 * sin(t * 0.4 + x), s, ([['#ff6a52', '#fff0cf', '#7c3540'], ['#ffc23a', '#ff7f4a', '#7c3540'], ['#2fb5c4', '#fff0cf', '#7c3540']] as [string, string, string][])[i]);
        },
      },
      {
        pace: 0.15, base: 44, tall: 240, fine: 2.6,
        draw(g) {
          const wall = (x: number, w: number, h: number, seed: number) => put(g, x, 0, w * 1.4, () => {
            const L: number[] = [], R: number[] = [];
            for (let i = 0; i <= 7; i++) {
              const u = i / 7;
              L.push(-w * (0.42 + 0.12 * u + 0.05 * (grain(seed + i) - 0.5)) - (i % 2 ? 4 : 0), -h * (1 - u) + (i === 7 ? 30 : 0));
              R.push(w * (0.4 + 0.14 * u + 0.05 * (grain(seed + i + 11) - 0.5)) + (i % 2 ? 5 : 0), -h * (1 - u) + (i === 7 ? 30 : 0));
            }
            const back: number[] = [];
            for (let i = R.length - 2; i >= 0; i -= 2) back.push(R[i], R[i + 1]);
            poly(g, '#d2646c', ...L, ...back);
            poly(g, '#ff9a78', ...L, w * 0.06, 30, -w * 0.02, -h * 0.3, w * 0.1, -h * 0.55, -w * 0.02, -h * 0.8, w * 0.06, -h);
            for (let i = 0; i < 9; i++) {
              const v = h * (0.1 + 0.095 * i), k = grain(seed + i * 3);
              line(g, '#e57a68', 2.4, -w * 0.4 + k * 12, -h + v, -w * 0.18 + k * 20, -h + v + 2);
              line(g, '#b54d64', 2.4, w * 0.14 + k * 10, -h + v + 6, w * 0.34, -h + v + 5);
            }
            g.fillStyle = '#ffe3b8';
            g.beginPath();
            g.moveTo(-w * 0.45, -h - 2);
            g.lineTo(w * 0.43, -h - 2);
            for (let i = 0; i <= 14; i++) g.lineTo(mix(w * 0.44, -w * 0.46, i / 14), -h + (i % 2 ? 6 : 13 + 9 * grain(seed + i)));
            g.fill();
            g.fillStyle = '#ffc64a';
            g.fillRect(-w * 0.45, -h - 5, w * 0.88, 6);
          });
          wall(96, 150, 168, 3);
          wall(350, 96, 122, 11);
          wall(640, 176, 196, 17);
          wall(880, 104, 140, 27);
          falls(g, 132, 10, 26, 172, ['#ffffff', '#7fe6e2']);
          falls(g, 606, 10, 34, 198, ['#ffffff', '#7fe6e2']);
          falls(g, 896, 10, 18, 142, ['#ffffff', '#7fe6e2']);
          // A rope bridge, and houses cut into the rock.
          put(g, 0, 0, 1024, () => {
            for (const [x0, y0, x1, y1] of [[168, -156, 306, -118], [394, -118, 556, -160], [724, -170, 832, -136]]) {
              for (const [off, w] of [[0, 3], [-10, 1.4]]) {
                g.beginPath();
                g.moveTo(x0, y0 + off);
                g.quadraticCurveTo((x0 + x1) / 2, max(y0, y1) + 20 + off * 0.7, x1, y1 + off);
                g.lineWidth = w;
                g.strokeStyle = '#8c4152';
                g.stroke();
              }
              for (let i = 1; i < 12; i++) {
                const u = i / 12, v = (off: number) => (1 - u) ** 2 * (y0 + off) + 2 * u * (1 - u) * (max(y0, y1) + 20 + off * 0.7) + u * u * (y1 + off);
                line(g, '#8c4152', 1.1, mix(x0, x1, u), v(0), mix(x0, x1, u), v(-10));
              }
            }
          });
          for (const [x, y] of [[62, -112], [82, -112], [70, -84], [690, -128], [712, -128], [700, -98], [664, -100]]) put(g, x, y, 14, () => {
            cut(g, '#fff0d2', 'M-6 0V-10Q0-17 6-10V0Z');
            cut(g, '#1c7f9f', 'M-3.500 0V-8Q0-12 3.500-8V0Z');
          });
          for (let i = 0; i < 30; i++) {
            const x = grain(i + 60) * WIDE;
            leafage(g, x, 12 + 6 * grain(i), 15 + grain(i + 3) * 16, 9 + grain(i + 8) * 8, i % 3 ? '#ffb43c' : '#f58a3e', '#ffe077', '#dd7f3a', i);
          }
          haze(g, '#ffd9b0', -120, 40, '5c');
          footing = '#4fd0d2';
          fleck(g, '#ffffff38', 600, -230, 9);
        },
        live(c, t, near) {
          for (const [x, w, h] of [[132, 26, 172], [606, 34, 198], [896, 18, 142]]) if (near(x, 40)) pour(c, x, 10, w, h, t);
        },
      },
      {
        pace: 0.34, base: 72, tall: 220, fine: 3,
        draw(g) {
          const top = roll(0.9, -4, 20), low = roll(3.8, 18, 13);
          for (const [x, w, h, s] of [[70, 78, 128, 3], [372, 60, 92, 7], [700, 96, 164, 13], [790, 52, 100, 19]]) stack(g, x, top(x) + 18, w, h, s, ['#d9574f', '#ff8a5e', '#ab3c50'], ['#ffb52e', '#ffe778', '#e58a28']);
          for (const [x, h, l, s] of [[180, 112, 0.5, 5], [250, 82, -0.5, 9], [500, 126, -0.6, 15], [570, 88, 0.7, 21], [930, 118, 0.5, 27]]) parasol(g, x, top(x) + 8, h, l, ['#8c3a48', '#ffa52c', '#ffe06a', '#e27a28'], s);
          hill(g, '#f0883a', top);
          swoosh(g, '#ffd050', top, 9, 14, 4, 0.8);
          swoosh(g, '#d9643c', top, 27, 13, 3, 2.6);
          hill(g, '#d9583f', low);
          swoosh(g, '#ffa04a', low, 9, 11, 5, 0.3);
          swoosh(g, '#b8414a', low, 32, 15, 3, 1.9);
          reedbed(g, low, '#e07a38', 8, 20, 40);
          for (const [x, h, r, d] of [[130, 32, 13, 1], [440, 40, 16, -1], [470, 24, 10, 1], [850, 34, 14, 1]]) fiddle(g, x, low(x) + 6, h, r, d, '#b8414a', '#ffa04a');
          fleck(g, '#fff0b02c', 700, -210, 21);
        },
      },
      {
        pace: 0.6, base: 100, tall: 130, fine: 3,
        draw(g) {
          const top = roll(1.4, 0, 14);
          for (let i = 0; i < 9; i++) put(g, i * 116 + 50 * grain(i), top(i * 116) + 6, 70, () => {
            const w = 26 + 20 * grain(i + 3), h = 24 + 26 * grain(i + 7);
            poly(g, '#8c2b45', -w, 8, -w * 0.8, -h * 0.7, -w * 0.1, -h, w * 0.7, -h * 0.72, w, 8);
            poly(g, '#c5464a', -w * 0.8, -h * 0.7, -w * 0.1, -h, w * 0.1, -h * 0.6, -w * 0.4, -h * 0.34);
          });
          for (const [x, h, r, d] of [[60, 54, 18, 1], [420, 60, 20, -1], [452, 36, 13, 1], [770, 52, 18, 1]]) fiddle(g, x, top(x) + 8, h, r, d, '#a3344a', '#f07a3e');
          reedbed(g, top, '#c04c3e', 6, 44, 80);
          reedbed(g, top, '#e8853a', 15, 34, 120);
          for (let i = 0; i < 20; i++) {
            const x = 14 + i * 51 + 26 * grain(i);
            put(g, x, top(x) - 22 - 20 * grain(i + 5), 20, () => (line(g, '#a3344a', 1.8, 0, 0, 2, 34), bloom(g, 0, 0, 7 + 3 * grain(i + 2), i % 3 ? '#ff5a3e' : '#fff0c0', '#6a1f38', 4, i)));
          }
          hill(g, '#7a2540', top);
          fleck(g, '#ffc88024', 500, -130, 31);
        },
      },
    ],
  }),
  // The pike's own town. Every wheel in it is turning, and not one of them is grinding corn.
  millworks: () => ({
    sky: ['#e4502f', '#ff7f3c', '#ffb04e', '#ffdc85', '#fff2c0'],
    bands: '#fff3bf',
    disc: { x: 0.64, up: 92, r: 46, ink: '#fffbdc', ray: '#ffe486' },
    cloud: ['#ffe6b0', '#ffa95c', 0.9],
    river: { inks: ['#fff0b8', '#ffcf7c', '#e59a5a', '#2f8a86'], glint: '#fffdf0', deep: 72 },
    strips: [
      {
        pace: 0.05, base: 4, tall: 210, fine: 2.2,
        draw(g) {
          hill(g, '#ffc277', roll(1.2, -20, 14));
          const block = (x: number, w: number, h: number, ink: string, lit: string, roof: number) => put(g, x, 0, w * 1.4, () => {
            g.fillStyle = ink;
            g.fillRect(-w * 0.5, -h, w, h + 8);
            g.fillStyle = lit;
            g.fillRect(-w * 0.5, -h, w * 0.3, h + 8);
            if (roof === 0) cut(g, ink, `M${-w * 0.56} ${-h}Q0 ${-h - w * 0.7} ${w * 0.56} ${-h}Z`), cut(g, lit, `M${-w * 0.56} ${-h}Q${-w * 0.3} ${-h - w * 0.34} 0 ${-h - w * 0.35}Q${-w * 0.2} ${-h - w * 0.2} ${-w * 0.2} ${-h}Z`), line(g, ink, 2, 0, -h - w * 0.34, 0, -h - w * 0.62);
            else if (roof === 1) for (let i = 0; i < 3; i++) cut(g, i % 2 ? ink : ink, `M${-w * 0.5 + (i * w) / 3} ${-h + 1}V${-h - w * 0.22}L${-w * 0.5 + ((i + 1) * w) / 3} ${-h + 1}Z`);
            else cut(g, ink, `M${-w * 0.7} ${-h - 4}H${w * 0.7}V${-h + 3}H${-w * 0.7}Z`);
          });
          for (const [x, w, h, r] of [[70, 74, 70, 1], [150, 17, 148, 2], [222, 54, 96, 0], [310, 86, 58, 1], [392, 15, 172, 2], [424, 13, 130, 2], [520, 70, 88, 0], [600, 90, 62, 1], [706, 18, 158, 2], [774, 58, 104, 0], [860, 80, 66, 1], [944, 16, 138, 2], [992, 44, 78, 0]]) block(x, w, h, '#f29a55', '#ffbc6e', r);
          for (let i = 0; i < 46; i++) put(g, grain(i + 40) * WIDE, -12 - 44 * grain(i + 80), 6, () => (cut(g, '#fff3bf', 'M-2.500-4H2.500V3H-2.500Z'), lamplit(g, 0, 0, 5)));
          haze(g, '#ffe39a', -110, 6, 'b0');
          footing = '#fff0b8';
          fleck(g, '#ffffff40', 500, -200, 5);
        },
        live(c, t, near) {
          for (const [x, h] of [[150, 152], [392, 176], [706, 162], [944, 142]]) if (near(x, 70)) steam(c, x, -h, 0.9, t + x, late ? '#8a5a48' : '#fff2cc');
        },
      },
      {
        pace: 0.15, base: 44, tall: 220, fine: 2.6,
        draw(g) {
          const wall = '#d5573a', wallLit = '#f27d4c', wallDark = '#a83f3a', slate = '#1f7a80', slateLit = '#45a99b', lamp = '#ffe28a';
          // A flume on arches, carrying the river over the rooftops.
          for (let x = 0; x < WIDE; x += 64) put(g, x, 0, 70, () => {
            cut(g, '#e88a4a', 'M0 30V-112H64V30H54V-70Q32-100 10-70V30Z');
            cut(g, '#ffb164', 'M0 30V-112H7V30ZM10-70Q32-100 54-70 32-92 10-64Z');
          });
          g.fillStyle = '#b9603a';
          g.fillRect(-8, -122, WIDE + 16, 13);
          g.fillStyle = '#ffc677';
          g.fillRect(-8, -122, WIDE + 16, 3);
          const mill = (x: number, w: number, h: number, seed: number) => put(g, x, 0, w, () => {
            g.fillStyle = wall;
            g.fillRect(-w * 0.5, -h, w, h + 34);
            g.fillStyle = wallLit;
            g.fillRect(-w * 0.5, -h, w * 0.13, h + 34);
            g.fillStyle = wallDark;
            g.fillRect(w * 0.36, -h, w * 0.14, h + 34);
            const n = max(2, round(w / 42));
            for (let i = 0; i < n; i++) {
              const a = -w * 0.5 + (i * w) / n, b = a + w / n;
              poly(g, slate, a - 3, -h + 4, a - 3, -h - 26, b + 1, -h + 4);
              poly(g, slateLit, a + 2, -h, a + 2, -h - 17, a + 12, -h - 10, a + 12, -h);
            }
            for (let r = 0; r < floor(h / 34); r++) for (let i = 0; i < floor(w / 24) - 1; i++) {
              const u = -w * 0.5 + 20 + i * 24, v = -h + 18 + r * 32, on = grain(seed + r * 7 + i) > 0.34;
              cut(g, on ? lamp : wallDark, `M${round(u)} ${round(v + 15)}V${round(v + 4)}Q${round(u + 5)} ${round(v - 3)} ${round(u + 10)} ${round(v + 4)}V${round(v + 15)}Z`);
              if (on) line(g, wallDark, 1.2, u + 5, v + 1, u + 5, v + 15), lamplit(g, u + 5, v + 7, 11);
            }
            for (let i = 0; i < 16; i++) (g.fillStyle = wallDark + '66'), g.fillRect(-w * 0.44 + grain(seed + i) * w * 0.8, -h + 8 + grain(seed + i + 40) * h, 9, 2);
          });
          mill(130, 150, 92, 3);
          mill(400, 118, 128, 17);
          mill(668, 170, 104, 29);
          mill(900, 110, 136, 41);
          for (const [x, h] of [[196, 160], [350, 184], [742, 170], [948, 190]]) put(g, x, 0, 20, () => {
            cut(g, wallDark, `M-11 0L-8 ${-h}H8L11 0Z`);
            cut(g, wallLit, `M-11 0L-8 ${-h}H-3L-5 0Z`);
            cut(g, slate, `M-11 ${-h - 7}H11V${-h + 2}H-11ZM-9.600 ${-h + 20}H9.600V${-h + 25}H-9.600Z`);
          });
          // Awnings and bunting. He likes it to look jolly.
          for (const x of [76, 640, 700]) put(g, x, -28, 30, () => {
            for (let i = 0; i < 5; i++) cut(g, i % 2 ? '#fff3d0' : '#2ba39a', `M${-20 + i * 8}-6H${-12 + i * 8}V4Q${-16 + i * 8} 9 ${-20 + i * 8} 4Z`);
          });
          haze(g, '#ffce7e', -90, 40, '66');
          footing = '#2f8a86';
          fleck(g, '#fff6c038', 600, -210, 9);
        },
        live(c, t, near) {
          for (const [x, y, r, d] of [[240, -26, 40, 1], [500, -34, 50, -1], [796, -28, 44, 1], [1008, -20, 34, -1]]) if (near(x, r)) {
            c.fillStyle = farInk('#ffe9b0');
            c.fillRect(x - 6 - d * r * 0.55, y - r * 1.9 - 4, 10, r * 1.2);
            millWheel(c, x, y, r, t * 0.5 * d, [farInk('#b85a34'), farInk('#7c3334'), farInk('#ffb066')], `mill${late}`);
          }
          for (const [x, h] of [[196, 168], [742, 178], [948, 198]]) if (near(x, 70)) (late && halo(c, '#ff8a3c', x, -h - 6, 40 + 4 * sin(t * 3 + x))), steam(c, x, -h, 1.2, t + x, late ? '#b87a58' : '#fff3d6');
        },
      },
      {
        pace: 0.34, base: 74, tall: 230, fine: 3,
        draw(g) {
          const top = roll(0.4, 0, 9), ink = '#13666c', lit = '#3a9c8e', dark = '#0d4c57';
          // Gantries, pipes with a curl in them, and a crane that is up to no good.
          for (const [x, h] of [[60, 128], [300, 100], [610, 142], [880, 112]]) put(g, x, 0, 120, () => {
            for (const u of [0, 62]) line(g, ink, 7, u, 20, u, -h), line(g, lit, 1.8, u - 2, 20, u - 2, -h);
            for (let v = 0; v < h - 26; v += 30) line(g, ink, 2.8, 0, -v, 62, -v - 30), line(g, ink, 2.8, 62, -v, 0, -v - 30);
            cut(g, ink, `M-14 ${-h - 9}H76V${-h + 2}H-14Z`);
            cut(g, lit, `M-14 ${-h - 9}H76V${-h - 6}H-14Z`);
          });
          for (const [x, h, r, d] of [[180, 118, 26, 1], [212, 80, 20, -1], [470, 134, 30, -1], [770, 112, 26, 1], [990, 90, 22, -1]]) fiddle(g, x, 12, h, r, d, ink, lit);
          put(g, 410, 0, 60, () => {
            cut(g, ink, 'M-30 20V-56Q-30-78 0-78 30-78 30-56V20Z');
            cut(g, lit, 'M-26 16V-56Q-26-72-8-74-16-64-16-50V16Z');
            for (const v of [-50, -26, -2]) line(g, dark, 3, -30, v, 0, v + 4, 30, v);
            oval(g, '#ffd76a', 6, -36, 7);
            oval(g, dark, 6, -36, 3);
          });
          for (const x0 of [122, 362, 672]) {
            for (let i = 0; i <= 10; i++) {
              const x = x0 + i * 17.8, y = -96 + 1.15 * (i - 5) ** 2 - 28;
              if (i) put(g, x, y, 20, () => cut(g, ['#ff6a4a', '#fff0c8', '#ffc23a'][i % 3], 'M-15 1H-2L-8 15Z'));
            }
            g.beginPath();
            for (let i = 0; i <= 10; i += 0.5) g.lineTo(x0 + i * 17.8, -96 + 1.15 * (i - 5) ** 2 - 28);
            g.lineWidth = 1.6;
            g.strokeStyle = dark;
            g.stroke();
          }
          hill(g, '#13666c', top);
          swoosh(g, '#3a9c8e', top, 6, 7, 4, 1);
          for (let x = 8; x < WIDE; x += 32) put(g, x, top(x) + 22, 20, () => (cut(g, dark, 'M0 0H26V9H0Z'), cut(g, '#1a7a7a', 'M2 1H24V3H2Z')));
          fleck(g, '#ffe8a02c', 700, -220, 21);
        },
        live(c, t, near) {
          for (const [x, y, r, d, n] of [[272, -42, 34, 1, 0], [556, -34, 28, -1, 1], [724, -52, 42, 1, 0], [840, -22, 20, -1.8, 1]]) if (near(x, r)) at(c, x, y, t * 0.6 * d, r / 40, r / 40, () => print(c, `cog${n}${late}`, -42, -42, 84, 84, (g) => gear(g, 0, 0, 40, n ? 10 : 14, farInk(n ? '#f29a45' : '#1f8583'), farInk('#0d4c57'), 0.6)));
        },
      },
      {
        pace: 0.6, base: 102, tall: 130, fine: 3,
        draw(g) {
          const top = roll(3.3, 0, 7), ink = '#0a3f4c', lit = '#1d6f70';
          for (let x = 0; x < WIDE; x += 32) put(g, x, top(x), 30, () => {
            line(g, ink, 4, 0, 10, 0, -34);
            oval(g, ink, 0, -37, 4.4);
            oval(g, lit, -1.2, -38.4, 1.8);
          });
          for (const off of [-28, -10]) {
            g.beginPath();
            for (let x = -8; x <= WIDE + 8; x += 8) g.lineTo(x, top(x) + off);
            g.lineWidth = 3;
            g.strokeStyle = ink;
            g.stroke();
          }
          for (const [x, s] of [[90, 1], [120, 0.8], [520, 1.1], [800, 0.9], [834, 1.05]]) put(g, x, top(x) + 4, 40, () => {
            g.scale(s, s);
            cut(g, ink, 'M-17 4Q-22-18-17-42H17Q22-18 17 4Z');
            cut(g, '#9a4a30', 'M-14 2Q-19-18-14-39H14Q19-18 14 2Z');
            cut(g, '#d9773a', 'M-14 2Q-19-18-14-39H-5Q-9-18-5 2Z');
            for (const v of [-33, -9]) line(g, '#ffc25a', 3, -16.5, v, 0, v + 2, 16.5, v);
          });
          for (let i = 0; i < 8; i++) leafage(g, 200 + i * 118 + 60 * grain(i), top(200) - 2, 30 + 14 * grain(i + 3), 20 + 8 * grain(i + 6), '#0d4c4c', '#2a8a62', '#083640', i * 4);
          for (const [x, h, r, d] of [[290, 56, 18, 1], [640, 48, 16, -1], [940, 60, 19, 1]]) fiddle(g, x, top(x) + 8, h, r, d, '#0d4c4c', '#2a8a62');
          hill(g, '#08343f', top);
          fleck(g, '#ffd98a22', 500, -130, 31);
        },
      },
    ],
  }),
  // Night, and the falls are lit from inside. Nobody has ever found out by what.
  moonfalls: () => ({
    sky: ['#081640', '#0f2f74', '#17609e', '#38a4bd', '#a4ead2'],
    bands: '#d9fff4',
    disc: { x: 0.6, up: 158, r: 48, ink: '#fffbe6', ray: '#bdf3ff' },
    cloud: ['#4f9fc8', '#23629c', 0.55],
    river: { inks: ['#c0f5dc', '#4bb9cc', '#1a6fae', '#113f82'], glint: '#f4fff8', deep: 76 },
    strips: [
      {
        pace: 0.05, base: 4, tall: 210, fine: 2.2,
        draw(g) {
          const range = (seed: number, base: number, high: number, ink: string, lit: string) => {
            const n = 12, tops: number[][] = [];
            for (let i = 0; i <= n; i++) tops.push([(i / n) * WIDE + (i % n ? (grain(seed + i) - 0.5) * 40 : 0), base - high * (0.35 + 0.65 * grain(seed + (i % n) + 30)) * (i % 2 ? 1 : 0.42)]);
            g.fillStyle = ink;
            g.beginPath();
            g.moveTo(-8, 90);
            for (const [x, y] of tops) g.lineTo(x, y);
            g.lineTo(WIDE + 8, 90);
            g.fill();
            for (let i = 1; i < n; i += 2) {
              const [x, y] = tops[i], [u, v] = tops[i - 1];
              poly(g, lit, x, y, mix(x, u, 0.92), mix(y, v, 0.92), mix(x, u, 0.5), mix(y, v, 0.5) + 16, mix(x, u, 0.3), mix(y, v, 0.3) + 22, x + 5, y + 26);
            }
          };
          range(3, -14, 170, '#2f86b4', '#5fc0d2');
          haze(g, '#7fdcd2', -140, 6, '88');
          range(17, -4, 112, '#24719f', '#45a5c4');
          for (const [x, w, h] of [[214, 9, 62], [470, 12, 74], [742, 8, 50], [930, 10, 66]]) falls(g, x, 6, w, h, ['#f6ffff', '#a5f4ec']);
          haze(g, '#a4ead2', -80, 8, 'a0');
          footing = '#c0f5dc';
          fleck(g, '#ffffff34', 500, -200, 5);
        },
      },
      {
        pace: 0.15, base: 44, tall: 220, fine: 2.6,
        draw(g) {
          // Terraces, each one spilling into the next.
          const shelf = (x: number, w: number, y: number, ink: string, lit: string) => put(g, x, y, w, () => {
            cut(g, ink, `M${-w * 0.5} 0Q${-w * 0.4} ${-8} 0 -8T${w * 0.5} 0Q${w * 0.52} 40 ${w * 0.34} 90 ${w * 0.3} 160 ${w * 0.3} 240H${-w * 0.3}Q${-w * 0.3} 160 ${-w * 0.36} 90 ${-w * 0.5} 40 ${-w * 0.5} 0Z`);
            cut(g, lit, `M${-w * 0.5} 0Q${-w * 0.4} -8 0 -8T${w * 0.5} 0Q${w * 0.3} 5 0 4T${-w * 0.5} 0Z`);
            line(g, mixInk(ink, lit, 0.35), 3, -w * 0.4, 14, -w * 0.34, 60, -w * 0.24, 120);
            line(g, mixInk(ink, lit, 0.2), 3, -w * 0.18, 20, -w * 0.16, 80);
          });
          for (const [x, w, y] of [[120, 170, -132], [250, 120, -84], [30, 110, -70], [600, 200, -158], [740, 130, -100], [470, 120, -92]]) shelf(x, w, y, '#1d5f9a', '#55c4c4');
          falls(g, 134, -78, 36, 56, ['#ffffff', '#8df3ec']);
          falls(g, 128, 14, 46, 90, ['#eaffff', '#5fe0e6']);
          falls(g, 236, 14, 26, 94, ['#ffffff', '#6fe6e6']);
          falls(g, 612, -92, 44, 68, ['#ffffff', '#8df3ec']);
          falls(g, 604, 14, 56, 104, ['#eaffff', '#5fe0e6']);
          falls(g, 744, 14, 28, 110, ['#ffffff', '#6fe6e6']);
          for (const [x, y, s] of [[70, -138, 0.62], [672, -164, 0.72], [900, 2, 0.9]]) hut(g, x, y, s, '#ffe9b4', '#17477f', '#3f8fc0', '#123a6c', '#ffd966');
          for (let i = 0; i < 26; i++) {
            const x = 330 + grain(i + 9) * 130 + (i % 3 ? 0 : 480), h = 44 + 56 * grain(i + 40);
            put(g, x, 14, 40, () => {
              for (let k = 0; k < 4; k++) {
                const u = k / 4, w = h * (0.1 + 0.17 * u);
                cut(g, i % 2 ? '#1a5590' : '#1f649c', `M0 ${round(-h * (1 - u * 0.72))}Q${round(-w * 0.4)} ${round(-h * (0.8 - u * 0.72))} ${round(-w)} ${round(-h * (0.7 - u * 0.72))}H${round(w)}Q${round(w * 0.4)} ${round(-h * (0.8 - u * 0.72))} 0 ${round(-h * (1 - u * 0.72))}Z`);
                line(g, '#55c4c4', 1.2, -1, -h * (1 - u * 0.72) + 2, -w * 0.9, -h * (0.7 - u * 0.72) - 1);
              }
            });
          }
          hill(g, '#1a5a96', (x) => 14 - 9 * sin((x / WIDE) * TAU * 3 + 1));
          swoosh(g, '#49b8c0', (x) => 14 - 9 * sin((x / WIDE) * TAU * 3 + 1), 5, 6, 5, 1);
          haze(g, '#6fd8d0', -90, 40, '58');
          footing = '#1a6fae';
          fleck(g, '#eaffff34', 600, -210, 9);
        },
        live(c, t, near) {
          for (const [x, y, w, h] of [[134, -78, 36, 56], [128, 14, 46, 90], [236, 14, 26, 94], [612, -92, 44, 68], [604, 14, 56, 104], [744, 14, 28, 110]]) if (near(x, 50)) pour(c, x, y, w, h, t);
          for (const [x, y] of [[62, -152], [662, -182], [889, -20]]) if (near(x, 30)) halo(c, '#ffd966', x, y, 26 + 2 * sin(t * 2 + x));
        },
      },
      {
        pace: 0.34, base: 72, tall: 240, fine: 3,
        draw(g) {
          const top = roll(2.8, 0, 17), ink = '#134a86', lit = '#38a8c0';
          for (const [x, h, r, d] of [[70, 140, 36, 1], [108, 86, 24, -1], [366, 164, 42, -1], [650, 150, 38, 1], [690, 92, 26, -1], [930, 128, 34, 1]]) {
            fiddle(g, x, top(x) + 8, h, r, d, ink, lit);
            put(g, x + d * r, top(x) + 8 - h, 40, () => (glow(g, 0, 0, 24, '#8ffff077'), oval(g, '#e8fff8', 0, 0, 4)));
          }
          // Bell flowers with the lamp still on.
          for (const [x, h, l, s] of [[210, 122, 30, 1.5], [248, 84, 22, 1.1], [500, 140, -34, 1.7], [540, 90, -20, 1.1], [806, 116, 30, 1.4], [846, 76, 18, 1]]) put(g, x, top(x) + 8, 90, () => {
            g.beginPath();
            g.moveTo(0, 4);
            g.bezierCurveTo(-l * 0.4, -h * 0.5, l * 0.1, -h * 1.12, l, -h * 0.9);
            g.lineWidth = 4;
            g.strokeStyle = ink;
            g.stroke();
            at(g, l, -h * 0.9, 0, s, s, () => {
              glow(g, 0, 16, 36, '#ffe27a66');
              cut(g, '#2f7fc0', 'M-13 18Q-13-3 0-4 13-3 13 18L8 14 4 19 0 14-4 19-8 14Z');
              cut(g, '#7fdcec', 'M-10 14Q-10-1 0-2-4 5-4 16L-8 12Z');
              cut(g, '#fff3b4', 'M-7 15Q0 24 7 15L4 18 0 14-4 18Z');
            });
          });
          for (let i = 0; i < 13; i++) leafage(g, i * 80 + 40 * grain(i + 2), top(i * 80) - 2, 26 + 16 * grain(i), 17 + 9 * grain(i + 7), '#134f8a', '#2f9ab8', '#0f3b70', i * 5);
          hill(g, '#114680', top);
          swoosh(g, '#38a8c0', top, 7, 9, 4, 0.8);
          swoosh(g, '#0d366a', top, 30, 15, 3, 3);
          fleck(g, '#c9fff82c', 700, -230, 21);
        },
      },
      {
        pace: 0.6, base: 100, tall: 150, fine: 3,
        draw(g) {
          const top = roll(0.6, 0, 12), ink = '#0b2a5c', lit = '#1f7ba0';
          for (let i = 0; i < 14; i++) leafage(g, i * 75 + 40 * grain(i), top(i * 75) - 3, 34 + 18 * grain(i + 4), 22 + 12 * grain(i + 9), ink, lit, '#081e48', i * 3);
          for (const [x, h, r, d] of [[40, 70, 22, 1], [300, 60, 20, -1], [334, 40, 14, 1], [590, 76, 24, 1], [860, 62, 20, -1]]) fiddle(g, x, top(x) + 8, h, r, d, ink, lit);
          for (let i = 0; i < 24; i++) {
            const x = grain(i + 5) * WIDE, y = top(x) - 10 - 34 * grain(i + 8);
            put(g, x, y, 14, () => (glow(g, 0, 0, 11, i % 3 ? '#8ffff066' : '#ffb0ba66'), oval(g, i % 3 ? '#dffff6' : '#ffd9dc', 0, 0, 2.2)));
          }
          reedbed(g, top, ink, 6, 40, 80);
          hill(g, '#091f4a', top);
          fleck(g, '#a0f0ff20', 500, -150, 31);
        },
      },
    ],
  }),
};

// ── Later the same day ──────────────────────────────────────────────────────
// A second act is the same country at another hour, in other weather. The strips, the bank and
// the road are printed as before and then dyed, so there is one drawing of each place to keep.

type Dye = readonly [mode: 'multiply' | 'screen' | 'source-over', ink: string, strength: number];
interface Hour {
  scene: Pick<Scene, 'sky' | 'bands' | 'disc' | 'cloud' | 'river'>;
  far: readonly Dye[]; // the country
  road: readonly Dye[]; // what he runs on: kept brighter
}
const hours: Record<RushTheme, Hour> = {
  // Low tide, and the sun going down into the lagoon.
  lagoon: {
    scene: {
      sky: ['#2a7fa6', '#6fb7b6', '#f6d9a4', '#ffb884', '#ff8d74'],
      bands: '#fff0c0',
      disc: { x: 0.7, up: 44, r: 42, ink: '#fff6d2', ray: '#ffd08a' },
      cloud: ['#ffe9c8', '#ff9f86', 1],
      river: { inks: ['#ffe0ac', '#ff9c84', '#4a9fb0', '#17708f'], glint: '#fff4cf', deep: 78 },
    },
    far: [['multiply', '#ffb39a', 0.62], ['source-over', '#ff8f6c', 0.07]],
    road: [['multiply', '#ffc4b0', 0.5]],
  },
  // It has come on to rain, the soft kind that lilies like.
  reeds: {
    scene: {
      sky: ['#1f5668', '#44808a', '#7faea4', '#b4d0b2', '#d3e0ba'],
      bands: '#f2f6d8',
      disc: { x: 0.36, up: 96, r: 30, ink: '#eef3d6', ray: '#cfe0bc' },
      cloud: ['#c9d9cf', '#5f8f98', 1],
      river: { inks: ['#d9e6c0', '#94bfae', '#4a9a9c', '#1f6f7e'], glint: '#f4ffe8', deep: 74 },
    },
    far: [['multiply', '#8fbcc6', 0.8], ['source-over', '#4f8f98', 0.1]],
    road: [['multiply', '#a6cfd8', 0.7]],
  },
  // The wind gets up of an evening, and takes the leaves with it.
  cliffs: {
    scene: {
      sky: ['#1d4a63', '#3f7f8c', '#9dbba6', '#f7d795', '#ffb765'],
      bands: '#fff0c4',
      disc: { x: 0.28, up: 66, r: 32, ink: '#fff5cf', ray: '#ffd78a' },
      cloud: ['#ffe6bd', '#6b8d92', 1],
      river: { inks: ['#ffd99a', '#e8a06c', '#3d9aa4', '#156f86'], glint: '#fff6d6', deep: 76 },
    },
    far: [['multiply', '#d99a8a', 0.62], ['source-over', '#c0583a', 0.06]],
    road: [['multiply', '#f0bba0', 0.6]],
  },
  // The night shift. The furnaces are the only sun they get.
  millworks: {
    scene: {
      sky: ['#071a26', '#0d2f3c', '#1b4f55', '#a35a38', '#ff9a45'],
      bands: '#ffb867',
      disc: { x: 0.64, up: 168, r: 20, ink: '#ffe7b0', ray: '#ff9d50' },
      cloud: ['#4a5a5c', '#1c3a45', 0.7],
      river: { inks: ['#ffae5c', '#b4603c', '#2a5a60', '#103a46'], glint: '#ffd38a', deep: 72 },
    },
    far: [['multiply', '#35606e', 0.86], ['source-over', '#0f3a46', 0.14]],
    road: [['multiply', '#8fb0bc', 0.72]],
  },
  // The darkest hour, with the northern lights out over the weir.
  moonfalls: {
    scene: {
      sky: ['#030a1a', '#06182e', '#0a3140', '#14585a', '#3f9f86'],
      bands: '#d9fff4',
      disc: { x: 0.6, up: 176, r: 58, ink: '#fffbe6', ray: '#d6ffe9' },
      cloud: ['#23505e', '#0f3244', 0.5],
      river: { inks: ['#8fe0bc', '#2f8a86', '#12505f', '#0a2f45'], glint: '#e8fff0', deep: 76 },
    },
    far: [['multiply', '#4f8496', 0.82]],
    road: [['multiply', '#86a8c4', 0.66]],
  },
};
// What a dye does to one flat ink, for whatever is filled rather than printed.
function dyed(ink: string, dyes: readonly Dye[]) {
  let out = ink;
  for (const [mode, dye, k] of dyes) {
    const u = parseInt(out.slice(1, 7), 16), v = parseInt(dye.slice(1, 7), 16);
    let next = 0;
    for (const s of [16, 8, 0]) {
      const a = (u >> s) & 255, b = (v >> s) & 255, c = mode === 'multiply' ? (a * b) / 255 : mode === 'screen' ? 255 - ((255 - a) * (255 - b)) / 255 : b;
      next |= round(mix(a, c, k)) << s;
    }
    out = '#' + next.toString(16).padStart(6, '0');
  }
  return out;
}
const farInk = (ink: string) => (late ? dyed(ink, hours[theme].far) : ink);
let stencil: HTMLCanvasElement | undefined;
function dip(p: HTMLCanvasElement, dyes: readonly Dye[]) {
  // The dye would run off the edges of the drawing, so it is cut back to its own shape after.
  stencil ??= document.createElement('canvas');
  if (stencil.width < p.width) stencil.width = p.width;
  if (stencil.height < p.height) stencil.height = p.height;
  const { width: w, height: h } = p, m = stencil.getContext('2d')!, g = p.getContext('2d')!;
  m.globalCompositeOperation = 'copy';
  m.drawImage(p, 0, 0);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const [mode, ink, k] of dyes) {
    g.globalCompositeOperation = mode;
    g.globalAlpha = k;
    g.fillStyle = ink;
    g.fillRect(0, 0, w, h);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(stencil, 0, 0, w, h, 0, 0, w, h);
  g.restore();
}
// Windows are lit after the dye has dried. Each is noted down where it was drawn.
let windows: { m: DOMMatrix; s: number }[] = [];
const lamplit = (g: Brush, x: number, y: number, s: number) => {
  if (late) windows.push({ m: g.getTransform().translate(x, y), s });
};
function lightUp(g: Brush, ink: string) {
  g.save();
  for (const { m, s } of windows) {
    g.setTransform(m);
    glow(g, 0, 0, s * 2.6, ink + '66');
    cut(g, ink, `M${-s * 0.5} ${s * 0.72}V${-s * 0.3}Q0 ${-s} ${s * 0.5} ${-s * 0.3}V${s * 0.72}Z`);
  }
  g.restore();
  windows = [];
}

interface Stage { which: RushTheme; late: boolean; sharp: number; scene: Scene; strips: Strip[]; bank: HTMLCanvasElement; under: HTMLCanvasElement }
let set: Stage | undefined; // one country at a time: they are big
function stage(which: RushTheme, sharp: number) {
  if (set && set.which === which && set.late === late && set.sharp === sharp) return set;
  set = undefined;
  const hour = hours[which], day = scenes[which](), scene: Scene = late ? { ...day, ...hour.scene } : day;
  windows = [];
  const strips = scene.strips.map((plan) => {
    const s = min(plan.fine, sharp), p = sheet(WIDE, plan.tall + DEEP, s), g = p.getContext('2d')!;
    g.scale(p.width / WIDE, p.height / (plan.tall + DEEP));
    g.translate(0, plan.tall);
    g.lineJoin = g.lineCap = 'round';
    plan.draw(g);
    if (late) {
      dip(p, hour.far);
      if (windows.length) lightUp(g, '#ffd97a');
    }
    return { plan, foot: farInk(footing), sheet: p };
  });
  const print = (tall: number, s: number, draw: (g: Brush) => void) => {
    const p = sheet(WIDE, tall, s), g = p.getContext('2d')!;
    g.scale(p.width / WIDE, p.height / tall);
    g.lineJoin = g.lineCap = 'round';
    draw(g);
    return p;
  };
  // The bank takes its inks from the strip above it, dye and all; the cave is dark enough already.
  const bank = print(BANK, min(sharp, 2.2), (g) => shore(g, which, strips[strips.length - 1].foot));
  const under = print(CAVE, min(zoom, 2), (g) => cave(g, lands[which]));
  if (late) dip(under, hour.road);
  return (set = { which, late, sharp, scene, strips, bank, under });
}

// The near bank goes on down, terrace under terrace, for when the road drops away beneath him.
// Quiet and close in tone: only the road has a key line and bright turf, so only it looks solid.
const BANK = 420;
const bankInks: Record<RushTheme, readonly [lit: string, lamp: string]> = {
  lagoon: ['#35c088', '#ff9c86'], reeds: ['#58c46a', '#fff0a0'], cliffs: ['#ff7f55', '#ffd27a'], millworks: ['#35a89a', '#ffd97a'], moonfalls: ['#3f9fd8', '#9ffff0'],
};
const bankEnd = (foot: string) => mixInk(foot, '#050810', 0.5);
function shore(g: Brush, which: RushTheme, foot: string) {
  const [, lamp] = bankInks[which], lit = farInk(bankInks[which][0]), end = bankEnd(foot), p = lands[which];
  // The strip above is still behind the first of it, so what grows here may stand up in front.
  g.fillStyle = foot;
  g.fillRect(0, 84, WIDE, BANK);
  const slab = (ink: string, line0: (x: number) => number) => {
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(-8, BANK + 8);
    for (let x = -8; x <= WIDE + 8; x += 8) g.lineTo(x, line0(x));
    g.lineTo(WIDE + 8, BANK + 8);
    g.fill();
  };
  const tone = (depth: number, k: number) => mixInk(mixInk(foot, end, depth), lit, k);
  for (const [row, y, high, depth] of [[0, 96, 12, 0.3], [1, 180, 18, 0.58], [2, 276, 18, 0.82]] as const) {
    const top = roll(row * 2.3 + 1.1, y, high), ink = tone(depth, 0), edge = tone(depth, 0.4 - row * 0.1), back = tone(max(0, depth - 0.24), 0.2 - row * 0.04), n = 7 - row;
    // What grows, or was built, along the terrace.
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.2 + 0.6 * grain(i * 5 + row * 31)) / n) * WIDE, s = 0.8 + 0.5 * grain(i * 7 + row * 17), d = i % 2 ? 1 : -1;
      if (which === 'millworks') {
        if (i % 3 === 0) put(g, x, top(x) + 4, 60, () => gear(g, 0, 0, 34 * s, 11, back, ink));
        else if (i % 3 === 1) put(g, x, top(x) + 6, 60, () => {
          cut(g, back, 'M-26 0V-40Q0-62 26-40V0Z');
          cut(g, mixInk(back, lamp, 0.5), 'M-13-6V-34Q0-46 13-34V-6Z');
          line(g, back, 3, 0, -44, 0, -4);
          line(g, back, 3, -14, -22, 14, -22);
        });
        else curl2(g, x, top(x) + 6, 46 * s, 16 * s, d, back);
      } else if (which === 'moonfalls' && i % 2) put(g, x, top(x) + 8, 60, () => {
        glow(g, 0, -16, 46, lamp + '2e');
        for (const [r, h, w] of [[-0.5, 30, 6], [0.46, 34, 7], [0, 48, 9]]) at(g, 0, 0, r, s, s, () => (poly(g, back, -w, 4, -w, -h + 8, 0, -h, w, -h + 8, w, 4), poly(g, edge, -w, 4, -w, -h + 8, 0, -h, -w * 0.1, 4)));
      });
      else if (which === 'cliffs' && i % 2) put(g, x, top(x) + 8, 60, () => at(g, 0, 0, 0, s, s, () => (poly(g, back, -38, 4, -30, -24, -8, -40, 16, -34, 34, -10, 40, 4), poly(g, edge, -38, 4, -30, -24, -8, -40, -12, 4))));
      else if (which === 'lagoon' && i % 2) leafage(g, x, top(x) - 2, 34 * s, 20 * s, back, edge, ink, i * 9);
      else curl2(g, x, top(x) + 6, (which === 'reeds' ? 62 : 46) * s, 17 * s, d, back);
    }
    if (which !== 'millworks') reedbed(g, top, ink, 7, which === 'reeds' ? 38 : 20, 60 + row * 200);
    slab(ink, top);
    swoosh(g, edge, top, 7, 5 - row, 4, row * 2);
    swoosh(g, tone(min(1, depth + 0.2), 0), top, 34, 14, 3, row + 3);
    for (let i = 0; i < 12; i++) {
      const x = grain(i + row * 40 + 300) * WIDE, y = top(x) + 22 + 40 * grain(i + row * 40 + 340);
      put(g, x, y, 30, () => stone(g, 0, 0, 3 + 5 * grain(i + 380), grain(i) - 0.5, tone(depth, 0.16), tone(min(1, depth + 0.25), 0), p.make));
    }
    for (let i = 0; i < 5; i++) {
      const x = grain(i + row * 23 + 500) * WIDE;
      put(g, x, top(x) - 7, 30, () => (glow(g, 0, 0, 20, lamp + '4a'), oval(g, mixInk(lamp, ink, 0.12 + row * 0.16), 0, 0, 2.8)));
    }
  }
  g.fillStyle = wash(g, BANK - 110, BANK, end + '00', end);
  g.fillRect(0, BANK - 110, WIDE, 110);
}
const curl2 = (g: Brush, x: number, y: number, h: number, r: number, d: number, ink: string) => put(g, x, y, h + r * 2, () => curl(g, ink, h, r, r * 0.6, d));

// Under the road the river goes on in the dark. Thumbs rest here on a phone, so it is kept low
// and quiet; whoever looks closely will find that somebody lives in it.
const CAVE = 340;
function cave(g: Brush, p: Land) {
  const top = mixInk(p.deep, '#0c0a16', 0.18), low = mixInk(p.deep, '#050810', 0.62), wet = mixInk(p.deep, '#1a8fa8', 0.34), pale = mixInk(p.body[3], p.deep, 0.35);
  g.fillStyle = top;
  g.fillRect(0, 0, WIDE, CAVE);
  // Roof, then two reaches of black water, then the bed.
  const roof = roll(1.3, 64, 16), back = roll(3.7, 118, 10);
  const slab = (ink: string, line0: (x: number) => number) => {
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(-8, CAVE + 8);
    for (let x = -8; x <= WIDE + 8; x += 8) g.lineTo(x, line0(x));
    g.lineTo(WIDE + 8, CAVE + 8);
    g.fill();
  };
  for (let i = 0; i < 40; i++) put(g, grain(i + 800) * WIDE, 8 + grain(i + 840) * 40, 30, () => stone(g, 0, 0, 3 + 6 * grain(i + 880), grain(i) - 0.5, pale, low, p.make));
  slab(wash(g, 60, 240, wet, mixInk(wet, low, 0.75)) as unknown as string, roof);
  for (let i = 0; i < 44; i++) {
    const x = grain(i + 900) * WIDE, h = 12 + 44 * grain(i + 940) ** 2, w = 5 + 9 * grain(i + 960);
    put(g, x, roof(x) - 5, 40, () => cut(g, top, `M${-round(w)} 0Q${-round(w * 0.3)} ${round(h * 0.4)} 0 ${round(h)} ${round(w * 0.3)} ${round(h * 0.4)} ${round(w)} 0Z`));
  }
  swoosh(g, mixInk(wet, '#8ff5e6', 0.24), back, 8, 5, 5, 1);
  swoosh(g, mixInk(wet, '#8ff5e6', 0.16), back, 34, 6, 4, 3);
  swoosh(g, mixInk(wet, '#8ff5e6', 0.12), back, 66, 6, 6, 5);
  const bed = roll(5.1, 236, 18);
  slab(mixInk(low, p.deep, 0.35), bed);
  for (const [x, h, r, d] of [[90, 62, 18, 1], [126, 40, 13, -1], [420, 70, 20, -1], [640, 52, 16, 1], [900, 66, 19, 1], [936, 38, 12, -1]]) put(g, x, bed(x) + 6, 90, () => curl(g, mixInk(low, wet, 0.4), h, r, r * 0.55, d));
  // Clams, each with its one small lamp.
  for (const [x, s] of [[250, 1], [540, 0.8], [770, 1.15], [1000, 0.75]]) put(g, x, bed(x) + 2, 50, () => {
    g.scale(s, s);
    glow(g, 0, -9, 34, '#ffe9b055');
    cut(g, pale, 'M-22-4Q-24-26-8-24 0-32 8-24 24-26 22-4 0 2-22-4Z');
    cut(g, mixInk(pale, low, 0.5), 'M-24-3Q0 5 24-3 22 12 0 13-22 12-24-3Z');
    oval(g, '#fff0cf', 0, -5, 5.500);
  });
  slab(low, roll(2.4, 292, 12));
  for (let i = 0; i < 40; i++) put(g, grain(i + 1000) * WIDE, 300 + 30 * grain(i + 1040), 20, () => stone(g, 0, 0, 3 + 7 * grain(i + 1080), 0, mixInk(low, pale, 0.3), low, 'sand'));
  for (let i = 0; i < 600; i++) (g.fillStyle = i % 2 ? '#ffffff0d' : '#00000024'), g.fillRect(grain(i + 2000) * WIDE, grain(i + 2900) * CAVE, 1 + grain(i) * 2, 1);
  g.fillStyle = wash(g, 0, CAVE, top + '00', top + '00', low + '66', low);
  g.fillRect(0, 0, WIDE, CAVE);
}
function lodgers(c: Brush, view: View, y: number, p: Land) {
  const ink = mixInk(p.deep, '#3fb4b8', 0.2);
  for (let i = 0; i < 2; i++) {
    const way = i % 2 ? 1 : -1, span = view.w + 240, s = 0.7 + 0.6 * grain(i + 3);
    const x = view.x - 120 + wrap(grain(i) * 1900 + view.t * way * (9 + 7 * grain(i + 5)) - view.x * 0.3, span), v = y + 112 + i * 31 + 5 * sin(view.t * 0.7 + i * 2);
    if (v > view.y + view.h + 20) continue;
    const wag = sin(view.t * 3 + i * 2);
    at(c, x, v, 0, way * s, s, () => {
      cut(c, ink, 'M-22 0Q-6-13 14-9 28-5 30 1 20 10 2 9-12 8-22 0Z');
      at(c, -20, 0, 0, 0.6 + 0.4 * wag, 1, () => cut(c, ink, 'M2 0Q-10-14-20-13-13-3-14 1-14 6-19 14-8 12 2 0Z'));
      oval(c, '#ffe9b0', 21, -2, 1.7);
    });
  }
}

// Lays a repeating sheet across the view on whole device pixels. `heart` is the point of the
// sheet at the middle of the screen, so that when the camera pulls back at speed the country
// draws in around the runner instead of sliding.
function lay(c: Brush, p: HTMLCanvasElement, view: View, heart: number, top: number, h: number, k: number, tile?: (x: number) => void) {
  const mid = view.x + view.w / 2, y0 = snapY(top), y1 = snapY(top + h), w = WIDE * k;
  for (let n = floor((heart - view.w / 2 / k - 90) / WIDE); ; n++) {
    const x = mid + (n * WIDE - heart) * k;
    if (x > view.x + view.w + 90 * k) break;
    const x0 = snapX(x);
    if (h && x0 < view.x + view.w && x + w > view.x) c.drawImage(p, x0, y0, snapX(x + w) - x0, y1 - y0);
    tile?.(x);
  }
}

// ── Air ─────────────────────────────────────────────────────────────────────

const puffs = [
  // Each cloud ends in a curl, as if somebody had just gone past it.
  'M-88 10C-60 8-66-4-50-6-48-22-28-22-20-13-14-34 14-36 22-18 34-28 54-20 52-5 66-6 68 5 78 7 88 9 96 9.5 104 10Z',
  'M-70 10C-48 9-50-2-36-4-32-18-12-18-6-8 4-20 24-18 28-5 40-7 43 5 52 7 60 9 66 9.5 74 10Z',
  'M-120 10C-84 9-70 5-56-2-46-12-30-10-26-4-12-18 14-18 20-5 36-13 56-8 58 1 74 1 84 5 98 10Z',
];
const shades = [
  'M-88 10C-60 8-66 2-48 2-30-6-20 2-14 2 0-10 16-8 24 0 38-8 50-2 54 3 66 2 70 6 80 8 88 9 96 10 104 10Z',
  'M-70 10C-48 9-50 4-34 3-22-6-10-2-4 3 6-6 20-4 28 3 40 1 45 6 54 8 60 9 66 10 74 10Z',
  'M-120 10C-84 9-70 7-52 4-40-3-28 0-22 4-6-6 10-6 20 3 36-3 52 0 58 5 74 4 84 6 98 10Z',
];
function sky(c: Brush, view: View, scene: Scene, horizon: number, k: number) {
  const { t } = view, night = theme === 'moonfalls', starry = night || (late && theme === 'millworks'), dull = night || starry || (late && theme === 'reeds');
  c.fillStyle = wash(c, min(view.y, horizon - 300 * k), horizon + 8, ...scene.sky);
  c.fillRect(view.x, view.y, view.w, max(0, horizon - view.y) + 40);
  if (starry) for (let i = 0; i < (night ? 60 : 26); i++) {
    const x = view.x + wrap(grain(i + 3000) * 1900 - view.x * 0.015, view.w), y = view.y + grain(i + 3100) ** 1.4 * (horizon - view.y) * 0.72, s = 0.6 + grain(i + 3200);
    if (i % 8) faint(c, 0.35 + 0.4 * grain(i + 3300), () => ((c.fillStyle = '#eafff8'), c.fillRect(x, y, s * 1.4, s * 1.4)));
    else glint(c, x, y, 3.4, '#fffbe2');
  }
  const { disc, bands } = scene, x = view.x + view.w * disc.x, y = max(horizon - disc.up * k, view.y + 70), r = disc.r * k;
  at(c, x, y, 0, r / 27, r / 27, () => {
    halo(c, disc.ray, 0, 0, 170);
    // Long flat rays, cut from paper and pasted down.
    if (!dull) faint(c, 0.1, () => {
      c.fillStyle = bands;
      c.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = 0.1 + (i * TAU) / 14, w = i % 2 ? 0.05 : 0.09;
        c.moveTo(0, 0);
        c.lineTo(cos(a - w) * 1400, sin(a - w) * 1400);
        c.lineTo(cos(a + w) * 1400, sin(a + w) * 1400);
        c.closePath();
      }
      c.fill();
    });
    for (const [q, a] of [[96, 0.13], [70, 0.18], [49, 0.26], [36, 0.4]]) faint(c, a, () => oval(c, bands, 0, 0, q));
    oval(c, disc.ink, 0, 0, 27);
    if (night) faint(c, 0.32, () => (oval(c, '#8fcfd6', -8, -8, 6.500, 6), oval(c, '#8fcfd6', 10, 4, 8, 7), oval(c, '#8fcfd6', -6, 13, 4.500, 4)));
  });
  if (night && late) aurora(c, view, horizon, k);
  const [lit, dim, strength] = scene.cloud, blow = late && theme === 'cliffs' ? 2.4 : 1, room = max(80, horizon - view.y - 90 * k), n = clamp(round(room / (late && theme === 'reeds' ? 30 : 52)), 3, late && theme === 'reeds' ? 14 : 9), span = view.w + 380;
  for (let i = 0; i < n; i++) {
    const far = grain(i + 43), s = (0.5 + 0.62 * far) * (0.75 + 0.25 * k);
    const u = view.x - 190 + wrap(grain(i + 47) * 1700 + t * (3 + 6 * far) * blow - view.x * (0.02 + 0.05 * far), span), v = view.y + 20 + ((i + 0.3 + 0.5 * grain(i + 59)) / n) * room;
    at(c, u, v, 0, s * (blow > 1 ? 1.5 : 1), s, () => faint(c, strength, () => print(c, `cloud${theme}${late}${i % 3}`, -126, -40, 252, 56, (g) => {
      cut(g, lit, puffs[i % 3]);
      cut(g, dim, shades[i % 3]);
      const q = [[-20, -4], [-4, -1], [20, -1]][i % 3];
      at(g, q[0], q[1], 0, 1, 1, () => curl(g, dim, 0.1, 6.500, 3.4, 1, 1.2));
    }, 1.2)));
  }
}

// Curtains of light over the weir, let down one behind another.
function aurora(c: Brush, view: View, horizon: number, k: number) {
  const t = view.t * HUSH;
  ([['#5dffc4', 250, 120, 0.3], ['#ffd58a', 190, 74, 0.16], ['#7ff0e4', 150, 96, 0.26]] as const).forEach(([ink, up, tall, strength], i) => {
    const base = (x: number) => horizon - (up + 26 * sin(x * 0.006 + t * 0.13 + i * 2.1) + 13 * sin(x * 0.017 - t * 0.21 + i)) * k;
    const from = view.x - 20, to = view.x + view.w + 20, x0 = (x: number) => x - view.x * 0.94 + i * 300;
    faint(c, strength, () => {
      const top = horizon - (up + tall + 40) * k;
      c.fillStyle = wash(c, top, horizon - (up - 40) * k, ink + '00', ink + '88', ink, ink + '00');
      c.beginPath();
      c.moveTo(from, top);
      c.lineTo(to, top);
      for (let x = to; x >= from; x -= 16) c.lineTo(x, base(x0(x)));
      c.fill();
      // Folds in the cloth.
      c.fillStyle = wash(c, top, horizon - up * k, ink + '00', '#f4fff066', ink + '00');
      c.beginPath();
      for (let j = floor(x0(from) / 58); j <= x0(to) / 58; j++) {
        const u = j * 58 + 20 * sin(t * 0.3 + j * 1.7), x = u - x0(0), w = 7 + 13 * grain(j + i * 40);
        c.moveTo(x, base(u));
        c.lineTo(x + w * k, base(u + w));
        c.lineTo(x + (w + 9) * k, top);
        c.lineTo(x + 9 * k, top);
      }
      c.fill();
    });
  });
}

function birds(c: Brush, view: View, horizon: number) {
  if (theme === 'moonfalls' || (late && theme !== 'lagoon')) return;
  const ink = { lagoon: '#ffffff', reeds: '#3f9480', cliffs: '#a84a5c', millworks: '#a8433a', moonfalls: '' }[theme];
  const x = view.x - 80 + wrap(view.t * 9 - view.x * 0.05 + 220, view.w + 260), y = horizon - 118 - (horizon - view.y) * 0.2;
  for (let i = 0; i < 4; i++) {
    const beat = sin(view.t * 3 + i * 1.3) * (sin(view.t * 0.6 + i) > 0 ? 1 : 0.25);
    at(c, x + i * 15 - (i % 2) * 7, y + (i % 2 ? 11 : 0) + i * 4 + 3 * sin(view.t + i), 0.06, 0.5, 0.4 + 0.35 * beat, () => cut(c, ink, 'M-19-6Q-8-9 0 1 8-9 19-6 8-4 2 4L0 7-2 4Q-8-4-19-6Z'));
  }
}

// The river between the far country and the near: a bright road of its own.
function river(c: Brush, view: View, scene: Scene, y: number, k: number) {
  const { t } = view, { inks, glint: ink, deep } = scene.river, h = deep * k;
  c.fillStyle = wash(c, y, y + h, ...inks);
  c.fillRect(view.x, y, view.w, h + 260);
  const sun = view.x + view.w * scene.disc.x;
  c.lineCap = 'round';
  // Lines of light, short and close together far off, long and slow near by.
  for (let i = 0; i < 24; i++) {
    const u = grain(i + 21) ** 1.5, v = y + 2 + u * h, span = view.w + 120, near = (0.05 + u * 0.13) * SOFT;
    const x = view.x - 60 + wrap(grain(i + 5) * 3100 - view.x * near + t * (2 + 3 * u), span), w = (6 + 34 * u) * (0.6 + 0.7 * grain(i + 9));
    faint(c, 0.25 + 0.3 * grain(i + 13), () => line(c, ink, (0.7 + 1.5 * u) * k, x - w * 0.5, v, x + w * 0.5, v));
  }
  for (let i = 0; i < 13; i++) {
    const u = i / 12, w = (7 + 26 * u + 6 * sin(i * 1.9)) * k;
    faint(c, 0.85 - 0.45 * u, () => oval(c, scene.disc.ink, sun + 5 * sin(i * 1.3) * u * k, y + (1.5 + u * u * deep * 0.92) * k, w, (0.8 + 1.4 * u) * k));
  }
}

// Whatever is on the wind today. Small and pale, so nobody mistakes it for a prize.
// What falls or blows in front of everybody. Thin and quick, so it never hides a thing.
function weather(c: Brush, which: RushTheme, view: View, act: 1 | 2) {
  if (act !== 2 || (which !== 'reeds' && which !== 'cliffs')) return;
  const { t } = view;
  c.save();
  c.lineCap = 'round';
  // Earth keeps the weather off whatever is under it.
  const step = 24, roof = Array.from({ length: ceil(view.w / step) + 3 }, () => Infinity);
  for (const { L, x: x0, y: y0 } of beds) for (let i = max(0, floor((x0 - view.x) / step) + 1), end = min(roof.length, (x0 + L.wide - view.x) / step + 1); i < end; i++) roof[i] = min(roof[i], y0 + topAt(L, view.x + (i - 1) * step - x0));
  const under = (x: number, y: number) => y > roof[clamp(floor((x - view.x) / step) + 1, 0, roof.length - 1)];
  if (which === 'reeds') {
    const n = round((view.w * view.h) / 11000);
    for (const [k, w, long, ink] of [[1, 1, 18, '#e6fff44d'], [1.2, 1.2, 24, '#f2fffa5c']] as const) {
      c.lineWidth = w;
      c.strokeStyle = ink;
      c.beginPath();
      for (let i = 0; i < n * (k > 1 ? 0.35 : 0.65); i++) {
        const s = i + (k > 1 ? 700 : 0), v = wrap(grain(s) * 2600 + t * (420 + 90 * grain(s + 5)) * k - view.y * k, view.h + 60) - 40;
        const x = view.x + wrap(grain(s + 9) * 2600 - view.x * k - v * 0.16, view.w + 20) - 10, y = view.y + v;
        if (under(x, y + long * 0.7)) continue;
        c.moveTo(x, y);
        c.lineTo(x - long * 0.16, y + long);
      }
      c.stroke();
    }
    // And where it lands: a drop thrown up either side, along the top of the road.
    c.lineWidth = 1.5;
    c.strokeStyle = '#eafff680';
    c.beginPath();
    for (const { L, x: x0, y: y0 } of beds) for (let i = floor(max(view.x, x0) / 84), end = min(view.x + view.w, x0 + L.wide) / 84; i < end; i++) {
      const beat = t * (1.5 + grain(i)) + grain(i + 3), u = wrap(beat, 1), x = (i + grain(i + floor(beat) * 7)) * 84;
      if (u > 0.4 || x < x0 || x > x0 + L.wide) continue;
      const y = y0 + topAt(L, x - x0), q = u / 0.4;
      for (const d of [-1, 1]) {
        c.moveTo(x + d * (1 + 5 * q), y - 7 * sin(q * PI * 0.8) - 1);
        c.lineTo(x + d * (2 + 6.5 * q), y - 7 * sin(q * PI * 0.8) - 2.4 * (1 - q));
      }
    }
    c.stroke();
  } else {
    // Long gusts, each with the curl at its head.
    for (let i = 0; i < 2; i++) {
      const u = wrap(t * (0.16 + 0.06 * grain(i)) + grain(i + 4), 1), long = 120 + 90 * grain(i + 7), x = view.x - long + u * (view.w + long * 2), y = view.y + view.h * (0.1 + 0.22 * i + 0.08 * grain(i + 2)) + 10 * sin(t + i);
      if (under(x, y + 12) || under(x - long, y + 12)) continue;
      faint(c, 0.32 * sin(u * PI), () => at(c, x, y, 0, 1, 1, () => {
        c.lineWidth = 1.7;
        c.strokeStyle = '#fff8e2';
        c.beginPath();
        c.moveTo(-long, 5);
        c.bezierCurveTo(-long * 0.6, -7, -long * 0.3, 7, 0, 0);
        c.bezierCurveTo(13, -4, 13, -17, 3, -17);
        c.bezierCurveTo(-5, -17, -5, -7, 2, -7);
        c.stroke();
      }));
    }
  }
  c.restore();
}
function drift(c: Brush, view: View, foot: number) {
  const h = min(view.h, foot - view.y) + 40;
  if (h < 60) return;
  const { t } = view, w = view.w + 40, gale = late && theme === 'cliffs', n = round(((w * h) / 384 / 384) * 2.4);
  for (let i = 0; i < n; i++) {
    const a = grain(i + 61), b = grain(i + 67), e = grain(i + 71), pull = 0.2;
    const place = (vx: number, vy: number) => [view.x - 20 + wrap(a * 3000 + vx * t - view.x * pull, w), view.y - 20 + wrap(b * 3000 + vy * t - view.y * pull, h)];
    if (theme === 'lagoon') {
      const [x, y] = place(8 + 8 * e, -5 * e), on = 0.8 * sin(t * 0.7 + i * 2.1);
      if (on > 0) faint(c, on, () => glint(c, x, y, 2 + 2.6 * e, '#ffffff'));
    } else if (theme === 'reeds' && late) {
      return;
    } else if (theme === 'reeds') {
      const [x, y] = place(14 + 10 * e, 4 * sin(t * 0.5 + i));
      if (i % 5 === 0) {
        // Dragonfly.
        const px = x + 26 * sin(t * 0.8 + i), py = y + 12 * sin(t * 1.7 + i);
        at(c, px, py, 0.2 * sin(t + i), cos(t * 0.8 + i) > 0 ? 1 : -1, 1, () => {
          faint(c, 0.7, () => (oval(c, '#ffffff', -1, -2 - sin(t * 40), 5.500, 1.5), oval(c, '#ffffff', 2, -2 + sin(t * 40), 5, 1.4)));
          line(c, '#1f8f98', 1.7, -8, 0.6, 4, 0);
          oval(c, '#ff7f5e', 5, 0, 1.7);
        });
      } else faint(c, 0.8, () => oval(c, '#fffde0', x, y + 6 * sin(t * 1.2 + i), 0.9 + e));
    } else if (theme === 'cliffs') {
      const [x, y] = gale ? place(60 + 40 * e, 14 + 10 * e) : place(-22 - 14 * e, 18 + 14 * e);
      at(c, x + 9 * sin(t * 1.4 + i), y, t * (0.9 + e) + i, 1, 0.35 + 0.65 * abs(sin(t * 1.9 + i)), () => cut(c, ['#ffd65a', '#ff8f6a', '#fff3d0'][i % 3], 'M0-4.500Q4.500-3 4 1.500 1 5 0 5-3 4-4 1-4-3 0-4.500Z'));
    } else if (theme === 'millworks') {
      const [x, y] = place(12 + 10 * e, -16 - 18 * e);
      faint(c, 0.6 + 0.25 * sin(t * 1.2 + i), () => oval(c, late ? (i % 3 ? '#ff9a45' : '#ffe08a') : i % 3 ? '#fff0b0' : '#ffffff', x + 6 * sin(t * 2 + i), y, 0.9 + 0.9 * e));
    } else {
      const [x, y] = place(7 * sin(i * 3), -4 * e), px = x + 12 * sin(t * 0.7 + i), py = y + 9 * sin(t * 1.1 + i * 2), on = 0.7 * clamp(sin(t * 0.6 + i * 1.9) * 1.6);
      if (on > 0.02) faint(c, on, () => (halo(c, i % 3 ? '#8ffff0' : '#ffe27a', px, py, 9), oval(c, '#fbfff0', px, py, 1.4)));
    }
  }
}

// The air between the country and the road. The country keeps its shapes and its colours, only
// paler and closer together, so that what is strong on the page is what matters: him, whatever
// wants him, whatever he wants, and the ground.
const airs: Record<RushTheme, readonly [day: string, late: string]> = {
  lagoon: ['#e3f6ec', '#ffe6cd'], reeds: ['#f1f8d6', '#bdd2cc'], cliffs: ['#fbeee4', '#efdcc4'], millworks: ['#ffeac4', '#38606a'], moonfalls: ['#8dbbe4', '#3b7180'],
};
function veil(c: Brush, which: RushTheme, view: View, horizon: number, k: number) {
  const ink = airs[which][late ? 1 : 0], y = snapY(horizon), end = snapY(horizon + 300 * k);
  c.fillStyle = wash(c, view.y, y, ink + '4d', ink + '80');
  c.fillRect(view.x, view.y, view.w, y - view.y);
  // It thins out below the foot of the nearest strip: a drop stays a dark place.
  c.fillStyle = wash(c, y, end, ink + '80', ink + '80', ink + '54', ink + '26', ink + '16');
  c.fillRect(view.x, y, view.w, max(end, view.y + view.h) - y);
}

let cellZoom = 0;
let glass = ''; // the size of the canvas
function backdrop(c: Brush, which: RushTheme, view: View, levelHeight: number, act: 1 | 2 = 1) {
  const m = c.getTransform(), scale = hypot(m.a, m.b), pane = `${c.canvas.width}x${c.canvas.height}`;
  // The camera pulls back as he speeds up. Prints are made for its closest look and shrunk from
  // there: nothing is ever printed again in the middle of a run.
  const now = clamp(ceil(scale * 2 - 0.15) / 2, 1, 4);
  if (pane !== glass || now > zoom) {
    reprint(now);
    glass = pane;
  }
  if (which !== theme || late !== (act === 2) || cellZoom !== cellScale()) {
    cells.clear();
    blank.clear();
    known.clear();
    lies.clear();
    spare.length = 0;
    cellZoom = cellScale();
  }
  theme = which;
  late = act === 2;
  screen.a = m.a || 1;
  screen.d = m.d || 1;
  screen.e = m.e;
  screen.f = m.f;
  const gone = view.t - last.t;
  if (gone > 0 && gone < 0.25) {
    const jump = (view.x - last.x) / gone;
    if (abs(jump) < 3000) speed += (jump - speed) * min(1, gone * 7);
  } else if (gone < 0 || gone >= 0.25) speed = 0;
  last = { x: view.x, t: view.t };
  eye = view;
  clock = view.t;
  fresh = 1;
  beds = [];

  const tall = view.h > view.w, near = tall ? 1.7 : 1.05, wideness = tall ? view.w / 480 : view.h / 400;
  // Far country keeps its size on the glass as the view widens; near country keeps its size on the ground.
  const size = (pace: number) => near * mix(wideness, 1, pace);
  const { scene, strips, bank, under } = stage(which, zoom * near);
  // How far the road has climbed from the bottom of the country. Near things sink away faster.
  const rise = max(0, levelHeight + (tall ? view.h * 0.36 : 0) - view.y - view.h), eased = 900 * (1 - exp(-rise / 900));
  const horizon = view.y + view.h * (tall ? 0.42 : 0.45) + eased * 0.02, k = size(0.05), mid = view.x + view.w / 2;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  sky(c, view, scene, horizon, k);
  birds(c, view, horizon);
  strips.forEach(({ plan, sheet: p, foot }, i) => {
    if (i === 1) river(c, view, scene, horizon + 3 * k, k);
    const q = size(plan.pace), base = horizon + plan.base * q + eased * plan.pace * 0.22, last = i === strips.length - 1, low = base + (last ? -14 : DEEP) * q;
    lay(c, p, view, (mid * plan.pace * SOFT) / near, base - plan.tall * q, (plan.tall + DEEP) * q, q);
    if (i && low < view.y + view.h) {
      const from = last ? low + BANK * q : low;
      if (last) lay(c, bank, view, (mid * plan.pace * SOFT) / near, low, BANK * q, q);
      if (from < view.y + view.h) {
        c.fillStyle = last ? bankEnd(foot) : foot;
        c.fillRect(view.x, snapY(from) - 0.5, view.w, view.y + view.h - from + 1);
      }
    }
    if (plan.live) lay(c, p, view, (mid * plan.pace * SOFT) / near, base, 0, q, (x) => {
      at(c, x, base, 0, q, q, () => plan.live!(c, view.t * HUSH, (u, reach) => x + (u + reach) * q > view.x && x + (u - reach) * q < view.x + view.w));
    });
  });
  drift(c, view, levelHeight - 20);
  veil(c, which, view, horizon, size(0.6));
  depth(c, view);
  // Light runs out at the bottom of a drop, and then there is the cave.
  const pit = late ? dyed(lands[which].deep, hours[which].road) : lands[which].deep;
  const dark = mixInk(pit, '#0c0a16', 0.18), below = view.y + view.h - levelHeight;
  if (below > -150) {
    c.fillStyle = wash(c, levelHeight - 150, levelHeight - 8, dark + '00', dark + '8c', dark);
    c.fillRect(view.x, levelHeight - 150, view.w, 152);
  }
  if (below > 0) {
    lay(c, under, view, mid, levelHeight, CAVE, 1);
    lodgers(c, view, levelHeight, lands[which]);
    if (below > CAVE) {
      c.fillStyle = mixInk(pit, '#050810', 0.62);
      c.fillRect(view.x, levelHeight + CAVE - 1, view.w, below - CAVE + 2);
    }
  }
  c.restore();
}

// ── Pim ─────────────────────────────────────────────────────────────────────
// The cast is drawn four times life size, feet at the origin, facing right.
// He is an otter who has come straight from the water: goggles, and his towel for a cape.
// Flat out he drops on to all fours and bounds, goggles down, the way otters really run.

const fur = '#b9622b', shade = '#7d3823', light = '#f0a552', cream = '#fff1d2', milk = '#efcb98', paw = '#5b2724';
const cloth = '#ff5a48', fold = '#c9343c', lens = '#46dfe6';

// A chain of joints that streams, trails and settles.
function chain(n: number, long: number, heading: number, bend: number, wave: number, beat: number) {
  const joints: number[][] = [];
  let x = 0, y = 0, a = heading;
  for (let i = 0; i < n; i++) {
    a += bend * (0.6 + i * 0.12) + wave * sin(beat - i * 0.8) * (0.35 + i * 0.12);
    joints.push([x, y, a]);
    x += cos(a) * long;
    y += sin(a) * long;
  }
  return joints;
}
// A strip along such a chain between two offsets, as shares of its half-width at each joint.
function strip(c: Brush, joints: number[][], girth: number[], a: number, b: number, from = 0, to = joints.length - 1) {
  const p = (i: number, side: number) => [joints[i][0] - sin(joints[i][2]) * girth[i] * side, joints[i][1] + cos(joints[i][2]) * girth[i] * side] as const;
  const run = (side: number, i0: number, i1: number) => {
    const d = i1 > i0 ? 1 : -1;
    for (let i = i0; i !== i1; i += d) {
      const [x, y] = p(i, side), [u, v] = p(i + d, side);
      c.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2);
    }
    c.lineTo(...p(i1, side));
  };
  c.beginPath();
  c.moveTo(...p(from, a));
  run(a, from, to);
  c.lineTo(...p(to, b));
  run(b, to, from);
  c.closePath();
}
const girths = [15, 15.5, 14.5, 12.5, 10, 7, 3.5];
function tail(c: Brush, x: number, y: number, heading: number, bend: number, wave: number, beat: number, size = 1) {
  at(c, x, y, 0, size, size, () => {
    const j = chain(7, 13.5, heading, bend, wave, beat);
    strip(c, j, girths, 1, -1);
    c.fillStyle = fur;
    c.fill();
    strip(c, j, girths, 0.1, -1);
    c.fillStyle = shade;
    c.fill();
    strip(c, j, girths, 0.72, 0.4, 1, 5);
    c.fillStyle = light;
    c.fill();
    strip(c, j, girths, 1, -1);
    c.lineWidth = KEY;
    c.strokeStyle = plum;
    c.stroke();
  });
}
const drapes = [8, 14, 18, 20.5, 21.5, 22, 22];
function towel(c: Brush, x: number, y: number, heading: number, bend: number, wave: number, beat: number, long = 12) {
  at(c, x, y, 0, 1, 1, () => {
    const j = chain(7, long, heading, bend, wave, beat), [ex, ey, ea] = j[6];
    // Fringe.
    at(c, ex, ey, ea, 1, 1, () => {
      for (const v of [-17, -8.5, 0, 8.5, 17]) line(c, plum, 7.5, -2, v, 7, v);
      for (const v of [-17, -8.5, 0, 8.5, 17]) line(c, cream, 3.4, -2, v, 6.500, v);
    });
    strip(c, j, drapes, 1, -1);
    c.fillStyle = cloth;
    c.fill();
    // Two broad cream stripes, and the underside of the fold.
    for (const i of [2, 4]) {
      const [x0, y0, a0] = j[i], [x1, y1, a1] = j[i + 1], w0 = drapes[i], w1 = drapes[i + 1], k = i === 4 ? 1 : 0.86;
      poly(c, cream, x0 - sin(a0) * w0, y0 + cos(a0) * w0, mix(x0, x1, k) - sin(a1) * w1, mix(y0, y1, k) + cos(a1) * w1, mix(x0, x1, k) + sin(a1) * w1, mix(y0, y1, k) - cos(a1) * w1, x0 + sin(a0) * w0, y0 - cos(a0) * w0);
    }
    strip(c, j, drapes, -0.34, -1);
    c.fillStyle = '#7a163055';
    c.fill();
    strip(c, j, drapes, 1, -1);
    c.lineWidth = KEY;
    c.strokeStyle = plum;
    c.stroke();
  });
}
interface Look { eyes: 'open' | 'shut' | 'wince' | 'wide'; mouth: 'smile' | 'open' | 'grit'; down: boolean; gaze: number; ears: number }
function goggle(c: Brush, x: number, y: number, rx: number, ry: number) {
  oval(c, plum, x, y, rx + 6.500, ry + 6.500);
  oval(c, gold, x, y, rx + 3, ry + 3);
  oval(c, '#0f8fa8', x, y, rx, ry);
  oval(c, lens, x - rx * 0.1, y - ry * 0.12, rx * 0.84, ry * 0.84);
}
function face(c: Brush, look: Look) {
  const ear = (x: number, y: number, r: number, far: boolean) => at(c, x, y, (far ? 0.5 : -0.5) + look.ears * (far ? 0.4 : -0.6), 1, 1, () => {
    ring(c, far ? shade : fur, 0, -r * 0.3, r, r * 1.04);
    oval(c, far ? '#6a2a26' : '#8d3f30', 0.5, -r * 0.2, r * 0.52, r * 0.56);
  });
  ear(27, -30, 9, true);
  inked(c, fur, 'M-41 4C-45-22-26-39 3-39 29-39 45-24 45-5 53 2 54 16 46 24 37 33 18 35 0 34-22 34-40 25-41 4Z');
  cut(c, shade, 'M-41 4Q-41-10-35-21-35 4-20 16-8 25 2 32L0 34C-22 34-40 25-41 4Z');
  cut(c, light, 'M-31-19Q-20-34 4-35 22-35 32-27 18-31 2-29-18-27-26-14Z');
  // Cream from the muzzle right round the throat.
  cut(c, cream, 'M-20 20Q-8 12 1 13 3 0 18-3 27-5 34-2 47-3 51 9 51 20 43 25 32 33 14 32-6 32-20 20Z');
  cut(c, milk, 'M-20 20Q-10 22 4 25 24 30 46 21L43 25C32 33 14 32 0 31-12 29-20 20-20 20Z');
  oval(c, '#ff9a78', -8, 9, 7.5, 5);
  // Strap, then eyes, then whatever is over them.
  const strap = (y: number) => {
    c.beginPath();
    c.moveTo(-41, 3 + y * 0.4);
    c.quadraticCurveTo(-26, -14 + y, 8, -12 + y);
    c.lineWidth = 12;
    c.strokeStyle = plum;
    c.stroke();
    c.lineWidth = 6.500;
    c.strokeStyle = '#147f93';
    c.stroke();
  };
  if (look.down) {
    strap(4);
    goggle(c, 35, -8, 11.5, 13);
    goggle(c, 10, -7, 14.5, 14.5);
    for (const [x, r] of [[12, 6.500], [36, 5]]) {
      if (look.eyes === 'wince') line(c, plum, 4.500, x - r, -11, x + r * 0.6, -7, x - r, -3);
      else oval(c, '#17303f', x + look.gaze, -6, r, r * 1.35), oval(c, '#ffffff', x + look.gaze + r * 0.3, -9.500, r * 0.36);
    }
    line(c, '#ffffffd0', 3.4, 0, -10, 4, -16);
    line(c, plum, 6, -3, -22, 13, -19);
    line(c, plum, 5.500, 46, -20, 33, -19);
  } else {
    for (const [x, rx] of [[10, 8.6], [34, 6.4]]) {
      if (look.eyes === 'shut') line(c, plum, 5, x - rx, -5, x, -1, x + rx, -5);
      else if (look.eyes === 'wince') line(c, plum, 5.500, x - rx, -13, x + (x > 20 ? -4 : 5), -6, x - rx, 1);
      else {
        const ry = look.eyes === 'wide' ? 13 : 11.5;
        oval(c, '#241420', x + look.gaze, -6, rx, ry);
        oval(c, '#96491f', x + look.gaze + 0.6, -1, rx * 0.62, 4.8);
        oval(c, '#fffdf0', x + look.gaze + 2.4, -11, rx * 0.42, 4.2);
        oval(c, '#fffdf0', x + look.gaze - 3, 0, 1.7);
      }
    }
    strap(-15);
    for (const [x, y, rx, ry, a] of [[31, -29, 9, 6, 0.2], [7, -30, 12, 7.5, -0.04]]) at(c, x, y, a, 1, 1, () => {
      oval(c, plum, 0, 0, rx + 6, ry + 6);
      oval(c, gold, 0, 0, rx + 2.6, ry + 2.6);
      oval(c, '#11859c', 0, 0, rx, ry);
      cut(c, '#58d9e2', `M${-rx * 0.7} ${ry * 0.2}L${-rx * 0.1} ${-ry * 0.86}H${rx * 0.42}L${-rx * 0.24} ${ry * 0.9}Z`);
    });
  }
  if (look.mouth === 'open') {
    inked(c, '#8e1f2c', 'M22 13Q35 19 47 12 47 28 35 29 23 27 22 13Z', 4);
    cut(c, '#fffdf0', 'M28 15.500H41L40 20H29Z');
    oval(c, '#ff8061', 35, 25.5, 5, 2.6);
  } else if (look.mouth === 'grit') {
    inked(c, '#fffdf0', 'M20 13H47L45 21H22Z', 4);
    for (const x of [28, 34, 40]) line(c, plum, 2.2, x, 13, x, 21);
  } else line(c, plum, 4, 22, 12, 28, 18, 36, 18, 41, 13, 45, 17, 50, 14);
  inked(c, '#4a1d28', 'M31-3Q41-9 52-3 52 7 43 10 34 7 31-3Z', 2);
  line(c, '#d08a86', 2.6, 37, -2, 43, -3);
  for (const [x, y] of [[13, 13], [18, 19], [10, 20]]) oval(c, '#b9622b', x, y, 1.7);
  ear(-27, -24, 11, false);
}

function foot(c: Brush, x: number, y: number, tilt: number, far: boolean) {
  at(c, x, y, tilt, 1, 1, () => {
    inked(c, far ? '#451c20' : paw, 'M-9-12Q-13 1-7 1H15Q26 1 24-3L18-5 20-8 11-9 5-14Z', 5);
    if (!far) line(c, '#9a4d3c', 3, 2, -8, 11, -5);
  });
}
function leg(c: Brush, x: number, y: number, fx: number, fy: number, tilt: number, far: boolean) {
  const kx = (x + fx) / 2 + 5 - fy * 0.16, ky = (y + fy) / 2 - 3;
  limb(c, far ? shade : fur, 14, x, y, kx, ky, fx - 2, fy - 11);
  foot(c, fx, fy, tilt, far);
}
function arm(c: Brush, x: number, y: number, a: number, elbow: number, reach: number, far: boolean) {
  const mx = x + cos(a) * reach * 0.5, my = y + sin(a) * reach * 0.5, hx = mx + cos(a + elbow) * reach * 0.55, hy = my + sin(a + elbow) * reach * 0.55;
  limb(c, far ? shade : fur, 11, x, y, mx, my, hx, hy);
  if (!far) line(c, light, 3, x + 1, y - 2, mx + 1, my - 3);
  ring(c, far ? '#451c20' : paw, hx, hy, 7.5, 7, 5);
}
function knot(c: Brush, x: number, y: number, a: number) {
  at(c, x, y, a, 1, 1, () => {
    inked(c, cloth, 'M-24-7Q-2 1 22-9 27 1 20 8 0 17-22 8-28 0-24-7Z', 5);
    cut(c, cream, 'M-9-3.500Q-4-2 1-2.500L-2 11Q-8 11-14 9Z');
    cut(c, fold, 'M-22 8Q0 17 20 8L22 4Q0 11-25 3Z');
    inked(c, cloth, 'M14-4Q24-6 25 2 24 9 16 8 11 2 14-4Z', 4.500);
  });
}

// Curled up tight and gone. The body winds into the same curl as everything else here.
function ballPrint(g: Brush) {
  oval(g, fur, 0, 0, 58);
  g.save();
  g.beginPath();
  g.arc(0, 0, 58, 0, TAU);
  g.clip();
  // The towel, wound in with him.
  g.beginPath();
  g.moveTo(0, 0);
  g.arc(0, 0, 60, -0.35, 1.05);
  g.fillStyle = cloth;
  g.fill();
  for (const a of [0.02, 0.62]) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 60, a, a + 0.26);
    g.fillStyle = cream;
    g.fill();
  }
  const wind = (ink: string, r0: number, thick: number, from: number, turns: number, fall: number) => {
    const out: number[] = [], back: number[] = [], n = 60;
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = from + u * turns * TAU, r = r0 * (1 - u * fall), w = thick * (1 - u * 0.62);
      out.push(cos(a) * r, sin(a) * r);
      back.unshift(cos(a) * (r - w), sin(a) * (r - w));
      // unshift puts y before x: put them back in order below
    }
    const inner: number[] = [];
    for (let i = 0; i < back.length; i += 2) inner.push(back[i], back[i + 1]);
    poly(g, ink, ...out, ...inner);
  };
  wind(shade, 50, 17, 1.15, 1.25, 0.86);
  wind(cream, 32, 13, 2.7, 0.9, 0.7);
  oval(g, '#4a1d28', 3, 3, 8, 7);
  g.restore();
  // An ear and a lens, going by.
  ring(g, fur, -34, -41, 10, 10, 5);
  oval(g, '#8d3f30', -33, -40, 5);
  at(g, 6, -46, 0.1, 0.92, 0.92, () => goggle(g, 0, 0, 11, 8));
  g.lineWidth = KEY;
  g.strokeStyle = plum;
  g.beginPath();
  g.arc(0, 0, 58, 0, TAU);
  g.stroke();
}
let bare = false; // his outline is being taken: no spray
function ball(c: Brush, phase: number, v: number, t: number) {
  // He turns about the middle of his box, not his feet.
  at(c, 0, -72, 0, 0.95, 0.95, () => {
    if (v > 130 && !bare) {
      // Water thrown off behind.
      const k = clamp((v - 130) / 380);
      for (let i = 0; i < 4; i++) {
        const a = 2.35 + i * 0.42 + 0.06 * sin(t * 30 + i * 2), r = 68 + i * 5;
        faint(c, k * (0.95 - i * 0.14), () => arc(c, i % 2 ? foam : aqua, 8 - i, 0, 0, r, a, a + 0.75 - i * 0.05));
      }
      for (let i = 0; i < 4; i++) {
        const u = wrap(t * 3.4 + i / 4, 1);
        faint(c, k * (1 - u), () => oval(c, i % 2 ? aqua : foam, -56 - u * 80, 46 - sin(u * PI) * (30 + 12 * i), 7 - 4 * u));
      }
    }
    at(c, 0, 0, phase, 1, 1, () => print(c, 'ball', -66, -66, 132, 132, ballPrint, 0.25));
    // The light stays where it is while he turns under it.
    arc(c, '#fffbe6b8', 6, 0, 0, 47, PI * 1.08, PI * 1.5);
    arc(c, '#4a102e55', 12, 0, 0, 51, PI * 0.04, PI * 0.62);
    if (v > 260 && !bare) for (const [r, a] of [[42, 0.2], [30, 2.4], [38, 4.1]]) arc(c, '#fffbe6aa', 4, 0, 0, r, phase * 1.6 + a, phase * 1.6 + a + 0.9);
  });
}

// In the air he is a somersault, towel and all: the shape that beats a machine.
function tumble(c: Brush, r: Rig) {
  const { t } = r;
  at(c, 0, -72, 0, 1, 1, () => {
    towel(c, cos(r.way) * -30, sin(r.way) * -30, r.way + PI, 0, 0.34, t * 22, 12.5);
    at(c, 0, 0, r.phase, 0.9, 0.9, () => print(c, 'ball', -66, -66, 132, 132, ballPrint, 0.25));
    arc(c, '#fffbe6b8', 6, 0, 0, 42, PI * 1.08, PI * 1.5);
    arc(c, '#4a102e55', 11, 0, 0, 46, PI * 0.04, PI * 0.62);
    if (!bare) for (const [q, a, ink] of [[64, 0, '#ffffff'], [64, PI, aqua]] as const) faint(c, 0.85, () => arc(c, ink, 6, 0, 0, q, r.phase * 1.3 + a, r.phase * 1.3 + a + 1.05));
  });
}

interface Rig { pose: string; phase: number; v: number; rise: number; way: number; t: number; squash: number; tilt: number }
// On all fours: the bound, and the swim, which is the same thing without the ground.
function bound(c: Brush, r: Rig, wet: boolean) {
  const { t } = r, p = wet ? t * 7 : r.phase, g = wet ? 0.55 + 0.25 * sin(p) : sin(p), lift = wet ? 0 : 7 * max(0, cos(p + 0.6));
  if (!wet && !bare) {
    // The wake of him: three long ribbons of water.
    const k = clamp((r.v - 250) / 350);
    for (const [y, w, ink, s] of [[-26, 15, '#ffffff', 1], [-54, 11, aqua, 1.25], [-10, 9, aqua, 0.8]] as const) {
      const long = (110 + 90 * k) * s * (0.92 + 0.08 * sin(t * 26 + y));
      faint(c, k * 0.62, () => {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(4, y);
        c.bezierCurveTo(-30, y - w * 1.5, -long * 0.5, y - w * 0.6 + 4 * sin(t * 18 + y), -long, y + 2);
        c.bezierCurveTo(-long * 0.5, y + w * 0.5, -30, y + w * 1.2, 4, y);
        c.fill();
      });
    }
    for (let i = 0; i < 5; i++) {
      const u = wrap(t * 3 + i * 0.2 + grain(i), 1);
      faint(c, (1 - u) * k, () => oval(c, i % 2 ? foam : aqua, -40 - u * 110, -2 - sin(u * PI) * (16 + 22 * grain(i + 4)), 6.500 - 4 * u));
    }
  }
  c.save();
  c.translate(-16, -lift);
  if (wet) c.rotate(r.tilt), c.translate(0, -26);
  const sx = 24 + 9 * g, sy = -44 - 5 * cos(p), hx = -28 - 9 * g, hy = -40 + 5 * cos(p), mx = (sx + hx) / 2, my = (sy + hy) / 2 - 15 + 15 * g;
  const limbs = (far: boolean) => {
    const off = far ? 0.42 : 0;
    for (const [x, y, q, push] of [[hx - 2, hy + 6, p + 2.5 + off, -4], [sx + 2, sy + 10, p + off, 10]]) {
      if (wet) {
        const a = sin(p * 1.1 + (push > 0 ? 0 : 2) + off * 3);
        if (push > 0) arm(c, x, y, 0.9 + a * 0.9, -0.3, 34, far);
        else limb(c, far ? shade : fur, 13, x, y, x - 24, y + 5 + 7 * a), foot(c, x - 38, y + 10 + 10 * a, PI * 0.86 + a * 0.3, far);
      } else {
        const fx = x + push + cos(q) * 33, fy = lift - max(0, -sin(q)) * 24;
        limb(c, far ? shade : fur, 13, x, y, (x + fx) / 2 + (push > 0 ? 4 : -5), (y + fy) / 2 - 2, fx - 3, fy - 9);
        foot(c, fx, fy, sin(q) < 0 ? 0.9 * -sin(q) : 0, far);
      }
    }
  };
  tail(c, hx - 10, hy - 4, PI + (wet ? 0.05 : 0.1 - 0.12 * g), wet ? 0.02 : -0.03, wet ? 0.2 : 0.13, p + 1, 0.98);
  limbs(true);
  const spine = (dy: number, width: number, ink: string, a = 0) => {
    c.beginPath();
    c.moveTo(hx + a, hy + dy);
    c.quadraticCurveTo(mx, my + dy, sx, sy + dy);
    c.lineWidth = width;
    c.strokeStyle = ink;
    c.stroke();
  };
  spine(0, 47, plum);
  spine(0, 37, fur);
  spine(11, 15, shade);
  spine(12, 11, cream, 20);
  spine(-12, 5, light, 6);
  limbs(false);
  towel(c, sx - 2, sy - 18, PI + (wet ? 0.12 : 0.1), wet ? -0.02 : 0, wet ? 0.22 : 0.4, t * (wet ? 8 : 26), wet ? 12 : 14.5);
  knot(c, sx + 7, sy - 14, 0.5);
  at(c, sx + 27, sy - 27 + 2 * g, wet ? 0 : 0.02 + 0.06 * g, 0.93, 0.93, () => face(c, { eyes: 'open', mouth: wet ? 'smile' : g > 0.2 ? 'open' : 'smile', down: true, gaze: 1, ears: 1 }));
  c.restore();
  if (wet && !bare) for (let i = 0; i < 4; i++) {
    const u = wrap(t * 0.8 + i / 4, 1);
    faint(c, 1 - u, () => (oval(c, '#ffffff55', 56 - u * 40, -96 - u * 60 + 4 * sin(u * 9 + i), 4 + 4 * u), arc(c, foam, 2.4, 56 - u * 40, -96 - u * 60 + 4 * sin(u * 9 + i), 4 + 4 * u, 0, TAU)));
  }
}

function pim(c: Brush, r: Rig) {
  const { pose, t, phase, rise } = r;
  if (pose === 'roll') return ball(c, phase, r.v, t);
  if (pose === 'sprint') return bound(c, r, false);
  if (pose === 'swim') return bound(c, r, true);
  if (pose === 'jump') return tumble(c, r);
  // Thrown up by a spring, then falling the rest of the way.
  const run = pose === 'run', up = pose === 'spring' && rise < -0.3, jump = pose === 'spring' && !up, skid = pose === 'skid', hurt = pose === 'hurt', win = pose === 'win';
  const still = !run && !jump && !up && !skid && !hurt;
  const pace = run ? clamp(r.v / 260, 0.4, 1) : 0, stride = 27 * pace, s = sin(phase), k = cos(phase);
  const breath = still ? sin(t * 2.4) : 0, bob = run ? abs(s) * 7 * pace : win ? 16 * abs(sin(t * 7)) : 0;
  const lean = run ? 0.1 + 0.18 * pace : jump ? mix(0.3, 0.02, clamp(rise * 0.5 + 0.5)) : skid ? -0.36 : hurt ? -0.42 : 0;
  const hip = -31, neck = -69, hx = skid ? 6 : 0;

  c.save();
  c.scale(1 + r.squash * 0.2, 1 - r.squash * 0.2);
  if (jump) c.scale(1 - abs(rise) * 0.05, 1 + abs(rise) * 0.07);
  if (up) c.scale(0.93, 1.1);
  if (hurt) c.translate(0, -10), c.rotate(-0.2);
  c.translate(0, -bob);

  const feet: number[][] = [];
  for (const side of [0, 1]) {
    const f = phase + side * PI;
    if (run) feet.push([cos(f) * stride + 1, bob - max(0, -sin(f)) * 22 * pace, sin(f) < 0 ? -sin(f) * 0.75 : 0]);
    else if (jump) feet.push(rise < 0 ? (side ? [15, -16, -0.3] : [-22, 2, 0.8]) : side ? [22, -8 + 3 * sin(t * 13), -0.25] : [-6, -3 - 3 * sin(t * 13), 0.2]);
    else if (up) feet.push(side ? [9, 8, 0.95] : [-10, 13, 1.1]);
    else if (skid) feet.push(side ? [34, 0, -0.3] : [8, 0, -0.12]);
    else if (hurt) feet.push(side ? [30, -14, -0.7] : [6, -2, -0.3]);
    else feet.push(side ? [13, 0, 0] : [-11, 0, 0]);
  }
  const fly = run || jump || up || skid || hurt;
  tail(c, hx - 16, hip + 4,
    run ? PI + 0.06 : jump ? PI - 0.5 * rise * -1 - 0.1 : up ? PI * 0.62 : skid ? PI + 0.5 : hurt ? PI + 0.7 : PI - 0.34,
    run ? 0.03 : jump ? 0.05 * rise : skid ? 0.12 : hurt ? 0.1 : up ? 0 : 0.17 + 0.012 * breath,
    run ? 0.14 : fly ? 0.1 : 0.035, run ? phase * 2 : t * (fly ? 11 : 1.9), 0.94);

  const nx = hx + sin(lean) * (hip - neck), ny = neck + breath * 0.8;
  towel(c, nx - 11, ny - 1,
    run ? PI + 0.02 - 0.16 * pace : jump ? PI + 0.75 * rise * -1 : up ? PI * 0.56 : skid ? PI + 0.9 : hurt ? PI + 0.8 : PI * 0.62,
    run ? 0.015 : skid ? 0.1 : still ? -0.045 : 0,
    run ? 0.36 : fly ? 0.24 : 0.04, t * (run ? 13 + 8 * pace : fly ? 14 : 2.1), still ? 9 : 13);

  // Near arm swings against the near leg.
  const arms = run ? [1.6 + k * 1.05 * pace, 1.5 - k * 1.05 * pace] : jump ? (rise < 0 ? [-0.9, -0.55] : [-2.8, -0.35]) : up ? [-1.85, -1.3] : skid ? [2.7, 0.1] : hurt ? [-2.5, -0.5] : win ? [-2.1, -1.05] : [1.95 + 0.04 * breath, 1.1];
  const crook = run ? -1.25 * pace : jump || up || win ? -0.1 : hurt ? 0.4 : -0.35, reach = 31;
  arm(c, nx + 10, ny + 13, arms[1], crook, reach, true);
  leg(c, hx + 7, hip, feet[1][0], feet[1][1], feet[1][2], true);

  at(c, hx, hip, lean, 1 + breath * 0.012, 1, () => {
    inked(c, fur, 'M-24 9Q-33-14-15-42H16Q32-20 26 7 2 20-24 9Z');
    cut(c, shade, 'M-24 9Q-33-14-15-42H-6Q-21-18-11 13Z');
    cut(c, cream, 'M3 13Q24 11 25-8 21-28 11-40-6-12 3 13Z');
    cut(c, milk, 'M3 13Q24 11 25-8 24 2 6 5Z');
  });
  leg(c, hx - 6, hip, feet[0][0], feet[0][1], feet[0][2], false);
  knot(c, nx + 2, ny + 1, lean * 0.6);

  const look: Look = {
    eyes: hurt ? 'wince' : win ? 'shut' : up || (jump && rise > 0.3) ? 'wide' : still && t % 3.7 > 3.54 ? 'shut' : 'open',
    mouth: up || win || (jump && rise < 0.3) || (run && pace > 0.9) ? 'open' : hurt || skid ? 'grit' : 'smile',
    down: false,
    gaze: still ? (t % 7.4 > 5.6 ? -4 : 0.5) : 1,
    ears: run ? 0.6 * pace : jump || up ? 0.7 : hurt ? 1 : 0.05 * sin(t * 2.4),
  };
  at(c, nx + 5 + sin(lean) * 26, ny - 31 + breath * 1.1, lean * 0.5 + (run ? s * 0.035 : 0) + (up ? -0.22 : 0) + (jump ? -0.1 : 0), 0.96, 0.96, () => face(c, look));
  arm(c, nx - 8, ny + 14, arms[0], crook, reach, false);
  if (skid && !bare) for (let i = 0; i < 6; i++) {
    // Heels in.
    const u = wrap(t * 3.2 + i / 6, 1);
    faint(c, 1 - u, () => oval(c, i % 2 ? foam : aqua, 44 + u * 56, -4 - sin(u * PI * 0.8) * (24 + 20 * grain(i)), 10 - 6 * u));
  }
  if (hurt && !bare) for (let i = 0; i < 3; i++) glint(c, cos(t * 7 + i * 2.1) * 52, -128 + sin(t * 7 + i * 2.1) * 13, 12, gold);
  c.restore();
}


const red: Paint = ['#ff5c40', '#bf2f35', '#ffa27c'];
function crab(g: Brush, u: number) {
  const a = u * TAU;
  for (const far of [true, false]) for (let i = 0; i < 3; i++) {
    const f = a + i * 2.1 + (far ? PI : 0), x = -26 + i * 25, fx = x + (i - 1) * 9 + cos(f) * 9, fy = -max(0, -sin(f)) * 9;
    limb(g, far ? iron[1] : iron[0], 7, x, -28, x + (i - 1) * 12 + 2, -20, fx, fy - 3);
  }
  // Far claw, plate, dome, near claw.
  const claw = (x: number, y: number, s: number, open: number, paint: Paint) => at(g, x, y, 0, s, s, () => {
    at(g, 0, 0, -0.32 - open, 1, 1, () => solid(g, paint, 'M-8 6C-12-14 2-30 24-28 32-26 34-18 30-14 20-16 12-10 10 4Z', 5, 6));
    at(g, 0, 0, 0.18 + open, 1, 1, () => solid(g, paint, 'M-6-2C2-6 14-4 28-8 34-2 26 12 12 13 0 14-8 8-6-2Z', 5, 6));
  });
  limb(g, iron[1], 8, 34, -34, 48, -40);
  claw(48, -46, 0.72, 0.16 + 0.14 * sin(a * 2 + 1), [red[1], '#8a2230', red[0]]);
  solid(g, brass, 'M-50-34H48L40-18Q0-10-42-18Z', KEY, 7);
  solid(g, red, 'M-52-32C-54-66-28-82 0-82 28-82 52-66 50-32Q0-22-52-32Z', KEY, 11);
  cut(g, cream, 'M-14-81Q-26-56-22-28L-6-27Q-10-56 0-82Z');
  cut(g, '#d9b98c', 'M-22-28L-6-27-7-38-22.500-39Z');
  line(g, plum, 3.4, -14, -80, -23, -56, -22, -29);
  line(g, plum, 3.4, 0, -81, -9, -56, -6, -28);
  rivets(g, 3.4, -42, -40, -36, -56, 40, -40, 30, -34, 14, -33);
  limb(g, iron[0], 7, 16, -76, 16, -84);
  limb(g, iron[0], 7, 38, -70, 40, -78);
  lampEye(g, 40, -84, 11, 'cross');
  lampEye(g, 16, -88, 13.5, 'cross');
  line(g, plum, 4.500, 16, -52, 28, -56, 42, -50);
  limb(g, iron[0], 9, -40, -34, 26, -22, 38, -26);
  claw(40, -28, 0.94, 0.14 + 0.16 * sin(a * 2), red);
}

const blue: Paint = ['#2e9fdb', '#1a5f9e', '#8fe0f2'], tin: Paint = ['#fff4de', '#c9bfb4', '#ffffff'];
function gullWing(g: Brush, far: boolean) {
  const paint = far ? ([blue[1], '#123f72', blue[0]] as Paint) : blue;
  solid(g, paint, 'M-14 6C-26-6-52-10-88-6L-76 4-92 12-68 15-78 26-48 22-20 20Z', KEY, 7);
  if (far) return;
  for (const x of [-34, -52]) line(g, plum, 3, x, -5, x + 4, 18);
  rivets(g, 2.6, -24, 6, -43, 5, -62, 6);
}
function gull(g: Brush, u: number) {
  const f = sin(u * TAU);
  at(g, 6, -56, 0.72 * f + 0.5, 1, 1, () => gullWing(g, true));
  solid(g, blue, 'M-44-46L-78-58-68-42-80-30-44-32Z', KEY, 6);
  solid(g, tin, 'M-52-40C-44-64-6-70 14-68 22-84 48-86 58-68 64-46 44-20 8-16-26-14-46-24-52-40Z', KEY, 10);
  cut(g, red[0], 'M22-66C30-46 24-28 12-16L24-19C36-32 40-52 34-76Z');
  line(g, plum, 3, 20, -70, 28, -46, 12, -16);
  rivets(g, 2.8, -40, -38, -26, -28, -8, -24, 4, -30);
  solid(g, brass, 'M52-74Q78-74 86-62 80-56 72-58 62-60 54-58Z', 5, 5);
  solid(g, [brass[1], '#6d3420', brass[0]], 'M53-57Q68-57 76-54 68-46 54-48Z', 4.500, 4);
  lampEye(g, 44, -68, 11, 'cross');
  at(g, 2, -50, -0.75 * f + 0.1, 1, 1, () => gullWing(g, false));
}

const green: Paint = ['#58c944', '#23803f', '#c8f27a'];
function frog(g: Brush, up: number) {
  // up: 0 crouched on wound springs, 1 let go.
  const y = -up * 14;
  for (const far of [true, false]) {
    const x = far ? -14 : -32, top = -34 + y, foot0 = up * 26, low = foot0 - 6;
    for (let i = 0; i <= 5; i++) {
      const v = mix(top, low, i / 5), k = i % 2 ? 13 : -13;
      if (i) line(g, plum, 11, x - k, mix(top, low, (i - 1) / 5), x + k, v);
    }
    for (let i = 1; i <= 5; i++) {
      const v = mix(top, low, i / 5), k = i % 2 ? 13 : -13;
      line(g, far ? steel[1] : steel[0], 5, x - k, mix(top, low, (i - 1) / 5), x + k, v);
    }
    solid(g, far ? [green[1], '#155a34', green[0]] : green, `M${x - 22} ${foot0}Q${x - 20} ${foot0 - 12} ${x} ${foot0 - 12}L${x + 26} ${foot0 - 6}Q${x + 32} ${foot0} ${x + 24} ${foot0}Z`, 5, 5);
  }
  limb(g, green[1], 9, 30, -30 + y, 40, -14 + y + up * 8, 44, -4 + up * 6);
  at(g, 0, y, up ? -0.22 : 0, 1, 1, () => {
    solid(g, green, 'M-52-32C-58-66-28-88 8-88 44-88 62-66 58-44 54-22 20-14-10-16-36-18-50-20-52-32Z', KEY, 11);
    cut(g, cream, 'M57-46C54-26 24-18-8-19-20-20-30-22-36-26-6-24 36-28 57-46Z');
    line(g, plum, 5, -22, -36, 10, -32, 40, -38, 58, -52);
    for (const x of [-6, 10, 26]) line(g, plum, 3, x, -33 - (x > 20 ? 3 : 0), x + 1, -21);
    rivets(g, 3, -42, -44, -36, -60, -22, -74, -2, -80);
    oval(g, '#ff9a6a', -14, -46, 8, 5.500);
    solid(g, green, 'M20-78C18-100 48-102 50-82Q50-70 34-68 22-68 20-78Z', KEY, 6);
    solid(g, green, 'M-10-80C-14-106 24-110 25-86 26-72 10-68 2-70Q-8-72-10-80Z', KEY, 7);
    lampEye(g, 37, -86, 10.5, 'cross');
    lampEye(g, 9, -90, 13, 'cross');
  });
  limb(g, green[0], 10, 20, -30 + y, 28, -14 + y + up * 8, 30, -4 + up * 8);
}

const amber: Paint = ['#ffb52a', '#d9702a', '#fff09a'];
function puffer(g: Brush, u: number, spiky: boolean) {
  const a = u * TAU, r = spiky ? 46 : 41 + 1.2 * sin(a), paint: Paint = spiky ? ['#ff6a3c', '#c23436', '#ffc07a'] : amber;
  // Propeller for a tail.
  limb(g, iron[0], 9, -r + 4, 0, -r - 13, 0);
  at(g, -r - 14, 0, 0, 1, 0.3 + 0.7 * abs(cos(a)), () => solid(g, brass, 'M-4 0Q-13-24-2-28 8-22 4 0 8 22-2 28-13 24-4 0Z', 5, 4));
  const n = spiky ? 15 : 11;
  for (let i = 0; i < n; i++) {
    const b = (i / n) * TAU + 0.2;
    at(g, 0, 0, b, 1, 1, () => {
      if (spiky) {
        cut(g, steel[0], `M${r - 6}-9L${r + 20} 0 ${r - 6} 9Z`, plum, 5);
        cut(g, danger, `M${r + 8}-3.800L${r + 20} 0 ${r + 8} 3.800Z`);
        cut(g, steel[2], `M${r}-5L${r + 10}-1.500 ${r} 0Z`);
      } else ring(g, steel[0], r - 1, 0, 6, 5, 4.500);
    });
  }
  solid(g, paint, `M${-r} 0A${r} ${r} 0 1 1 ${r} 0 ${r} ${r} 0 1 1 ${-r} 0Z`, KEY, 11);
  g.save();
  g.beginPath();
  g.arc(0, 0, r - 3, 0, TAU);
  g.clip();
  cut(g, cream, `M-60 14Q0 34 60 10V60H-60Z`);
  cut(g, milk, `M-60 34Q0 48 60 26V60H-60Z`);
  line(g, plum, 3.4, -60, 14, -20, 24, 20, 22, 60, 10);
  for (const [x, y] of [[-24, -18], [-10, -30], [-32, 0]]) oval(g, paint[1], x, y, 5, 4);
  g.restore();
  rivets(g, 2.8, -34, 8, -14, 15, 6, 16, 26, 13);
  at(g, -12, 4, 0.3 * sin(a * 2) + 0.3, 1, 1, () => solid(g, paint, 'M0-9Q-22-14-28 2-18 12 0 8Z', 5, 5));
  if (spiky) {
    lampEye(g, 34, -10, 10, 'wild');
    lampEye(g, 9, -12, 13, 'wild');
    line(g, plum, 7, -6, -30, 18, -24);
    line(g, plum, 7, 46, -26, 28, -23);
    inked(g, '#7a1f2c', 'M14 10Q24 5 34 9 36 22 24 23 13 21 14 10Z', 4.500);
    cut(g, '#fffdf0', 'M17 10L22 9 20 14ZM27 8.500L32 9.500 29 14Z');
  } else {
    lampEye(g, 33, -8, 9.500, 'mild');
    lampEye(g, 9, -10, 12.5, 'mild');
    // Half asleep.
    cut(g, paint[0], 'M-5-10Q-5-25 9-25 23-25 23-10Q9-15-5-10ZM22-8Q22-20 33-20 44-20 44-8 33-12 22-8Z', plum, 4);
    ring(g, '#c4503a', 23, 12, 6.500, 5, 4.500);
  }
}
function thorns(g: Brush) {
  // Urchins. Dark, sharp and tipped with light, so that they read against any bank.
  for (const [cx, r, n, s] of [[-34, 26, 13, 3], [34, 28, 13, 7], [0, 36, 17, 1]]) {
    const cy = -r * 0.34;
    for (let i = 0; i < n; i++) {
      const a = PI + ((i + 0.5) / n) * PI, long = r * 1.32 + 12 * grain(i + s) + (r > 30 ? 16 : 6);
      at(g, cx, cy, a, 1, 1, () => {
        cut(g, '#a3204c', `M0-7L${long} 0 0 7Z`, plum, 5);
        cut(g, '#ff5a72', `M0-4L${long - 6}-0.500 0 0Z`);
        cut(g, '#ffe9d2', `M${long - 17}-2.400L${long - 1} 0 ${long - 17} 2.400Z`);
      });
    }
    g.save();
    g.beginPath();
    g.rect(-90, -90, 180, 90);
    g.clip();
    ring(g, '#7a1740', cx, cy, r, r, 5);
    oval(g, '#c02a55', cx - r * 0.14, cy - r * 0.16, r * 0.74);
    for (const [u, v] of [[-0.4, -0.4], [0.1, -0.55], [0.4, -0.1], [-0.1, -0.05]]) oval(g, '#ff7f8c', cx + u * r, cy + v * r, r * 0.09);
    g.restore();
  }
  line(g, plum, 5, -62, 0, 62, 0);
}

const pink: Paint = ['#ff6f91', '#c93a63', '#ffc2cc'];
function lilypad(g: Brush, press: number) {
  // A lotus on a brass coil. Origin at the foot; it opens away from the ground.
  const top = -58 + press * 34;
  solid(g, brass, 'M-44 0L-36-13H36L44 0Z', KEY, 5);
  rivets(g, 2.6, -26, -5, 0, -5, 26, -5);
  const n = 4, at0 = -13, gap = (top - at0) / n;
  for (const [w, ink] of [[13, plum], [6.500, steel[0]]] as const) for (let i = 0; i < n; i++) line(g, ink, w, i % 2 ? 24 : -24, at0 + gap * i, i % 2 ? -24 : 24, at0 + gap * (i + 1));
  at(g, 0, top, 0, 1 + press * 0.1, 1 - press * 0.25, () => {
    for (const [r, k, p] of [[-1.16, 0.92, 1], [1.16, 0.92, 1], [-0.72, 1.02, 0], [0.72, 1.02, 0]] as const) at(g, 0, 2, r, k, k, () => solid(g, p ? [pink[1], '#8f2450', pink[0]] : pink, 'M0 4C-17-6-15-28 0-42 15-28 17-6 0 4Z', 5, 6));
    solid(g, green, 'M-60-4Q-56-18 0-18 56-18 60-4 56 8 0 9-56 8-60-4Z', KEY, 7);
    cut(g, green[2], 'M-46-8Q-30-14 4-14-10-10-20-7Z');
    solid(g, ['#ffd23f', '#e8932b', '#fff3a6'], 'M-24-12Q-20-21 0-21 20-21 24-12 18-6 0-6-18-6-24-12Z', 4.500, 4);
  });
}

function jet(c: Brush, t: number) {
  // Two brass lips in the ground and the river let out between them.
  const flow = (t * 2.6) % 1;
  c.save();
  c.beginPath();
  c.rect(-84, -52, 168, 52);
  c.clip();
  cut(c, '#0f8fc0', 'M-84-22Q0-30 84-22V0H-84Z');
  cut(c, '#3fd6e6', 'M-84-22Q0-30 84-22V-10Q0-17-84-10Z');
  for (let i = -1; i < 4; i++) {
    const x = -84 + (i + flow) * 50, k = clamp(1.25 - abs(x + 20) / 95);
    faint(c, k, () => (cut2(c, x, '#0b6f9f', 5), cut2(c, x - 3, i % 2 ? '#fff6d0' : '#ffffff', 0)));
  }
  c.restore();
}
function cut2(c: Brush, x: number, ink: string, drop: number) {
  poly(c, ink, x, -24 + drop, x + 15, -24 + drop, x + 33, -11 + drop, x + 15, 1 + drop, x, 1 + drop, x + 17, -11 + drop);
}
function lips(g: Brush) {
  for (const s of [-1, 1]) at(g, s * 88, 0, 0, s, 1, () => {
    solid(g, brass, 'M-16 2L-13-24Q-8-32 2-30 10-28 10-20L12 2Z', KEY, 6);
    rivets(g, 2.8, -4, -20, -4, -8);
  });
  line(g, plum, 6, -96, 1, 96, 1);
  line(g, brass[0], 3, -76, -1, 76, -1);
}

// ── Things worth having ─────────────────────────────────────────────────────

function pearlPrint(g: Brush) {
  oval(g, plum, 0, 0, 34);
  oval(g, '#ffb9a8', 0, 0, 28);
  oval(g, '#ffe6d2', -2, -2, 25.5);
  oval(g, '#fffaf0', -4, -4, 21.5);
  arc(g, '#8fe9e4', 4.500, 0, 0, 23.5, PI * 0.42, PI * 0.86);
  arc(g, '#ff9aa0', 3.5, 0, 0, 24, PI * 0.06, PI * 0.34);
  oval(g, '#ffffff', -10, -11, 8.5, 7);
  oval(g, '#ffffff', 2, -17, 3, 2.5);
}
function pearl(c: Brush, x: number, t: number) {
  halo(c, '#fff6d8', 0, 0, 52);
  print(c, 'pearl', -36, -36, 72, 72, pearlPrint, 0.25);
  // One light runs down a whole row of them.
  const u = wrap(t * 0.8 - x * 0.0045, 1);
  if (u < 0.22) glint(c, -12, -14, 26 * sin((u / 0.22) * PI), '#ffffff');
}
function shellPrint(g: Brush) {
  const fan = 'M-12 60L-19 46Q-64 26-60-10-50-14-46-32-32-32-26-48-10-44 0-54 10-44 26-48 32-32 46-32 50-14 60-10 64 26 19 46L12 60Z';
  solid(g, ['#ffbe34', '#d9772a', '#fff0a0'], fan, KEY, 9);
  for (const [x, y] of [[-46, -6], [-32, -24], [-16, -36], [0, -41], [16, -36], [32, -24], [46, -6]]) line(g, '#c9662a', 3.6, x * 0.24, 42, x, y);
  line(g, plum, 4, -17, 46, 17, 46);
}
function bigPearl(c: Brush, t: number) {
  halo(c, '#ffe27a', 0, 0, 128 + 8 * sin(t * 2.6));
  at(c, 0, 0, t * 0.5, 1, 1, () => faint(c, 0.75, () => {
    c.fillStyle = '#fff3b8';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10, q = i % 2 ? 96 : 78;
      c.moveTo(cos(a - 0.09) * 56, sin(a - 0.09) * 56);
      c.lineTo(cos(a) * q, sin(a) * q);
      c.lineTo(cos(a + 0.09) * 56, sin(a + 0.09) * 56);
    }
    c.fill();
  }));
  at(c, 0, 3 * sin(t * 2.2), 0, 1, 1, () => {
    print(c, 'shell', -70, -62, 140, 128, shellPrint, 0.25);
    at(c, 0, 8, 0, 1.06, 1.06, () => print(c, 'pearl', -36, -36, 72, 72, pearlPrint, 0.3));
    const u = wrap(t * 0.55, 1);
    if (u < 0.3) glint(c, -12, -6, 34 * sin((u / 0.3) * PI), '#ffffff');
  });
}
function bubblePrint(g: Brush, r: number, clear = false) {
  if (!clear) oval(g, '#d5fffa40', 0, 0, r);
  const w = g.createRadialGradient(0, 0, r * (clear ? 0.74 : 0.55), 0, 0, r);
  w.addColorStop(0, clear ? '#a6fff400' : '#ffffff00');
  w.addColorStop(1, clear ? '#a6fff48c' : '#a6fff4b0');
  oval(g, w, 0, 0, r);
  arc(g, plum, 9, 0, 0, r, 0, TAU);
  arc(g, foam, 5, 0, 0, r, 0, TAU);
  arc(g, '#ffb3c2', 5, 0, 0, r * 0.84, PI * 0.1, PI * 0.42);
  arc(g, '#ffe58a', 5, 0, 0, r * 0.84, PI * 0.5, PI * 0.68);
  arc(g, '#ffffff', 7, 0, 0, r * 0.74, PI * 1.08, PI * 1.42);
  oval(g, '#ffffff', r * 0.04, -r * 0.74, r * 0.08);
}
function wobble(c: Brush, t: number, draw: () => void) {
  const k = 0.045 * sin(t * 3.6);
  at(c, 0, 0, 0, 1 + k, 1 - k, draw);
}
// The bubble-shield: a gold shell afloat in it on the bank, and only the bubble once it is on him.
function shield(c: Brush, a: RushActor, t: number) {
  if (a.w > 36 || a.pose === 'worn') {
    // Round wherever he was just drawn, which on a loop is not where his feet are.
    const r = max(a.w, a.h) * 2.44, dx = (him.x - a.x - a.w / 2) * 4, dy = (him.y - a.y - a.h / 2) * 4;
    if (him.t === t && hypot(dx, dy) < 200) c.translate(dx, dy);
    wobble(c, t * 1.5, () => at(c, 0, 0, 0, r / 62, r / 62, () => print(c, 'clear', -68, -68, 136, 136, (g) => bubblePrint(g, 62, true), 0.44)));
    const u = wrap(t * 0.7, 1);
    if (u < 0.4) glint(c, r * 0.6, -r * 0.6, 22 * sin((u / 0.4) * PI), '#ffffff');
    return;
  }
  halo(c, '#8ffff0', 0, 0, 104);
  at(c, 0, 4 * sin(t * 2.4), 0, 1, 1, () => {
    at(c, 0, 0, 0.12 * sin(t * 1.7), 0.56, 0.56, () => print(c, 'shell', -70, -62, 140, 128, shellPrint, 0.25));
    wobble(c, t, () => print(c, 'worn', -68, -68, 136, 136, (g) => bubblePrint(g, 62), 0.36));
  });
}

// ── Places on the way ───────────────────────────────────────────────────────

// A clam on a mooring post. It opens for whoever gets this far.
function postPrint(g: Brush) {
  cut(g, '#3b1c2640', 'M-44 2Q0-10 44 2Z');
  solid(g, ['#b8713a', '#7c422b', '#f0b368'], 'M-15 0L-12-146H12L16 0Z', KEY, 7);
  for (const [x, y, h] of [[-3, -120, 34], [4, -66, 26], [-5, -34, 20]]) line(g, '#7c422b', 3, x, y, x + 1, y + h);
  for (const y of [-92, -84, -76]) line(g, plum, 11, -14, y, 15, y - 3), line(g, paper, 6, -14, y, 15, y - 3);
  solid(g, ['#8fa6a4', '#5c7079', '#d5e4d8'], 'M-36 1Q-38-16-20-18-14-28 2-22 10-32 24-22 38-20 36 1Z', KEY, 7);
}
function post(c: Brush, lit: boolean, t: number) {
  print(c, 'post', -48, -152, 96, 160, postPrint, 0.25);
  if (lit) {
    halo(c, '#ffe9a0', 0, -176, 130 + 8 * sin(t * 3));
    // Pennant.
    const j = chain(6, 14, 0.08, 0, 0.3, t * 9), w = [17, 15, 12.5, 10, 6.500, 1.5];
    at(c, 12, -122, 0, 1, 1, () => {
      strip(c, j, w, 1, -1);
      c.fillStyle = cloth;
      c.fill();
      strip(c, j, w, 0.35, -0.35, 0, 5);
      c.fillStyle = cream;
      c.fill();
      strip(c, j, w, 1, -1);
      c.lineWidth = KEY;
      c.strokeStyle = plum;
      c.stroke();
    });
  }
  const dull: Paint = ['#8fb0b4', '#5b7c8c', '#dcf0e8'], bright: Paint = ['#ff8a78', '#d3485a', '#ffd3bd'];
  const upper = (g: Brush, p: Paint) => {
    solid(g, p, 'M-42 0Q-50-22-32-28-28-44-13-41 0-54 13-41 28-44 32-28 50-22 42 0 0 12-42 0Z', KEY, 8);
    for (const x of [-26, -13, 0, 13, 26]) line(g, p[1], 3.4, x * 0.45, 0, x, -31 + abs(x) * 0.42);
  };
  at(c, 0, -156, 0, 1, 1, () => {
    if (lit) {
      at(c, -10, -16, -0.5, 1, 1, () => print(c, 'clam1', -56, -60, 112, 76, (g) => (upper(g, bright), cut(g, '#ffe3d2', 'M-33-2Q-38-18-24-22-20-33-10-31 0-40 10-31 20-33 24-22 38-18 33-2 0 6-33-2Z')), 0.25));
      at(c, 0, -12 + 1.5 * sin(t * 3), 0, 0.72, 0.72, () => print(c, 'pearl', -36, -36, 72, 72, pearlPrint, 0.25));
      glint(c, 14, -30, 13 + 4 * sin(t * 5), '#ffffff');
    } else at(c, 0, -4, 0, 1, 1, () => print(c, 'clam0', -56, -60, 112, 76, (g) => upper(g, dull), 0.25));
    print(c, lit ? 'lip1' : 'lip0', -52, -12, 104, 40, (g) => solid(g, lit ? bright : dull, 'M-44-6Q0 10 44-6 46 18 14 22H-14Q-46 18-44-6Z', KEY, 7), 0.25);
  });
}

// The finish: a wind-wheel of shells as big as a cart. It idles until somebody wins.
let cheer = -9;
function goal(c: Brush, done: boolean, t: number) {
  if (done) cheer = t;
  print(c, 'mast', -72, -260, 144, 268, (g) => {
    cut(g, '#3b1c2640', 'M-68 3Q0-12 68 3Z');
    solid(g, ['#fff1d2', '#d3a985', '#ffffff'], 'M-11 0V-248H11V0Z', KEY, 6);
    for (let i = 0; i < 6; i++) poly(g, cloth, -8, -20 - i * 38, 8, -34 - i * 38, 8, -14 - i * 38, -8, 0 - i * 38);
    line(g, '#7a163044', 5, 7, -4, 7, -244);
    solid(g, ['#b8713a', '#7c422b', '#f0b368'], 'M-58 2L-50-26H50L58 2Z', KEY, 7);
    line(g, plum, 4, -22, -26, -25, 2);
    line(g, plum, 4, 22, -26, 25, 2);
    rivets(g, 3, -38, -13, 0, -13, 38, -13);
  }, 0.25);
  // Ribbons off the mast.
  for (const [y, k, ink] of [[-118, 0, gold], [-92, 1.4, '#2fb8c4']] as const) at(c, 6, y, 0, 1, 1, () => {
    const j = chain(7, 13, 0.1 + k * 0.08, 0, done ? 0.42 : 0.26, t * (done ? 13 : 5) + k), w = [9, 9, 8.5, 8, 7, 5.500, 3];
    strip(c, j, w, 1, -1);
    c.fillStyle = ink;
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = plum;
    c.stroke();
  });
  const y = -236, turn = done ? t * 8 : t * 0.7;
  if (done) {
    halo(c, '#ffe27a', 0, y, 230 + 14 * sin(t * 9));
    faint(c, 0.4, () => oval(c, '#fff6cf', 0, y, 108));
  }
  at(c, 0, y, turn, 1, 1, () => print(c, 'wheel', -104, -104, 208, 208, (g) => {
    const inks: Paint[] = [['#ff6f58', '#c93a45', '#ffb59a'], ['#fff1d2', '#d9b18c', '#ffffff'], ['#35c3cc', '#1c86a3', '#a5f2ea'], ['#ffc83d', '#dd8229', '#fff0a0']];
    for (let i = 0; i < 8; i++) at(g, 0, 0, (i * TAU) / 8, 1, 1, () => {
      solid(g, inks[i % 4], 'M0 0C-12-28-10-66 16-94 44-88 54-58 38-32 28-16 14-6 0 0Z', KEY, 8);
      line(g, inks[i % 4][1], 3, 8, -20, 20, -78);
      line(g, inks[i % 4][1], 3, 12, -16, 38, -62);
    });
  }, 0.25));
  at(c, 0, y, 0, 0.74, 0.74, () => (print(c, 'pearl', -36, -36, 72, 72, pearlPrint, 0.25)));
  if (done) for (let i = 0; i < 16; i++) {
    // Paper in the air.
    const u = wrap(t * 0.55 + grain(i), 1), a = grain(i + 9) * TAU, q = 90 + 150 * sqrt(u);
    faint(c, 1.4 * (1 - u), () => at(c, cos(a) * q, y + sin(a) * q * 0.8 + 170 * u * u, t * 5 + i, 1, sin(t * 9 + i * 2), () => poly(c, [gold, cloth, '#35c3cc', '#ffffff'][i % 4], -9, -6, 9, -6, 9, 6, -9, 6)));
  }
}

// ── The pike ────────────────────────────────────────────────────────────────
// Half life size, feet at the origin, facing right. He flies a bathtub: two ducted fans, a
// glass drum of other people's pearls, and a key the size of a door. Shut tight he is safe.
// Open, the belly hatch hangs down and the side panel swings away, and both of them glow.

const half = 0.5;
const enamels: Partial<Record<RushTheme, Paint>> = { cliffs: ['#1f9ea6', '#12626f', '#8fe6d6'], moonfalls: ['#ff6145', '#a82a40', '#ffb08a'], reeds: ['#ff6145', '#a82a40', '#ffb08a'] };
const olive: Paint = ['#7fb03c', '#3c6f3c', '#d9ea72'];
function hull(g: Brush, open: boolean, broken: boolean) {
  const paint = enamels[theme] ?? (['#1f9ea6', '#12626f', '#8fe6d6'] as Paint);
  // Stern pipes, each ending in a curl.
  for (const [x, h, r] of [[-92, 62, 13], [-72, 46, 10]]) at(g, x, -78, 0, 1, 1, () => (curl(g, plum, h, r, 17, -1, 1.1), curl(g, brass[0], h, r, 10.500, -1, 1.1), at(g, -1.5, -1, 0, 1, 1, () => curl(g, brass[2], h, r, 2.6, -1, 1.1))));
  solid(g, paint, 'M-116-80Q-122-34-86-24H76Q114-30 122-80Z', 3.4, 9);
  cut(g, cream, 'M-114-58Q-110-48-104-41H104Q112-48 116-58Z');
  cut(g, milk, 'M-108-46Q-107-43-104-41H104Q109-46 112-51Z');
  line(g, plum, 2.2, -114, -58, 116, -58);
  line(g, plum, 2.2, -103, -41, 104, -41);
  for (const x of [-60, 14, 70]) line(g, plum, 2, x, -78, x + 2, -26);
  rivets(g, 1.9, -104, -68, -86, -68, -68, -68, -48, -68, -30, -68, 26, -68, 44, -68, 60, -68, 82, -68, 102, -68, -80, -32, -66, -32, 64, -32, 80, -32);
  // Teeth painted on the prow. He did those himself.
  cut(g, plum, 'M78-55H117Q113-46 106-41H84Z');
  for (let i = 0; i < 4; i++) cut(g, '#fffdf0', `M${84 + i * 8}-54h7l-3.500 7ZM${87 + i * 5.500}-42h5l-2.500-6Z`);
  // Gunwale.
  line(g, plum, 13, -114, -81, 120, -81);
  line(g, brass[0], 8, -114, -81, 120, -81);
  line(g, brass[2], 2.4, -112, -83.5, 116, -83.5);
  if (open) {
    // The flank: works showing, and warm to look at.
    cut(g, plum, 'M-38-74H36V-32H-38Z');
    cut(g, '#ffdf6a', 'M-34-70H32V-36H-34Z');
    cut(g, '#fff6c8', 'M-30-66H28V-52Q0-46-30-52Z');
    gear(g, -16, -50, 15, 9, '#e8872e', plum);
    gear(g, 9, -58, 11, 8, '#c9562f', plum);
    gear(g, 18, -42, 8, 7, '#e8872e', plum);
    solid(g, paint, 'M36-74L56-86 60-46 36-32Z', 3, 5);
    rivets(g, 1.8, 50, -78, 53, -52, 41, -42);
  } else {
    solid(g, paint, 'M-36-73H34V-34H-36Z', 2.8, 5);
    rivets(g, 1.9, -30, -67, 28, -67, -30, -40, 28, -40);
    ring(g, brass[0], -1, -53, 13, 13, 2.8);
    ring(g, '#134d5c', -1, -53, 9, 9, 2);
    cut(g, '#7ff0e4', 'M-7-55Q-5-61 1-61L-5-50Z');
  }
  if (broken) {
    line(g, plum, 3, -96, -76, -84, -60, -92, -50, -78, -36);
    line(g, plum, 3, 64, -76, 56, -62, 66, -52);
    cut(g, plum, 'M-58-32L-46-46-40-34-30-40-34-26H-54Z');
  }
}
function hatch(g: Brush, open: boolean) {
  const paint = enamels[theme] ?? (['#1f9ea6', '#12626f', '#8fe6d6'] as Paint);
  if (!open) {
    solid(g, brass, 'M-44-26H44L32-8H-32Z', 3, 5);
    rivets(g, 1.9, -30, -18, -10, -18, 10, -18, 30, -18);
    return;
  }
  // The belly, hanging open.
  cut(g, plum, 'M-46-28H46L40-12H-40Z');
  cut(g, '#ffdf6a', 'M-41-26H41L36-15H-36Z');
  cut(g, '#fffbe0', 'M-34-25H34L30-19H-30Z');
  at(g, -46, -25, 0.6, 1, 1, () => solid(g, paint, 'M-3-5H30Q35-5 35 0 35 5 30 5H-3Z', 3, 3));
  at(g, 46, -25, PI - 0.6, 1, 1, () => solid(g, paint, 'M-3-5H30Q35-5 35 0 35 5 30 5H-3Z', 3, 3));
}
function pikeHead(g: Brush, mood: 'cross' | 'wild' | 'out') {
  solid(g, olive, 'M-36 34C-50 2-38-30-2-38 22-44 40-36 54-28L112-15Q122-8 113-1L58 5 14 14 6 36Z', 3.4, 8);
  // Bars and speckles, the way a pike wears them.
  for (const [x, y, w] of [[-20, -8, 9], [-26, 8, 8], [-4, 2, 7], [30, -20, 7], [46, -16, 6], [60, -14, 5], [75, -11, 4], [-10, -24, 7]]) oval(g, olive[1], x, y, w * 0.62, w * 0.42);
  cut(g, '#f2dc8c', 'M58 5L14 14 10 24Q34 12 113-1 86-2 58 5Z');
  line(g, plum, 2.4, 100, -10, 104, -9);
  line(g, plum, 3, 112, -1, 58, 5, 14, 14);
  for (let i = 0; i < 8; i++) cut(g, '#fffdf0', `M${34 + i * 9.500} ${8 - i * 1.150}l7-0.900-2.600 ${i % 3 ? 8 : 13}Z`, plum, 1.8);
  // Gill, and a monocle on a chain.
  line(g, plum, 3, -16, 26, -22, 8, -14, -8);
  ring(g, brass[0], 14, -18, 16, 16, 3);
  lampEye(g, 14, -18, 11.5, mood === 'out' ? 'out' : mood);
  if (mood === 'cross') cut(g, olive[1], 'M-6-32Q12-38 32-22L30-16Q12-26-5-24Z', plum, 2.4);
  // Crown. A jam-tin, cut with shears.
  at(g, -10, -38, -0.24, 1, 1, () => {
    solid(g, ['#ffc83d', '#d97f28', '#fff2a6'], 'M-20 6L-25-18-13-7-7-24 0-8 9-24 13-7 25-16 20 6Q0 12-20 6Z', 3, 5);
    for (const [x, y] of [[-25, -19], [-7, -25], [9, -25], [25, -17]]) ring(g, '#fff6ec', x, y, 3.4, 3.4, 2);
  });
}
function pikeJaw(g: Brush) {
  solid(g, ['#5f9438', '#2f5b38', '#b4d65a'], 'M-18 0Q-8 18 18 18L92 6Q104 0 94-7L46-3 10 2Z', 3.2, 6);
  cut(g, '#f2dc8c', 'M-8 9Q4 15 18 14.500L88 3 94-3 60 4 18 9Z');
  for (let i = 0; i < 6; i++) cut(g, '#fffdf0', `M${28 + i * 11}-0.500l7-0.600-3.400-${i % 2 ? 11 : 8}Z`, plum, 1.8);
}
// The winch is flown by a tin heron, all beak, with a drum of rope where the pike keeps pearls.
const heron: Paint = ['#fff1d8', '#d3a98c', '#ffffff'], beak: Paint = ['#ffb02e', '#cf6a28', '#ffe89a'], crest: Paint = ['#ff5a48', '#b52a40', '#ffa58c'];
function heronHead(g: Brush, mood: 'cross' | 'wild' | 'out') {
  for (const [r, k] of [[-0.86, 1], [-0.52, 1.16], [-0.18, 1.02]]) at(g, -24, -26, r, k, k, () => solid(g, crest, 'M10-6C-6-16-26-14-46-24-38-2-20 10 8 8Z', 3, 5));
  solid(g, heron, 'M-36 34C-52 4-40-32-4-38 24-42 44-30 52-16L58 6 14 14 6 36Z', 3.4, 9);
  solid(g, beak, 'M46-20Q74-18 116-3 122 1 114 4L52 9Q40-4 46-20Z', 3.2, 5);
  line(g, brass[1], 2.4, 62, -9, 78, -5);
  rivets(g, 1.9, -26, 14, -24, 26, -8, 22, 40, -20);
  line(g, plum, 2.6, -30, 6, -14, 9, 4, 6);
  // Flying goggles, the one thing it was proud of.
  line(g, plum, 11, -34, -20, 8, -16);
  line(g, '#2f8f98', 6, -34, -20, 8, -16);
  ring(g, brass[0], 20, -14, 18, 18, 3);
  lampEye(g, 20, -14, 12.5, mood === 'out' ? 'out' : mood);
  if (mood === 'cross') cut(g, crest[0], 'M0-30Q18-38 40-20L37-13Q20-27 1-22Z', plum, 2.4);
}
const heronJaw = (g: Brush) => solid(g, beak, 'M-14 0Q-6 15 16 14L98 3Q104-1 96-4L46-2 10 2Z', 3.2, 5);
function ropeDrum(g: Brush) {
  // Wound on in a hurry, and not by anyone who had done it before.
  solid(g, ['#e0b070', '#a06a3a', '#ffe3ae'], 'M-26-4V-50H26V-4Z', 3.2, 6);
  for (let i = 0; i < 6; i++) line(g, '#8a5630', 2.6, -26, -8 - i * 8, 26, -13 - i * 8);
  for (const x of [-30, 30]) solid(g, brass, `M${x - 6} 0V-56Q${x}-62 ${x + 6}-56V0Z`, 3.2, 4);
  line(g, plum, 11, -36, 0, 36, 0);
  line(g, brass[0], 6, -36, 0, 36, 0);
  ring(g, brass[2], 0, -28, 8, 8, 3);
  line(g, plum, 6, 0, -28, 15, -40);
}
function fan(c: Brush, x: number, y: number, t: number, power: number) {
  at(c, x, y, 0, 1, 1, () => {
    // Air going down.
    for (let i = 0; i < 4; i++) {
      const u = wrap(t * 2.6 + i / 4, 1);
      faint(c, (1 - u) * 0.65 * power, () => arc(c, foam, 3, 0, 8 + u * 34, 20 + u * 10, PI * 0.2, PI * 0.8));
    }
    faint(c, 0.6, () => oval(c, foam, 0, 7, 26, 4));
    const k = cos(t * 31);
    line(c, plum, 7, -24 * k, 7, 24 * k, 7);
    line(c, steel[0], 3.4, -22 * k, 7, 22 * k, 7);
    print(c, 'duct', -36, -22, 72, 34, (g) => (solid(g, brass, 'M-31-15Q0-22 31-15L27 5Q0 11-27 5Z', 3, 6), rivets(g, 1.8, -20, -7, -7, -5, 7, -5, 20, -7), line(g, plum, 2, -29, -12, 0, -9, 29, -12)), half);
  });
}
// Squatting, he puts up a canopy and the thorns stand on it. The game draws those thorns itself,
// straight after him; seeing them there is how he knows to duck, one frame later.
const post4 = [-112, -44, 44, 112];
const machine = { x: 0, top: 0, t: -1, crest: -1 };
function canopy(g: Brush) {
  for (const x of post4) line(g, plum, 11, x, -84, x, -160), line(g, brass[0], 6, x, -84, x, -160), line(g, brass[2], 2, x - 1.5, -84, x - 1.5, -160);
  cut(g, plum, 'M-140-176H140L136-150H-136Z');
  cut(g, '#fff1d2', 'M-136-172H136L133-154H-133Z');
  g.save();
  g.clip(new Path2D('M-136-172H136L133-154H-133Z'));
  for (let i = -5; i < 7; i++) cut(g, danger, `M${i * 30 - 24}-174H${i * 30 - 9}L${i * 30 - 23}-152H${i * 30 - 38}Z`);
  g.restore();
  line(g, '#ffffff99', 2, -134, -170, 134, -170);
}
function pike(c: Brush, a: RushActor, t: number) {
  const { pose } = a, open = pose === 'idle', warn = pose === 'warn', charge = pose === 'charge', hurt = pose === 'hurt', dead = pose === 'dead';
  const winch = theme === 'cliffs';
  const low = open && t >= machine.crest && t - machine.crest < 0.06; // squatting under its thorns
  const shut = !open, bob = dead || low ? 0 : 2.4 * sin(t * 2.6), gasp = sin(t * (open ? 6 : 3));
  c.save();
  if (warn) c.translate(1.8 * sin(t * 61), 1.2 * sin(t * 47));
  if (hurt) c.translate(3 * sin(t * 50), 0), c.rotate(-0.07);
  if (dead) c.rotate(-0.16 + 0.02 * sin(t * 9)), c.translate(-6, 4);
  c.translate(0, bob);
  if (charge) c.rotate(0.05);
  // Smoke first: it hangs behind him.
  for (let i = 0; i < 6; i++) {
    const u = wrap(t * (warn || charge ? 1.1 : 0.5) + i / 6, 1), black = dead || hurt;
    faint(c, sin(u * PI) * (black ? 0.85 : 0.7), () => oval(c, black ? '#4a3a4c' : '#fff6e2', -118 - u * 30 + (i % 2) * 24, -140 - u * 56, 6 + 15 * u, 5 + 12 * u));
  }
  at(c, -116, -66, -PI / 2 - 0.12, 1, 1, () => key(c, 0, 0, 0, 1.15, dead ? 0.4 : t * (charge ? 9 : warn ? 14 : open ? 1.4 : 4)));
  // The drum of pearls.
  at(c, -36, -84, 0, 1, 1, () => {
    if (open) halo(c, '#ffe27a', 0, -20, 58);
    print(c, winch ? 'spool' : dead ? 'drum0' : 'drum', -42, -64, 84, 70, (g) => {
      if (winch) return ropeDrum(g);
      cut(g, '#c9fff466', 'M-34 0V-24Q-34-58 0-58 34-58 34-24V0Z', plum, 3.2);
      for (let i = 0; i < (dead ? 5 : 19); i++) {
        const row = i < 6 ? 0 : i < 11 ? 1 : i < 16 ? 2 : 3, at0 = i - [0, 6, 11, 16][row];
        const x = -25 + row * 5 + at0 * 10.2, y = -6 - row * 8.6;
        ring(g, '#fff3e6', x, y, 5.6, 5.6, 1.8);
        oval(g, '#ffb9a8', x + 1.2, y + 1.6, 3.2);
        oval(g, '#ffffff', x - 1, y - 1, 3);
      }
      cut(g, '#ffffff90', 'M-28-20Q-28-48-6-52-20-42-20-18Z');
      line(g, plum, 11, -36, 0, 36, 0);
      line(g, brass[0], 6, -36, 0, 36, 0);
      if (dead) line(g, plum, 2.6, 6, -56, -2, -40, 8, -28, 2, -14);
    }, half);
  });
  if (low) {
    for (const x of [-92, 0, 92]) faint(c, 0.75 + 0.25 * sin(t * 9), () => halo(c, danger, x, -188, 74));
    print(c, 'canopy', -144, -180, 288, 102, canopy, half);
  }
  // Neck, with the best of the haul round it.
  const nod = dead ? 0.42 : open ? 0.14 + 0.05 * gasp : hurt ? -0.35 : warn ? -0.2 : charge ? 0.02 : 0.03 * sin(t * 2), hy = -126 + (low ? 37 + 2 * gasp : open ? 7 + 2 * gasp : dead ? 14 : 0);
  at(c, 0, low ? 30 : 0, 0, 1, 1, () => print(c, `neck${winch}`, -16, -134, 84, 60, (g) => {
    if (winch) {
      // Jointed, like the arm of a crane.
      for (const [x0, y0, x1, y1] of [[4, -78, 34, -100], [34, -100, 18, -124]]) line(g, plum, 22, x0, y0, x1, y1), line(g, heron[0], 15, x0, y0, x1, y1), line(g, heron[1], 4, x0 + 3, y0 + 4, x1 + 3, y1 + 4);
      ring(g, brass[0], 34, -100, 10, 10, 3);
      return;
    }
    solid(g, olive, 'M-8-78Q-10-122 14-130H46Q58-104 56-78Z', 3.4, 9);
    cut(g, '#f2dc8c', 'M40-126Q56-104 53-80H36Q44-104 40-126Z');
    for (const [x, y] of [[4, -98], [14, -112], [18, -92]]) oval(g, olive[1], x, y, 5, 3.4);
  }, half));
  at(c, 10, hy, nod, 1, 1, () => {
    const bite = dead ? 0.36 : open ? 0.3 + 0.08 * gasp : warn ? 0.62 + 0.06 * sin(t * 30) : hurt ? 0.7 : charge ? 0.12 + 0.12 * abs(sin(t * 16)) : 0.12;
    cut(c, '#8e1f2c', 'M-4 14L58 6 66 14 20 28Z');
    if (open || dead) at(c, 34, 14, 0.5 + 0.06 * gasp, 1, 1, () => cut(c, '#ff7a72', 'M-14-5Q14-8 26 4 30 14 20 14 2 10-14 6Z', plum, 2.6));
    at(c, 4, 14, bite, 1, 1, () => print(c, `jaw${winch}`, -24, -20, 128, 44, winch ? heronJaw : pikeJaw, half));
    const mood = hurt || dead ? 'out' : warn ? 'wild' : 'cross';
    print(c, `${winch ? 'heron' : 'pike'}${mood}`, -84, -72, 212, 116, (g) => (winch ? heronHead : pikeHead)(g, mood), half);
    if (!winch) for (let i = 0; i < 6; i++) {
      const u = i / 5;
      at(c, -30 + u * 46, 38 + 13 * sin(u * PI) + sin(t * 6 + i) * 0.8, 0, 0.17, 0.17, () => print(c, 'pearl', -36, -36, 72, 72, pearlPrint, 0.25));
    }
  });
  fan(c, -96, -10, t, dead || low ? 0 : charge ? 1.5 : 1);
  fan(c, 100, -10, t + 0.3, dead || low ? 0 : charge ? 1.5 : 1);
  if (open) {
    if (!low) halo(c, '#ffe27a', 0, -14, 72 + 7 * sin(t * 8));
  }
  print(c, `hull${theme}${low}${open}${dead}`, -136, -166, 270, 172, (g) => (hatch(g, open && !low), hull(g, low, dead)), half);
  if (low) {
    // The way in, pulsing round the edge and clear in the middle.
    faint(c, 0.6 + 0.4 * sin(t * 8), () => {
      c.lineWidth = 5;
      c.strokeStyle = '#ffe45c';
      c.strokeRect(-40, -76, 78, 46);
    });
    faint(c, 0.2, () => halo(c, '#ffe27a', -2, -53, 60));
  }
  // His hand on the gunwale.
  print(c, `fin${winch}`, 40, -100, 50, 40, (g) => solid(g, winch ? heron : ['#f0a23c', '#b85a2c', '#ffe08a'], 'M48-88Q60-98 76-90 86-84 82-74 78-80 74-73 70-79 65-71 61-78 55-70Q46-78 48-88Z', 3, 5), half);
  if (shut && !dead) {
    // Warning lamp.
    const on = warn ? sin(t * 26) > 0 : charge;
    ring(c, on ? danger : '#7a2438', 88, -92, 7, 7, 3);
    if (on) halo(c, danger, 88, -92, 34), oval(c, '#ffe3e6', 86, -94, 2.8);
  }
  if (open) for (let i = 0; i < 3; i++) {
    // Out of puff.
    const u = wrap(t * 1.4 + i / 3, 1);
    faint(c, 1 - u, () => oval(c, '#ffffff', 124 + u * 26, -112 - u * 16 + i * 6, 3 + 6 * u));
  }
  if (charge) for (let i = 0; i < 5; i++) faint(c, 0.7, () => line(c, foam, 3, -150 - 22 * grain(i + floor(t * 20)), -120 + i * 24, -190 - 50 * grain(i + 7 + floor(t * 20)), -120 + i * 24));
  if (dead || hurt) for (let i = 0; i < 4; i++) glint(c, 40 + cos(t * 5 + i * 1.57) * 56, -176 + sin(t * 5 + i * 1.57) * 12, 9, gold);
  c.restore();
}

function ironBall(g: Brush) {
  for (let i = 0; i < 10; i++) at(g, 0, 0, (i * TAU) / 10, 1, 1, () => {
    cut(g, steel[0], 'M52-15L92 0 52 15Z', plum, KEY);
    cut(g, steel[2], 'M56-9L76-1.500 56-1Z');
    cut(g, danger, 'M76-5.500L90 0 76 5.500Z');
  });
  oval(g, plum, 0, 0, 67);
  oval(g, iron[1], 0, 0, 61);
  oval(g, iron[0], -5, -6, 54);
  line(g, plum, 5, -58, 14, 0, 26, 58, 14);
  rivets(g, 5, -44, 26, -16, 34, 16, 34, 44, 26, -40, -30, 0, -50, 40, -30);
  // The pike's face on it, naturally.
  cut(g, paper, 'M-30-10Q-20-26 2-24L36-12Q42-6 34 0L2 6 6 12-18 16-30 8-42 14-38-2Z');
  oval(g, plum, -6, -12, 4.500);
}
function clawPrint(g: Brush, open: boolean) {
  const a = open ? 0.34 : 0.08;
  for (const s of [-1, 1]) at(g, s * 20, -34, s * -a, s, 1, () => solid(g, ['#ff6145', '#a82a40', '#ffb08a'], 'M-12-12Q34-22 48 22 54 72 14 118 8 92 16 74 22 44 2 30-14 18-12-12Z', KEY, 8));
  for (const s of [-1, 1]) at(g, s * 20, -34, s * -a, s, 1, () => (rivets(g, 4, 18, 0, 36, 28), cut(g, danger, 'M14 118Q9 102 12 88L22 92Z')));
  solid(g, brass, 'M-34-66H34L28-24Q0-12-28-24Z', KEY, 8);
  rivets(g, 4, -18, -46, 0, -44, 18, -46);
  ring(g, iron[0], 0, -34, 9, 9, 5);
  solid(g, iron, 'M-15-88H15V-64H-15Z', KEY, 6);
}
// A spout out of the deck. Sections stack: each one's head is drowned by the next one's foot.
function geyser(c: Brush, a: RushActor, t: number) {
  const w = a.w * 2, h = a.h * 4, y0 = a.y * 4;
  if (a.h < 30) {
    // Only a boil in the boards, so far.
    halo(c, '#ffffff', 0, -20, w * 1.1);
    cut(c, plum, 'M-88 3Q-84-14 0-16 84-14 88 3Z');
    cut(c, '#2bb6d6', 'M-80 2Q-74-9 0-11 74-9 80 2Z');
    for (let i = 0; i < 9; i++) {
      const u = wrap(t * 2.4 + grain(i), 1), x = (grain(i + 4) - 0.5) * 140;
      faint(c, 1.3 * (1 - u), () => (oval(c, plum, x, -8 - u * 74, 13 - 5 * u), oval(c, i % 2 ? foam : aqua, x, -8 - u * 74, 9.500 - 4 * u)));
    }
    return;
  }
  const wide = (v: number) => w * (0.8 + 0.1 * sin(v * 0.045 + t * 21) + 0.05 * sin(v * 0.11 - t * 33));
  const column = (k: number, ink: string, grow = 0) => {
    const foot = grow ? 0 : 10;
    c.beginPath();
    for (let v = foot; v >= -h; v -= 14) c.lineTo(-wide(y0 + v) * k - grow, v);
    for (let v = -h; v < foot; v += 14) c.lineTo(wide(y0 + v + 90) * k + grow, v);
    c.lineTo(wide(y0 + foot + 90) * k + grow, foot);
    c.fillStyle = ink;
    c.fill();
  };
  // Crown.
  for (const [grow, ink] of [[6, plum], [0, foam]] as const) for (let i = 0; i < 7; i++) oval(c, ink, (i / 6 - 0.5) * w * 1.7, -h + 14 * abs(i - 3) - 12 + 9 * sin(t * 27 + i * 2), 27 + grow - 3 * abs(i - 3));
  column(1, plum, 6);
  column(1, '#2bb6d6');
  column(0.72, '#7deaf0');
  column(0.34, '#ffffff');
  for (let i = 0; i < 8; i++) {
    const v = -wrap(t * 1500 + grain(i) * 900 - y0, h), x = (grain(i + 8) - 0.5) * w * 1.3;
    line(c, i % 2 ? '#ffffff' : '#1a93bd', 6, x, v, x, max(-h, v - 40));
  }
}

function poof(c: Brush, a: RushActor) {
  // A splash: a ring, a crown of drops, a curl either side, and it is gone.
  const u = clamp(a.age ?? 0), r = a.w * 2, e = 1 - (1 - u) ** 3, left = 1 - u;
  if (u < 0.34) at(c, 0, 0, 0.3, 1 - u, 1 - u, () => cut(c, '#fffdf0', `M0${round(-r * 1.1)}L${round(r * 0.24)}${round(-r * 0.28)} ${round(r * 1.1)} 0 ${round(r * 0.24)} ${round(r * 0.28)} 0 ${round(r * 1.1)} ${round(-r * 0.24)} ${round(r * 0.28)} ${round(-r * 1.1)} 0 ${round(-r * 0.24)}${round(-r * 0.28)}Z`));
  faint(c, left * 1.5, () => {
    arc(c, plum, 17 * left + 2, 0, 0, r * (0.3 + 0.72 * e), 0, TAU);
    arc(c, foam, 11 * left, 0, 0, r * (0.3 + 0.72 * e), 0, TAU);
    for (let i = 0; i < 11; i++) {
      const b = (i / 11) * TAU + 0.3 * grain(i + 3), q = r * (0.36 + (0.72 + 0.42 * grain(i)) * e), s = (13 + 9 * grain(i + 7)) * left;
      const x = cos(b) * q, y = sin(b) * q + 46 * u * u;
      oval(c, plum, x, y, s + 4);
      oval(c, i % 3 ? (i % 2 ? aqua : foam) : gold, x, y, s);
    }
    for (const d of [-1, 1]) at(c, d * r * 0.52 * e, r * 0.3, 0, left, left, () => (curl(c, plum, 24, 22, 22, d), curl(c, aqua, 24, 22, 12, d)));
  });
}

// ── Everybody ───────────────────────────────────────────────────────────────

let studio: HTMLCanvasElement | undefined;
// Draws something in flat white: it has just been hit. The box is in the units now in force.
function blanch(c: Brush, reach: number, strength: number, draw: (g: Brush) => void) {
  const size = flat(reach, strength, draw);
  c.drawImage(studio!, 0, 0, size, size, -reach, -reach, reach * 2, reach * 2);
}
// The same, all in one ink and laid down all round: the pale edge of a figure cut from paper.
function cutout(c: Brush, reach: number, wide: number, draw: (g: Brush) => void) {
  const size = flat(reach, 1, draw);
  for (let i = 0; i < 8; i++) c.drawImage(studio!, 0, 0, size, size, -reach + wide * cos(i * PI * 0.25), -reach + wide * sin(i * PI * 0.25), reach * 2, reach * 2);
}
function flat(reach: number, strength: number, draw: (g: Brush) => void, ink = '#fffdf6') {
  const size = ceil(reach * 2 * min(zoom, 3)), s = size / reach / 2;
  studio ??= document.createElement('canvas');
  if (studio.width < size) studio.width = studio.height = size;
  const g = studio.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, studio.width, studio.height);
  g.setTransform(s, 0, 0, s, reach * s, reach * s);
  g.lineJoin = g.lineCap = 'round';
  draw(g);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = strength;
  g.fillStyle = ink;
  g.fillRect(0, 0, size, size);
  g.restore();
  return size;
}

const LIFE = 1.16; // drawn a little over his box, to be found at once on a small screen
const him = { airborne: false, landed: -9, fall: 0, x: 0, y: 0, t: -1 };
function hero(c: Brush, a: RushActor, t: number) {
  const curled = a.pose === 'roll' || a.pose === 'jump', wet = a.pose === 'swim', aloft = a.pose === 'jump' || a.pose === 'spring' || wet;
  if (aloft) him.fall = a.vy;
  else if (him.airborne && a.pose !== 'hurt') him.landed = t;
  him.airborne = aloft;
  // His middle: the box's when curled, half way up his back when not.
  him.t = t;
  him.x = a.x + a.w / 2 + (curled ? 0 : sin(a.angle ?? 0) * a.h * 0.56);
  him.y = curled ? a.y + a.h / 2 : a.y + a.h - cos(a.angle ?? 0) * a.h * 0.56;
  const since = t - him.landed, squash = since >= 0 && since < 0.24 ? sin((since / 0.24) * PI) * clamp(him.fall / 700, 0.2, 1) : 0;
  let pose = a.pose;
  if (pose === 'idle' && t - cheer < 0.2 && t >= cheer) pose = 'win';
  const rig: Rig = {
    pose, phase: a.spin ?? t * 8, v: hypot(a.vx, a.pose === 'roll' ? 0 : a.vy), rise: clamp(a.vy / 420, -1, 1), way: atan2(a.vy, a.vx * a.face || 0.01), t, squash,
    tilt: wet ? clamp(atan2(a.vy, max(90, abs(a.vx))), -0.8, 0.8) * 0.7 : 0,
  };
  // Curled or on the inside of a loop he turns about his middle; standing, he is planted.
  if (curled) c.translate(a.x + a.w / 2, a.y + a.h / 2), c.rotate(a.angle ?? 0), c.translate(0, (a.h / 2) * LIFE);
  else c.translate(a.x + a.w / 2, a.y + a.h), c.rotate(a.angle ?? 0);
  const size = 0.25 * LIFE, draw = (g: Brush) => (g.save(), g.scale(a.face * size, size), pim(g, rig), g.restore());
  if (a.flash) return faint(c, 0.42, () => draw(c));
  bare = true;
  at(c, 0, -20, 0, 1, 1, () => cutout(c, 58, 1.5, (g) => at(g, 0, 20, 0, 1, 1, () => draw(g))));
  bare = false;
  draw(c);
}

function creature(c: Brush, a: RushActor, t: number) {
  // Clockwork legs go round with the ground, and tick over when it stops.
  const u = beat(a.x / 34 + t * 1.5);
  if (a.kind === 'crab') {
    key(c, -34, -76, -0.42, 0.92, t * 6);
    print(c, `crab${u}`, -76, -112, 160, 118, (g) => crab(g, u), 0.25);
  } else if (a.kind === 'gull') {
    const f = beat(t * 2.6);
    at(c, 0, 4 * sin(f * TAU), 0, 1, 1, () => {
      key(c, -14, -62, -0.2, 0.86, t * 6);
      print(c, `gull${f}`, -108, -164, 204, 216, (g) => gull(g, f), 0.25);
    });
  } else {
    const up = abs(a.vy) > 40 || a.pose === 'jump' ? 1 : 0;
    key(c, -46, -62 - up * 14, -0.9, 0.92, t * (up ? 16 : 5));
    print(c, `frog${up}`, -74, -132, 150, 166, (g) => frog(g, up), 0.25);
  }
}

function actor(c: Brush, a: RushActor, t: number) {
  c.save();
  c.lineJoin = c.lineCap = 'round';
  if (a.flash && (a.kind === 'snapper' || a.kind === 'croaker' || a.kind === 'grinder')) {
    c.translate(a.x + a.w / 2, a.y + a.h / 2);
    blanch(c, 130, 0.85, (g) => void second(g, { ...a, x: -a.w / 2, y: -a.h / 2 }, t, eye));
    c.restore();
    return;
  }
  if (second(c, a, t, eye)) {
    c.restore();
    return;
  }
  if (a.kind === 'pim') {
    hero(c, a, t);
    c.restore();
    return;
  }
  const { kind } = a, cx = a.x + a.w / 2, middle = kind === 'pearl' || kind === 'bigpearl' || kind === 'bubble' || kind === 'shield' || kind === 'puffer' || kind === 'poof' || (kind === 'pikepart' && a.pose === 'ball');
  c.translate(cx, a.y + (middle ? a.h / 2 : a.h));
  if (kind === 'thorns' && machine.t === t && abs(cx - machine.x) < 72 && abs(a.y + a.h - machine.top - 10) < 9) machine.crest = t;
  if (kind === 'pike') {
    Object.assign(machine, { x: cx, top: a.y, t });
    const turned = (g: Brush) => (g.save(), g.scale(a.face * half, half), pike(g, a, t), g.restore());
    if (a.flash) blanch(c, 150, 0.72, turned);
    else turned(c);
    c.restore();
    return;
  }
  const lean = kind === 'spring' ? (a.angle ?? -PI / 2) + PI / 2 : kind === 'pikepart' || kind === 'pearl' ? 0 : a.angle ?? 0;
  if (lean) c.rotate(lean);
  const paint = (g: Brush) => {
    g.save();
    g.scale(0.25 * (kind === 'crab' || kind === 'gull' || kind === 'frog' || kind === 'puffer' || kind === 'booster' ? a.face : 1), 0.25);
    switch (kind) {
      case 'pearl': pearl(g, a.x, t); break;
      case 'bigpearl': bigPearl(g, t); break;
      case 'bubble': wobble(g, t + a.x, () => print(g, 'air', -50, -50, 100, 100, (p) => bubblePrint(p, 43), 0.25)); break;
      case 'shield': shield(g, a, t); break;
      case 'spring': {
        const press = a.pose === 'squashed' ? 1 : 0;
        print(g, `pad${press}`, -72, -112, 144, 118, (p) => lilypad(p, press), 0.25);
        break;
      }
      case 'booster':
        jet(g, t);
        print(g, 'lips', -112, -36, 224, 44, lips, 0.25);
        break;
      case 'thorns': print(g, 'thorns', -92, -110, 184, 118, thorns, 0.25); break;
      case 'puffer': {
        const spiky = a.pose === 'spiky', u = beat(t * 1.2);
        if (spiky) halo(g, danger, 0, 0, 92);
        key(g, -12, -36, -0.3, 0.8, t * (spiky ? 14 : 4));
        at(g, 0, spiky ? 2 * sin(t * 40) : 5 * sin(t * 2.2), 0, 1, 1, () => print(g, `puffer${spiky}${u}`, -80, -74, 160, 148, (p) => puffer(p, u, spiky), 0.25));
        break;
      }
      case 'post': post(g, a.pose === 'lit', t); break;
      case 'goal': goal(g, a.pose === 'done', t); break;
      case 'pikepart':
        if (a.pose === 'ball') halo(g, danger, 0, 0, 190), at(g, 0, 0, a.spin ?? t * 8, 1, 1, () => print(g, 'iron', -96, -96, 192, 192, ironBall, 0.25));
        else if (a.pose === 'claw') {
          // On its chain, from somewhere above.
          for (let y = -190; y > -760; y -= 34) link(g, y);
          at(g, 0, -118, 0, 1, 1, () => print(g, `claw${sin(t * 9) > 0}`, -84, -92, 168, 216, (p) => clawPrint(p, sin(t * 9) > 0), 0.25));
        } else geyser(g, a, t);
        break;
      case 'poof': poof(g, a); break;
      default: creature(g, a, t);
    }
    g.restore();
  };
  if (a.flash) blanch(c, max(a.w, a.h) * 1.2, 0.8, paint);
  else paint(c);
  c.restore();
}
function link(c: Brush, y: number) {
  for (const [w, ink] of [[14, plum], [6, iron[2]]] as const) {
    c.lineWidth = w;
    c.strokeStyle = ink;
    c.beginPath();
    c.ellipse(0, y, 7, 13, 0, 0, TAU);
    c.stroke();
  }
}

// ── Picture cards ───────────────────────────────────────────────────────────
// One small picture an act, for the list. The country is the real one, drawn straight on to the
// card at its own hour; whoever waits at the end of it stands in front, or only their shape does.
const spots: Record<RushTheme, readonly [first: number, second: number]> = { lagoon: [40, 560], reeds: [420, 60], cliffs: [500, 60], millworks: [60, 520], moonfalls: [0, 470] };
const keepers: Record<RushTheme, readonly [RushActor['kind'], number, number]> = { lagoon: ['snapper', 96, 64], reeds: ['croaker', 88, 80], cliffs: ['pike', 128, 96], millworks: ['grinder', 72, 72], moonfalls: ['pike', 128, 96] };
function card(c: Brush, which: RushTheme, act: 1 | 2, w: number, h: number, state: 'shut' | 'open' | 'next') {
  const was = [theme, late, eye, clock] as const, t = 2.2, tall = 215, s = h / tall, view = { x: 0, y: 0, w: w / s, h: tall, t }, px = c.getTransform().a * s, horizon = 92, ground = 180;
  theme = which;
  late = act === 2;
  eye = view;
  clock = t;
  windows = [];
  const hour = hours[which], day = scenes[which](), scene: Scene = late ? { ...day, ...hour.scene } : day, land = lands[which], from = spots[which][act - 1];
  c.save();
  c.scale(s, s);
  c.lineJoin = c.lineCap = 'round';
  sky(c, view, scene, horizon, 0.9);
  scene.strips.slice(0, 3).forEach((plan, i) => {
    if (i === 1) river(c, view, scene, horizon + 3, 0.8);
    const p = sheet(view.w, tall, px), g = pen(p, px), base = horizon + plan.base * 0.8, x = -((from * (0.6 + plan.pace)) % WIDE);
    // The strips repeat; a card may lie across the join.
    for (const u of [x, x + WIDE]) if (u < view.w) at(g, u, base, 0, 1, 1, () => plan.draw(g));
    if (late) {
      dip(p, hour.far);
      if (windows.length) lightUp(g, '#ffd97a');
    }
    c.drawImage(p, 0, 0, view.w, tall);
    for (const u of [x, x + WIDE]) if (plan.live && u < view.w) at(c, u, base, 0, 1, 1, () => plan.live!(c, t, (v, reach) => u + v > -reach && u + v < view.w + reach));
  });
  // A piece of the road to stand on.
  const ink = (v: string) => (late ? dyed(v, hour.road) : v);
  c.fillStyle = wash(c, ground, tall, ink(land.body[0]), ink(land.body[1]), ink(land.body[2]));
  c.fillRect(0, ground, view.w, tall);
  c.fillStyle = ink(land.turf);
  c.beginPath();
  c.moveTo(0, ground);
  for (let x = 0; x <= view.w + 14; x += 14) c.quadraticCurveTo(x + 7, ground + 21, x + 14, ground + 11);
  c.lineTo(view.w + 14, ground);
  c.fill();
  line(c, ink(land.lit), 3, 0, ground + 3.5, view.w, ground + 3.5);
  line(c, plum, 3, 0, ground, view.w, ground);
  if (late) weather(c, which, view, 2);
  if (state === 'shut') {
    // Not yet: evening, with the blind down.
    c.fillStyle = '#1b4a4ea6';
    c.fillRect(0, 0, view.w, tall);
  }
  const stand = (g: Brush, a: Partial<RushActor> & Pick<RushActor, 'kind' | 'w' | 'h'>) => actor(g, { x: -a.w / 2, y: -a.h, face: 1, pose: 'idle', vx: 0, vy: 0, ...a }, t);
  if (late) {
    const [kind, wide, high] = keepers[which], big = kind === 'pike' ? 1.4 : 1.7;
    at(c, view.w * (state === 'next' ? 0.62 : 0.5), ground - (kind === 'pike' ? 12 : 0), 0, big, big, () => {
      const keeper = (g: Brush) => stand(g, { kind, w: wide, h: high, face: -1, pose: 'warn', age: 0.6 });
      if (state !== 'shut') return keeper(c);
      const size = flat(120, 1, (g) => at(g, 0, 50, 0, 1, 1, () => keeper(g)), '#0b2027');
      halo(c, '#9fd8c8', 0, -52, 84);
      faint(c, 0.94, () => c.drawImage(studio!, 0, 0, size, size, -120, -170, 240, 240));
    });
  }
  if (state === 'next') at(c, view.w * (late ? 0.2 : 0.5), ground, 0, 1.9, 1.9, () => stand(c, { kind: 'pim', w: 28, h: 36, pose: 'run', vx: 200, spin: 1.2 }));
  c.restore();
  [theme, late, eye, clock] = was;
}

export const art: RushArt = { backdrop, track, loop, water, actor, weather, card };
