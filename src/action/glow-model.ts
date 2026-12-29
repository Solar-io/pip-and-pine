// Glow Grove's rules, with no drawing and no DOM. Everything a painter needs is exported
// from here: the parsed mazes, the hunters, the saved state and the helpers that read it.
// World units: one tile is TILE wide, and a maze of n tiles is n * TILE square.
import type { Input } from '../contract';
import { advance, fields, int, list, num, pop, scene, type Scene } from './kit';
import { direction, type Walker, walker } from './grid';
import { groups, mazes, PER_GROUP, type Twist } from './glow-mazes';

export { groups, PER_GROUP, type Twist, type Walker };
export const TILE = 40;
export const MAZES = mazes.length;
/** Player speed in tiles a second. */
export const PACE = 5.5;
/** Seconds of light from a golden bloom. */
export const HALO = 6;
/** Seconds each set of gates stays open. */
export const GATE = 5;
/** How far the lantern reaches in a dark maze, in world units. */
export const LANTERN = 3.2 * TILE;

export type HunterId = 'bramble' | 'marigold' | 'rosehip' | 'mossback';
/** In the order they sit in `state.shades`. A maze uses the first `maze.crew` of them. */
export const hunters: readonly { id: HunterId; name: string; color: string; habit: string }[] = [
  { id: 'bramble', name: 'Bramble', color: '#c99bff', habit: 'Always follows you. Lead it round a hedge and slip away.' },
  { id: 'marigold', name: 'Marigold', color: '#ffad65', habit: 'Guards the golden bloom nearest to you. Stay clear of blooms and it leaves you be.' },
  { id: 'rosehip', name: 'Rosehip', color: '#ff83ac', habit: 'Heads for where you are going. Turn back and it runs right past.' },
  { id: 'mossback', name: 'Mossback', color: '#b6e65a', habit: 'Shy up close. Walk toward it and it hurries home.' },
];

export type Maze = {
  index: number;
  group: number;
  name: string;
  twist: Twist;
  dark: boolean;
  /** Tiles along one side. */
  n: number;
  /** n * n characters, row by row; see glow-mazes.ts. */
  cells: string;
  start: number;
  /** Hunter homes, one per hunter, in `hunters` order. */
  nests: readonly number[];
  crew: number;
};
export const maze: readonly Maze[] = mazes.map(({ name, rows }, index) => {
  const n = rows.length,
    cells = rows.join(''),
    group = Math.floor(index / PER_GROUP);
  // Two hunters in the first grove, a third from the second, all four from the gates on.
  const crew = index === 0 ? 2 : group < 2 ? 3 : 4;
  return {
    index,
    group,
    name,
    twist: groups[group].twist,
    dark: groups[group].twist === 'dark' || groups[group].twist === 'starfall',
    n,
    cells,
    start: cells.indexOf('S'),
    nests: [2 * n - 2, n * (n - 2) + 1, n + 1, n * (n - 1) - 2].slice(0, crew),
    crew,
  };
});

export type Stage = 'play' | 'clear' | 'lost' | 'done';
export type Grove = Scene & {
  v: 2;
  /** Maze being played, from 0. */
  level: number;
  /** Mazes finished. Every maze up to this index is unlocked. */
  cleared: number;
  stage: Stage;
  hearts: number;
  /** Failed attempts at this maze; each of the first two adds a spare heart. */
  tries: number;
  /** One character for each cell: what is still there ('.', '*', 'o') or ' '. */
  lights: string;
  moth: Walker;
  shades: Walker[];
  /** Seconds of golden light left; hunters flee while it lasts. */
  halo: number;
  /** Seconds of shield left after a hit or at the start. */
  safe: number;
  /** Bit j set: hunter j was caught in this light and waits at home until it ends. */
  caught: number;
  /** Blooms chained in this maze. */
  links: number;
  score: number;
  /** Points just earned by catching a hunter, drawn where it happened while life > 0. */
  bonus: { x: number; y: number; points: number; life: number };
};

