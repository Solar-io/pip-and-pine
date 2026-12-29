import type { Depth } from './depth';

// World units are CSS-like pixels. Angles in radians; +x east, +y south.
export const size = 3600,
  radius = 12,
  spacing = 10;
// Every snake widens as it eats: the starting width up to 14 links, three times that only from 500.
export function girth(length: number) {
  return 1 + 2 * Math.max(0, Math.min(1, (length - 14) / 486));
}
export const levels = ['Quiet', 'Swift', 'Wild'] as const;
export const names = [
  'You',
  'Pippin',
  'Bracken',
  'Moth',
  'Otter',
  'Rue',
  'Juniper',
  'Fern',
  'Skipper',
  'Ash',
  'Briar',
  'Fig',
  'Tansy',
  'Mallow',
  'Scout',
  'Birch',
  'Piper',
];
export type Level = 0 | 1 | 2;
export interface Point {
  x: number;
  y: number;
}
export interface Swimmer extends Point {
  angle: number;
  aim: number;
  length: number;
  // Nearest first. Sample at distance intervals; omit the head. Length is earned, not a countdown.
  trail: number[];
  gap: number;
  boost: boolean;
  burn: number; // fractional links spent
  grace: number; // ticks of immunity after recovery
}
export interface Seed extends Point {
  value: number;
}
export interface RecordBook {
  length: number;
  crowns: number;
}
export interface Arena {
  kind: 'creek-arena-v1';
  westOpening?: boolean; // Absent in earlier checkpoints; keep their original bloom.
  level: Level;
  records: RecordBook[];
  tick: number;
  rng: number;
  swimmers: Swimmer[];
  food: Seed[];
  score: number; // peak length this run
  lead: number; // consecutive ticks in sole first, stops at 600 once won
  lives: number; // 2, 1 or 0
  crash: 'bank' | 'island' | 'tail' | 'rival' | '';
  depth?: Depth; // Kings, power-ups and skins. Absent in earlier checkpoints: they play as before.
}
export function pack(x: number, y: number) {
  return Math.round(x) + 4096 * Math.round(y);
}
export function point(p: number): Point {
  return { x: p % 4096, y: Math.floor(p / 4096) };
}
export function distance(a: Point, b: Point) {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}
export function order(s: Arena) {
  return s.swimmers.map((_, i) => i).sort((a, b) => s.swimmers[b].length - s.swimmers[a].length || a - b);
}
export function rank(s: Arena) {
  return 1 + s.swimmers.filter((r) => r.length > s.swimmers[0].length).length;
}
// The bloom moves between four coves. A double harvest tempts trailing swimmers into traffic.
export const coves = [
  { x: 2160, y: 1700 },
  { x: 950, y: 880 },
  { x: 970, y: 2610 },
  { x: 2720, y: 2670 },
];
export const bloomRadius = 180,
  season = 1200;
const westCove = { x: 650, y: 2220 };
export function bloom(s: Arena) {
  if (s.westOpening && s.tick < season) return westCove;
  return coves[Math.floor(s.tick / season) % coves.length];
}
// The shoreline, not the canopy, is solid. Keep the central channel open east-west.
export const islands = [
  [360, 470, 90],
  [860, 350, 107],
  [1520, 510, 150],
  [2240, 280, 95],
  [2970, 480, 127],
  [550, 1020, 142],
  [1260, 900, 74],
  [1920, 960, 124],
  [2550, 820, 160],
  [3280, 1060, 90],
  [275, 1640, 116],
  [880, 1490, 108],
  [1450, 1330, 142],
  [2010, 1440, 80],
  [2560, 1650, 110],
  [3080, 1510, 128],
  [620, 2040, 100],
  [1140, 2080, 122],
  [1640, 2140, 91],
  [2180, 2100, 126],
  [2850, 2070, 106],
  [3350, 2250, 115],
  [380, 2570, 119],
  [1320, 2650, 134],
  [1860, 2490, 74],
  [2320, 2640, 114],
  [3150, 2730, 95],
  [660, 3190, 147],
  [1100, 3090, 80],
  [1650, 3150, 113],
  [2180, 3220, 105],
  [2740, 3130, 147],
  [3360, 3270, 93],
].map(([x, y, r]) => ({ x, y, r }));
export function hazard(p: Point, pad = radius) {
  if (Math.min(p.x, p.y, size - p.x, size - p.y) < pad) return 'bank';
  return islands.some((i) => distance(i, p) < (i.r + pad) ** 2) ? 'island' : '';
}
