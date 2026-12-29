// Everything flat in the arena, painted on a canvas when it is built: signs, dirt, crowd, horizon, dust.
import { pointAt } from '../../trucks';
import type { Course } from '../tracks';
import type { Theme, Town } from '../career';
import { blend, dice } from './math';
import type { Cell } from './mesh';

type Ctx = CanvasRenderingContext2D;
export const FACE = '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", "Helvetica Neue", sans-serif';
function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: false })!];
}
/** Text squeezed or stretched to fill a box, like a sign painter would. */
function letter(c: Ctx, text: string, x: number, y: number, w: number, h: number, ink: string, italic = false) {
  c.save();
  c.font = `${italic ? 'italic ' : ''}900 100px ${FACE}`;
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  const m = c.measureText(text);
  const left = m.actualBoundingBoxLeft || 0,
    wide = (m.actualBoundingBoxRight || m.width) + left,
    up = m.actualBoundingBoxAscent || 72,
    tall = up + (m.actualBoundingBoxDescent || 0);
  const sx = Math.min(w / wide, (h / tall) * 1.5);
  c.translate(x + (w - wide * sx) / 2, y);
  c.scale(sx, h / tall);
  c.fillStyle = ink;
  c.fillText(text, left, up);
  c.restore();
}
const disc = (c: Ctx, x: number, y: number, r: number, ink: string) => {
  c.fillStyle = ink;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};

// ---- The picture sheet: sponsors, numbers, arrows, the arena's name -------------------
const SHEET = 1024;
const cell = (x: number, y: number, w: number, h: number): Cell => {
  const e = 1.5; // keep clear of the neighbours when it shrinks
  return [(x + e) / SHEET, (y + e) / SHEET, (w - 2 * e) / SHEET, (h - 2 * e) / SHEET];
};
export const cells = {
  brands: Array.from({ length: 8 }, (_, i) => cell((i % 2) * 512, Math.floor(i / 2) * 128, 512, 128)),
  check: cell(768, 512, 128, 128),
  arrow: cell(896, 512, 128, 128),
  arena: cell(0, 640, 1024, 160),
  screen: cell(0, 800, 512, 224),
  bowl: cell(512, 800, 512, 112),
  tour: cell(512, 912, 512, 112),
};
export const numberCell = (i: number): [number, number] => [(i * 128 + 2) / SHEET, 514 / SHEET];
export const NUMBER = 124 / SHEET;

