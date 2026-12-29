// Hand-drawn stretches become a grid and the machines standing on it.
import { TILE } from '../art';
import type { Cell, Grid } from '../tiles';
import type { GunTheme, Weapon } from './contract';

export type BossKind = 'sawjaw' | 'crane' | 'engine' | 'slag' | 'core' | 'tipper';
export interface StageDef {
  id: string;
  name: string;
  theme: GunTheme;
  boss: BossKind;
  tip: string;
  rows: number;
  ride?: number; // a cart takes everyone along at this speed until the arena
  // Stretches from left to right. Each is drawn from the bottom up: rows left off the top are air.
  map: string[][];
}
export type FoeKind = 'scuttler' | 'trooper' | 'turret' | 'hopper' | 'drone' | 'bomber' | 'mine' | 'crate' | 'wave' | 'handcar';
export interface Spawn {
  kind: FoeKind;
  col: number;
  row: number;
  weapon?: Weapon;
}
export interface Mark {
  col: number;
  row: number;
}
// Fixed things in a cart's way: rubble to jump, and a beam to duck that cannot be jumped.
export interface Hazard {
  kind: 'rubble' | 'beam';
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Parsed {
  grid: Grid;
  spawns: Spawn[];
  hazards: Hazard[];
  bridges: Set<number>; // cells that give way underfoot
  start: Mark;
  posts: Mark[]; // checkpoints, in the order they are met
  arena: Mark;
  train?: { from: number; to: number }; // columns where the cars run and the screen moves by itself
}

export const ARENA = 15; // tiles across, the whole fight on the narrowest screen

const tiles: Record<string, Cell> = { '#': 'ground', B: 'block', '=': 'ledge', x: 'ledge', '^': 'spike', '~': 'water' };
const foes: Record<string, FoeKind> = { s: 'scuttler', t: 'trooper', u: 'turret', h: 'hopper', d: 'drone', m: 'bomber', n: 'mine', V: 'wave', J: 'handcar' };
export const crates: Record<string, Weapon> = { F: 'fan', L: 'beam', S: 'seeker', Z: 'blaze' };

export function parseStage(def: StageDef): Parsed {
  const rows = def.rows;
  const lines: string[] = Array(rows).fill('');
  for (const chunk of def.map) {
    if (chunk.length > rows) throw Error(`${def.id}: a stretch is taller than the stage.`);
    const width = Math.max(...chunk.map((r) => r.length));
    const full = [...Array(rows - chunk.length).fill(''), ...chunk];
    full.forEach((r, i) => (lines[i] += r.padEnd(width, '.')));
  }
  const cols = lines[0].length;
  const grid: Grid = { cols, rows, cells: Array(cols * rows).fill(''), shared: true };
  const out = { grid, spawns: [] as Spawn[], hazards: [] as Hazard[], bridges: new Set<number>(), posts: [] as Mark[] } as Parsed;
  let from = -1,
    to = -1;
  lines.forEach((line, row) => {
    [...line].forEach((ch, col) => {
      const at = row * cols + col;
      if (ch === '.') return;
      if (Object.hasOwn(tiles, ch)) {
        grid.cells[at] = tiles[ch];
        if (ch === 'x') out.bridges.add(at);
      } else if (ch === 'R') out.hazards.push({ kind: 'rubble', x: col * TILE + 4, y: feet(row) - 20, w: TILE - 8, h: 20 });
      // Its underside clears a ducked head, and it reaches higher than any leap.
      else if (ch === 'Y') out.hazards.push({ kind: 'beam', x: col * TILE + 8, y: feet(row) - 250, w: TILE / 2, h: 220 });
      else if (Object.hasOwn(foes, ch)) out.spawns.push({ kind: foes[ch], col, row });
      else if (Object.hasOwn(crates, ch)) out.spawns.push({ kind: 'crate', col, row, weapon: crates[ch] });
      else if (ch === '@') out.start = { col, row };
      else if (ch === 'C') out.posts.push({ col, row });
      else if (ch === 'G') out.arena = { col, row };
      else if (ch === '{') from = col;
      else if (ch === '}') to = col;
      else throw Error(`${def.id}: unknown mark “${ch}” at ${col},${row}.`);
    });
  });
  if (!out.start || !out.arena) throw Error(`${def.id} needs a start (@) and an arena (G).`);
  if (out.arena.col + ARENA > cols) throw Error(`${def.id}: the arena runs off the map.`);
  if (from >= 0 && to > from) out.train = { from, to };
  out.posts.sort((a, b) => a.col - b.col || b.row - a.row);
  // A climb meets its checkpoints bottom first.
  if (rows > 20) out.posts.sort((a, b) => b.row - a.row);
  return out;
}

export const feet = (row: number) => (row + 1) * TILE;
