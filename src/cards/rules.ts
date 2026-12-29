import type { Game, Mode } from '../contract';
import { chairName } from '../seats';

// Cards 0–51, ace through king in each suit. The end of a pile is its top.
export type Pile = number[];
export const suits = ['♣', '♦', '♥', '♠'];
export const suitNames = ['clubs', 'diamonds', 'hearts', 'spades'];
export const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const rank = (card: number) => card % 13 + 1;
export const suit = (card: number) => Math.floor(card / 13);
export const red = (card: number) => suit(card) === 1 || suit(card) === 2;
export const top = (pile: Pile) => pile[pile.length - 1];

function shuffle(pile: Pile) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}
const deal = () => shuffle(Array.from({ length: 52 }, (_, i) => i));

// Accept only the bounded, plain JSON shapes we actually render. Check sizes
// before walking nested arrays; count every card, including face-down ones.
function record(value: unknown, keys: string): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) return false;
  const names = keys.split(' ');
  return Object.keys(value).length === names.length && names.every(key => Object.hasOwn(value, key));
}
function list(value: unknown, min: number, max = min): value is unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) return false;
  for (let i = 0; i < value.length; i++) if (!Object.hasOwn(value, i)) return false;
  return true;
}
function index(n: unknown, size: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < size;
}
function pile(value: unknown, min = 0, max = 52): value is Pile {
  return list(value, min, max) && value.every(n => index(n, 52));
}
function complete(piles: Pile[]) {
  const all = piles.flat();
  return all.length === 52 && new Set(all).size === 52;
}