export const heartsFor = (tries: number) => 3 + Math.min(tries, 2);
const lightsOf = (m: Maze) => m.cells.replace(/[^.*o]/g, ' ');
export function start(level = 0, cleared = 0, tries = 0, score = 0): Grove {
  const m = maze[level];
  return {
    v: 2,
    level,
    cleared,
    stage: 'play',
    hearts: heartsFor(tries),
    tries,
    lights: lightsOf(m),
    moth: walker(m.start),
    shades: m.nests.map(walker),
    halo: 0,
    safe: 2,
    caught: 0,
    links: 0,
    score,
    bonus: { x: 0, y: 0, points: 0, life: 0 },
    time: 0,
    fx: [],
  };
}

/** The tile one step `d` (-n, n, -1, 1) away, going through tunnel mouths. */
export function next(m: Maze, i: number, d: number) {
  if (m.cells[i] === 'T') {
    if (d === -1 && i % m.n === 0) return i + m.n - 1;
    if (d === 1 && i % m.n === m.n - 1) return i - m.n + 1;
  }
  return i + d;
}
/** 0: the A gates stand open. 1: the B gates do. */
export const gatePhase = (time: number) => Math.floor(time / GATE) % 2;
/** Seconds until the gates trade places. */
export const gateFlips = (time: number) => GATE - (time % GATE);
export const gateOpen = (cell: string, time: number) => cell === (gatePhase(time) ? 'B' : 'A');
/** Can a walker step onto this tile now? */
export function passable(m: Maze, i: number, time: number) {
  const c = m.cells[i];
  return c !== undefined && c !== '#' && (c === 'A' || c === 'B' ? gateOpen(c, time) : true);
}
export const exits = (m: Maze, i: number, time: number) =>
  [-m.n, m.n, -1, 1].filter((d) => passable(m, next(m, i, d), time));

/** Path lengths in steps from `from` to every tile, with the gates as they are at `time`. */
export function distances(m: Maze, from: number, time: number) {
  const queue = [from],
    dist = Array<number>(m.n * m.n).fill(999);
  dist[from] = 0;
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i];
    for (const d of exits(m, at, time)) {
      const to = next(m, at, d);
      if (dist[to] === 999) {
        dist[to] = dist[at] + 1;
        queue.push(to);
      }
    }
  }
  return dist;
}
// Mazes never change, so each distance map is worth keeping.
const seen = maze.map(() => new Map<number, number[]>());
export function reach(m: Maze, from: number, time: number) {
  const key = from * 2 + gatePhase(time);
  let found = seen[m.index].get(key);
  if (!found) seen[m.index].set(key, (found = distances(m, from, time)));
  return found;
}

/** World position of a walker. In a tunnel it leaves one side and comes in at the other. */
function place(m: Maze, at: number, step: number, left: number) {
  const p = (at + (left ? (1 - left) * step : 0)) * TILE + TILE / 2;
  return p < 0 ? p + m.n * TILE : p > m.n * TILE ? p - m.n * TILE : p;
}
export const wx = (m: Maze, w: Walker) => place(m, w.tile % m.n, Math.abs(w.dir) === 1 ? w.dir : 0, w.left);
export const wy = (m: Maze, w: Walker) =>
  place(m, Math.floor(w.tile / m.n), Math.abs(w.dir) === 1 ? 0 : Math.sign(w.dir), w.left);
/** Middle of a tile in world units. */
export const tx = (m: Maze, i: number) => (i % m.n) * TILE + TILE / 2;
export const ty = (m: Maze, i: number) => Math.floor(i / m.n) * TILE + TILE / 2;

export const remaining = (s: Grove) => s.lights.replaceAll(' ', '').length;
export const dazed = (s: Grove, j: number) => !!(s.caught & (1 << j));
/** Radius of the lit circle around the moth, or null when the whole maze can be seen. */
export const sight = (s: Grove) => (maze[s.level].dark && !s.halo && s.stage === 'play' ? LANTERN : null);
export const speed = (level: number, j: number) =>
  3.05 + Math.floor(level / PER_GROUP) * 0.15 + (level % PER_GROUP) * 0.05 + j * 0.1;
