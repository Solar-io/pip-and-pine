// A player for the proof that every stage can be finished: a best-first search over
// short stretches of held input, run through the real rules and nothing else.
import { TILE } from '../src/side/art';
import { cellAt, solid, tileOf } from '../src/side/tiles';
import { targets, weakpoint } from '../src/side/gun/boss';
import { eighth, still, type GunPad } from '../src/side/gun/input';
import { feet } from '../src/side/gun/parse';
import { cloneWorld, muzzle, seen, step, type World } from '../src/side/gun/world';

export interface Move {
  x: number;
  jump: boolean;
  duck: boolean;
  drop?: boolean;
}
const moves: Move[] = [
  { x: 1, jump: false, duck: false },
  { x: 1, jump: true, duck: false },
  { x: -1, jump: false, duck: false },
  { x: -1, jump: true, duck: false },
  { x: 0, jump: false, duck: false },
  { x: 0, jump: true, duck: false },
  { x: 0, jump: false, duck: true },
];

// Steps through open tiles to the goal, ignoring gravity: only a sense of direction.
function field(w: World) {
  const { cols, rows } = w.grid;
  const out = new Int32Array(cols * rows).fill(1e6);
  const goal = [w.map.arena.col + 3, w.map.arena.row];
  const queue = [goal];
  out[goal[1] * cols + goal[0]] = 0;
  for (let i = 0; i < queue.length; i++) {
    const [c, r] = queue[i];
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c + dc,
        y = r + dr;
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const k = y * cols + x;
      if (out[k] < 1e6 || solid(cellAt(w.grid, x, y))) continue;
      // Climbing costs more than walking, so it heads for the next ledge.
      out[k] = out[r * cols + c] + 1;
      queue.push([x, y]);
    }
  }
  return out;
}

// On a climb the way on is the ledges themselves.
function ladder(w: World) {
  const ledges: { left: number; right: number; row: number }[] = [];
  const { cols, rows } = w.map.grid;
  for (let row = 0; row < rows; row++)
    for (let col = 1; col < cols - 1; col++) {
      if (w.map.grid.cells[row * cols + col] !== 'ledge') continue;
      const last = ledges.at(-1);
      if (last && last.row === row && last.right === col) last.right = col + 1;
      else ledges.push({ left: col, right: col + 1, row });
    }
  return ledges.sort((a, b) => b.row - a.row);
}

// Where to point: the nearest thing that can be hurt, snapped to eight ways.
export function aimAtSomething(w: World): number | null {
  const from = muzzle(w.hero);
  let best: number | null = null,
    far = 420;
  const look = (b: { x: number; y: number; w: number; h: number }, bias: number) => {
    const dx = b.x + b.w / 2 - from.x,
      dy = b.y + b.h / 2 - (w.hero.y + 18);
    const angle = eighth(dx, dy);
    // How far the eight-way line passes from it.
    const miss = Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle));
    const d = Math.hypot(dx, dy) * bias + Math.max(0, miss - b.h / 2) * 6;
    if (d < far && seen(w, b, -16)) {
      far = d;
      best = angle;
    }
  };
  for (const f of w.foes) if (f.awake && f.kind !== 'wave') look(f, f.kind === 'crate' ? 0.8 : 1);
  if (w.boss) for (const p of targets(w.boss)) look(p, p.role === 'weak' ? 0.4 : 0.8);
  return best;
}

export function padFor(w: World, m: Move, held: boolean): GunPad {
  const pad = { ...still(), x: m.x, duck: m.duck, drop: !!m.drop, jump: m.jump, jumped: m.jump && !held, fire: true, aim: aimAtSomething(w) };
  // A second ranger, where there is one, does as the first does.
  return w.mate ? { ...pad, mate: { ...pad } } : pad;
}

function run(w: World, m: Move, frames: number, held: boolean) {
  for (let i = 0; i < frames && w.status === 'play'; i++) {
    step(w, padFor(w, m, held));
    held = m.jump;
  }
  return held;
}

interface Node {
  world: World;
  held: boolean;
  path?: { move: Move; prior: Node['path'] };
  value: number;
}
const FRAMES = 12;