type Logic<S, A> = Omit<Game<S, A>, 'render'>;
export interface Column { down: Pile; up: Pile }
export interface Klondike { stock: Pile; waste: Pile; columns: Column[]; homes: Pile[] }
// 0–6 tableau, 7 waste, 8–11 foundations in suit order.
export type Transfer = { type: 'move'; from: number; count: number; to: number };
export type KAction = Transfer | { type: 'draw' } | { type: 'finish' };
export const WASTE = 7, HOME = 8;
const stacks = (lower: number, upper: number) => rank(lower) === rank(upper) + 1 && red(lower) !== red(upper);
function column(value: unknown, i: number): value is Column {
  return record(value, 'down up') && pile(value.down, 0, i) && pile(value.up, value.down.length ? 1 : 0, 13)
    && value.up.every((card, j, up) => !j || stacks(up[j - 1], card));
}
function foundation(value: unknown, i: number): value is Pile {
  return pile(value, 0, 13) && value.every((card, j) => card === 13 * i + j);
}
function validK(s: unknown): s is Klondike {
  return record(s, 'stock waste columns homes') && pile(s.stock, 0, 24) && pile(s.waste, 0, 24)
    && s.stock.length + s.waste.length <= 24 && list(s.columns, 7) && s.columns.every(column)
    && list(s.homes, 4) && s.homes.every(foundation)
    && complete([s.stock, s.waste, ...s.homes, ...s.columns.flatMap(c => [c.down, c.up])]);
}
export function source(s: Klondike, id: number) {
  return id < WASTE ? s.columns[id].up : id === WASTE ? s.waste : s.homes[id - HOME];
}
function accepts(s: Klondike, card: number, to: number) {
  if (to >= HOME) return to === HOME + suit(card) && rank(card) === s.homes[to - HOME].length + 1;
  const dest = s.columns[to].up;
  return dest.length ? stacks(top(dest), card) : rank(card) === 13;
}
export function legalK(s: Klondike, { from, count, to }: Transfer) {
  if (!index(from, 12) || !index(to, 12) || from === to || to === WASTE || !index(count, 14) || !count) return false;
  const src = source(s, from);
  if (count > src.length || (count > 1 && (from >= WASTE || to >= HOME))) return false;
  return accepts(s, src[src.length - count], to);
}
function transfer(s: Klondike, action: Transfer): Klondike {
  if (!legalK(s, action)) return s;
  const { from, count, to } = action;
  const next = { ...s, columns: s.columns.map(c => ({ ...c })), homes: s.homes.slice() };
  function set(id: number, cards: Pile) {
    if (id < WASTE) next.columns[id].up = cards;
    else if (id === WASTE) next.waste = cards;
    else next.homes[id - HOME] = cards;
  }
  const src = source(s, from);
  set(to, source(s, to).concat(src.slice(-count)));
  set(from, src.slice(0, -count));
  if (from < WASTE) {
    const c = next.columns[from];
    if (!c.up.length && c.down.length) {
      c.up = c.down.slice(-1);
      c.down = c.down.slice(0, -1);
    }
  }
  return next;
}
function resultK(s: Klondike) {
  if (s.homes.every(h => h.length === 13)) return 'All four suits home!';
  // Unlimited draw-one passes make every stock and waste card reachable.
  for (const card of [...s.stock, ...s.waste]) {
    if (accepts(s, card, HOME + suit(card)) || s.columns.some((_, i) => accepts(s, card, i))) return null;
  }
  for (let from = 0; from < 12; from++) {
    if (from === WASTE) continue;
    const cards = source(s, from);
    for (let count = 1; count <= (from >= HOME ? Math.min(1, cards.length) : cards.length); count++) {
      for (let to = 0; to < 12; to++) {
        if (legalK(s, { type: 'move', from, count, to })) return null;
      }
    }
  }
  return 'No moves left';
}
// With no hidden tableau cards, every next foundation rank is either
// exposed or in the draw cycle. Keep the finish a single undoable action.
export function canFinish(s: Klondike) {
  return s.columns.every(c => !c.down.length) && s.homes.some(h => h.length !== 13);
}
function finish(s: Klondike) {
  if (!canFinish(s)) return s;
  return { stock: [], waste: [], columns: s.columns.map(() => ({ down: [], up: [] })),
    homes: suits.map((_, i) => Array.from({ length: 13 }, (_, j) => 13 * i + j)) };
}
export const klondike: Logic<Klondike, KAction> = {
  id: 'klondike', name: 'Klondike', modes: ['solo'], minutes: '10–15 min',
  blurb: 'Stack alternating colors to build each suit from ace to king.',
  rules: [
    'Build the four suit piles from ace to king. Drag a face-up card and the run below it to a pile, or tap the card then the pile. Tap the same card again to send it home if it fits, or to cancel.',
    'Build columns downward in alternating colors. Only a king or a run starting with a king fills a space. Uncovered cards flip automatically. You can move the top card of a suit pile back to a column.',
    'Tap the deck to draw one. Only the top waste card plays. Tap the empty deck to turn the waste back over without shuffling, as often as you like.',
    'Once all columns are face up, Finish can take the remaining cards home. If no transfer is possible even after cycling the deck, the game ends.',
    'Keyboard: Tab to a control and press Enter or Space. Use arrow keys between cards and Escape to cancel a selection.'
  ],
  initial() {
    const stock = deal();
    const columns = Array.from({ length: 7 }, (_, i) => ({ down: stock.splice(0, i), up: stock.splice(0, 1) }));
    return { stock, waste: [], columns, homes: suits.map(() => []) };
  },
  valid: (s, mode) => mode === 'solo' && validK(s),
  turn: () => 0,
  result: resultK,
  move(s, action) {
    if (!action || resultK(s)) return s;
    if (action.type === 'move') return transfer(s, action);
    if (action.type === 'finish') return finish(s);
    if (action.type !== 'draw') return s;
    if (s.stock.length) return { ...s, stock: s.stock.slice(0, -1), waste: [...s.waste, top(s.stock)] };
    return s.waste.length ? { ...s, stock: [...s.waste].reverse(), waste: [] } : s;
  }
};

