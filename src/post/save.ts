// Saved matches arrive from disk or an imported backup, so they are checked by shape, not replayed.
import type { Mode } from '../contract';
import { LOG_SIZE, PIECES, SAFE, SUMMIT } from './board';
import { COUNTS, KINDS, pack } from './cards';
import { options } from './engine';
import type { State } from './types';

const LIMIT = 100_000; // bytes of JSON
const MANY = 10_000_000;
const STAGES = ['setup', 'draw', 'choose', 'done'];

type Raw = Record<string, unknown>;
const object = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);
const int = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
const list = (x: unknown, max: number, each: (v: any) => boolean): x is any[] =>
  Array.isArray(x) && x.length <= max && x.every(each);

function small(x: unknown) {
  try {
    return new TextEncoder().encode(JSON.stringify(x)).length < LIMIT;
  } catch {
    return false;
  }
}

/** A match from the game Switchback Post used to be. It is kept, but cannot be played on. */
export function retired(x: unknown): boolean {
  return object(x) && (x.version === undefined || x.version === 2 || x.version === 3) && small(x);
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
  if (s.version !== 4 || s.mode !== mode || !STAGES.includes(s.stage)) return false;
  if (s.level !== 'relaxed' && s.level !== 'sharp') return false;
  const r = s.record;
  if (!object(r) || !int(r.games, 0, MANY) || !int(r.wins, 0, r.games)) return false;
  if (!list(s.log, LOG_SIZE, (t) => typeof t === 'string' && t.length <= 200)) return false;
  const card = (c: unknown) => KINDS.includes(c as never);
  const all = pack().length;
  if (!Array.isArray(s.players) || !list(s.deck, all, card) || !list(s.discard, all, card)) return false;
  if (s.card !== null && !card(s.card)) return false;
  if (!int(s.turns, 0, MANY)) return false;

  const n = s.players.length;
  if (s.stage === 'setup')
    return !n && !s.deck.length && !s.discard.length && s.card === null && !s.turns && s.seat === 0 && s.winner === null;
  if (n < 2 || n > 4 || !int(s.seat, 0, n - 1)) return false;

  const holder = new Map<number, number>();
  for (const [seat, p] of s.players.entries()) {
    if (!object(p) || !PIECES.includes(p.piece) || !list(p.pawns, 3, (at) => int(at, 0, SUMMIT))) return false;
    if (p.pawns.length !== 3) return false;
    // Below the safe stretch a square holds one courier. Only square 1, where everyone starts, is shared by rivals.
    for (const at of p.pawns) {
      if (at === 0 || at >= SAFE) continue;
      if (holder.has(at) && (at !== 1 || holder.get(at) === seat)) return false;
      holder.set(at, seat);
    }
  }
  if (new Set(s.players.map((p) => p.piece)).size !== n) return false;

  // Every card is in exactly one place.
  if ((s.stage === 'choose') !== (s.card !== null)) return false;
  const cards = [...s.deck, ...s.discard, ...(s.card === null ? [] : [s.card])];
  if (KINDS.some((k) => cards.filter((c) => c === k).length !== COUNTS[k])) return false;

  const home = s.players.flatMap((p, seat) => (p.pawns.every((at) => at === SUMMIT) ? [seat] : []));
  if (s.stage === 'done') return home.length === 1 && s.winner === home[0];
  if (s.winner !== null || home.length) return false;
  return s.stage !== 'choose' || options(s).moves.length > 0;
}
