// Saved matches arrive from disk or an imported backup, so they are checked by shape, not replayed.
import type { Mode } from '../contract';
import { CARDS, FINISH, LOG_SIZE, PIECES, SPACES } from './board';
import type { State } from './types';

const LIMIT = 100_000; // bytes of JSON
const MANY = 10_000_000;

type Raw = Record<string, unknown>;
const object = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);
const int = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
const list = (x: unknown, max: number, each: (v: any) => boolean): x is any[] =>
  Array.isArray(x) && x.length <= max && x.every(each);
const unique = (x: unknown[]) => new Set(x).size === x.length;
const text = (x: unknown) => typeof x === 'string' && x.length <= 200;

function small(x: unknown) {
  try {
    return new TextEncoder().encode(JSON.stringify(x)).length < LIMIT;
  } catch {
    return false;
  }
}

/** A match from the game Ribbon Woods used to be. It is kept, but cannot be played on. */
export function retired(x: unknown): boolean {
  return object(x) && (x.version === undefined || x.version === 2) && small(x);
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
  if (s.version !== 3 || s.mode !== mode || !['setup', 'draw', 'done'].includes(s.stage)) return false;
  const r = s.record;
  if (!object(r) || !int(r.games, 0, MANY) || !int(r.wins, 0, r.games)) return false;
  if (!list(s.log, LOG_SIZE, text) || !int(s.turns, 0, MANY)) return false;
  const card = (c: unknown) => int(c, 0, CARDS.length - 1);
  if (!list(s.players, 4, object) || !list(s.deck, CARDS.length, card) || !list(s.used, CARDS.length, card)) return false;

  const n = s.players.length;
  const cards = s.deck.length + s.used.length;
  if (s.stage === 'setup') return n === 0 && cards === 0 && s.turns === 0 && s.seat === 0 && s.winner === null;
  if (n < 2 || !int(s.seat, 0, n - 1)) return false;
  // Every card is in exactly one of the two piles.
  if (cards !== CARDS.length || !unique([...s.deck, ...s.used])) return false;

  for (const p of s.players) {
    if (!PIECES.includes(p.piece) || !int(p.at, 0, FINISH) || typeof p.stuck !== 'boolean') return false;
    if (p.stuck && !SPACES[p.at].sticky) return false;
  }
  if (!unique(s.players.map((p) => p.piece))) return false;

  const home = s.players.filter((p) => p.at === FINISH).length;
  if (s.stage === 'done') return s.winner === s.seat && home === 1 && s.players[s.seat].at === FINISH;
  // Missed turns are played at once, so whoever is due can draw.
  return s.winner === null && home === 0 && !s.players[s.seat].stuck;
}
