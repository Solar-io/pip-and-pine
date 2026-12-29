// Everything printed in the world: banners, boards and shop signs, drawn once onto one sheet.
import type { PlaceId, Track } from '../contract';

export type Rect = [number, number, number, number]; // u0, v0, u1, v1 with v up
const CREAM = '#fff0cc', PINE = '#12403a', TANGERINE = '#ec5a2c', GOLD = '#ffbf43', INK = '#1a2b2e', BRICK = '#a8321f', SEA = '#2b7f86';
const SIZE = 1024;

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
const fit = (c: CanvasRenderingContext2D, text: string, w: number, size: number, face = '900') => {
  do c.font = `${face} ${size}px Georgia, 'Times New Roman', serif`;
  while (c.measureText(text).width > w && (size -= 2) > 8);
  return size;
};
const words = (text: string, ground: string, ink: string, trim: string): Draw => (c, w, h) => {
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = trim;
  c.lineWidth = Math.max(4, h * 0.05);
  c.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14);
  const size = fit(c, text, w - h * 0.5, h * 0.66);
  c.fillStyle = '#0005';
  c.fillText(text, w / 2 + size * 0.035, h / 2 + size * 0.07);
  c.fillStyle = ink;
  c.fillText(text, w / 2, h / 2 + size * 0.03);
};
const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.fill();
};
const arrow = (c: CanvasRenderingContext2D, x: number, y: number, s: number, way: number) => {
  c.beginPath();
  for (const [p, q] of [[-0.5, -0.16], [0.08, -0.16], [0.08, -0.44], [0.56, 0], [0.08, 0.44], [0.08, 0.16], [-0.5, 0.16]]) c.lineTo(x + p * s * way, y + q * s);
  c.fill();
};
// Poster advertisements for shops that only exist here.
const poster = (top: string, foot: string, ground: string, ink: string, art: (c: CanvasRenderingContext2D, w: number, h: number) => void): Draw => (c, w, h) => {
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  c.save();
  art(c, w, h);
  c.restore();
  c.fillStyle = ink;
  fit(c, top, w * 0.9, h * 0.2);
  c.fillText(top, w / 2, h * 0.15);
  fit(c, foot, w * 0.86, h * 0.12, '700');
  c.fillText(foot, w / 2, h * 0.89);
  c.strokeStyle = CREAM;
  c.lineWidth = 8;
  c.strokeRect(4, 4, w - 8, h - 8);
};
const rays = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a - 0.1) * r, y + Math.sin(a - 0.1) * r);
    c.lineTo(x + Math.cos(a + 0.1) * r, y + Math.sin(a + 0.1) * r);
    c.fill();
  }
};
const disc = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const POSTERS: Draw[] = [
  poster('OVERCREST', 'Drive the long way round', TANGERINE, CREAM, (c, w, h) => {
    rays(c, w / 2, h * 0.62, w, '#f47d45');
    disc(c, w / 2, h * 0.62, h * 0.24, GOLD);
    c.fillStyle = PINE;
    c.beginPath();
    c.moveTo(0, h * 0.82);
    c.lineTo(w * 0.3, h * 0.42);
    c.lineTo(w * 0.46, h * 0.62);
    c.lineTo(w * 0.66, h * 0.36);
    c.lineTo(w, h * 0.8);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.fill();
  }),
  poster('TANSY TEA', 'Slows nothing down', PINE, CREAM, (c, w, h) => {
    disc(c, w / 2, h * 0.52, h * 0.27, '#1d5a50');
    c.fillStyle = CREAM;
    c.fillRect(w * 0.36, h * 0.42, w * 0.25, h * 0.26);
    c.lineWidth = 12;
    c.strokeStyle = CREAM;
    c.strokeRect(w * 0.6, h * 0.47, w * 0.09, h * 0.14);
    disc(c, w * 0.485, h * 0.55, h * 0.07, GOLD);
  }),
  poster('COG & SON', 'Tyres that hold on', SEA, CREAM, (c, w, h) => {
    disc(c, w / 2, h * 0.53, h * 0.27, INK);
    disc(c, w / 2, h * 0.53, h * 0.16, CREAM);
    disc(c, w / 2, h * 0.53, h * 0.05, TANGERINE);
  }),
  poster('BRAMBLE JAM', 'Better on toast', '#7b2742', CREAM, (c, w, h) => {
    for (const [x, y] of [[0.42, 0.45], [0.58, 0.45], [0.5, 0.58], [0.36, 0.6], [0.64, 0.6], [0.5, 0.72]]) disc(c, w * x, h * y, h * 0.09, '#e0567a');
    c.fillStyle = '#7fae5a';
    star(c, w / 2, h * 0.34, h * 0.09);
  }),
  poster('JUNIPER FUEL', 'Goes like the wind', GOLD, INK, (c, w, h) => {
    c.fillStyle = TANGERINE;
    c.beginPath();
    c.moveTo(w * 0.5, h * 0.27);
    c.quadraticCurveTo(w * 0.76, h * 0.56, w * 0.5, h * 0.78);
    c.quadraticCurveTo(w * 0.24, h * 0.56, w * 0.5, h * 0.27);
    c.fill();
    disc(c, w / 2, h * 0.61, h * 0.09, CREAM);
  }),
  poster('ROWAN RADIO', 'Loud since Tuesday', INK, GOLD, (c, w, h) => {
    c.strokeStyle = TANGERINE;
    c.lineWidth = 14;
    for (const r of [0.1, 0.19, 0.28]) {
      c.beginPath();
      c.arc(w / 2, h * 0.68, h * r * 1.25, Math.PI * 1.12, Math.PI * 1.88);
      c.stroke();
    }
    disc(c, w / 2, h * 0.68, h * 0.05, GOLD);
  }),
];
// Tall shop signs for the lantern city: pictures, not letters.
const glyph = (ground: string, ink: string, kind: number): Draw => (c, w, h) => {
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = ink;
  c.fillStyle = ink;
  c.lineWidth = 7;
  c.strokeRect(8, 8, w - 16, h - 16);
  const cell = h / 3, x = w / 2;
  for (let i = 0; i < 3; i++) {
    const y = cell * (i + 0.5), r = w * 0.27;
    c.lineWidth = 8;
    c.beginPath();
    const k = (kind + i) % 6;
    if (k === 0) {
      c.arc(x, y, r, 0, Math.PI);
      c.closePath();
      c.moveTo(x - r * 0.4, y - r * 0.3);
      c.lineTo(x - r * 0.2, y - r * 0.9);
      c.moveTo(x + r * 0.3, y - r * 0.3);
      c.lineTo(x + r * 0.5, y - r * 0.9);
    } else if (k === 1) {
      c.ellipse(x - r * 0.15, y, r * 0.75, r * 0.42, 0, 0, 7);
      c.moveTo(x + r * 0.55, y);
      c.lineTo(x + r, y - r * 0.45);
      c.lineTo(x + r, y + r * 0.45);
      c.closePath();
    } else if (k === 2) {
      c.arc(x, y, r * 0.85, 0.6, 5.2);
      c.arc(x + r * 0.35, y - r * 0.1, r * 0.6, 4.6, 1.2, true);
      c.closePath();
    } else if (k === 3) {
      c.moveTo(x - r, y - r * 0.6);
      c.lineTo(x + r, y - r * 0.6);
      c.moveTo(x, y - r);
      c.lineTo(x, y + r);
      c.moveTo(x - r * 0.8, y + r * 0.2);
      c.lineTo(x + r * 0.8, y + r * 0.2);
    } else if (k === 4) {
      c.moveTo(x, y - r);
      c.lineTo(x + r, y + r * 0.8);
      c.lineTo(x - r, y + r * 0.8);
      c.closePath();
      c.moveTo(x, y - r * 0.1);
      c.lineTo(x, y + r * 0.5);
    } else {
      c.rect(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6);
      c.moveTo(x - r * 0.8, y);
      c.lineTo(x + r * 0.8, y);
      c.moveTo(x, y - r * 0.8);
      c.lineTo(x, y + r * 0.8);
    }
    c.stroke();
  }
};

