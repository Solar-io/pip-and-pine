// Deterministic Quarry Keep balance runs: a sensible plan against the lazy ones,
// over all nine waves. Every move is a tap or key a player has; no injected ore.
// Run `bun scripts/quarry-balance.ts`.
import { costs, quarry as q, quarryOrders, routes } from '../src/quarry';

type State = ReturnType<typeof q.initial>;
export type Plan = {
  maze?: number[]; // walls, in the order they are bought
  guns?: number; // how many walls get a weapon
  kinds?: number[]; // weapon mounted on each successive wall
  top?: number; // how many guns may be upgraded
  blast?: boolean; // spend fuse / rapid-fire charges
  warden?: boolean; // send the warden
};
// A long detour a player can draw tile by tile; 11 steps grow to 37.
export const maze = [36, 50, 2, 30, 83, 20, 43, 53, 57, 67, 44, 34];
// Walls beside the straight road: somewhere to mount guns, no detour.
const straight = [24, 46, 25, 48, 27, 49, 29, 51, 23, 45, 31, 52];
export const mixed = [0, 1, 0, 2, 0, 3, 1, 0, 0, 1, 0, 3];
export const plans: Record<string, Plan> = {
  sensible: { kinds: mixed, blast: true, warden: true },
  'sensible, shorter maze': { maze: maze.slice(0, 9), kinds: mixed, blast: true, warden: true },
  'never gives orders': { kinds: mixed },
  // Two-weapon mixes, played properly: every one of them should hold.
  'cannon + mortar': { kinds: [0, 1], blast: true, warden: true },
  'cannon + frost': { kinds: [0, 2], blast: true, warden: true },
  'cannon + bolts': { kinds: [0, 3], blast: true, warden: true },
  'mortar + frost': { kinds: [1, 2], blast: true, warden: true },
  'mortar + bolts': { kinds: [1, 3], blast: true, warden: true },
  'frost + bolts': { kinds: [2, 3], blast: true, warden: true },
  'no frost (three guns)': { kinds: [0, 1, 3], blast: true, warden: true },
  'cannon only': { kinds: [0] },
  'mortar only': { kinds: [1] },
  'frost only': { kinds: [2] },
  'bolts only': { kinds: [3] },
  'no maze': { maze: straight, kinds: mixed, blast: true, warden: true },
  'warden alone': { guns: 0, blast: true, warden: true },
  'one tower, maxed': { guns: 1, blast: true, warden: true },
  'upgrades into one tower': { kinds: mixed, top: 1, blast: true, warden: true },
};

const cellTap = (s: State, i: number) =>
  q.tap!(s, 34 + (i % 11) * 57, 80 + Math.floor(i / 11) * 57);
const tick = (s: State, pressed = {}) => q.tick(s, { pressed, held: {} }, 1 / 60);
const road = (s: State) => {
  const next = routes(s.grid),
    out: number[] = [];
  for (let i = 33; i !== 54; i = next[i]) out.push(i);
  return [...out, 54];
};

function shop(s: State, p: Plan) {
  const walls = p.maze ?? maze;
  const guns = Math.min(p.guns ?? walls.length, walls.length);
  const spend = (i: number, kind?: number) => {
    const before = s.ore;
    cellTap(s, i);
    if (kind !== undefined) q.tap!(s, 64 + 128 * kind, 560);
    else tick(s, { a: true });
    return s.ore < before;
  };
  for (;;) {
    const armed = walls.filter((i) => s.grid[i] >= 2);
    const wall = walls.find((i) => s.grid[i] === 0);
    const bare = walls.slice(0, guns).find((i) => s.grid[i] === 1);
    const open = armed
      .slice(0, p.top ?? armed.length)
      .filter((i) => s.grid[i] < costs.length)
      .sort((a, b) => s.grid[a] - s.grid[b])[0];
    // Two new guns, then an upgrade: width first, then depth.
    const upgrades = armed.reduce((n, i) => n + s.grid[i] - 2, 0);
    if (bare !== undefined && (open === undefined || upgrades >= Math.floor((armed.length - 2) / 2))) {
      if (!spend(bare, p.kinds?.[walls.indexOf(bare) % p.kinds.length] ?? 0)) return;
    } else if (wall !== undefined && (armed.length < guns || walls.indexOf(wall) >= guns) && bare === undefined) {
      if (!spend(wall)) return;
    } else if (open !== undefined) {
      if (!spend(open)) return;
    } else return;
  }
}

