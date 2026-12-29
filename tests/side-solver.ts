// A best-first route finder over the real rules: short stretches of held input, nothing else.
import { TILE } from '../src/side/art';
import type { Pad } from '../src/side/input';
import { cellAt, solid, tileOf } from '../src/side/tiles';
import { cloneWorld, step, type World } from '../src/side/hop/world';

export interface Move {
  x: number;
  y: number;
  run: boolean;
  jump: boolean;
  act: boolean;
}
const move = (x: number, run: boolean, jump: boolean, y = 0, act = false): Move => ({ x, y, run, jump, act });
export const moves: Move[] = [
  move(1, true, true),
  move(1, true, false),
  move(1, false, true),
  move(1, false, false),
  move(0, false, false),
  move(0, false, true),
  move(-1, false, false),
  move(-1, false, true),
  move(-1, true, true),
  move(-1, true, false),
  move(0, false, false, 1),
];

export function hold(world: World, m: Move, frames: number, held: boolean) {
  let down = held;
  for (let i = 0; i < frames && world.status === 'play'; i++) {
    const pad: Pad = { x: m.x, y: m.y, run: m.run, jump: m.jump, jumped: m.jump && !down, acted: m.act && i === 0 };
    down = m.jump;
    step(world, pad);
  }
}

// Steps from each open tile to the target, ignoring gravity: only a sense of direction.
function distances(world: World, at: number, col: number, row: number) {
  const grid = world.scenes[at].grid;
  const out = new Int32Array(grid.cols * grid.rows).fill(1e6);
  const queue = [[col, row]];
  out[row * grid.cols + col] = 0;
  for (let i = 0; i < queue.length; i++) {
    const [c, r] = queue[i];
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c + dc,
        y = r + dr;
      if (x < 0 || y < 0 || x >= grid.cols || y >= grid.rows) continue;
      const k = y * grid.cols + x;
      if (out[k] < 1e6 || (solid(cellAt(grid, x, y)) && !['brick', 'prize'].includes(cellAt(grid, x, y)))) continue;
      out[k] = out[r * grid.cols + c] + 1;
      queue.push([x, y]);
    }
  }
  return out;
}

export interface Goal {
  at: number; // scene
  col: number;
  row: number;
  done(world: World): boolean;
  score?(world: World): number;
}

function key(w: World, held: boolean) {
  const h = w.hero;
  const s = w.scenes[w.at];
  let k = `${w.at},${h.x >> 3},${h.y >> 3},${Math.round(h.vx / 60)},${Math.round(h.vy / 150)},${+h.ground},${+held},${h.power},${+(h.inv > 0)},${w.seals}`;
  if (h.power === 'glide') k += `,m${Math.round(h.meter * 5)},${Math.ceil(h.flight)}`;
  // Moving things make the same spot a different situation.
  const lift = s.lifts.find((l) => Math.abs(l.x0 - h.x) < 14 * TILE);
  if (lift) k += `,l${Math.floor((w.t % lift.period) * 3)}`;
  if (s.spouts.some((p) => Math.abs(p.x - h.x) < 6 * TILE)) k += `,w${Math.floor(((w.t % 3.2) * 4))}`;
  for (const p of s.planks) if (Math.abs(p.x - h.x) < 3 * TILE && (p.gone || p.t)) k += `,p${p.x >> 5},${Math.ceil(p.gone * 2)},${Math.ceil(p.t * 6)}`;
  if (w.level.scroll) k += `,s${w.scroll >> 4}`;
  for (const f of s.foes) if (Math.abs(f.x - h.x) < 128 && Math.abs(f.y - h.y) < 128) k += `,f${f.x >> 4},${f.y >> 4},${f.state}`;
  const b = w.boss;
  if (b && b.state !== 'sleep') k += `,b${b.x >> 4},${b.y >> 4},${b.state},${b.hp},${Math.floor(b.t * 4)}`;
  return k;
}

// `trail`, when given, is filled with the moves that got there, or towards the closest it came.
export function solve(start: World, goal: Goal, limit = 200_000, frames = 9, trail?: Move[]): World | null {
  const field = distances(start, goal.at, goal.col, goal.row);
  const grid = start.scenes[goal.at].grid;
  const estimate = (w: World) => {
    if (goal.score) return goal.score(w);
    if (w.at !== goal.at) return 1000;
    const c = Math.max(0, Math.min(grid.cols - 1, tileOf(w.hero.x + w.hero.w / 2)));
    const r = Math.max(0, Math.min(grid.rows - 1, tileOf(w.hero.y + w.hero.h / 2)));
    return field[r * grid.cols + c];
  };
  type Way = { m: Move; from?: Way };
  type Node = { w: World; held: boolean; cost: number; depth: number; way?: Way };
  const heap: Node[] = [];
  const push = (n: Node) => {
    heap.push(n);
    let i = heap.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up].cost <= n.cost) break;
      heap[i] = heap[up];
      i = up;
    }
    heap[i] = n;
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let child = i * 2 + 1;
        if (child >= heap.length) break;
        if (child + 1 < heap.length && heap[child + 1].cost < heap[child].cost) child++;
        if (heap[child].cost >= last.cost) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return top;
  };
  const seen = new Set<string>();
  push({ w: cloneWorld(start), held: false, cost: 0, depth: 0 });
  let spent = 0;
  let near: { cost: number; way: Way } | undefined;
  const follow = (way: Way | undefined) => {
    trail!.length = 0;
    for (; way; way = way.from) trail!.unshift(way.m);
  };
  while (heap.length && spent < limit) {
    const node = pop();
    for (const m of moves) {
      if (m.y && !node.w.scenes[node.w.at].room.doors.size) continue;
      const w = cloneWorld(node.w);
      let reached = false;
      let down = node.held;
      for (let i = 0; i < frames && w.status !== 'dead' && !reached; i++) {
        hold(w, m, 1, down);
        down = m.jump;
        reached = goal.done(w);
        if (w.status !== 'play') break;
      }
      if (reached) {
        if (trail) follow({ m, from: node.way });
        return w;
      }
      if (w.status !== 'play') continue;
      const k = key(w, down);
      if (seen.has(k)) continue;
      seen.add(k);
      spent++;
      const way = trail && { m, from: node.way };
      const cost = estimate(w) + (node.depth + 1) * 0.04;
      if (way && (!near || estimate(w) < near.cost)) near = { cost: estimate(w), way };
      push({ w, held: down, depth: node.depth + 1, cost, way });
    }
  }
  if (trail) follow(near?.way);
  return null;
}
