import { creekside } from '../yonder';
import type { Cabinet, Input, Key } from '../contract';
import { paintCreek } from './creek';

export const cols = 36,
  rows = 26,
  size = rows * cols,
  goal = 35;
export const stepTicks = 12,
  dashTicks = 7;
export const directions = [1, cols, -1, -cols];
const arrows: Key[] = ['right', 'down', 'left', 'up'];
export const rocks = new Set<number>();
for (const [x, y] of [
  [8, 7],
  [26, 7],
  [8, 18],
  [26, 18],
  [17, 12],
]) {
  for (const offset of [0, 1, cols, cols + 1]) rocks.add(y * cols + x + offset);
}
export interface Snake {
  body: number[];
  dir: number;
  wait: number;
  fuel: number;
  alive: boolean;
  dash: boolean;
  // Vacated tip for the current swim stroke. null means the tail stayed put to grow.
  tip?: number | null;
}
export interface Creek {
  snakes: Snake[];
  fruit: number[];
  queue: number[];
  seed: number;
  frame: number;
  pool?: { zone: number; ticks: number };
}
function snake(x: number, y: number, dir: number): Snake {
  return {
    body: Array.from({ length: 7 }, (_, i) => x + cols * y - directions[dir] * i),
    dir,
    wait: stepTicks,
    fuel: 6,
    alive: true,
    dash: false,
    tip: null,
  };
}
function initial(): Creek {
  return {
    snakes: [snake(12, 15, 0), snake(24, 10, 2), snake(4, 8, 1), snake(31, 17, 3)],
    fruit: [
      15 + 15 * cols,
      21 + 10 * cols,
      4 + 11 * cols,
      31 + 14 * cols,
      6 + 3 * cols,
      28 + 22 * cols,
      20 + 5 * cols,
      14 + 20 * cols,
      13 + 9 * cols,
      23 + 16 * cols,
      18 + 23 * cols,
      18 + 2 * cols,
    ],
    queue: [],
    seed: 721,
    frame: 0,
    pool: { zone: 0, ticks: cycle },
  };
}
// These seams skirt the four boulder pairs. Only a step along the arrows is free.
const currents = [
  { start: 12 + 8 * cols, dir: 0, steps: 12 },
  { start: 23 + 17 * cols, dir: 2, steps: 12 },
  { start: 6 + 10 * cols, dir: 1, steps: 6 },
  { start: 29 + 15 * cols, dir: 3, steps: 6 },
];
export const stream = new Map<number, number>();
for (const lane of currents)
  for (let i = 0; i < lane.steps; i++) stream.set(lane.start + i * directions[lane.dir], lane.dir);