// Orders a player gives: a free seam between waves, then fuses, rapid fire and the warden.
function armSeam(s: State, p: Plan) {
  if (!p.blast) return;
  const path = road(s);
  const hits = (rock: number) =>
    path.filter((i) => {
      const dx = (i % 11) - (rock % 11),
        dy = Math.floor(i / 11) - Math.floor(rock / 11);
      return (!dx || !dy) && Math.abs(dx + dy) <= 4 && dx + dy !== 0;
    }).length;
  const rock = [14, 26, 40, 47, 61, 73].sort((a, b) => hits(b) - hits(a))[0];
  if (s.trap !== rock) {
    cellTap(s, rock);
    tick(s, { a: true });
  }
}

function orders(s: State, p: Plan, frame: number) {
  if (frame % 12 || !s.mobs.length) return;
  const path = road(s);
  const where = (m: State['mobs'][number]) => path.indexOf(m.from) + m.f;
  const lead = Math.max(...s.mobs.map(where));
  if (!p.blast || !(s.charges ?? 0) || s.fuse || s.crank) return;
  // Aim where the crowd will be when the fuse burns down; spend on a pack, or a leaker.
  const radius = s.wave >= 4 ? 94 : 73;
  const soon = s.mobs.map((m) => {
    const at = Math.min(path.length - 1, where(m) + (1.35 + 0.095 * s.wave) * 0.7);
    const [a, b] = [path[Math.floor(at)], path[Math.min(path.length - 1, Math.floor(at) + 1)]];
    const f = at % 1;
    return [(a % 11) + ((b % 11) - (a % 11)) * f, Math.floor(a / 11) + (Math.floor(b / 11) - Math.floor(a / 11)) * f];
  });
  const count = (i: number, r: number) =>
    soon.filter(([x, y]) => Math.hypot(x - (i % 11), y - Math.floor(i / 11)) * 57 <= r).length;
  const open = path.slice(1, -1).sort((a, b) => count(b, radius) - count(a, radius))[0];
  const gun = s.grid
    .map((v, i) => (v >= 2 ? i : -1))
    .filter((i) => i >= 0)
    .sort((a, b) => count(b, 130) * s.grid[b] - count(a, 130) * s.grid[a])[0];
  const leaking = lead > path.length * 0.6;
  if (gun !== undefined && count(gun, 130) >= 5) cellTap(s, gun);
  else if (open !== undefined && (count(open, radius) >= 4 || (leaking && count(open, radius)))) cellTap(s, open);
  else return;
  tick(s, { a: true });
}

export function play(p: Plan) {
  const s = q.initial();
  for (let n = 1; n <= 9 && !q.result(s); n++) {
    shop(s, p);
    armSeam(s, p);
    tick(s, { b: true });
    for (let f = 0; f < 12000 && s.live && !q.result(s); f++) {
      orders(s, p, f);
      tick(s);
    }
    if (!q.valid(JSON.parse(JSON.stringify(s)))) throw Error(`invalid save after wave ${n}`);
  }
  return s;
}

if (import.meta.main) {
  console.log('plan'.padEnd(28), 'outcome'.padEnd(10), 'wave', 'hearts', 'ore', 'towers');
  for (const [name, p] of Object.entries(plans)) {
    const s = play(p);
    console.log(
      name.padEnd(28),
      (s.lives ? 'stands' : 'overrun').padEnd(10),
      String(s.wave).padStart(4),
      String(s.lives).padStart(6),
      String(s.ore).padStart(3),
      s.grid.filter((v) => v >= 2).map((v) => v - 1).join(''),
    );
  }
}