const brands: ((c: Ctx) => void)[] = [
  (c) => {
    c.fillStyle = '#c8301c';
    c.fillRect(0, 0, 512, 128);
    for (const [x, y, r] of [[34, 92, 20], [66, 44, 13], [22, 30, 9], [478, 34, 18], [450, 90, 12], [490, 88, 8]]) disc(c, x, y, r, '#f7836a');
    letter(c, 'GRIT SODA', 84, 24, 350, 80, '#fff3da', true);
  },
  (c) => {
    c.fillStyle = '#f0b429';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#4a2a17';
    c.fillRect(0, 0, 512, 30);
    [18, 70, 118, 190, 260, 322, 400, 470].forEach((x, i) => {
      c.beginPath();
      c.roundRect(x - 13, 10, 26, 30 + ((i * 37) % 34), 13);
      c.fill();
    });
    letter(c, 'MOLASSES MOTOR OIL', 34, 60, 444, 52, '#4a2a17');
  },
  (c) => {
    c.fillStyle = '#f3ead2';
    c.fillRect(0, 0, 512, 128);
    c.save();
    c.translate(68, 64);
    c.rotate(-0.5);
    c.fillStyle = '#2f7a3d';
    c.beginPath();
    c.ellipse(0, 0, 50, 24, 0, 0, 7);
    c.fill();
    for (const [x, y] of [[-26, -6], [-6, 8], [12, -8], [28, 5]]) disc(c, x, y, 4.5, '#8cc25a');
    c.restore();
    letter(c, 'BIG PICKLE TYRES', 134, 30, 352, 68, '#1f5a30');
  },
  (c) => {
    c.fillStyle = '#1d6f78';
    c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#ffd06a';
    c.lineWidth = 9;
    for (const r of [22, 42, 62]) {
      c.beginPath();
      c.arc(26, 64, r, -0.7, 0.7);
      c.stroke();
    }
    letter(c, 'HONK FM 88.8', 112, 24, 372, 80, '#fff3da', true);
  },
  (c) => {
    c.fillStyle = '#26364f';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#f0b429';
    c.fillRect(0, 100, 512, 28);
    letter(c, 'DENT & DAUGHTERS', 24, 14, 464, 56, '#fff3da');
    letter(c, 'PANEL BEATERS', 150, 78, 212, 17, '#ffd98a');
  },
  (c) => {
    c.fillStyle = '#ee7a1f';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#2a211c';
    c.beginPath();
    c.moveTo(56, 8);
    c.lineTo(22, 70);
    c.lineTo(50, 70);
    c.lineTo(34, 122);
    c.lineTo(92, 50);
    c.lineTo(60, 50);
    c.lineTo(84, 8);
    c.fill();
    letter(c, 'BISCUIT BATTERIES', 108, 32, 384, 64, '#2a211c');
  },
  (c) => {
    c.fillStyle = '#6e1f16';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#ef8a24';
    c.beginPath();
    c.moveTo(0, 128);
    for (let x = 0; x <= 512; x += 32) {
      c.lineTo(x + 8, 84 + ((x * 7) % 26));
      c.lineTo(x + 24, 116);
    }
    c.lineTo(512, 128);
    c.fill();
    letter(c, 'WOBBLY JACK’S CHILI', 24, 18, 464, 64, '#ffdf9a', true);
  },
  (c) => {
    c.fillStyle = '#175748';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#ffc45e';
    c.beginPath();
    for (const [x, y] of [[60, 14], [92, 58], [78, 58], [104, 98], [16, 98], [42, 58], [28, 58]]) c.lineTo(x, y);
    c.fill();
    c.fillRect(54, 98, 12, 18);
    letter(c, 'PIP & PINE', 132, 26, 350, 76, '#fff3da');
  },
];

export function sheet(town: Town, numbers: { number: number; paint: string; trim: string }[]) {
  const [el, c] = canvas(SHEET, SHEET);
  brands.forEach((draw, i) => {
    c.save();
    c.translate((i % 2) * 512, Math.floor(i / 2) * 128);
    c.beginPath();
    c.rect(0, 0, 512, 128);
    c.clip();
    draw(c);
    c.strokeStyle = '#0003';
    c.lineWidth = 6;
    c.strokeRect(3, 3, 506, 122);
    c.restore();
  });
  // Roundels: cream, ringed in the truck's trim, numeral in ink.
  numbers.forEach(({ number, trim }, i) => {
    c.fillStyle = trim;
    c.fillRect(i * 128, 512, 128, 128);
    c.fillStyle = '#fff6e2';
    c.fillRect(i * 128 + 9, 521, 110, 110);
    letter(c, String(number), i * 128 + 20, 534, 88, 84, '#241d1a', true);
  });
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      c.fillStyle = (x + y) % 2 ? '#241f1d' : '#f8f1e0';
      c.fillRect(768 + x * 32, 512 + y * 32, 32, 32);
    }
  c.fillStyle = '#f0b429';
  c.fillRect(896, 512, 128, 128);
  c.strokeStyle = '#241f1d';
  c.lineWidth = 24;
  c.lineJoin = 'miter';
  for (const x of [918, 966]) {
    c.beginPath();
    c.moveTo(x, 528);
    c.lineTo(x + 36, 576);
    c.lineTo(x, 624);
    c.stroke();
  }
  const [cream, bold] = town.theme.wall;
  c.fillStyle = bold;
  c.fillRect(0, 640, 1024, 160);
  c.strokeStyle = cream;
  c.lineWidth = 6;
  c.strokeRect(12, 652, 1000, 136);
  letter(c, town.arena.toUpperCase(), 40, 674, 944, 92, cream);
  c.fillStyle = '#1d2326';
  c.fillRect(0, 800, 512, 224);
  letter(c, town.name.toUpperCase(), 30, 830, 452, 76, '#ffd27a');
  letter(c, 'TONIGHT: MONSTER TRUCKS', 30, 930, 452, 44, '#fff3da');
  c.fillStyle = '#fff3da';
  c.fillRect(512, 800, 512, 112);
  letter(c, 'RUMBLE BOWL', 536, 820, 464, 74, '#c8371f', true);
  c.fillStyle = '#c8371f';
  c.fillRect(512, 912, 512, 112);
  letter(c, 'RUMBLE BOWL', 536, 932, 464, 74, '#fff3da', true);
  return el;
}

