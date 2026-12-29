// The ways to play Summit Stack, the runs set aside while another is played, and what a save may hold.
// A climb save from before the other ways has none of the new fields and loads unchanged.
import { int, range, seeded, vector } from './grid';
import { cols, draw, fits, rock, rows, RUBBLE, shapes } from './stack-board';
import { MAX_OWED, rival, rivals, type Foe, type Level } from './stack-rival';

export const goal = 18;
export type Way = 'climb' | 'endless' | Level;
export const ways: readonly Way[] = ['climb', 'endless', 'cub', 'fox', 'owl'];
export const isRace = (way: Way): way is Level => Object.hasOwn(rivals, way);

/** One go at the pass. */
export interface Run {
  board: number[];
  piece: number;
  bag: number[];
  seed: number;
  x: number;
  y: number;
  rotation: number;
  lines: number;
  score: number;
  fall: number;
  rest: number;
  repeat: number;
  direction: number;
  // Absent in v0.5 saves. A negative hold means wait for release, even across a lock.
  reserve?: number;
  swapped?: boolean;
  hold?: number;
  calm?: number;
  flags?: number;
  streak?: boolean;
  // A race against the computer only.
  foe?: Foe;
  owed?: number;
  sent?: number;
  clock?: number;
  over?: 'won' | 'lost';
}
const runKeys = [
  'board', 'piece', 'bag', 'seed', 'x', 'y', 'rotation', 'lines', 'score', 'fall', 'rest', 'repeat', 'direction',
  'reserve', 'swapped', 'hold', 'calm', 'flags', 'streak', 'foe', 'owed', 'sent', 'clock', 'over',
] as const;
export interface Stack extends Run {
  /** Absent means the eighteen-row climb. */
  way?: Exclude<Way, 'climb'>;
  parked?: Partial<Record<Way, Run>>;
  /** Best endless score. */
  best?: number;
  /** Wins and losses against Cub, Fox and Owl. */
  tally?: [number, number][];
}
export const wayOf = (s: Stack): Way => s.way ?? 'climb';
const levels = Object.keys(rivals) as Level[];
export const tallyFor = (s: Stack, level: Level): [number, number] => s.tally?.[levels.indexOf(level)] ?? [0, 0];
export function count(s: Stack, level: Level, won: boolean) {
  s.tally ??= levels.map(() => [0, 0]);
  s.tally[levels.indexOf(level)][won ? 0 : 1]++;
}

export function center(s: Run) {
  s.x = 3;
  s.y = 0;
  s.rotation = 0;
  s.fall = s.rest = 0;
  s.swapped = false;
  if (s.hold) s.hold = -1;
}
export function spawn(s: Run) {
  draw(s);
  center(s);
}
export function fresh(way: Way): Run {
  const s: Run = {
    board: Array(rows * cols).fill(0),
    piece: 0,
    bag: [0],
    seed: seeded().seed,
    x: 3,
    y: 0,
    rotation: 0,
    score: 0,
    lines: 0,
    fall: 0,
    rest: 0,
    direction: 0,
    repeat: 0,
    calm: 0,
    flags: 0,
  };
  spawn(s);
  if (isRace(way)) Object.assign(s, { foe: rival(way, seeded().seed), owed: 0, sent: 0, clock: 0 });
  return s;
}
export const untouched = (s: Run) => !s.score && !s.clock && !s.board.some(Boolean);

function take(s: Stack) {
  const run: Record<string, unknown> = {};
  for (const key of runKeys) {
    if (s[key] !== undefined) run[key] = s[key];
    delete s[key];
  }
  return run as unknown as Run;
}
/** Sets the current run aside and takes up the other way's, or starts it. A decided run cannot be left. */
export function choose(s: Stack, way: Way) {
  const from = wayOf(s);
  if (way === from) return;
  const parked = s.parked ?? {};
  const next = parked[way] ?? fresh(way);
  delete parked[way];
  parked[from] = take(s);
  Object.assign(s, next);
  s.parked = parked;
  if (way === 'climb') delete s.way;
  else s.way = way;
}
/** New game and Play again: a new run of the same way. Bests, the record and other runs stay. */
export function again(previous: Stack): Stack {
  const way = wayOf(previous);
  return {
    ...fresh(way),
    ...(way !== 'climb' && { way }),
    ...(previous.parked && { parked: structuredClone(previous.parked) }),
    ...(previous.best && { best: previous.best }),
    ...(previous.tally && { tally: structuredClone(previous.tally) }),
  };
}

const MANY = 1_000_000;
const time = (v: unknown, max: number) => typeof v === 'number' && v >= 0 && v <= max;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const open = (board: unknown, max: number) =>
  vector(board, rows * cols, 0, max) &&
  !range(rows).some((y) => (board as number[]).slice(y * cols, (y + 1) * cols).every(Boolean));
