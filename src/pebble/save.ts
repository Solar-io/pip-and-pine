// Saved matches arrive from disk or an imported backup, so they are checked by shape, not replayed.
import type { Mode } from '../contract';
import { dashV2 } from '../relays/dash-v2';
import { pebble } from '../relays/pebble';
import { CAMP, CORNERS, CRITTERS, END, LOG_SIZE, NEST, PATIENCE, PIECES } from './board';
import { movable, stone } from './engine';
import type { Seat, State } from './types';

const LIMIT = 100_000; // bytes of JSON
const COUNT = 10_000_000;

const object = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const int = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;

function small(x: unknown) {
  try {
    return new TextEncoder().encode(JSON.stringify(x)).length < LIMIT;
  } catch {
    return false;
  }
}

/** A match from either earlier Pebble Dash. It is kept, but cannot be played on. */
export function retired(x: unknown): boolean {
  try {
    if (!object(x) || !small(x)) return false;
    if (!Object.hasOwn(x, 'version')) return pebble.valid(x as never, 'solo');
    return x.version === 2 && dashV2.valid(x, 'solo');
  } catch {
    return false;
  }
}

export function current(x: unknown, mode: Mode): x is State {
  try {
    return object(x) && small(x) && check(x as unknown as State, mode);
  } catch {
    return false; // a hostile shape is simply not a save
  }
}

export const valid = (x: unknown, mode: Mode) => retired(x) || current(x, mode);

function check(s: State, mode: Mode): boolean {
  if (s.version !== 3 || s.mode !== mode || !['setup', 'roll', 'move', 'done'].includes(s.stage)) return false;
  if (s.level !== 'relaxed' && s.level !== 'sharp') return false;
  if (!object(s.record) || !int(s.record.games, 0, COUNT) || !int(s.record.wins, 0, s.record.games)) return false;
  if (!Array.isArray(s.log) || s.log.length > LOG_SIZE) return false;
  // Log lines are game sentences: markup characters mean the file was edited.
  if (!s.log.every((line) => typeof line === 'string' && line.length <= 200 && !/[<>]/.test(line))) return false;
  if (!Array.isArray(s.players) || !Array.isArray(s.pieces) || !int(s.turns, 0, COUNT)) return false;
  // Absent in matches saved before free exits: they count from zero.
  if (s.moved !== undefined && typeof s.moved !== 'boolean') return false;
  const idle = s.idle;
  if (idle !== undefined && !(Array.isArray(idle) && idle.length === s.players.length && idle.every((k) => int(k, 0, PATIENCE - 1))))
    return false;

  const n = s.players.length;
  if (s.stage === 'setup')
    return n === 0 && !s.pieces.length && s.seat === 0 && s.die === null && s.turns === 0 && s.winner === null;
  if (!CORNERS[n] || s.pieces.length !== n || !int(s.seat, 0, n - 1)) return false;
  if (!s.players.every((p, i) => object(p) && CRITTERS.includes(p.critter) && p.corner === CORNERS[n][i])) return false;
  if (new Set(s.players.map((p) => p.critter)).size !== n) return false;

  // One piece to a place: a stone holds anyone's, camp and nest only their owner's.
  const stones: number[] = [];
  for (let seat = 0; seat < n; seat++) {
    const mine = s.pieces[seat];
    if (!Array.isArray(mine) || mine.length !== PIECES || !mine.every((at) => int(at, CAMP, END))) return false;
    const out = mine.filter((at) => at !== CAMP);
    if (new Set(out).size !== out.length) return false;
    for (const at of out) if (at < NEST) stones.push(stone(s, seat as Seat, at)!);
  }
  if (new Set(stones).size !== stones.length) return false;

  const home = s.pieces.flatMap((mine, seat) => (mine.every((at) => at >= NEST) ? [seat] : []));
  if (s.stage === 'done') return s.die === null && s.winner === s.seat && home.length === 1 && home[0] === s.seat;
  if (s.winner !== null || home.length) return false;
  if (s.stage === 'roll') return s.die === null;
  return int(s.die, 1, 6) && movable(s).length > 0;
}