export interface Signs { sheet: HTMLCanvasElement; rect: Record<string, Rect> }
export function paintSigns(track: Track, id: PlaceId): Signs {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = SIZE;
  const c = sheet.getContext('2d')!;
  c.fillStyle = CREAM;
  c.fillRect(0, 0, SIZE, SIZE);
  const rect: Signs['rect'] = {};
  let x = 0, y = 0, row = 0;
  const add = (name: string, w: number, h: number, draw: Draw) => {
    if (x + w > SIZE) (x = 0), (y += row + 4), (row = 0);
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    draw(c, w, h);
    c.restore();
    const e = 1.5;
    rect[name] = [(x + e) / SIZE, (y + h - e) / SIZE, (x + w - e) / SIZE, (y + e) / SIZE];
    x += w + 4;
    row = Math.max(row, h);
  };
  add('title', 1020, 128, (d, w, h) => {
    words('OVERCREST', id === 'lantern' ? BRICK : PINE, CREAM, GOLD)(d, w, h);
    d.fillStyle = GOLD;
    for (const p of [0.08, 0.92, 0.14, 0.86]) star(d, w * p, h / 2, h * 0.17);
  });
  add('finish', 1020, 128, (d, w, h) => {
    const n = 32, s = w / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        d.fillStyle = (i + j) % 2 ? INK : CREAM;
        d.fillRect(i * s, j * s, s + 1, s + 1);
      }
    d.save();
    d.translate(w * 0.27, 6);
    words('FINISH', TANGERINE, CREAM, CREAM)(d, w * 0.46, h - 12);
    d.restore();
  });
  add('place', 660, 84, words(track.name.toUpperCase(), TANGERINE, CREAM, GOLD));
  add('chevron', 84, 84, (d, w, h) => {
    d.fillStyle = id === 'glacier' ? BRICK : INK;
    d.fillRect(0, 0, w, h);
    d.fillStyle = id === 'mesa' || id === 'glacier' ? CREAM : GOLD;
    for (const o of [0.1, 0.52]) {
      d.beginPath();
      for (const [p, q] of [[0, 0.08], [0.18, 0.08], [0.42, 0.5], [0.18, 0.92], [0, 0.92], [0.24, 0.5]]) d.lineTo((o + p) * w, q * h);
      d.fill();
    }
  });
  add('stop', 84, 84, (d, _w, h) => {
    for (let i = -6; i < 8; i++) {
      d.fillStyle = i % 2 ? CREAM : TANGERINE;
      d.beginPath();
      d.moveTo(i * 24, 0);
      d.lineTo(i * 24 + 24, 0);
      d.lineTo(i * 24 + 24 + h * 0.6, h);
      d.lineTo(i * 24 + h * 0.6, h);
      d.fill();
    }
  });
  track.shortcuts.forEach((cut, i) =>
    add('cut' + i, 500, 96, (d, w, h) => {
      d.fillStyle = GOLD;
      d.fillRect(0, 0, w, h);
      d.strokeStyle = INK;
      d.lineWidth = 6;
      d.strokeRect(8, 8, w - 16, h - 16);
      d.fillStyle = INK;
      const text = cut.name.toUpperCase();
      fit(d, text, w * 0.66, h * 0.56);
      d.fillText(text, w * (cut.side > 0 ? 0.4 : 0.6), h * 0.54);
      arrow(d, w * (cut.side > 0 ? 0.86 : 0.14), h / 2, h * 0.62, cut.side);
    }),
  );
  POSTERS.forEach((draw, i) => add('ad' + i, 252, 168, draw));
  const inks: [string, string][] = [['#c23b22', '#ffe2a4'], ['#0e4f55', '#a9f0dd'], ['#ffb648', '#5a1d14'], ['#7b2742', '#ffd0b0'], ['#173a4a', '#ffcf6b'], ['#e8622d', '#fff2d0']];
  if (id === 'lantern') inks.forEach(([ground, ink], i) => add('glyph' + i, 84, 240, glyph(ground, ink, i)));
  return { sheet, rect };
}