function makeScore(start: World) {
  const dist = field(start);
  const ledges = start.grid.rows > 20 ? ladder(start) : undefined;
  return function score(w: World) {
    const h = w.hero;
    let v = h.hp * 1500 + w.post * 4000 + (h.weapon !== 'pebble' ? 600 : 0);
    if (w.boss) {
      const b = w.boss;
      v += 1e6 - weakpoint(b).hp * 700;
      for (const p of b.parts) if (p.role === 'gun' || p.role === 'arm') v -= p.hp * 400;
      v -= Math.abs((h.x - b.left) / TILE - 5) * 60;
    } else if (ledges && !w.locked) {
      const next = ledges.find((l) => l.row * TILE < h.y + h.h - 8);
      const centre = h.x + h.w / 2;
      v += (feet(w.grid.rows) - (h.y + h.h)) * (h.ground ? 40 : 8);
      if (next) v -= Math.max(0, next.left * TILE + 20 - centre, centre - (next.right * TILE - 20)) * 6;
    } else {
      const col = tileOf(h.x + h.w / 2),
        row = Math.max(0, Math.min(w.grid.rows - 1, tileOf(h.y + h.h - 4)));
      v += h.x * 6 - Math.min(dist[row * w.grid.cols + col], 2000) * 60;
    }
    return v;
  };
}

// A binary heap, biggest first.
function push(heap: Node[], n: Node) {
  let i = heap.push(n) - 1;
  while (i) {
    const up = (i - 1) >> 1;
    if (heap[up].value >= n.value) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = n;
}
function pop(heap: Node[]) {
  const top = heap[0],
    last = heap.pop()!;
  if (heap.length) {
    let i = 0;
    for (;;) {
      let k = i * 2 + 1;
      if (k >= heap.length) break;
      if (k + 1 < heap.length && heap[k + 1].value > heap[k].value) k++;
      if (heap[k].value <= last.value) break;
      heap[i] = heap[k];
      i = k;
    }
    heap[i] = last;
  }
  return top;
}

export interface Route {
  cleared: boolean;
  moves: Move[];
  world: World; // the best position reached
  tried: number;
}
export function solve(start: World, limit = 60000): Route {
  const score = makeScore(start);
  const heap: Node[] = [{ world: start, held: false, value: score(start) }];
  const known = new Set<string>();
  let best = heap[0],
    tried = 0;
  const route = (n: Node, cleared: boolean): Route => {
    const out: Move[] = [];
    for (let p = n.path; p; p = p.prior) out.push(p.move);
    return { cleared, moves: out.reverse(), world: n.world, tried };
  };
  while (heap.length && tried < limit) {
    const node = pop(heap);
    const list = node.world.grid.rows > 20 && !node.world.locked && node.world.hero.ground ? [...moves, { x: 0, jump: false, duck: true, drop: true }] : moves;
    for (const move of list) {
      const world = cloneWorld(node.world);
      const held = run(world, move, FRAMES, node.held);
      tried++;
      if (world.status === 'dead') continue;
      const next: Node = { world, held, path: { move, prior: node.path }, value: 0 };
      if (world.status === 'clear') return route(next, true);
      const h = world.hero,
        b = world.boss;
      const key = `${Math.round(h.x / 7)},${Math.round(h.y / 7)},${Math.round(h.vy / 120)},${h.hp},${world.post},${Math.floor(world.t / (b ? 0.6 : 2))},${b ? Math.round(weakpoint(b).hp / 2) + ':' + b.parts.reduce((n, p) => n + Math.round(p.hp), 0) : ''}`;
      if (known.has(key)) continue;
      known.add(key);
      // A little for haste, so that standing about is never the best plan.
      next.value = score(world) - world.t * 12;
      if (next.value > best.value) best = next;
      push(heap, next);
    }
  }
  return route(best, false);
}

// Plays a route again from the start, one frame at a time.
export function replay(w: World, list: Move[], watch?: (w: World) => void) {
  let held = false;
  for (const move of list)
    for (let i = 0; i < FRAMES && w.status === 'play'; i++) {
      step(w, padFor(w, move, held));
      held = move.jump;
      watch?.(w);
    }
  return w;
}
