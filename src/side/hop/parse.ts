// Hand-written rows become a tile grid plus the things standing on it.
import { TILE, type Theme } from '../art';
import type { Cell, Grid } from '../tiles';

export interface LevelDef {
  id: string;
  name: string;
  theme: Theme;
  tip: string;
  // Stretches of the level, left to right, all the same height. Short rows are open air.
  main: string[][];
  bonus?: string[][];
  lift?: { across?: [number, number]; up?: [number, number] }; // travel in tiles, seconds per round trip
  scroll?: number; // pixels per second the storm pushes from the left
}
export type Prize = 'acorn' | 'power' | 'ember' | 'samara';
export type Spawn = {
  kind: 'snail' | 'burr' | 'puffball' | 'crow' | 'snapper' | 'boar' | 'acorn' | 'seal' | 'emberberry' | 'samara' | 'honeycake' | 'spring' | 'post' | 'goal' | 'secret' | 'lift' | 'clam' | 'gannet' | 'jelly' | 'spout' | 'plank' | 'parcel' | 'heron';
  col: number;
  row: number;
  n?: number; // seal number, or 1 for a lift that travels up
};
export interface Room {
  grid: Grid;
  spawns: Spawn[];
  start: { col: number; row: number };
  back?: { col: number; row: number }; // where the bonus room returns you
  gate?: number; // column that shuts behind you in a boss arena
  doors: Set<number>; // log tops you can duck into
  prizes: Map<number, Prize>;
}

const tiles: Record<string, Cell> = {
  '#': 'ground', B: 'block', b: 'brick', '?': 'prize', H: 'prize', E: 'prize', G: 'prize',
  '=': 'ledge', '^': 'spike', '~': 'water', P: 'pipe', D: 'pipe', U: 'pipe',
};
const prizes: Record<string, Prize> = { '?': 'acorn', H: 'power', E: 'ember', G: 'samara' };
const things: Record<string, Spawn['kind']> = {
  s: 'snail', r: 'burr', p: 'puffball', c: 'crow', n: 'snapper', Z: 'boar', o: 'acorn',
  J: 'spring', C: 'post', F: 'goal', X: 'secret', '-': 'lift', '|': 'lift',
  L: 'clam', V: 'gannet', Q: 'jelly', W: 'spout', _: 'plank', K: 'parcel', Y: 'heron',
};

export function parseRoom(chunks: string[][]): Room {
  const rows = chunks[0]?.length ?? 0;
  if (!rows) throw Error('A room needs rows.');
  const lines: string[] = Array(rows).fill('');
  for (const chunk of chunks) {
    if (chunk.length !== rows) throw Error(`Stretches must all be ${rows} rows high.`);
    const width = Math.max(...chunk.map((r) => r.length));
    chunk.forEach((r, i) => (lines[i] += r.padEnd(width, '.')));
  }
  const cols = lines[0].length;
  const room: Room = {
    grid: { cols, rows, cells: Array(cols * rows).fill(''), shared: true },
    spawns: [],
    start: { col: -1, row: -1 },
    doors: new Set(),
    prizes: new Map(),
  };
  lines.forEach((line, row) => {
    [...line].forEach((ch, col) => {
      const at = row * cols + col;
      if (ch === '.' || ch === ' ') return;
      if (Object.hasOwn(tiles, ch)) {
        room.grid.cells[at] = tiles[ch];
        if (Object.hasOwn(prizes, ch)) room.prizes.set(at, prizes[ch]);
        if (ch === 'D' || ch === 'U') room.doors.add(at);
      } else if (ch === 'T') room.start = { col, row };
      else if (ch === 'R') room.back = { col, row };
      else if (ch === 'A') room.gate = col;
      else if (ch === '1' || ch === '2' || ch === '3') room.spawns.push({ kind: 'seal', col, row, n: Number(ch) - 1 });
      else if (Object.hasOwn(things, ch)) room.spawns.push({ kind: things[ch], col, row, ...(ch === '|' && { n: 1 }) });
      else throw Error(`Unknown mark “${ch}” at ${col},${row}.`);
    });
  });
  // Treasure left in a pool sits in water too, so swimming carries on through it.
  const { cells } = room.grid;
  for (const { col, row } of room.spawns) {
    const at = row * cols + col;
    const wet = (i: number) => cells[i] === 'water';
    if (!cells[at] && ((col > 0 && wet(at - 1)) || (col < cols - 1 && wet(at + 1)) || (row > 0 && wet(at - cols)))) cells[at] = 'water';
  }
  if (room.start.col < 0) throw Error('A room needs a start (T).');
  return room;
}

export const feet = (row: number) => (row + 1) * TILE;