export interface Golf { columns: Pile[]; stock: Pile; waste: Pile }
export type GAction = { type: 'draw' } | { type: 'play'; column: number };
export function legalGolf(s: Golf, i: number) {
  return index(i, 7) && s.columns[i].length > 0 && Math.abs(rank(top(s.columns[i])) - rank(top(s.waste))) === 1;
}
function resultGolf(s: Golf) {
  const left = s.columns.reduce((sum, p) => sum + p.length, 0);
  if (!left) return 'Table cleared!';
  return s.stock.length || s.columns.some((_, i) => legalGolf(s, i)) ? null : `${left} ${left === 1 ? 'card' : 'cards'} left`;
}
export const golf: Logic<Golf, GAction> = {
  id: 'golf', name: 'Golf Solitaire', modes: ['solo'], minutes: '3–5 min',
  blurb: 'Clear seven columns by playing one rank higher or lower.',
  rules: [
    'Clear all 35 cards. Drag the bottom card of a column to the discard or tap it to play. Its rank must be one higher or lower, in any suit.',
    'Aces go with twos only, kings with queens only. There is no wrap between king and ace.',
    'Tap the deck for a fresh discard at any time. There is no redeal. After the last draw, keep playing until you clear the table or run out of moves.',
    'Keyboard: Use Tab or the arrows to pick a card or the deck, then press Enter or Space.'
  ],
  initial() {
    const stock = deal();
    const columns = Array.from({ length: 7 }, () => stock.splice(0, 5));
    return { columns, stock, waste: stock.splice(0, 1) };
  },
  valid(s, mode) {
    return mode === 'solo' && record(s, 'columns stock waste') && pile(s.stock, 0, 16) && pile(s.waste, 1)
      && list(s.columns, 7) && s.columns.every(p => pile(p, 0, 5)) && complete([s.stock, s.waste, ...s.columns]);
  },
  turn: () => 0,
  result: resultGolf,
  move(s, action) {
    if (!action || resultGolf(s)) return s;
    if (action.type === 'draw' && s.stock.length)
      return { ...s, waste: [...s.waste, top(s.stock)], stock: s.stock.slice(0, -1) };
    if (action.type !== 'play' || !legalGolf(s, action.column)) return s;
    const i = action.column;
    return { ...s, columns: s.columns.map((p, j) => i === j ? p.slice(0, -1) : p), waste: [...s.waste, top(s.columns[i])] };
  }
};