/** What is left of a hunter's pace: 8% goes with each loss on this maze, 40% at most. */
export const ease = (tries: number) => 1 - Math.min(0.4, 0.08 * tries);

function move(m: Maze, w: Walker, amount: number) {
  w.left -= amount;
  if (w.left < 1e-8) {
    w.tile = next(m, w.tile, w.dir);
    w.left = 0;
  }
}
// The keys speak of a 13-wide grid; turn that into a step for this maze.
function steer(m: Maze, w: Walker, input: Input, time: number) {
  const turn = (k: number) => (Math.abs(k) > 1 ? Math.sign(k) * m.n : k);
  const d = turn(direction(input));
  if (d) w.queued = d;
  if (w.left) return;
  const open = (k: number) => !!k && passable(m, next(m, w.tile, k), time);
  const to = [w.queued, turn(direction({ held: input.held, pressed: {} })), w.dir].find(open);
  if (to) {
    if (to === w.queued) w.queued = 0;
    w.dir = to;
    w.left = 1;
  } else if (!d) w.queued = 0;
}

/** Where hunter j wants to be. Each follows one habit; see `hunters`. */
export function quarry(s: Grove, j: number): number {
  const m = maze[s.level],
    w = s.moth;
  switch (hunters[j].id) {
    case 'bramble':
      return w.tile;
    case 'marigold': {
      const from = reach(m, w.tile, s.time);
      let best = m.nests[j],
        far = Infinity;
      for (let i = 0; i < s.lights.length; i++)
        if (s.lights[i] === '*' && from[i] < far) (best = i), (far = from[i]);
      return best;
    }
    case 'rosehip': {
      let ahead = w.tile;
      for (let k = 0; w.dir && k < 4 && passable(m, next(m, ahead, w.dir), s.time); k++) {
        ahead = next(m, ahead, w.dir);
        if (exits(m, ahead, s.time).some((d) => Math.abs(d) !== Math.abs(w.dir))) break;
      }
      return ahead;
    }
    case 'mossback':
      return reach(m, w.tile, s.time)[s.shades[j].tile] > 5 ? w.tile : m.nests[j];
  }
}

function finish(s: Grove) {
  s.cleared = Math.max(s.cleared, s.level + 1);
  s.stage = s.level === MAZES - 1 ? 'done' : 'clear';
  s.score += 500 + 100 * s.hearts;
  s.halo = 0;
  s.caught = 0;
}

function gather(s: Grove, m: Maze) {
  const at = s.moth.tile,
    found = s.lights[at];
  if (found === ' ') return;
  const x = tx(m, at),
    y = ty(m, at);
  if (found === 'o') {
    s.lights = s.lights.slice(0, at) + '.' + s.lights.slice(at + 1);
    s.score += 5;
    pop(s, x, y);
    return;
  }
  if (found === '*') {
    // A second bloom while the first still shines mends a heart.
    if (s.halo && [...m.cells].some((c, i) => c === '*' && s.lights[i] === ' ')) {
      s.hearts = Math.min(heartsFor(s.tries), s.hearts + 1);
      s.links++;
      pop(s, tx(m, m.start), ty(m, m.start));
    }
    s.halo = HALO;
    s.score += 50;
  } else s.score += 10;
  s.lights = s.lights.slice(0, at) + ' ' + s.lights.slice(at + 1);
  pop(s, x, y, found === '*');
  if (!remaining(s)) finish(s);
}