const pack = (bag: unknown) =>
  Array.isArray(bag) && int(bag.length, 1, rock.length) && vector(bag, bag.length, 0, rock.length - 1) && new Set(bag).size === bag.length;
function validFoe(f: Foe, decided: boolean) {
  return (
    object(f) &&
    open(f.board, RUBBLE) &&
    int(f.piece, 0, rock.length - 1) &&
    pack(f.bag) &&
    int(f.seed, 0, 0xffffffff) &&
    int(f.x, 0, cols - 1) &&
    int(f.rotation, 0, 3) &&
    shapes[f.piece][f.rotation].every(([u]) => f.x + u < cols) &&
    time(f.time, 60) &&
    int(f.owed, 0, MAX_OWED) &&
    (decided || fits(f.board, f.piece, f.rotation, f.x, 0))
  );
}
function validRun(s: Run, way: Way) {
  const race = isRace(way);
  if (
    !object(s) ||
    !open(s.board, race ? RUBBLE : rock.length) ||
    (s.reserve !== undefined && !int(s.reserve, 0, rock.length - 1)) ||
    (s.swapped !== undefined && (typeof s.swapped !== 'boolean' || (s.swapped && s.reserve === undefined))) ||
    (s.hold !== undefined && s.hold !== -1 && !time(s.hold, 0.35)) ||
    (s.calm !== undefined && !int(s.calm, 0, 4)) ||
    (s.flags !== undefined && !int(s.flags, 0, 7)) ||
    (s.streak !== undefined && typeof s.streak !== 'boolean') ||
    !int(s.piece, 0, rock.length - 1) ||
    !int(s.seed, 0, 0xffffffff) ||
    !pack(s.bag) ||
    !int(s.x, 0, cols - 1) ||
    !int(s.y, 0, rows - 1) ||
    !int(s.rotation, 0, 3) ||
    !int(s.lines, 0, way === 'climb' ? goal + 2 : MANY) ||
    !int(s.score, 0, way === 'climb' ? 100_000 : 1000 * MANY) ||
    s.score % 10 ||
    s.score < 100 * s.lines ||
    !time(s.fall, 1) ||
    !time(s.rest, 0.35) ||
    !int(s.direction, -1, 1) ||
    !time(s.repeat, 0.2)
  )
    return false;
  if (shapes[s.piece][s.rotation].some(([u, v]) => s.x + u >= cols || s.y + v >= rows)) return false;
  // Every landed rock contributes at least two cells, even after row clears. Sent rows only add cells.
  const placed = s.board.filter(Boolean).length + s.lines * cols;
  if (s.score > 10 * Math.floor(placed / 2) + 300 * s.lines) return false;
  if (race) {
    if (s.over !== undefined && s.over !== 'won' && s.over !== 'lost') return false;
    if (!int(s.owed, 0, MAX_OWED) || !int(s.sent, 0, MANY) || !time(s.clock, 10 * MANY) || !validFoe(s.foe!, !!s.over))
      return false;
  } else if ([s.foe, s.owed, s.sent, s.clock, s.over].some((v) => v !== undefined)) return false;
  const stands = fits(s.board, s.piece, s.rotation, s.x, s.y);
  // A collision is only legal at the untouched spawn position (game over).
  const spawned = s.x === 3 && !s.y && !s.rotation && !s.fall && !s.rest;
  if (way === 'climb') return spawned || (s.lines < goal && stands);
  if (way === 'endless') return spawned || stands;
  return s.over ? spawned || stands : stands;
}
export function finished(s: Run, way: Way) {
  if (isRace(way)) return !!s.over;
  return (way === 'climb' && s.lines >= goal) || !fits(s.board, s.piece, 0, 3, 0);
}
/** Untrusted: a stored or imported value. */
export function valid(value: unknown) {
  const s = value as Stack;
  if (!object(value)) return false;
  if (s.way !== undefined && !(ways.includes(s.way) && (s.way as Way) !== 'climb')) return false;
  if (s.best !== undefined && !(int(s.best, 0, 1000 * MANY) && !(s.best % 10))) return false;
  if (
    s.tally !== undefined &&
    !(Array.isArray(s.tally) && s.tally.length === levels.length && s.tally.every((pair) => vector(pair, 2, 0, MANY)))
  )
    return false;
  if (s.parked !== undefined) {
    if (!object(s.parked)) return false;
    for (const [key, run] of Object.entries(s.parked)) {
      const way = key as Way;
      // A set-aside run holds a run's fields and nothing else, so taking it up cannot replace the records.
      if (!ways.includes(way) || way === wayOf(s) || !object(run)) return false;
      if (Object.keys(run).some((k) => !(runKeys as readonly string[]).includes(k))) return false;
      if (!validRun(run as unknown as Run, way) || finished(run as unknown as Run, way)) return false;
    }
  }
  return validRun(s, wayOf(s));
}
