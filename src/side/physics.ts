// Axis-separated box movement against the grid. Speeds stay under one tile per step.
import { TILE } from './art';
import { cellAt, solid, tileOf, type Grid } from './tiles';

export const STEP = 1 / 60;
const EPS = 0.001;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Body extends Box {
  vx: number;
  vy: number;
  ground: boolean;
}
export interface Hit {
  wall: -1 | 0 | 1;
  ceiling: [number, number][]; // tiles struck from below, nearest the middle first
}

export const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function blocked(grid: Grid, box: Box) {
  for (let row = tileOf(box.y); row <= tileOf(box.y + box.h - EPS); row++)
    for (let col = tileOf(box.x); col <= tileOf(box.x + box.w - EPS); col++) if (solid(cellAt(grid, col, row))) return true;
  return false;
}

export function move(grid: Grid, body: Body, dt = STEP, drop = false): Hit {
  const hit: Hit = { wall: 0, ceiling: [] };
  if (body.vx) {
    const way = body.vx > 0 ? 1 : -1;
    let x = body.x + body.vx * dt;
    const col = tileOf(way > 0 ? x + body.w - EPS : x);
    for (let row = tileOf(body.y); row <= tileOf(body.y + body.h - EPS); row++)
      if (solid(cellAt(grid, col, row))) {
        x = way > 0 ? col * TILE - body.w : (col + 1) * TILE;
        hit.wall = way;
        body.vx = 0;
        break;
      }
    body.x = x;
  }
  let y = body.y + body.vy * dt;
  body.ground = false;
  const left = tileOf(body.x),
    right = tileOf(body.x + body.w - EPS);
  if (body.vy > 0) {
    const row = tileOf(y + body.h - EPS);
    for (let col = left; col <= right; col++) {
      const kind = cellAt(grid, col, row);
      if (solid(kind) || (kind === 'ledge' && !drop && body.y + body.h <= row * TILE + EPS)) {
        y = row * TILE - body.h;
        body.vy = 0;
        body.ground = true;
        break;
      }
    }
  } else if (body.vy < 0) {
    const row = tileOf(y);
    for (let col = left; col <= right; col++) if (solid(cellAt(grid, col, row))) hit.ceiling.push([col, row]);
    if (hit.ceiling.length) {
      const middle = body.x + body.w / 2;
      hit.ceiling.sort((a, b) => Math.abs((a[0] + 0.5) * TILE - middle) - Math.abs((b[0] + 0.5) * TILE - middle));
      y = (row + 1) * TILE;
      body.vy = 0;
    }
  }
  body.y = y;
  return hit;
}