export function tick(s: Grove, input: Input, dt: number) {
  if (s.stage !== 'play') return;
  advance(s, dt);
  s.halo = s.halo - dt < 1e-8 ? 0 : s.halo - dt;
  if (!s.halo) s.caught = 0;
  s.safe = Math.max(0, s.safe - dt);
  s.bonus.life = Math.max(0, s.bonus.life - dt);
  const m = maze[s.level],
    w = s.moth;
  steer(m, w, input, s.time);
  if (w.left) {
    move(m, w, dt * PACE);
    // Only arriving gathers, so a bud woken underfoot needs a second visit.
    if (!w.left) gather(s, m);
    if ((s.stage as Stage) !== 'play') return;
  }
  for (const [j, g] of s.shades.entries()) {
    if (dazed(s, j)) continue;
    if (!g.left) {
      const options = exits(m, g.tile, s.time);
      const routes = options.length > 1 ? options.filter((d) => d !== -g.dir) : options;
      const dist = reach(m, s.halo ? w.tile : quarry(s, j), s.time);
      const sign = s.halo ? -1 : 1;
      g.dir = routes.sort((a, b) => sign * (dist[next(m, g.tile, a)] - dist[next(m, g.tile, b)]))[0] ?? 0;
      g.left = g.dir ? 1 : 0;
    }
    if (g.left) move(m, g, dt * (s.halo ? 2.1 : speed(s.level, j)) * ease(s.tries));
    if (Math.hypot(wx(m, g) - wx(m, w), wy(m, g) - wy(m, w)) >= 25) continue;
    if (s.halo) {
      const x = wx(m, g),
        y = wy(m, g);
      s.caught |= 1 << j;
      const row = s.shades.filter((_, k) => dazed(s, k)).length;
      s.bonus = { x, y, points: 200 * 2 ** (row - 1), life: 1 };
      s.score += s.bonus.points;
      pop(s, x, y);
      Object.assign(g, walker(m.nests[j]));
    } else if (!s.safe) {
      pop(s, wx(m, w), wy(m, w), true);
      s.hearts--;
      s.safe = 2;
      s.moth = walker(m.start);
      s.shades = m.nests.map(walker);
      if (!s.hearts) s.stage = 'lost';
      break;
    }
  }
}

/** Play an unlocked maze from its beginning. */
export function load(s: Grove, level: number) {
  if (!int(level, 0, Math.min(s.cleared, MAZES - 1))) return;
  Object.assign(s, start(level, s.cleared, level === s.level && s.stage !== 'clear' && s.stage !== 'done' ? s.tries : 0, s.score));
}
/** Leave a pit stop: on to the next maze, or another go at this one. */
export function depart(s: Grove) {
  if (s.stage === 'clear') load(s, s.level + 1);
  else if (s.stage === 'lost') {
    s.tries = Math.min(99, s.tries + 1);
    load(s, s.level);
  }
}

// --- Saves ---------------------------------------------------------------------------
// Before the grove grew there were two mazes and no version number.
type Legacy = Scene & {
  level: number;
  lights: string;
  moth: Walker;
  shades: Walker[];
  hearts: number;
  halo: number;
  safe: number;
  links?: number;
};
const isLegacy = (s: unknown) => !!s && typeof s === 'object' && !('v' in s);
/** A finished game from before stays finished, exactly as it was saved. */
export function legacyResult(s: Legacy) {
  return !s.hearts
    ? 'Lost in the mist'
    : !s.lights.trim() && s.level === 1
      ? s.links === 6
        ? 'Both groves aglow! · Perfect links'
        : 'Both groves aglow!'
      : null;
}
/** Mazes finished, whatever the age of the save. */
export function progress(saved: unknown): number {
  const s = saved as Grove | Legacy;
  if ('v' in s) return s.cleared;
  return s.level + Number(s.level === 1 && s.hearts > 0 && !s.lights.trim());
}
const spentBlooms = (m: Maze, lights: string) => [...m.cells].filter((c, i) => c === '*' && lights[i] === ' ').length;
/** Bring an unfinished old save up to date, in place. Anything else is left alone. */
export function upgrade(saved: unknown): Grove {
  const s = saved as Grove & Legacy;
  if (isLegacy(s) && legacyResult(s) === null) {
    const spent = spentBlooms(maze[s.level], s.lights);
    Object.assign(s, {
      v: 2,
      cleared: s.level,
      stage: 'play',
      tries: 0,
      caught: 0,
      links: Math.min(s.links ?? 0, Math.max(0, spent - 1)),
      score: 0,
      bonus: { x: 0, y: 0, points: 0, life: 0 },
    });
  }
  return s;
}

