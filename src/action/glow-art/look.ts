// One palette for each grove, in the order of `groups`. The hedges, the floor, the land around
// them, the signs and the maze map all read from here, so a grove is one place everywhere.
import { groups, type Maze } from '../glow-model';
import type { Twist } from '../glow-mazes';
import type { Ink } from '../kit';

export type Look = {
  twist: Twist;
  /** Sky or ceiling: the far end, the middle and the horizon. */
  sky: readonly [string, string, string];
  /** Far, middle and near land around the maze. */
  land: readonly [string, string, string];
  floor: readonly [string, string];
  slab: string;
  /** Marks on the slab. */
  mark: string;
  ink: string;
  side: string;
  top: string;
  leaf: string;
  tip: string;
  rim: string;
  fruit: string;
  /** What the dark is made of, as r,g,b. */
  veil: string;
};
const looks: Record<Twist, Omit<Look, 'twist'>> = {
  garden: {
    sky: ['#071a2e', '#12405a', '#2f8580'], land: ['#1f6460', '#17504f', '#0d3338'],
    floor: ['#2a2342', '#3b2a49'], slab: '#4b3857', mark: '#6b5070',
    ink: '#08242c', side: '#0f4446', top: '#1e7366', leaf: '#2f9279', tip: '#7ccb9b', rim: '#b4e8b8', fruit: '#ff7b63', veil: '5,16,30',
  },
  tunnels: {
    sky: ['#170d0a', '#3a2016', '#6b3f22'], land: ['#5b3520', '#452616', '#27140d'],
    floor: ['#3b2119', '#4a2a1c'], slab: '#5e3826', mark: '#83543a',
    ink: '#1b0d09', side: '#54301b', top: '#96653a', leaf: '#7f9a45', tip: '#cfa865', rim: '#f0cb8b', fruit: '#56d6bd', veil: '18,9,7',
  },
  gates: {
    sky: ['#2a3158', '#a4566b', '#ffb27a'], land: ['#8a4a63', '#5e3352', '#331f3b'],
    floor: ['#22384e', '#2c4860'], slab: '#375871', mark: '#52788f',
    ink: '#2a1622', side: '#74323a', top: '#bd6150', leaf: '#4f8d68', tip: '#eba97d', rim: '#ffd9ad', fruit: '#ffc95a', veil: '20,14,32',
  },
  buds: {
    sky: ['#7fb0c4', '#c9d9cf', '#ffe3c2'], land: ['#a9c9b4', '#7fae9f', '#4e8283'],
    floor: ['#34516b', '#40607a'], slab: '#4b6e88', mark: '#7fa3b2',
    ink: '#24485a', side: '#5d918a', top: '#a6d1b1', leaf: '#c9e6bf', tip: '#f8f2d4', rim: '#fffbe6', fruit: '#f58ba6', veil: '24,44,62',
  },
  dark: {
    sky: ['#04070f', '#0b1526', '#1a2b44'], land: ['#121f35', '#0c1628', '#060b17'],
    floor: ['#101b2f', '#13243b'], slab: '#1b3049', mark: '#35557a',
    ink: '#04070f', side: '#131c31', top: '#33456a', leaf: '#465d86', tip: '#7f9cc4', rim: '#a9c6e6', fruit: '#ffb45c', veil: '3,6,14',
  },
  starfall: {
    sky: ['#051526', '#0a3047', '#1d6a72'], land: ['#2c6d80', '#1b4a63', '#0d2940'],
    floor: ['#0c2238', '#10304a'], slab: '#17405c', mark: '#3f7f9b',
    ink: '#0a2238', side: '#3d7f98', top: '#b9e3e6', leaf: '#dcf6f0', tip: '#ffffff', rim: '#ffffff', fruit: '#ff7fae', veil: '4,14,28',
  },
};
export const look = groups.map((g): Look => ({ twist: g.twist, ...looks[g.twist] }));
export const lookOf = (m: Maze) => look[m.group];

/** The same number between 0 and 1 for the same tile and purpose, every time. */
export function hash(i: number, k = 0) {
  let h = Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Draw around a point at a size, and leave the pen as it was. */
export function at(c: Ink, x: number, y: number, s: number, draw: () => void, turn = 0) {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  c.scale(s, s);
  draw();
  c.restore();
}
/** A closed shape of curves: start point, then six numbers for each curve. */
export function curve(c: Ink, color: string, x: number, y: number, ...p: number[]) {
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 0; i < p.length; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
/** An open line of curves, in the same notation. */
export function strand(c: Ink, color: string, w: number, x: number, y: number, ...p: number[]) {
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 0; i < p.length; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.stroke();
}
export function arc(c: Ink, color: string, w: number, x: number, y: number, r: number, from: number, to: number) {
  c.beginPath();
  c.arc(x, y, r, from, to);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.stroke();
}