// Two to four hands. `last` records what each chair just did (a card, DREW,
// PASSED or -1); two-player saves from before it existed stay without it.
export interface Eights { hands: Pile[]; stock: Pile; discard: Pile; suit: number; turn: number; last?: number[] }
export type EAction = { type: 'play'; card: number; suit?: number } | { type: 'draw' } | { type: 'pass' };
export const DREW = 52, PASSED = 53;
export function matches(s: Eights, card: number) {
  const last = rank(top(s.discard));
  return rank(card) === 8 || suit(card) === s.suit || (last !== 8 && rank(card) === last);
}
export const playable = (s: Eights, seat = s.turn) => s.hands[seat].some(c => matches(s, c));
export const drawCount = (s: Eights) => s.stock.length || s.discard.length - 1;
function resultEights(s: Eights, mode: Mode) {
  const wins = (i: number) => mode === 'solo' && !i ? 'You win' : `${chairName(i, mode)} wins`;
  const out = s.hands.findIndex(h => !h.length);
  if (out >= 0) return `${wins(out)}!`;
  if (drawCount(s) || s.hands.some((_, i) => playable(s, i))) return null;
  const least = Math.min(...s.hands.map(h => h.length));
  const best = s.hands.flatMap((h, i) => h.length === least ? [i] : []);
  return best.length > 1 ? 'Blocked · tie' : `Blocked · ${wins(best[0])}`;
}
function validEights(s: unknown): s is Eights {
  const logged = record(s, 'hands stock discard suit turn last');
  if (!logged && !record(s, 'hands stock discard suit turn')) return false;
  const e = s as unknown as Record<string, unknown>;
  if (!index(e.suit, 4) || !list(e.hands, 2, 4) || !e.hands.every(p => pile(p)) || !index(e.turn, e.hands.length)
      || !pile(e.stock) || !pile(e.discard, 1) || !complete([...e.hands as Pile[], e.stock, e.discard])) return false;
  const state = s as unknown as Eights;
  if (logged && !(list(e.last, state.hands.length) && e.last.every(n => n === -1 || index(n, PASSED + 1)))) return false;
  const last = top(state.discard);
  return (rank(last) === 8 || state.suit === suit(last)) && state.hands.every((h, i) => i === state.turn || h.length > 0)
    && state.discard.every((c, i, d) => !i || rank(c) === 8 || rank(d[i - 1]) === 8
      || suit(c) === suit(d[i - 1]) || rank(c) === rank(d[i - 1]));
}
/** Reads only its own hand and the face-up pile. */
export function chooseEights(s: Eights): EAction {
  const hand = s.hands[s.turn];
  const count = (i: number) => hand.filter(c => suit(c) === i && rank(c) !== 8).length;
  const score = (c: number) => rank(c) === 8 ? -1 : count(suit(c));
  const [card] = hand.filter(c => matches(s, c)).sort((a, b) => score(b) - score(a));
  if (card === undefined) return { type: drawCount(s) ? 'draw' : 'pass' };
  if (rank(card) !== 8) return { type: 'play', card };
  return { type: 'play', card, suit: [0, 1, 2, 3].sort((a, b) => count(b) - count(a))[0] };
}
export const eights: Logic<Eights, EAction> = {
  id: 'eights', name: 'Crazy Eights', modes: ['solo', 'together'], minutes: '5–10 min', privateHands: true, publicFinish: true,
  seats: { solo: [2, 3, 4], together: [2, 3, 4] }, chairs: s => s.hands.length,
  blurb: 'Empty your hand by matching suit or rank, or call a suit with an eight.',
  rules: [
    'Two players get seven cards each; three or four get five. Solo, you play one to three computer rivals. Together, pass the device at the handoff screen. Turns go in order around the table. The opener is never an eight. The first player out of cards wins.',
    'Tap a card matching the discard’s rank or the active suit. An eight always plays: tap it, then choose the next suit. A final eight also needs a suit.',
    'If you can play, you must. Otherwise tap the deck to draw one. Play it if it fits; if not, your turn ends automatically. The discard below the top card is shuffled into a new deck when needed.',
    'If the deck cannot be refilled, pass when stuck. If every player is stuck, the smallest hand wins. Sharing the smallest hand is a tie.',
    'Keyboard: Use Tab or the arrows to choose a control, then Enter or Space. Escape cancels a suit choice.'
  ],
  initial(_mode, n = 2) {
    const stock = deal();
    const hands = Array.from({ length: n }, () => stock.splice(0, n === 2 ? 7 : 5));
    const discard = stock.splice(stock.findIndex(c => rank(c) !== 8), 1);
    return { stock, hands, discard, suit: suit(top(discard)), turn: 0, last: Array(n).fill(-1) };
  },
  valid: (s, mode) => (mode === 'solo' || mode === 'together') && validEights(s),
  turn: s => s.turn,
  result: resultEights,
  cpu: chooseEights,
  move(s, action) {
    if (!action || resultEights(s, 'together')) return s;
    const hand = s.hands[s.turn], other = (s.turn + 1) % s.hands.length;
    const replace = (cards: Pile) => s.hands.map((h, i) => i === s.turn ? cards : h);
    const did = (what: number) => s.last && { last: s.last.map((n, i) => i === s.turn ? what : n) };
    if (action.type === 'play') {
      const { card, suit: choice } = action;
      if (!hand.includes(card) || !matches(s, card)) return s;
      const nextSuit = rank(card) === 8 ? choice : suit(card);
      if (!index(nextSuit, 4) || (rank(card) !== 8 && choice !== undefined)) return s;
      const hands = replace(hand.filter(c => c !== card));
      return { ...s, hands, discard: [...s.discard, card], suit: nextSuit, turn: hand.length === 1 ? s.turn : other, ...did(card) };
    }
    if (playable(s)) return s;
    if (action.type === 'pass' && !drawCount(s)) return { ...s, turn: other, ...did(PASSED) };
    if (action.type !== 'draw' || !drawCount(s)) return s;
    const stock = s.stock.length ? s.stock : shuffle(s.discard.slice(0, -1));
    const card = top(stock);
    return { ...s, stock: stock.slice(0, -1), discard: s.stock.length ? s.discard : [top(s.discard)],
      hands: replace([...hand, card]), turn: matches(s, card) ? s.turn : other, ...did(DREW) };
  }
};
