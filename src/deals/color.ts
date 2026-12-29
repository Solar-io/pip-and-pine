import { chairName } from '../seats';
import type { Mode } from '../contract';
import { index, list, record, shuffled } from '../deck/common';

// Four nine-card runs (1–7, Rush, +2) and four wilds. Physical IDs stay
// unique even for wilds so a stock or hand can never duplicate a card.
export const colors = ['Coral', 'Lake', 'Honey', 'Fern'];
export const labels = ['1', '2', '3', '4', '5', '6', '7', 'Rush', '+2'];
export const paint = (c: number) => Math.floor(c / 9);
export const mark = (c: number) => c % 9;
export const wild = (c: number) => c >= 36;
export const title = (c: number) => wild(c) ? 'Wild' : `${colors[paint(c)]} ${labels[mark(c)]}`;
export const drawOne = -1;
export type Choice = { card: number; color?: number };
// `chairs` is only saved for three and four players: two-player saves keep their shape.
export interface Rush { deal: number[]; plays: Choice[]; chairs?: number }
export interface Field {
  hands: number[][]; top: number; color: number; turn: number;
  left: number; passes: number; last: string; lastPine?: string; // newest computer action
  stock: number[]; discard: number[]; // under the top card
  again: boolean; // the last actor played a Rush and keeps the turn
  notes: string[]; // what each chair last did: public facts only
}
export const chairs = (s: Rush) => s.chairs ?? 2;
// Recycling can keep a three or four player round going; it ends as blocked here.
const limit = (n: number) => n > 2 ? 400 : 108;
export function initial(n = 2): Rush {
  const deal = shuffled(Array.from({ length: 40 }, (_, i) => i));
  const number = deal.findIndex(c => !wild(c) && mark(c) < 7);
  [deal[number], deal[6 * n]] = [deal[6 * n], deal[number]];
  return n === 2 ? { deal, plays: [] } : { deal, plays: [], chairs: n };
}
function start(s: Rush): Field {
  const n = chairs(s), up = s.deal[6 * n];
  return { hands: Array.from({ length: n }, (_, i) => s.deal.slice(6 * i, 6 * i + 6)), top: up, color: paint(up),
    turn: 0, left: 39 - 6 * n, passes: 0, last: '', stock: s.deal.slice(6 * n + 1), discard: [], again: false,
    notes: Array(n).fill('') };
}
/** Fewest cards, when one chair alone holds that many. */
function leader(f: Field) {
  const least = Math.min(...f.hands.map(h => h.length));
  const who = f.hands.flatMap((h, i) => h.length === least ? [i] : []);
  return who.length === 1 ? who[0] : null;
}
export function result(f: Field, mode: Mode = 'solo', plays = 0) {
  const wins = (i: number) => mode === 'solo' && !i ? 'You win' : `${chairName(i, mode)} wins`;
  const out = f.hands.findIndex(h => !h.length);
  if (out >= 0) return mode === 'solo' && !out ? 'You win!' : mode === 'together' ? `${wins(out)}!` : wins(out);
  if (f.passes < f.hands.length && plays < limit(f.hands.length)) return null;
  const best = leader(f);
  return best === null ? 'Blocked · Tie' : `Blocked · ${wins(best)}`;
}
export function matches(f: Field, c: number) {
  return wild(c) || paint(c) === f.color || (!wild(f.top) && mark(c) === mark(f.top));
}
export const canDraw = (f: Field) => !f.hands[f.turn].some(c => matches(f, c));
/** Three and four players reuse the played cards once the stock is gone. */
export const drawable = (f: Field) => f.left || (f.hands.length > 2 ? f.discard.length : 0);
// Replays must reproduce the same order, so it comes from the save, not chance.
function recycle(f: Field, seed: number) {
  const pile = f.discard.splice(0);
  for (let i = pile.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(seed / 2 ** 32 * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  f.stock = pile;
  f.left = pile.length;
}
function apply(s: Rush, f: Field, a: unknown, plays: number, mode: Mode): a is Choice {
  if (result(f, mode, plays) || (!record(a, 'card') && !record(a, 'card color'))) return false;
  const n = f.hands.length, actor = f.turn, next = (actor + 1) % n, hand = f.hands[actor];
  const who = chairName(actor, mode), computer = mode === 'solo' && actor > 0;
  const seed = s.deal.reduce((h, c) => (Math.imul(h, 31) + c) >>> 0, plays);
  const take = (to: number[]) => {
    if (!f.left && drawable(f)) recycle(f, seed);
    if (!f.left) return false;
    to.push(f.stock.shift()!);
    f.left--;
    return true;
  };
  const c = a.card;
  if (c === drawOne) {
    if ('color' in a || !canDraw(f)) return false;
    if (take(hand)) {
      f.last = `${who} drew one.`;
      f.notes[actor] = 'Drew one';
    } else {
      f.passes++;
      f.last = `${who} passed.`;
      f.notes[actor] = 'Passed';
    }
    f.again = false;
    f.turn = next;
    return true;
  }
  if (!index(c, 40) || !hand.includes(c) || !matches(f, c)) return false;
  if (wild(c) ? !index(a.color, 4) : 'color' in a) return false;
  hand.splice(hand.indexOf(c), 1);
  f.passes = 0;
  f.discard.push(f.top);
  f.top = c;
  f.color = wild(c) ? a.color as number : paint(c);
  f.last = `${who} played ${title(c)}${wild(c) ? ` · ${colors[f.color]}` : ''}.`;
  f.notes[actor] = `Played ${title(c)}${wild(c) ? ` · ${colors[f.color]}` : ''}`;
  f.again = false;
  if (!hand.length) return true;
  if (!wild(c) && mark(c) === 7) {
    f.again = true;
    if (computer) f.last = `${who} played ${title(c)} · plays again.`;
    return true;
  }
  if (!wild(c) && mark(c) === 8) {
    let drawn = 0;
    while (drawn < 2 && take(f.hands[next])) drawn++;
    const to = chairName(next, mode);
    f.last = `${who} played ${title(c)} · ${to === 'You' ? 'you' : to} drew ${drawn}.`;
    f.notes[next] = `Drew ${drawn} from +2`;
  }
  f.turn = next;
  return true;
}
function play(s: Rush, f: Field, a: unknown, i: number, mode: Mode) {
  const computer = mode === 'solo' && f.turn > 0;
  if (!apply(s, f, a, i, mode)) return false;
  if (computer) f.lastPine = f.last;
  return true;
}
export function field(s: Rush, mode: Mode = 'solo') {
  const f = start(s);
  s.plays.forEach((a, i) => play(s, f, a, i, mode));
  return f;
}
export function validRush(s: unknown): s is Rush {
  // With two players each non-pass consumes a card from stock or hand, and
  // after stock runs out there can be at most one pass between plays and two
  // final passes. Larger tables recycle, so they carry their own limit.
  const sized = record(s, 'deal plays chairs');
  if (!sized && !record(s, 'deal plays')) return false;
  const r = s as unknown as Rush;
  if (sized && r.chairs !== 3 && r.chairs !== 4) return false;
  if (!list(r.deal, 40) || !r.deal.every(c => index(c, 40)) || new Set(r.deal).size !== 40) return false;
  const up = r.deal[6 * chairs(r)] as number;
  if (wild(up) || mark(up) >= 7 || !list(r.plays, 0, limit(chairs(r)))) return false;
  const f = start(r);
  return r.plays.every((a, i) => apply(r, f, a, i, 'solo'));
}
export function moveRush(s: Rush, a: Choice): Rush {
  const f = field(s);
  if (!apply(s, f, a, s.plays.length, 'solo')) return s;
  return { ...s, plays: [...s.plays, { ...a }] };
}
/** Reads only the chair to play: its own hand and what is face up. */
export function choose(f: Field): Choice {
  const hand = f.hands[f.turn];
  const count = (color: number) => hand.filter(c => paint(c) === color).length;
  const score = (c: number) => wild(c) ? 0 : count(paint(c)) + (mark(c) === 7 ? 16 : mark(c) === 8 ? 8 : 1);
  const [card] = hand.filter(c => matches(f, c)).sort((a, b) => score(b) - score(a));
  if (card === undefined) return { card: drawOne };
  if (!wild(card)) return { card };
  return { card, color: [0, 1, 2, 3].sort((a, b) => count(b) - count(a))[0] };
}
