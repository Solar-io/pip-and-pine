// The six drivers, their families and their wagons. Side view, facing right.
// Heads sit in a 40-unit box around (0,0); wagons in a 110-unit box, wheels touching y = 0.
import type { Piece } from '../types';
import { type Brush, cut, glow, line, mix, oval } from './ink';

export const EDGE = '#2a1c2c';
export const CREAM = '#fffaec';
interface Coat {
  name: string;
  own: string;
  deep: string;
  light: string;
  fur: string;
}
export const DRIVERS: Record<Piece, Coat> = {
  fox: { name: 'Fox', own: '#b3331f', deep: '#7d2016', light: '#e0603a', fur: '#ee7a2b' },
  hedgehog: { name: 'Hedgehog', own: '#7a3b74', deep: '#532650', light: '#a86aa0', fur: '#7b553d' },
  owl: { name: 'Owl', own: '#34519f', deep: '#22376f', light: '#6d8ad0', fur: '#b88450' },
  frog: { name: 'Frog', own: '#3c7a20', deep: '#275215', light: '#7cb24a', fur: '#8cc63f' },
  rabbit: { name: 'Rabbit', own: '#0b7479', deep: '#064e52', light: '#49adab', fur: '#e4d3b8' },
  badger: { name: 'Badger', own: '#94640a', deep: '#654206', light: '#d9a02f', fur: '#f4ecdc' },
};
export const DRIVER_IDS = Object.keys(DRIVERS) as Piece[];

const eye = (c: Brush, x: number, y: number, r = 2.3) => {
  oval(c, EDGE, x, y, r, r * 1.18);
  oval(c, CREAM, x + r * 0.32, y - r * 0.42, r * 0.36);
};
const blush = (c: Brush, x: number, y: number) => oval(c, '#e8603a55', x, y, 3, 2);