// The ring announces where the blossom goes next. Never insert a new obstacle,
// or relocate an old save's berries, even when the new zone is under a body.
export const pools = [16 + 6 * cols, 23 + 19 * cols, 20 + 11 * cols, 12 + 10 * cols];
export const cycle = 450;
export function bloom(s: Creek) {
  return pools[s.pool?.zone ?? 0];
}
function rotate(s: Creek) {
  s.pool = { zone: ((s.pool?.zone ?? 0) + 1) % pools.length, ticks: cycle };
}
function neighbor(p: number, dir: number) {
  if ((dir === 0 && p % cols === cols - 1) || (dir === 2 && p % cols === 0)) return -1;
  const n = p + directions[dir];
  return n < 0 || n >= size ? -1 : n;
}
function bodySet(s: Creek) {
  const blocked = new Set(rocks);
  for (const r of s.snakes) if (r.alive) for (const p of r.body) blocked.add(p);
  return blocked;
}
// A short flood fill penalizes tight pockets even if fruit is within reach.
function room(p: number, blocked: Set<number>) {
  const open = new Set([p]);
  for (const cell of open) {
    for (let i = 0; i < 4; i++) {
      const n = neighbor(cell, i);
      if (n >= 0 && !blocked.has(n)) open.add(n);
    }
    if (open.size >= 30) break;
  }
  return open.size;
}
function steer(s: Creek, r: Snake, blocked: Set<number>) {
  const prize = bloom(s);
  const available = !blocked.has(prize);
  let best = -Infinity,
    dir = r.dir;
  for (let i = 0; i < 4; i++) {
    const n = neighbor(r.body[0], i);
    if (n < 0 || blocked.has(n)) continue;
    const distance = (p: number) =>
      Math.abs((p % cols) - (n % cols)) + Math.abs(Math.floor(p / cols) - Math.floor(n / cols));
    // A nearby bloom beats ordinary food, but not a trap or a head-on clash.
    const food = Math.min(...s.fruit.map(distance), available ? distance(prize) - 3 : Infinity);
    const exposed = s.snakes.some((other) => other !== r && other.alive && distance(other.body[0]) === 1);
    const score = room(n, blocked) * 0.6 - food + (i === r.dir ? 0.4 : 0) - (exposed ? 9 : 0);
    if (score > best) {
      best = score;
      dir = i;
    }
  }
  r.dir = dir;
  // Save a burst for the final approach rather than sprinting across open water.
  r.dash = r.fuel > 0 && best >= 17;
}
function spawn(s: Creek) {
  const blocked = bodySet(s);
  for (const p of pools) blocked.add(p);
  for (const p of s.fruit) blocked.add(p);
  // 137 and size are coprime. Visit each tile at most once even on imported boards.
  s.seed = (s.seed * 25173 + 13849) % 65536;
  let p = s.seed % size;
  for (let i = 0; i < size; i++, p = (p + 137) % size) if (!blocked.has(p)) return p;
  throw new Error('No open creek tile');
}
function result(s: Creek) {
  const [you, ...others] = s.snakes;
  if (!you.alive) return `Crash · Length ${you.body.length}`;
  if (you.body.length >= goal) return 'Creek champion!';
  if (others.some((r) => r.alive && r.body.length >= goal)) return 'A rival reached 35';
  return others.some((r) => r.alive) ? null : 'Last snake swimming!';
}
function tick(s: Creek, { held, pressed }: Input) {
  if (result(s)) return;
  s.frame = (s.frame + 1) % 3600;
  s.pool ??= { zone: 0, ticks: cycle };
  s.pool.ticks--;
  if (!s.pool.ticks) rotate(s);
  const you = s.snakes[0];
  const tap = arrows.findIndex((k) => pressed[k]);
  // A held key must not enqueue a return turn behind a newer tap.
  const dir = tap >= 0 ? tap : s.queue.length ? -1 : arrows.findIndex((k) => held[k]);
  const heading = s.queue.at(-1) ?? you.dir;
  if (dir >= 0 && dir % 2 !== heading % 2 && s.queue.length < 2) s.queue.push(dir);
  if (pressed.a && you.fuel && !you.dash) {
    // Accelerate the remaining distance, not a whole tile. Re-tapping cannot skip ticks.
    you.dash = true;
    you.wait = Math.ceil((you.wait * dashTicks) / stepTicks);
  }
  const movers = s.snakes.filter((r) => r.alive && --r.wait === 0);
  if (!movers.length) return;
  const blocked = bodySet(s);
  const moves = movers.map((r) => {
    if (r === you) {
      r.dir = s.queue.shift() ?? r.dir;
      r.dash = r.fuel > 0 && !!(r.dash || held.a);
    } else steer(s, r, blocked);
    const cell = neighbor(r.body[0], r.dir);
    return { r, cell };
  });
  const prize = bloom(s);
  for (const { r, cell } of moves) {
    if (cell !== prize && !s.fruit.includes(cell)) blocked.delete(r.body.at(-1)!);
  }
  // Resolve all heads against the same occupancy snapshot. Head swaps hit necks.
  for (const { r, cell } of moves) {
    if (cell < 0 || blocked.has(cell) || moves.some((m) => m.r !== r && m.cell === cell)) {
      r.alive = false;
      r.wait = 0;
      r.dash = false;
      continue;
    }
    r.body.unshift(cell);
    if (r.dash && stream.get(cell) !== r.dir) r.fuel--;
    const index = s.fruit.indexOf(cell);
    if (index < 0 && cell !== prize) r.tip = r.body.pop()!;
    else {
      r.tip = null;
      if (index >= 0) s.fruit.splice(index, 1);
      if (cell === prize) {
        r.fuel = 9;
        rotate(s);
      } else r.fuel = Math.min(9, r.fuel + 3);
    }
    r.dash = r.fuel > 0 && !!(r === you ? held.a : r.dash);
    r.wait = r.dash ? dashTicks : stepTicks;
  }
  while (s.fruit.length < 12) s.fruit.push(spawn(s));
}
const int = (n: unknown, max: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;
function valid(state: unknown) {
  const s = state as Creek;
  if (
    !s ||
    Object.keys(s).length !== (Object.hasOwn(s, 'pool') ? 6 : 5) ||
    (Object.hasOwn(s, 'pool') &&
      (!s.pool ||
        Object.keys(s.pool).length !== 2 ||
        !int(s.pool.zone, pools.length - 1) ||
        !int(s.pool.ticks, cycle) ||
        !s.pool.ticks)) ||
    !int(s.seed, 65535) ||
    !int(s.frame, 3599) ||
    !Array.isArray(s.snakes) ||
    s.snakes.length !== 4 ||
    !Array.isArray(s.fruit) ||
    s.fruit.length !== 12 ||
    !Array.isArray(s.queue) ||
    s.queue.length > 2
  )
    return false;
  const used = new Set(rocks);
  function free(p: number) {
    if (!int(p, size - 1) || used.has(p)) return false;
    used.add(p);
    return true;
  }
  for (const r of s.snakes) {
    if (
      !r ||
      Object.keys(r).length !== (Object.hasOwn(r, 'tip') ? 7 : 6) ||
      !Array.isArray(r.body) ||
      r.body.length < 7 ||
      r.body.length > goal ||
      !int(r.dir, 3) ||
      !int(r.wait, stepTicks) ||
      !int(r.fuel, 9) ||
      typeof r.dash !== 'boolean' ||
      (r.dash && !r.fuel) ||
      typeof r.alive !== 'boolean' ||
      r.alive !== r.wait > 0
    )
      return false;
    const seen = new Set<number>();
    for (let i = 0; i < r.body.length; i++) {
      const p = r.body[i];
      if (!int(p, size - 1) || seen.has(p) || rocks.has(p) || (r.alive && !free(p))) return false;
      if (i > 0 && !directions.some((_, d) => neighbor(r.body[i - 1], d) === p)) return false;
      seen.add(p);
    }
    if (r.alive && neighbor(r.body[1], r.dir) !== r.body[0]) return false;
    // Another head or a new berry can already occupy a released tip.
    if (
      'tip' in r &&
      r.tip !== null &&
      (!int(r.tip, size - 1) ||
        rocks.has(r.tip) ||
        !directions.some((_, d) => neighbor(r.body.at(-1)!, d) === r.tip))
    )
      return false;
  }
  let heading = s.snakes[0].dir;
  for (const d of s.queue) {
    if (!int(d, 3) || d % 2 === heading % 2) return false;
    heading = d;
  }
  return s.fruit.every(free);
}
export const coil: Cabinet<Creek> = {
  id: 'coil',
  name: 'Coil Creek',
  modes: ['solo'],
  width: 960,
  height: 720,
  minutes: '1–3 min',
  blurb: 'Surf the currents and race three rivals for the lotus.',
  pitch:
    'Race three hungry snakes to 35 links, or be the last one swimming. Boost with the currents for free and beat the pack to the golden lotus before it moves.',
  rules: [
    'Swipe anywhere or use the arrow keys to turn your green, white-striped snake. It swims on its own and cannot reverse. You can queue two turns.',
    'Each berry adds one link and restores three dash steps, up to nine. Hold Space, Boost or a second thumb to sprint. Your fuel and length appear above the creek.',
    'A golden lotus adds a link and fills your tank. Rivals hunt it too. It jumps to the hollow ring after a bite or when its petals run out. A body can block it. Boost with the blue arrows for free steps; you still need fuel to start.',
    'Hitting the bank, rocks or any snake (including yourself) ends your swim. A tail tip is safe if it moves away on the same step. Two heads entering one square both crash. Fallen snakes leave the water.',
    'Be first to 35 links or be the last snake swimming. You win a length tie if you survive. Cut across a rival’s route to fence it in, but leave yourself an exit.',
  ],
  hint: 'Green stripes: you · Gold lotus: full tank · Boost with arrows for free',
  controls: { left: 'Left', right: 'Right', up: 'Up', down: 'Down', a: 'Boost' },
  initial,
  valid,
  result,
  tick,
  paint: paintCreek,
  surround: { key: () => 0, paint: (c, _, v) => creekside(c, v) },
  status: (s) =>
    `Length ${s.snakes[0].body.length}/${goal} · Boost ${s.snakes[0].fuel} · Lotus ${Math.ceil((s.pool?.ticks ?? cycle) / 60)}s · ${s.snakes.slice(1).filter((r) => r.alive).length} rivals`,
};