// ---- The floor of the arena, seen from above ------------------------------------------
export interface Bounds {
  x: number; // centre
  y: number;
  w: number; // half sizes in metres
  h: number;
}
export function floor(track: Course, theme: Theme, bounds: Bounds, seed: number, size: number) {
  const k = size / (bounds.w * 2);
  const [el, c] = canvas(size, Math.round(bounds.h * 2 * k));
  const roll = dice(seed + 7);
  c.scale(k, k);
  c.translate(bounds.w - bounds.x, bounds.h - bounds.y);
  const x0 = bounds.x - bounds.w,
    y0 = bounds.y - bounds.h;
  c.fillStyle = theme.infield;
  c.fillRect(x0, y0, bounds.w * 2, bounds.h * 2);
  const blot = (n: number, ink: string, low: number, high: number, alpha: number) => {
    c.fillStyle = ink;
    for (let i = 0; i < n; i++) {
      c.globalAlpha = alpha * (0.4 + roll() * 0.6);
      c.beginPath();
      c.ellipse(x0 + roll() * bounds.w * 2, y0 + roll() * bounds.h * 2, low + roll() * (high - low), low + roll() * (high - low), roll() * 3, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  };
  blot(60, blend(theme.infield, '#fff0c8', 0.35), 4, 18, 0.16);
  blot(70, blend(theme.infield, '#201810', 0.4), 2, 10, 0.14);
  // Tyre tracks across the middle, where the trucks come and go between races.
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = blend(theme.infield, theme.rut, 0.6);
  c.globalAlpha = 0.4;
  c.lineWidth = 0.7;
  for (let i = 0; i < 5; i++) {
    const a = [x0 + bounds.w * (0.4 + roll() * 1.2), y0 + bounds.h * (0.3 + roll() * 1.4)],
      b = [x0 + bounds.w * (0.4 + roll() * 1.2), y0 + bounds.h * (0.3 + roll() * 1.4)];
    for (const o of [0, 2.4]) {
      c.beginPath();
      c.moveTo(a[0], a[1] + o);
      c.quadraticCurveTo(bounds.x + o, bounds.y - o, b[0], b[1] + o);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
  const line = (offset: (s: number) => number, from = 0, to = track.length, gap = 3) => {
    c.beginPath();
    for (let s = from; s <= to + 0.01; s += gap) {
      const p = pointAt(track, s);
      const o = offset(s);
      c.lineTo(p.x - Math.sin(p.angle) * o, p.y + Math.cos(p.angle) * o);
    }
  };
  const w = track.width;
  c.lineCap = 'butt';
  for (const [wide, ink, alpha] of [
    [w + 7, blend(theme.infield, theme.dirt, 0.55), 0.5],
    [w + 3.6, blend(theme.dirt, theme.rut, 0.6), 1],
    [w + 0.6, blend(theme.dirt, theme.rut, 0.22), 1],
    [w * 0.8, theme.dirt, 1],
    [w * 0.5, blend(theme.dirt, '#fff0cc', 0.14), 0.6],
  ] as const) {
    c.globalAlpha = alpha;
    c.strokeStyle = ink;
    c.lineWidth = wide;
    line(() => 0);
    c.closePath();
    c.stroke();
  }
  // The side road: narrower dirt with a pale dashed edge, so it reads as a way through.
  for (const cut of track.cuts) {
    c.lineCap = 'round';
    for (const [wide, ink, dash] of [
      [cut.width + 3, blend(theme.dirt, theme.rut, 0.6), 0],
      [cut.width + 0.8, '#ffe9a8', 3],
      [cut.width - 0.6, blend(theme.dirt, '#fff0cc', 0.1), 0],
    ] as const) {
      c.strokeStyle = ink;
      c.lineWidth = wide;
      c.setLineDash(dash ? [dash, dash] : []);
      c.beginPath();
      for (const p of cut.points) c.lineTo(p.x, p.y);
      c.stroke();
    }
    c.setLineDash([]);
    c.lineCap = 'butt';
  }
  // Oil: black, with a sheen that catches the eye from a long way off.
  for (const h of track.hazards) {
    if (h.kind === 'oil')
      for (const [rx, ry, ink, alpha] of [
        [1.12, 0.95, '#f2d9a0', 0.55],
        [1, 0.85, '#0e0b10', 0.96],
        [0.62, 0.4, '#3b4f86', 0.8],
        [0.3, 0.16, '#a8c4e8', 0.8],
      ] as const) {
        c.globalAlpha = alpha;
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(h.x, h.y, h.r * rx, h.r * ry, h.angle + 0.4, 0, 7);
        c.fill();
      }
    else if (h.kind === 'fire' || h.kind === 'barrel') {
      c.globalAlpha = h.kind === 'fire' ? 0.55 : 0.3;
      c.fillStyle = '#2a140c';
      c.beginPath();
      c.arc(h.x, h.y, h.r * 1.5, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  // Clods and scuffs, then ruts that wander along the lap.
  for (let i = 0; i < 900; i++) {
    const p = pointAt(track, roll() * track.length);
    const o = (roll() - 0.5) * w * 0.98;
    c.globalAlpha = 0.1 + roll() * 0.18;
    c.fillStyle = roll() < 0.6 ? theme.rut : blend(theme.dirt, '#fff0cc', 0.4);
    c.beginPath();
    c.ellipse(p.x - Math.sin(p.angle) * o, p.y + Math.cos(p.angle) * o, 0.5 + roll() * 2.6, 0.2 + roll() * 0.5, p.angle, 0, 7);
    c.fill();
  }
  for (let i = 0; i < 46; i++) {
    const from = roll() * track.length,
      long = 30 + roll() * 90,
      base = (roll() - 0.5) * w * 0.78,
      swing = roll() * 2.2,
      beat = 0.03 + roll() * 0.05;
    c.strokeStyle = i % 4 ? theme.rut : blend(theme.dirt, '#fff0cc', 0.35);
    c.globalAlpha = 0.1 + roll() * 0.2;
    c.lineWidth = 0.32 + roll() * 0.34;
    for (const o of [0, 2.1]) {
      line((s) => base + o + Math.sin(s * beat) * swing, from, from + long);
      c.stroke();
    }
  }
  // Landings are churned dark.
  for (const r of track.ramps) {
    c.save();
    c.translate(r.x, r.y);
    c.rotate(r.angle);
    for (let i = 0; i < 40; i++) {
      c.globalAlpha = 0.09;
      c.fillStyle = theme.rut;
      c.beginPath();
      c.ellipse(r.length + (r.top ?? 0) + (r.back ?? 0) + 9 + roll() * 20, (roll() - 0.5) * w * 0.8, 1 + roll() * 4, 0.5 + roll() * 1.4, 0, 0, 7);
      c.fill();
    }
    c.restore();
  }
  // Grid boxes in lime behind the line.
  const start = pointAt(track, 0);
  c.save();
  c.translate(start.x, start.y);
  c.rotate(start.angle);
  c.strokeStyle = '#fff6e2';
  c.globalAlpha = 0.75;
  c.lineWidth = 0.28;
  for (let i = 0; i < 6; i++) {
    const back = 4 + Math.floor(i / 2) * 5,
      side = (i % 2 ? 1 : -1) * w * 0.2;
    c.beginPath();
    c.moveTo(-back + 0.6, side - 1.7);
    c.lineTo(-back + 2.7, side - 1.7);
    c.lineTo(-back + 2.7, side + 1.7);
    c.lineTo(-back + 0.6, side + 1.7);
    c.stroke();
  }
  c.restore();
  c.globalAlpha = 1;
  return el;
}

/** Two layers of tiling noise: fine grit in red, broad drifts in green. */
export function grit() {
  const n = 256;
  const [el, c] = canvas(n, n);
  const roll = dice(4021);
  const image = c.createImageData(n, n);
  const field = (cellSize: number) => {
    const m = n / cellSize;
    const at = Array.from({ length: m * m }, roll);
    return (x: number, y: number) => {
      const u = x / cellSize,
        v = y / cellSize;
      const i = Math.floor(u),
        j = Math.floor(v);
      const f = (t: number) => t * t * (3 - 2 * t);
      const a = f(u - i),
        b = f(v - j);
      const g = (p: number, q: number) => at[(q % m) * m + (p % m)];
      return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
    };
  };
  const fine = [field(2), field(4), field(8)],
    broad = [field(16), field(32), field(64)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const o = (y * n + x) * 4;
      const sum = (f: ((x: number, y: number) => number)[]) => f[0](x, y) * 0.35 + f[1](x, y) * 0.35 + f[2](x, y) * 0.3;
      image.data[o] = sum(fine) * 255;
      image.data[o + 1] = sum(broad) * 255;
      image.data[o + 2] = roll() * 255;
      image.data[o + 3] = 255;
    }
  c.putImageData(image, 0, 0);
  return el;
}

// ---- The people -----------------------------------------------------------------------
export const PEOPLE = 16,
  ROWS = 4;
export function people() {
  const w = 64,
    h = 128;
  const [el, c] = canvas(PEOPLE * w, ROWS * h);
  const roll = dice(911);
  const shirts = ['#c8432a', '#f0b63a', '#2f7f74', '#f3e7cc', '#3f6db0', '#8a4a64', '#5c8a45', '#e98a3c', '#4a4650', '#d9d2c2'];
  const skin = ['#f2c79c', '#d79a68', '#a56b42', '#7a4a2e', '#eab98a'];
  const hair = ['#2a211d', '#6b3f22', '#c9a25a', '#8a8378', '#3a2a2a', '#a8542a'];
  const pick = <T>(list: readonly T[]) => list[Math.floor(roll() * list.length)];
  for (let r = 0; r < ROWS; r++)
    for (let i = 0; i < PEOPLE; i++) {
      c.save();
      c.translate(i * w, r * h);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      const cx = 32 + (roll() - 0.5) * 8,
        top = 40 + roll() * 14,
        shirt = pick(shirts),
        tone = pick(skin);
      const mood = roll();
      // Arms up, a flag, or folded.
      c.strokeStyle = shirt;
      c.lineWidth = 11;
      c.lineCap = 'round';
      if (mood < 0.45) {
        for (const s of mood < 0.25 ? [-1, 1] : [1]) {
          c.beginPath();
          c.moveTo(cx + s * 15, top + 42);
          c.lineTo(cx + s * 24, top + 10);
          c.stroke();
          disc(c, cx + s * 24, top + 2, 6, tone);
        }
        if (mood > 0.33) {
          c.strokeStyle = '#6a4a30';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(cx + 24, top + 2);
          c.lineTo(cx + 24, top - 34);
          c.stroke();
          c.fillStyle = pick(['#f4c23c', '#c8371f', '#1f7a6a']);
          c.fillRect(cx + 2, top - 36, 23, 17);
        }
      }
      c.fillStyle = shirt;
      c.beginPath();
      c.roundRect(cx - 21, top + 27, 42, h, 13);
      c.fill();
      if (roll() < 0.35) {
        c.fillStyle = '#fff4dc66';
        c.fillRect(cx - 21, top + 50, 42, 9);
      }
      disc(c, cx, top + 11, 15, tone);
      c.fillStyle = pick(hair);
      c.beginPath();
      c.arc(cx, top + 8, 15.5, Math.PI, 0);
      c.fill();
      if (roll() < 0.4) {
        c.fillStyle = pick(shirts);
        c.beginPath();
        c.arc(cx, top + 5, 16, Math.PI, 0);
        c.fill();
        c.fillRect(cx - 20, top + 3, 40, 5);
      }
      c.fillStyle = '#2a1d18';
      c.fillRect(cx - 6, top + 11, 3, 4);
      c.fillRect(cx + 4, top + 11, 3, 4);
      if (roll() < 0.6) {
        c.beginPath();
        c.arc(cx + 0.5, top + 18, 4, 0, Math.PI);
        c.fill();
      }
      c.restore();
    }
  return el;
}

// ---- The horizon: two layers of cut paper, tiling left to right ---------------------------
export function horizon(theme: Theme) {
  const w = 2048,
    h = 256;
  const [el, c] = canvas(w, h);
  const [far, near] = theme.landInk;
  const wave = (x: number, a: number, b: number, p: number) => Math.sin((x / w) * Math.PI * 2 * a + p) * b;
  const ridge = (ink: string, y: (x: number) => number) => {
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) c.lineTo(x, y(x));
    c.lineTo(w, h);
    c.fill();
  };
  const roll = dice(77);
  if (theme.land === 'farm') {
    ridge(far, (x) => 168 + wave(x, 2, 14, 1) + wave(x, 5, 8, 2));
    c.fillStyle = blend(far, near, 0.6);
    for (let i = 0; i < 26; i++) {
      const x = i * 79 + roll() * 30,
        r = 9 + roll() * 12;
      for (const lap of [0, w]) disc(c, x + lap, 176 - r * 0.4, r, blend(far, near, 0.55)); // the strip joins end to end
    }
    ridge(near, (x) => 196 + wave(x, 3, 8, 0.4) + wave(x, 7, 4, 1));
    // Barns and silos.
    for (const x of [180, 860, 1500]) {
      c.fillStyle = '#a8412a';
      c.fillRect(x, 156, 58, 44);
      c.fillStyle = '#7c2d1e';
      c.beginPath();
      c.moveTo(x - 7, 158);
      c.lineTo(x + 10, 138);
      c.lineTo(x + 48, 138);
      c.lineTo(x + 65, 158);
      c.fill();
      c.fillStyle = '#f3e6c4';
      c.fillRect(x + 20, 176, 18, 24);
      c.fillStyle = '#d9cfb6';
      c.fillRect(x + 78, 122, 22, 78);
      c.beginPath();
      c.arc(x + 89, 123, 11, Math.PI, 0);
      c.fill();
    }
  } else if (theme.land === 'harbor') {
    ridge(far, (x) => 182 + wave(x, 3, 6, 0));
    // Cranes, ships and stacked boxes.
    const beam = (pts: number[][], ink: string, wide: number) => {
      c.strokeStyle = ink;
      c.lineWidth = wide;
      c.beginPath();
      pts.forEach(([x, y]) => c.lineTo(x, y));
      c.stroke();
    };
    for (const [x, s] of [[150, 1], [420, -1], [1040, 1], [1330, 1], [1760, -1]]) {
      const ink = blend(near, '#c8552a', 0.35);
      beam([[x - 22, 214], [x - 14, 92], [x + 14, 92], [x + 22, 214]], ink, 7);
      beam([[x - 18, 150], [x + 18, 150]], ink, 5);
      beam([[x - 44 * s, 92], [x + 104 * s, 92]], ink, 7);
      beam([[x - 44 * s, 92], [x, 52], [x + 104 * s, 92]], ink, 3.5);
      beam([[x + 74 * s, 92], [x + 74 * s, 132]], ink, 2.5);
    }
    const boxes = ['#b8482c', '#d79a3a', '#2f7f86', '#e6ddc6', '#5b6f7a'];
    for (let x = 0; x < w; x += 34)
      for (let j = 0; j < 1 + Math.floor(roll() * 4); j++) {
        if (x % 700 < 110) continue;
        c.fillStyle = blend(boxes[Math.floor(roll() * 5)], near, 0.35);
        c.fillRect(x, 196 - j * 15, 32, 14);
      }
    ridge(near, () => 206);
  } else if (theme.land === 'mesa') {
    const butte = (ink: string, lit: string, x: number, wide: number, top: number, base: number) => {
      c.fillStyle = ink;
      c.beginPath();
      for (const [px, py] of [[-0.5, base], [-0.36, top + 34], [-0.31, top + 8], [-0.27, top], [0.24, top + 2], [0.3, top + 12], [0.34, top + 40], [0.5, base]]) c.lineTo(x + px * wide, py);
      c.fill();
      c.fillStyle = lit;
      for (let i = 0; i < 4; i++) c.fillRect(x - wide * 0.24 + i * wide * 0.12, top + 8, wide * 0.035, 30 + ((i * 13) % 20));
      c.fillStyle = blend(ink, '#6a2a1c', 0.25);
      c.fillRect(x - wide * 0.31, top + 34, wide * 0.63, 5);
    };
    ridge(blend(far, theme.sky[1], 0.45), (x) => 178 + wave(x, 2, 10, 2));
    for (const [x, wd, t] of [[230, 260, 104], [900, 330, 90], [1560, 240, 116]]) butte(far, blend(far, '#ffe0b0', 0.4), x, wd, t, 210);
    for (const [x, wd, t] of [[560, 200, 126], [1240, 170, 120], [1880, 230, 110]]) butte(near, blend(near, '#ffcf9a', 0.3), x, wd, t, 218);
    ridge(blend(near, theme.ground, 0.4), (x) => 208 + wave(x, 4, 5, 1));
  } else {
    const peaks = (ink: string, snow: string, list: number[][], base: number) => {
      for (const [x, top, half] of list.flatMap((p) => [p, [p[0] - w, p[1], p[2]], [p[0] + w, p[1], p[2]]])) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(x - half, base);
        c.lineTo(x - half * 0.34, top + (base - top) * 0.36);
        c.lineTo(x, top);
        c.lineTo(x + half * 0.42, top + (base - top) * 0.44);
        c.lineTo(x + half, base);
        c.fill();
        c.fillStyle = snow;
        c.beginPath();
        for (const [px, py] of [[0, 0], [-0.3, 0.32], [-0.17, 0.27], [-0.08, 0.4], [0.03, 0.27], [0.14, 0.42], [0.24, 0.26]]) c.lineTo(x + px * half, top + py * (base - top));
        c.fill();
      }
    };
    peaks(far, blend(far, '#fff4e4', 0.62), [[120, 70, 200], [470, 96, 180], [820, 54, 230], [1210, 88, 210], [1560, 62, 220], [1890, 92, 170]], 214);
    c.fillStyle = near;
    for (let x = -10; x < w; x += 19) {
      const t = 34 + roll() * 34;
      c.beginPath();
      c.moveTo(x - 13, 224);
      c.lineTo(x, 214 - t);
      c.lineTo(x + 13, 224);
      c.fill();
    }
    ridge(near, () => 216);
  }
  return el;
}

/** Dust puff, clod, glow and star, one row. */
export function specks() {
  const n = 64;
  const [el, c] = canvas(n * 4, n);
  // The puff is a few overlapping blobs, so it has an edge and not just a blur.
  for (const [x, y, r, a] of [[32, 34, 24, 0.55], [22, 28, 15, 0.6], [42, 26, 16, 0.6], [32, 42, 17, 0.5]]) {
    const g = c.createRadialGradient(x, y, r * 0.35, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  }
  c.fillStyle = '#fff';
  c.beginPath();
  for (const [x, y] of [[80, 20], [98, 12], [114, 24], [112, 44], [96, 52], [78, 42]]) c.lineTo(x, y);
  c.fill();
  const g = c.createRadialGradient(160, 32, 0, 160, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,.62)');
  g.addColorStop(0.5, 'rgba(255,255,255,.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(128, 0, 64, 64);
  c.fillStyle = '#fff';
  c.fillRect(204, 18, 40, 28);
  return el;
}