export const HEADS: Record<Piece, (c: Brush) => void> = {
  fox(c) {
    cut(c, '#ee7a2b', 'M-14-3-17-22Q-9-20-3-13 2-15 7-13 11-20 18-22L17-4Q20 1 23 6 21 11 14 11 6 16-4 14-14 11-15 3Z', EDGE, 2);
    cut(c, '#ffa24a', 'M-13-4-15-19Q-9-16-4-11-10-9-13-4ZM7-11Q10-12 13-9L10-6Q8-8 5-9Z');
    cut(
      c,
      '#3a2430',
      'M-13.5-9-15.6-19.6Q-10-17-6.500-12.500-11-12-13.500-9ZM15.400-9 16.400-19.400Q12.500-17 10-13.500 13.500-12.400 15.400-9Z',
    );
    cut(c, '#fff3d8', 'M-14 4Q-7 1-1 5 4 7 8 3 15 0 23 6 21 11 14 11 6 16-4 14-12 12-14 4Z');
    eye(c, 1, -1);
    eye(c, 12.5, -2);
    oval(c, EDGE, 22, 5.6, 2.5, 2);
    line(c, EDGE, 1.3, 21, 8, 17, 10.5, 13, 9.5);
  },
  hedgehog(c) {
    c.fillStyle = '#6a4634';
    c.beginPath();
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const a = 0.95 + (i / n) * 4.15,
        r = 21 + (i % 2) * 1.2,
        b = a + 4.15 / n / 2;
      c.lineTo(-3 + Math.cos(a) * r, 0 + Math.sin(a) * r * 0.98);
      if (i < n) c.lineTo(-3 + Math.cos(b) * 14.5, Math.sin(b) * 14.5);
    }
    c.closePath();
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = EDGE;
    c.stroke();
    cut(c, null, 'M-17-8-13-5M-13-14-10-10M-5-17-4-12M-19 1-14 1M-17 9-13 7M4-15 3-11', '#b98a62', 2);
    cut(c, '#f3c791', 'M-4-9Q-1-14 3-10 12-9 15-1 19 3 24 5 23 10 15 11 5 16-5 12-11 2-4-9Z', EDGE, 1.8);
    cut(c, '#ffe2b8', 'M-5 9Q3 5 9 7 15 4 23 6 22 10 15 10.500 5 15-4 11Z');
    oval(c, '#d99c67', 0, -8, 3.6, 3.4);
    eye(c, 9, -1, 2.4);
    blush(c, 4, 6);
    oval(c, EDGE, 23, 5, 2.7, 2.3);
  },
  owl(c) {
    cut(c, '#b88450', 'M-15-7-17-22Q-9-20-4-15 0-16 5-15 10-20 18-22L16-7Q20 4 13 11 1 18-11 12-19 4-15-7Z', EDGE, 2);
    cut(c, '#8b5c39', 'M-15-10-16-20Q-9-18-4-14L0-4 5-14Q10-18 17-20L15-10Q9-13 1-3-7-13-15-10Z');
    oval(c, '#fbe3b4', -6.5, 1, 8.2, 8.6);
    oval(c, '#fbe3b4', 8.5, 1, 8.2, 8.6);
    oval(c, EDGE, -5.5, 1, 5.2, 5.6);
    oval(c, EDGE, 9.5, 1, 5.2, 5.6);
    oval(c, '#ffc531', -5.2, 1, 3.7, 4.1);
    oval(c, '#ffc531', 9.8, 1, 3.7, 4.1);
    oval(c, EDGE, -4.8, 1, 2.1, 2.5);
    oval(c, EDGE, 10.2, 1, 2.1, 2.5);
    oval(c, CREAM, -4.2, -0.3, 0.9);
    oval(c, CREAM, 10.8, -0.3, 0.9);
    cut(c, '#f0862b', 'M-1 4Q1.500 1 4.500 4L1.800 11Z', EDGE, 1.2);
  },
  frog(c) {
    cut(
      c,
      '#86c13c',
      'M-17 3Q-18-5-13-8-15-20-5-20 1-20 2-12 5-13 7-12 8-20 15-19 22-17 19-8 24-3 22 4 16 15 2 15-14 14-17 3Z',
      EDGE,
      2,
    );
    cut(c, '#b5dd68', 'M-15 5Q0 11 21 4 16 13.500 2 13.600-12 13-15 5Z');
    oval(c, CREAM, -5, -12, 5.6, 5.8);
    oval(c, CREAM, 12.5, -11.5, 5.6, 5.8);
    oval(c, EDGE, -3.6, -11.5, 3, 3.5);
    oval(c, EDGE, 13.9, -11, 3, 3.5);
    oval(c, CREAM, -2.6, -13, 1.1);
    oval(c, CREAM, 14.9, -12.5, 1.1);
    cut(c, null, 'M-12 3Q4 11 19 2', EDGE, 1.9);
    blush(c, -10, 0);
    blush(c, 18, -1);
  },
  rabbit(c) {
    cut(c, '#e4d3b8', 'M-9-10Q-20-34-12-39-3-39-1-13ZM3-13Q3-38 12-38 19-34 10-10Z', EDGE, 2);
    cut(c, '#f1a59b', 'M-8-14Q-15-32-11-35-6-34-4-14ZM5-14Q7-33 12-34 15-31 8-13Z');
    cut(c, '#e4d3b8', 'M-14 1Q-14-13 1-14 14-14 17-3 22 1 21 6 18 12 11 12 2 16-6 13-14 10-14 1Z', EDGE, 2);
    cut(c, '#fff6e6', 'M-13 5Q-6 3 1 6 7 1 13 1 21 1 21 6 18 12 11 12 2 16-6 13-12 11-13 5Z');
    eye(c, 1, -2, 2.5);
    eye(c, 13, -3, 2.3);
    cut(c, '#e2675f', 'M16.500 2Q19.500 0 22 2.500L19 5.500Z');
    line(c, EDGE, 1.2, 19, 5.5, 18, 8.5, 14.5, 9);
  },
  badger(c) {
    cut(c, '#4a4650', 'M-15-5Q-18-15-11-16-5-16-4-10ZM5-11Q7-17 12-15 17-12 13-5Z', EDGE, 2);
    cut(c, '#f7f0e0', 'M-15 1Q-15-12-2-13 10-14 15-5 20 1 24 6 22 11 14 12 4 16-6 13-15 10-15 1Z', EDGE, 2);
    cut(
      c,
      '#322f3a',
      'M-15 0Q-14-8-8-11L-3-12Q-6-5 3-1 7 3 5 9-2 6-8 10-15 7-15 0ZM6-12Q12-10 15-5 19 0 22 4L16 5Q11 1 11-4 10-9 6-12Z',
    );
    eye(c, -1, 1.5, 2.5);
    eye(c, 13.6, -1, 2.2);
    oval(c, CREAM, -0.2, 0.4, 1.1);
    oval(c, CREAM, 14.3, -2, 1);
    oval(c, EDGE, 22.8, 5.6, 2.9, 2.3);
    line(c, EDGE, 1.3, 21, 8, 17, 10, 13, 9);
  },
};
// Where a hat sits: x, y, width.
export const BROW: Record<Piece, readonly [number, number, number]> = {
  fox: [2, -13, 0.86],
  hedgehog: [2, -14, 0.9],
  owl: [0.5, -15, 0.86],
  frog: [4.5, -20, 0.8],
  rabbit: [1.5, -13, 0.84],
  badger: [1, -13, 0.92],
};
type Role = 'driver' | 'spouse' | 'child';
function dress(c: Brush, kind: Piece, role: Role, season: number, own: string) {
  const [x, y, w] = BROW[kind];
  c.save();
  c.translate(x, y);
  c.scale(w, w);
  if (season === 1 && role !== 'child') {
    cut(c, '#ffd876', 'M-20 1Q0-7 20 1 12 6 0 5-12 6-20 1Z', EDGE, 1.9);
    cut(c, '#ffe59b', 'M-10-1Q-10-12 0-12 10-12 10-1 0 2-10-1Z', EDGE, 1.9);
    cut(c, own, 'M-10.200-4.500Q0-1.500 10.200-4.500L10.200-0.600Q0 2.400-10.200-0.600Z');
  } else if (season === 3) {
    cut(c, own, 'M-12 1Q-12-15 0-15 12-15 12 1Z', EDGE, 1.9);
    cut(c, CREAM, 'M-13.500 3.500Q-14.500-2-12-2.500 0-5 12-2.500 14.500-2 13.500 3.500 0 0-13.500 3.500Z', EDGE, 1.7);
    oval(c, EDGE, 0, -17, 5.4);
    oval(c, CREAM, 0, -17, 4);
  } else if (role === 'spouse') {
    // A sprig of blossom behind the ear.
    c.translate(-9, 2);
    for (let i = 0; i < 5; i++) oval(c, EDGE, Math.cos(i * 1.257) * 4, Math.sin(i * 1.257) * 4, 3.9);
    for (let i = 0; i < 5; i++) oval(c, season === 2 ? '#ffd45e' : '#fff', Math.cos(i * 1.257) * 4, Math.sin(i * 1.257) * 4, 2.8);
    oval(c, '#e0603a', 0, 0, 2.2);
  }
  c.restore();
}
export function drawHead(c: Brush, kind: Piece, role: Role = 'driver', season = 0) {
  c.lineJoin = c.lineCap = 'round';
  HEADS[kind](c);
  dress(c, kind, role, season, DRIVERS[kind].own);
}
function rider(c: Brush, kind: Piece, role: Role, x: number, y: number, size: number, season: number) {
  const { own, deep, light } = DRIVERS[kind];
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  cut(c, role === 'spouse' ? light : role === 'child' ? CREAM : deep, 'M-14 34Q-15 9 0 8 15 9 15 34Z', EDGE, 2);
  if (season > 1) {
    const ink = role === 'driver' ? CREAM : own;
    cut(c, ink, 'M-12 9Q1 16 13 9L14 16Q1 23-13 16ZM-10 15-3 18-6 29-14 27Z', EDGE, 1.7);
  }
  drawHead(c, kind, role, season);
  c.restore();
}
export function spoked(c: Brush, x: number, y: number, r: number, turn: number, ink = '#c98a4a') {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  oval(c, EDGE, 0, 0, r);
  c.lineWidth = r * 0.17;
  c.strokeStyle = ink;
  c.beginPath();
  c.arc(0, 0, r * 0.76, 0, 7);
  c.stroke();
  c.fillStyle = '#5d3a30';
  c.beginPath();
  c.arc(0, 0, r * 0.66, 0, 7);
  c.fill();
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 4);
    line(c, ink, r * 0.15, -r * 0.7, 0, r * 0.7, 0);
  }
  oval(c, EDGE, 0, 0, r * 0.3);
  oval(c, '#ffc45e', 0, 0, r * 0.2);
  c.restore();
}
const BACK: Record<Piece, (c: Brush, k: Coat, t: number) => void> = {
  fox(c, k, t) {
    line(c, EDGE, 4.5, -47, -30, -47, -92);
    line(c, '#e8b468', 2, -47, -30, -47, -91);
    const w = Math.sin(t * 2) * 2;
    c.beginPath();
    c.moveTo(-48, -93);
    c.quadraticCurveTo(-62, -97 + w, -78, -90 - w);
    c.lineTo(-71, -84);
    c.lineTo(-77, -76 - w);
    c.quadraticCurveTo(-62, -82 + w, -48, -76);
    c.closePath();
    c.fillStyle = '#ffc45e';
    c.fill();
    c.strokeStyle = EDGE;
    c.lineWidth = 2;
    c.stroke();
  },
  hedgehog(c) {
    cut(
      c,
      '#e9bf55',
      'M-52-39-56-48-47-47-49-58-39-52-36-60-28-51-20-57-14-50-4-55 0-48 12-53 18-46 30-50 34-43 46-45 46-34H-50Z',
      EDGE,
      2,
    );
    cut(c, null, 'M-44-50-40-42M-30-53-30-44M-16-51-19-43M6-49 4-42M24-46 22-41', '#b98525', 2);
    line(c, EDGE, 6, -51, -20, -57, -72);
    line(c, '#c98a4a', 2.8, -51, -20, -57, -72);
  },
  owl(c, k) {
    for (const x of [-45, 47]) {
      line(c, EDGE, 5, x, -30, x, -92);
      line(c, '#e8b468', 2.3, x, -30, x, -92);
    }
    cut(c, k.own, 'M-58-88Q-54-101-36-102H38Q56-101 60-88Z', EDGE, 2.2);
    cut(c, k.light, 'M-50-94Q-46-99-36-99.500H36Q46-99 50-95Z');
    cut(
      c,
      CREAM,
      'M-58-89H60L58-83Q53-77 48-83 43-77 38-83 33-77 28-83 23-77 18-83 13-77 8-83 3-77-2-83-7-77-12-83-17-77-22-83-27-77-32-83-37-77-42-83-47-77-52-83-56-79-58-85Z',
      EDGE,
      1.7,
    );
  },
  frog(c) {
    line(c, EDGE, 5, -30, -30, -24, -104);
    line(c, '#a8cc5c', 2.3, -30, -30, -24, -104);
    cut(c, '#5fa53a', 'M-24-118Q18-118 26-96 18-90 6-92L-16-101-20-90Q-60-86-68-98-60-116-24-118Z', EDGE, 2.2);
    cut(c, '#9ad05a', 'M-26-114Q-52-112-61-99-44-108-22-104 2-108 18-96 10-113-26-114Z');
    cut(c, '#ff9fb0', 'M-24-114Q-40-116-42-127-34-128-31-124-32-133-24-138-16-133-17-124-13-128-6-127-8-116-24-114Z', EDGE, 1.7);
    cut(c, '#ffd9df', 'M-24-116Q-30-124-24-133-18-124-24-116Z');
  },
  rabbit(c, k) {
    c.beginPath();
    c.moveTo(-43, -36);
    c.bezierCurveTo(-44, -122, 44, -122, 43, -36);
    c.strokeStyle = EDGE;
    c.lineWidth = 8;
    c.stroke();
    c.strokeStyle = k.light;
    c.lineWidth = 4.2;
    c.stroke();
    c.setLineDash([5, 6]);
    c.strokeStyle = CREAM;
    c.lineWidth = 2;
    c.stroke();
    c.setLineDash([]);
  },
  badger(c, k) {
    line(c, EDGE, 9, -42, -70, -42, -106);
    line(c, '#6f6a78', 5, -42, -70, -42, -105);
    cut(c, '#4d4957', 'M-51-105H-33L-35-111H-49Z', EDGE, 1.8);
    cut(c, CREAM, 'M-58-32Q-64-92-26-96 16-96 18-32Z', EDGE, 2.2);
    cut(c, '#ecd9ae', 'M-58-34Q-63-88-30-94-46-78-44-34ZM-25-34Q-28-80-22-95L-16-95Q-20-78-17-34ZM4-34Q4-76-3-92 17-84 17-34Z');
    cut(c, k.own, 'M-59-40Q-60-46-59-52H17Q18-46 18-40Z', EDGE, 1.5);
  },
};
const SIDE: Record<Piece, (c: Brush, k: Coat) => void> = {
  fox(c, k) {
    cut(c, k.own, 'M-52-42H34Q46-44 50-62 54-69 61-65 66-60 60-56 60-26 45-18H-44Q-53-19-54-30Z', EDGE, 2.4);
    cut(c, k.light, 'M-50-39H36Q48-42 52-60L55-61Q53-38 40-34H-51Z');
    cut(c, null, 'M-48-27H48', k.deep, 2.2);
    cut(c, '#ffc45e', 'M-7-29-2-36 3-29-2-22Z', EDGE, 1.3);
  },
  hedgehog(c, k) {
    cut(c, k.own, 'M-52-31H52L46-17H-46Z', EDGE, 2.4);
    cut(c, k.light, 'M-50-29.500H50L49-26H-49Z');
    for (const x of [-46, -28, -10, 8, 26, 44]) {
      line(c, EDGE, 7, x, -24, x * 1.09, -47);
      line(c, k.light, 3.6, x, -24, x * 1.09, -47);
    }
    line(c, EDGE, 7.5, -54, -44, 54, -44);
    line(c, k.own, 4, -54, -44, 54, -44);
    line(c, EDGE, 6, 52, -30, 58, -62);
    line(c, k.light, 2.8, 52, -30, 58, -62);
  },
  owl(c, k) {
    cut(c, k.own, 'M-52-42Q-30-34-14-41H48Q56-44 60-56L64-54Q64-26 46-18H-40Q-54-22-52-42Z', EDGE, 2.4);
    cut(c, k.light, 'M-49-38Q-30-31-13-38H50L48-34H-12Q-30-27-48-34Z');
    cut(c, null, 'M-38-25Q-2-20 42-25', CREAM, 1.9);
  },
  frog(c, k) {
    cut(c, k.own, 'M-54-43H56Q56-18 28-14H-26Q-54-18-54-43Z', EDGE, 2.4);
    cut(c, null, 'M-36-42Q-35-22-24-15M-14-42Q-14-24-9-15M14-42Q14-24 11-15M36-42Q35-22 27-15', k.deep, 2);
    cut(c, '#ffc45e', 'M-55-39H57L56-34H-54ZM-47-25Q0-19 49-25L46-20.500Q0-15-44-20.500Z', EDGE, 1.3);
  },
  rabbit(c, k) {
    cut(c, k.own, 'M-51-42H53L45-16Q0-12-43-16Z', EDGE, 2.4);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 9; i++) {
        const y = -34 + r * 7,
          x = -43 + i * 10.5 + (r % 2) * 5;
        if (Math.abs(x) < 46 - r * 2.5) weave(c, k.light, x, y);
      }
    line(c, EDGE, 9, -51, -42, 53, -42);
    line(c, CREAM, 5, -51, -42, 53, -42);
    c.setLineDash([3, 5]);
    line(c, k.light, 5, -49, -42, 52, -42);
    c.setLineDash([]);
  },
  badger(c, k) {
    cut(c, k.own, 'M-58-40H36Q46-41 52-55L58-53Q60-26 48-18H-48Q-58-20-58-40Z', EDGE, 2.4);
    cut(c, k.light, 'M-56-38H38Q47-39 51-46L50-34H-56Z');
    cut(c, k.deep, 'M-46-31H-26V-22H-46ZM-18-31H2V-22H-18ZM10-31H30V-22H10Z');
    cut(c, CREAM, 'M-39-29-36-26.500-39-24-42-26.500ZM-8-29-5-26.500-8-24-11-26.500ZM20-29 23-26.500 20-24 17-26.500Z');
  },
};
function weave(c: Brush, ink: string, x: number, y: number) {
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x - 3.6, y + 1.5);
  c.quadraticCurveTo(x, y - 2.5, x + 3.6, y + 1.5);
  c.stroke();
}

