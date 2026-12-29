import { cream, ink, oval, poly, type Pen } from './art';
import type { Feature, Weapon } from './rally';

export function gleam(c: Pen, x: number, y: number, size: number, color = cream) {
  poly(
    c,
    color,
    x,
    y - size,
    x + size * 0.24,
    y - size * 0.24,
    x + size,
    y,
    x + size * 0.24,
    y + size * 0.24,
    x,
    y + size,
    x - size * 0.24,
    y + size * 0.24,
    x - size,
    y,
    x - size * 0.24,
    y - size * 0.24,
  );
}
export type Prize = Weapon | 'boost';
export const colors = { boost: '#ffae18', sting: '#f33d47', storm: '#1687ff' };
export function emblem(c: Pen, kind: Prize) {
  if (kind === 'boost') {
    poly(c, '#fffce6', 4, -38, -22, 5, -3, 5, -9, 37, 24, -9, 5, -9, 16, -38);
  } else if (kind === 'sting') {
    // Winged acorn with a white flight stripe and fins.
    c.save();
    c.rotate(0.7);
    poly(c, ink, -16, -2, -28, 10, -30, 23, 0, 12, 30, 23, 28, 10, 16, -2);
    poly(c, '#ffbc43', -25, 13, -15, 2, -8, 13, -25, 19);
    poly(c, '#ffbc43', 25, 13, 15, 2, 8, 13, 25, 19);
    oval(c, cream, 0, -6, 17, 25);
    poly(c, '#fb8332', -15, -17, 0, -35, 15, -17);
    oval(c, ink, 0, -7, 10, 10);
    oval(c, '#54d7df', 0, -8, 7, 7);
    oval(c, cream, -3, -11, 3, 3);
    poly(c, '#ffd438', -9, 16, 9, 16, 0, 36);
    c.restore();
  } else {
    for (const x of [-12, 12]) oval(c, cream, x, -6, 17, 14);
    oval(c, cream, 0, -15, 15, 14);
    poly(c, ink, -6, -6, 11, -6, 4, 7, 15, 7, -7, 33, -3, 16, -15, 16);
    poly(c, '#8affff', -3, -3, 6, -3, 0, 10, 9, 10, -4, 25, 0, 13, -10, 13);
  }
}
export function crate(c: Pen, kind: Prize, t: number) {
  oval(c, '#1a203984', 0, 0, 72, 14);
  oval(c, colors[kind], 0, -4, 54, 7);
  oval(c, cream, 0, -4, 34, 4);
  c.translate(0, -99 + 7 * Math.sin(t * 5));
  c.rotate(0.09 * Math.sin(t * 4));
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    poly(c, ink, 44, -16, 104, -30, 90, -11, 98, -12, 79, 6, 84, 6, 52, 24);
    poly(c, cream, 49, -12, 96, -24, 84, -12, 51, -1, 88, -7, 78, 1, 50, 14);
    c.restore();
  }
  const edge = (r: number, k: string) =>
    poly(
      c,
      k,
      -r,
      -r * 0.6,
      -r * 0.6,
      -r,
      r * 0.6,
      -r,
      r,
      -r * 0.6,
      r,
      r * 0.6,
      r * 0.6,
      r,
      -r * 0.6,
      r,
      -r,
      r * 0.6,
    );
  c.rotate(Math.PI / 4);
  edge(61, ink);
  edge(56, cream);
  edge(50, colors[kind]);
  poly(c, '#ffffff61', -46, -30, -29, -46, 30, -46, 46, -30, -46, 13);
  poly(c, '#4f174444', -45, 23, 46, 5, 46, 30, 30, 46, -30, 46);
  c.rotate(-Math.PI / 4);
  c.scale(1.38, 1.38);
  emblem(c, kind);
  gleam(c, -42, -26, 13);
  gleam(c, 40, 18, 9);
}
export function obstacle(c: Pen, kind: Feature['kind']) {
  oval(c, '#0b142a90', 0, 0, kind === 'rock' ? 103 : 134, 20);
  if (kind === 'ramp') {
    poly(c, ink, -131, 4, -102, -130, 102, -130, 131, 4);
    poly(c, '#00a0a2', -124, 0, -98, -126, 98, -126, 124, 0);
    poly(c, '#19dfce', -88, -126, 88, -126, 107, 0, -107, 0);
    for (const y of [-80, -35]) {
      poly(c, '#017584', -86, y, 0, y - 33, 86, y, 86, y + 22, 0, y - 10, -86, y + 22);
      poly(c, '#faffc6', -86, y - 6, 0, y - 39, 86, y - 6, 86, y + 13, 0, y - 20, -86, y + 13);
    }
    for (const x of [-1, 1]) {
      poly(c, ink, x * 97, -124, x * 113, -124, x * 132, 0, x * 112, 0);
      for (let j = 0; j < 4; j++) {
        const y = -119 + 31 * j,
          w = x * (98 + j * 4);
        poly(c, '#ffbd30', w, y + 9, w + 15 * x, y, w + 17 * x, y + 14, w + 2 * x, y + 23);
      }
    }
  } else if (kind === 'log') {
    for (const [x, y] of [
      [-38, -27],
      [44, -27],
      [0, -74],
    ]) {
      poly(c, '#50293b', x - 82, y + 20, x - 65, y - 32, x + 68, y - 35, x + 80, y + 18);
      poly(c, '#a34b26', x - 80, y, x - 67, y - 32, x + 64, y - 32, x + 61, y - 4);
      poly(c, '#ff9f45', x - 73, y - 21, x - 65, y - 31, x + 65, y - 32, x + 63, y - 27);
      oval(c, '#653335', x - 69, y - 4, 22, 29);
      oval(c, '#ffce6a', x - 69, y - 5, 17, 23);
      oval(c, '#d17432', x - 69, y - 4, 10, 16);
      oval(c, '#ffbb58', x - 69, y - 5, 6, 11);
      oval(c, '#572b38', x + 63, y - 6, 19, 28);
      oval(c, '#ed9947', x + 63, y - 6, 14, 22);
      for (const m of [-32, 25])
        poly(c, ink, x + m, y - 33, x + m + 12, y - 33, x + m + 17, y + 17, x + m + 4, y + 17);
    }
  } else {
    poly(c, '#202039', -105, -5, -78, -71, -17, -118, 43, -109, 93, -57, 103, -4, 19, 6);
    poly(c, '#8b6a82', -94, -14, -73, -69, -16, -112, 40, -101, -7, -21);
    poly(c, '#e8abb0', -72, -66, -15, -112, 40, -101, -16, -90);
    poly(c, '#544464', -10, -23, 40, -101, 87, -51, 97, -9, 40, -11);
    poly(c, '#d09286', -2, -34, 40, -101, 87, -51, 47, -72);
    poly(c, '#443953', -113, -2, -92, -35, -64, -41, -41, 4);
    poly(c, '#f1995d', -113, -4, -92, -35, -64, -41, -77, -20);
  }
}
export function alert(c: Pen, ramp: boolean) {
  poly(c, ink, -32, -54, 32, -54, 32, -14, 0, 6, -32, -14);
  poly(c, ramp ? '#16e2ca' : '#ff4837', -27, -49, 27, -49, 27, -17, 0, -1, -27, -17);
  if (ramp) poly(c, ink, -21, -21, 0, -42, 21, -21, 21, -11, 0, -30, -21, -11);
  else {
    c.fillStyle = cream;
    c.fillRect(-5, -44, 10, 19);
    oval(c, cream, 0, -16, 5, 5);
  }
}
export function dart(c: Pen) {
  poly(c, '#f93939aa', -18, 0, 19, 0, 1, 121);
  poly(c, '#fff276', -12, 0, 12, 0, 1, 83);
  poly(c, ink, -23, -6, -24, -34, 0, -61, 24, -34, 23, -6);
  poly(c, '#ff4038', -18, -10, -18, -32, 0, -54, 18, -32, 18, -10);
  oval(c, cream, 0, -24, 12, 8);
  gleam(c, 0, -40, 10);
}
export function lock(c: Pen) {
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    poly(c, cream, 32, -67, 69, -67, 69, -32, 54, -32, 54, -52, 32, -52);
    poly(c, '#f3303a', 35, -65, 66, -65, 66, -35, 57, -35, 57, -56, 35, -56);
  }
}