function walking(m: Maze, w: Walker) {
  const steps = [0, -m.n, m.n, -1, 1];
  const solid = (i: number) => m.cells[i] !== undefined && m.cells[i] !== '#';
  return (
    fields(w, 'tile dir left queued') &&
    int(w.tile, 0, m.n * m.n - 1) &&
    solid(w.tile) &&
    num(w.left, 0, 1) &&
    steps.includes(w.queued) &&
    steps.includes(w.dir) &&
    (!w.left || (w.dir !== 0 && solid(next(m, w.tile, w.dir))))
  );
}
/** Every character must be something that cell could still hold. */
const lit = (m: Maze, lights: unknown) =>
  typeof lights === 'string' &&
  lights.length === m.cells.length &&
  [...lights].every((ch, i) => ch === ' ' || (ch === m.cells[i] && '.*o'.includes(ch)) || (ch === '.' && m.cells[i] === 'o'));

function validLegacy(s: Legacy) {
  const keys = 'level hearts lights moth shades halo safe time fx';
  if (
    !fields(s, s.links === undefined ? keys : keys + ' links') ||
    (s.links !== undefined && !int(s.links, 0, 6)) ||
    !scene(s) ||
    !int(s.level, 0, 1) ||
    !int(s.hearts, 0, 3) ||
    !num(s.halo, 0, 4) ||
    !num(s.safe, 0, 2)
  )
    return false;
  const m = maze[s.level];
  if (!lit(m, s.lights)) return false;
  if ((s.links ?? 0) > s.level * 3 + Math.max(0, spentBlooms(m, s.lights) - 1)) return false;
  return walking(m, s.moth) && list(s.shades, 2 + s.level, (w) => walking(m, w), 2 + s.level);
}

/** Saves and imported backups are untrusted. */
export function valid(v: unknown): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  if (isLegacy(v)) return validLegacy(v as Legacy);
  const s = v as Grove;
  if (
    !fields(s, 'v level cleared stage hearts tries lights moth shades halo safe caught links score bonus time fx') ||
    s.v !== 2 ||
    !int(s.cleared, 0, MAZES) ||
    !int(s.level, 0, Math.min(s.cleared, MAZES - 1)) ||
    !['play', 'clear', 'lost', 'done'].includes(s.stage) ||
    !int(s.tries, 0, 99) ||
    !int(s.hearts, 0, heartsFor(s.tries)) ||
    !num(s.halo, 0, HALO) ||
    !num(s.safe, 0, 2) ||
    !int(s.score, 0, 1e9) ||
    !num(s.time, 0, 86400) ||
    // The wider mazes reach past the bounds the other cabinets check their sparks against.
    !list(s.fx, 48, (f) => fields(f, 'x y life hot') && num(f.x, -100, 800) && num(f.y, -100, 800) && num(f.life, 0, 0.42) && typeof f.hot === 'boolean') ||
    !fields(s.bonus, 'x y points life') ||
    !num(s.bonus.x, -100, 800) ||
    !num(s.bonus.y, -100, 800) ||
    ![0, 200, 400, 800, 1600].includes(s.bonus.points) ||
    !num(s.bonus.life, 0, 1)
  )
    return false;
  const m = maze[s.level];
  if (!lit(m, s.lights)) return false;
  const left = remaining(s);
  return (
    (s.stage === 'lost') === (s.hearts === 0) &&
    (s.stage === 'clear' || s.stage === 'done') === (left === 0) &&
    (s.stage !== 'clear' || (s.cleared > s.level && s.level < MAZES - 1)) &&
    (s.stage !== 'done' || (s.level === MAZES - 1 && s.cleared === MAZES)) &&
    int(s.caught, 0, (1 << m.crew) - 1) &&
    (!s.caught || s.halo > 0) &&
    int(s.links, 0, Math.max(0, spentBlooms(m, s.lights) - 1)) &&
    walking(m, s.moth) &&
    list(s.shades, m.crew, (w) => walking(m, w), m.crew)
  );
}