export interface Load {
  spouse?: boolean;
  kids?: number;
  turn?: number; // how far the wheels have rolled
  season?: number;
  lamp?: number; // 0 to 1
  t?: number;
  joining?: { who: 'spouse' | number; part: number }; // the spouse, or how many children, still on the way up
  waving?: boolean;
  lanterns?: boolean; // the winner's
}
export function drawWagon(c: Brush, kind: Piece, load: Load = {}) {
  const { spouse = false, kids = 0, turn = 0, season = 0, lamp = 0, t = 0, joining, waving, lanterns } = load;
  const k = DRIVERS[kind];
  c.save();
  c.lineJoin = c.lineCap = 'round';
  for (const [x, r] of [
    [-26, 13],
    [37, 11.5],
  ])
    spoked(c, x, -r - 2.5, r, turn / r + 0.4, '#8d5a35');
  line(c, EDGE, 5, -30, -17, 34, -17);
  BACK[kind](c, k, t);
  /** Someone new runs up from behind and jumps in. */
  const seat = (role: Role, x: number, y: number, size: number, late: boolean) => {
    if (late) {
      const u = joining!.part;
      x = mix(-112, x, u);
      y = mix(-22, y, u) - Math.sin(u * Math.PI) * 58;
    }
    rider(c, kind, role, x, y, size, season);
    if (!waving || role !== 'child') return;
    const lift = Math.sin(t * 7 + x) * 5;
    line(c, EDGE, 6.4, x - 5, y + 9, x - 11, y - 13 + lift);
    line(c, k.fur, 3.6, x - 5, y + 9, x - 11, y - 13 + lift);
  };
  const gap = Math.min(12.5, 27 / Math.max(1, kids - 1));
  const late = typeof joining?.who === 'number' ? joining.who : 0;
  for (let i = kids - 1; i >= 0; i--)
    seat(
      'child',
      -17 - i * gap - (spouse ? 0 : -8),
      -53 - (i % 2) * 4.5 + Math.sin(t * 2.4 + i * 2) * 0.7,
      0.5,
      i >= kids - late,
    );
  if (spouse) seat('spouse', 2, -63 + Math.sin(t * 1.9 + 1) * 0.7, 0.7, joining?.who === 'spouse');
  seat('driver', 27, -66 + Math.sin(t * 1.7) * 0.7, 0.8, false);
  SIDE[kind](c, k);
  // The lamp on the dash is lit from the autumn evening on.
  line(c, EDGE, 3, 57, -50, 66, -60);
  line(c, EDGE, 3, 66, -60, 66, -54);
  if (lamp > 0.05) {
    c.globalAlpha = lamp;
    glow(c, 66, -46, 34, '#ffc45ecc');
    c.globalAlpha = 1;
  }
  cut(c, '#5b2b2a', 'M61-54H71L73-38H59Z', EDGE, 1.8);
  cut(c, lamp > 0.05 ? '#fff0a0' : '#ffd98a', 'M63-51H69L70.500-41H61.500Z');
  spoked(c, -31, -14, 14, turn / 14);
  spoked(c, 32, -12.5, 12.5, turn / 12.5);
  if (lanterns) {
    cut(c, null, 'M-72-122Q0-88 74-122', EDGE, 2);
    for (let i = 0; i < 9; i++) {
      const u = i / 8,
        x = -72 + u * 146,
        y = -122 + 68 * u * (1 - u);
      glow(c, x, y + 9, 20, '#ffd267bb');
      oval(c, EDGE, x, y + 8, 7.6, 8.6);
      oval(c, ['#ffd267', '#ff8a5c', '#9fe0cf'][i % 3], x, y + 8, 5.8, 6.8);
    }
  }
  c.restore();
}
/** A small canvas for the panel, the cards and the setup screen. */
export function picture(w: number, h: number, paint: (c: Brush, w: number, h: number) => void, cls = '') {
  const v = document.createElement('canvas');
  v.width = w * 2;
  v.height = h * 2;
  v.style.width = `${w}px`;
  v.style.height = `${h}px`;
  v.className = cls;
  v.setAttribute('aria-hidden', 'true');
  const draw = () => {
    const c = v.getContext('2d')!;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.lineJoin = c.lineCap = 'round';
    paint(c, w, h);
  };
  draw();
  // The browser may drop every canvas at once, after a sleep for example, and hands them back empty.
  v.addEventListener('contextrestored', draw);
  return v;
}
/** A driver's head, fitted to a square of `size`. */
export function headshot(kind: Piece, size: number, cls = '', tile = false) {
  return picture(
    size,
    size,
    (c) => {
      if (tile) oval(c, DRIVERS[kind].own, size / 2, size / 2, size / 2);
      const k = (size / 52) * (kind === 'rabbit' ? 0.84 : 1);
      c.translate(size * 0.46, size * (kind === 'rabbit' ? 0.66 : 0.56));
      c.scale(k, k);
      drawHead(c, kind);
    },
    cls,
  );
}
