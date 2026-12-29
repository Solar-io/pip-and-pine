// Bounded validation of untrusted saves. The hand in progress is replayed from its seeded deal.
import { suit } from '../cards/rules';
import { HEARTS, SPADES, best, dealerOf, order, playable, seats, type Kind } from './common';
import type { Play, TrickState } from './types';

export function record(value: unknown, keys: string): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) return false;
  const names = keys.split(' ');
  return Object.keys(value).length === names.length && names.every(key => Object.hasOwn(value, key));
}
export function list(value: unknown, min: number, max = min): value is unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) return false;
  for (let i = 0; i < value.length; i++) if (!Object.hasOwn(value, i)) return false;
  return true;
}
export const whole = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
export const cards = (value: unknown, min = 0, max = 13): value is number[] =>
  list(value, min, max) && value.every(n => whole(n, 0, 51)) && new Set(value).size === value.length;
/** Distinct cards in display order. */
export const inOrder = (value: unknown, min = 0, max = 13): value is number[] =>
  cards(value, min, max) && value.every((c, i) => !i || order(value[i - 1], c) < 0);
export const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Shapes and bounds of the fields both games share. */
export function table(s: Record<string, unknown>): boolean {
  return s.version === 1 && whole(s.seed, 0, 0xffffffff) && whole(s.hand, 1, 10_000)
    && s.dealer === dealerOf(s.hand) && whole(s.turn, 0, 3)
    && list(s.hands, 4) && s.hands.every(h => inOrder(h))
    && list(s.trick, 0, 4) && s.trick.every(p => record(p, 'chair card') && whole(p.chair, 0, 3) && whole(p.card, 0, 51))
    && (s.winner === null || whole(s.winner, 0, 3))
    && list(s.tricks, 4) && s.tricks.every(n => whole(n, 0, 13))
    && list(s.taken, 4) && s.taken.every((t, c) => cards(t, 4 * (s.tricks as number[])[c], 4 * (s.tricks as number[])[c]));
}

/** Before the first card: nothing on the table, nothing taken. */
export const untouched = (s: TrickState) =>
  !s.trick.length && s.winner === null && s.tricks.every(n => n === 0);

/**
 * True when some legal order of play from `start` produces exactly this table. Tricks each
 * chair took are in order, but their interleaving is not stored, so search it. Failed
 * positions are remembered: at most 14^4 × 4, in practice a few dozen.
 */
export function replays(kind: Kind, s: TrickState & { broken: boolean }, start: number[][], leader: number): boolean {
  const trump = kind === 'spades' ? SPADES : HEARTS;
  const total = s.tricks.reduce((a, b) => a + b, 0);
  const shown = s.trick.length === 4;
  if (total > 13 || (total > 0 && !s.trick.length) || (shown !== (s.winner !== null)) || (shown && !total)) return false;
  const goal = [...s.tricks];
  if (shown) {
    const w = s.winner!;
    if (!goal[w] || !same(s.taken[w].slice(-4), s.trick.map(p => p.card))) return false;
    goal[w]--;
  }
  const at = [0, 0, 0, 0];
  const failed = new Set<string>();

  // Play `trick` in turn from `lead`; returns the hands afterwards, or null if illegal.
  const put = (hands: number[][], trick: Play[], lead: number, broken: boolean, first: boolean) => {
    const next = [...hands];
    const sofar: Play[] = [];
    for (const [i, p] of trick.entries()) {
      if (p.chair !== (lead + i) % 4 || !playable(kind, next[p.chair], sofar, broken, first).includes(p.card)) return null;
      next[p.chair] = next[p.chair].filter(c => c !== p.card);
      sofar.push(p);
    }
    return next;
  };

  const finish = (hands: number[][], lead: number, broken: boolean): boolean => {
    const after = put(hands, s.trick, lead, broken, total === (shown ? 1 : 0));
    if (!after) return false;
    const turn = shown ? s.winner : (lead + s.trick.length) % 4;
    if (shown && best(s.trick, kind).chair !== s.winner) return false;
    return s.turn === turn && s.broken === (broken || s.trick.some(p => suit(p.card) === trump))
      && seats.every(c => same(after[c], s.hands[c]));
  };

  const walk = (hands: number[][], lead: number, broken: boolean, done: number): boolean => {
    if (seats.every(c => at[c] === goal[c])) return finish(hands, lead, broken);
    const key = `${at.join()},${lead}`;
    if (failed.has(key)) return false;
    for (const w of seats) {
      if (at[w] === goal[w]) continue;
      const group = s.taken[w].slice(at[w] * 4, at[w] * 4 + 4);
      const trick = group.map((card, i) => ({ chair: (lead + i) % 4, card }));
      if (best(trick, kind).chair !== w) continue;
      const after = put(hands, trick, lead, broken, done === 0);
      if (!after) continue;
      at[w]++;
      const ok = walk(after, w, broken || group.some(c => suit(c) === trump), done + 1);
      at[w]--;
      if (ok) return true;
    }
    failed.add(key);
    return false;
  };
  return walk(start, leader, false, 0);
}
