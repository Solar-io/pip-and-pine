// Double-six dominoes: classic Draw, classic Block and All Fives. Pure rules, no DOM.
import type { Mode } from '../contract';
import { chairName } from '../seats';
import { chooseAction } from './ai';
import { TILES, type DominoAction, type DominoRules, type Dominoes, type End, type Laid, type Move, type Tile, type Variant } from './types';

export const ARMS: readonly End[] = ['left', 'right', 'up', 'down'];
export const pips = (tile: Tile) => TILES[tile][0] + TILES[tile][1];
export const isDouble = (tile: Tile) => TILES[tile][0] === TILES[tile][1];

interface Arm { pip: number; double: boolean; length: number } // the tip of one arm
export interface Table {
  start: Tile | null;
  arms: Record<End, Arm>;
  spinner: Tile | null;
  // Where the spinner sits when it was not the first tile: its arm, and that arm's length then.
  through: { arm: End; at: number } | null;
}

const bare: Arm = { pip: 0, double: false, length: 0 };
export const emptyTable = (): Table =>
  ({ start: null, arms: { left: bare, right: bare, up: bare, down: bare }, spinner: null, through: null });

const spinnerOpen = (t: Table) => t.spinner !== null &&
  (t.through ? t.arms[t.through.arm].length > t.through.at : t.arms.left.length > 0 && t.arms.right.length > 0);

/** Open pip value of every arm a tile may join now. */
export function openEnds(t: Table): Partial<Record<End, number>> {
  if (t.start === null) return {};
  const open: Partial<Record<End, number>> = { left: t.arms.left.pip, right: t.arms.right.pip };
  if (spinnerOpen(t)) {
    open.up = t.arms.up.pip;
    open.down = t.arms.down.pip;
  }
  return open;
}

/** The All Fives total. A double at a tip counts both halves; untouched spinner arms count nothing. */
export function openCount(t: Table): number {
  if (t.start === null) return 0;
  const { left, right, up, down } = t.arms;
  if (!left.length && !right.length) return pips(t.start);
  const side = (a: Arm) => a.length ? a.pip * (a.double ? 2 : 1) : isDouble(t.start!) ? pips(t.start!) : a.pip;
  return side(left) + side(right) + (up.length ? side(up) : 0) + (down.length ? side(down) : 0);
}

/** The table after a tile joins, or null when it cannot. Either of 'left'/'right' opens the line. */
export function attach(t: Table, tile: Tile, end: End, variant: Variant): (Table & { outer: number }) | null {
  const [low, high] = TILES[tile];
  const spins = variant === 'fives' && low === high && t.spinner === null;
  if (t.start === null) {
    if (end !== 'left' && end !== 'right') return null;
    const arm = (pip: number): Arm => ({ pip, double: false, length: 0 });
    return {
      start: tile,
      arms: { left: arm(low), right: arm(high), up: arm(high), down: arm(high) },
      spinner: spins ? tile : null,
      through: null,
      outer: high,
    };
  }
  const pip = openEnds(t)[end];
  if (pip === undefined || (low !== pip && high !== pip)) return null;
  const outer = low === pip ? high : low;
  const length = t.arms[end].length + 1;
  const arms = { ...t.arms, [end]: { pip: outer, double: low === high, length } };
  if (!spins) return { start: t.start, arms, spinner: t.spinner, through: t.through, outer };
  arms.up = arms.down = { pip: low, double: false, length: 0 };
  return { start: t.start, arms, spinner: tile, through: { arm: end, at: length }, outer };
}

export function tableOf(line: readonly Laid[], variant: Variant): Table {
  let t = emptyTable();
  for (const laid of line) t = attach(t, laid.tile, laid.end === 'start' ? 'right' : laid.end, variant)!;
  return t;
}

/** Points made at once by leaving this table. */
export const fivesScore = (t: Table, variant: Variant) => {
  const total = variant === 'fives' ? openCount(t) : 0;
  return total % 5 === 0 ? total : 0;
};

const handSize = (chairs: number) => chairs === 2 ? 7 : 5;
const targetFor = (variant: Variant | null) => variant === 'fives' ? 150 : 100;

/** The hands and boneyard for one hand of a match; the same seed always deals the same. */
function shuffled(seed: number, hand: number, chairs: number) {
  let x = (seed ^ Math.imul(hand, 0x9e3779b1)) >>> 0;
  const random = () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let n = Math.imul(x ^ (x >>> 15), x | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
  const deck = TILES.map((_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const n = handSize(chairs);
  return {
    hands: Array.from({ length: chairs }, (_, i) => deck.slice(i * n, (i + 1) * n)),
    stock: deck.slice(chairs * n), // drawn from the end
  };
}

// Highest double, else heaviest tile (ties go to the higher single end).
const rank = (tile: Tile) => (isDouble(tile) ? 1000 : 0) + pips(tile) * 10 + TILES[tile][1];
const topTile = (hands: readonly Tile[][]) => hands.flat().reduce((a, b) => rank(b) > rank(a) ? b : a);

function deal(s: Dominoes, variant: Variant, hand: number): Dominoes {
  const { hands, stock } = shuffled(s.seed, hand, s.chairs);
  const lead = s.last?.winner ?? hands.findIndex(h => h.includes(topTile(hands)));
  return {
    ...s, variant, hand, hands, stock, phase: 'play', turn: lead, line: [], spinner: null,
    passes: 0, voids: Array(s.chairs).fill(0), target: targetFor(variant), event: null,
  };
}

function initial(_mode: Mode, chairs = 2): Dominoes {
  const n = chairs === 3 || chairs === 4 ? chairs : 2;
  return {
    version: 1, seed: Math.floor(Math.random() * 4294967296), variant: null, phase: 'choose', hand: 1, turn: 0,
    chairs: n, hands: Array.from({ length: n }, () => []), stock: [], line: [], spinner: null, passes: 0,
    voids: Array(n).fill(0), scores: Array(n).fill(0), target: 100, last: null, event: null,
  };
}

function legal(s: Dominoes): Move[] {
  if (s.phase !== 'play' || !s.variant) return [];
  const table = tableOf(s.line, s.variant);
  let tiles = s.hands[s.turn];
  // The opening tile is forced until a hand has had a winner to lead the next.
  if (!s.line.length && (s.last?.winner ?? null) === null) tiles = [topTile(s.hands)];
  const ends: readonly End[] = s.line.length ? ARMS : ['right'];
  const moves: Move[] = [];
  for (const tile of tiles) for (const end of ends) {
    const next = attach(table, tile, end, s.variant);
    if (next) moves.push({ tile, end, score: fivesScore(next, s.variant) });
  }
  return moves;
}

/** Who takes a finished hand and what it is worth. */
function settle(hands: readonly Tile[][], variant: Variant, out: number | null) {
  const held = hands.map(h => h.reduce((sum, t) => sum + pips(t), 0));
  const total = held.reduce((a, b) => a + b, 0);
  let winner = out;
  if (winner === null) {
    const low = Math.min(...held);
    if (held.filter(p => p === low).length === 1) winner = held.indexOf(low);
  }
  // Opponents' pips, less the winner's own (nothing when they went out).
  const raw = winner === null ? 0 : total - 2 * held[winner];
  return { winner, points: variant === 'fives' ? Math.round(raw / 5) * 5 : raw, blocked: out === null };
}

function close(s: Dominoes, out: number | null): Dominoes {
  const last = settle(s.hands, s.variant!, out);
  const scores = s.scores.slice();
  if (last.winner !== null) scores[last.winner] += last.points;
  const over = scores.some(n => n >= s.target);
  return { ...s, scores, last, phase: over ? 'over' : 'summary', turn: 0 };
}

function move(s: Dominoes, action: DominoAction): Dominoes {
  if (action.type === 'variant') {
    return s.phase === 'choose' && ['draw', 'block', 'fives'].includes(action.variant) ? deal(s, action.variant, 1) : s;
  }
  if (action.type === 'deal') return s.phase === 'summary' ? deal(s, s.variant!, s.hand + 1) : s;
  if (s.phase !== 'play' || !s.variant) return s;
  const variant = s.variant, chair = s.turn, next = (chair + 1) % s.chairs;
  const moves = legal(s);

  if (action.type === 'play') {
    // Either side of the line may be named for the opening tile.
    const end = !s.line.length && action.end === 'left' ? 'right' : action.end;
    if (!moves.some(m => m.tile === action.tile && m.end === end)) return s;
    const table = attach(tableOf(s.line, variant), action.tile, end, variant)!;
    const scored = fivesScore(table, variant);
    const hands = s.hands.slice();
    hands[chair] = hands[chair].filter(t => t !== action.tile);
    const scores = s.scores.slice();
    scores[chair] += scored;
    const after: Dominoes = {
      ...s, hands, scores, spinner: table.spinner, passes: 0, turn: next,
      line: [...s.line, { tile: action.tile, end: s.line.length ? end : 'start', outer: table.outer }],
      event: { chair, kind: 'play', tile: action.tile, ...(scored && { scored }) },
    };
    if (!hands[chair].length) return close(after, chair);
    if (scores[chair] >= s.target) {
      return { ...after, phase: 'over', turn: 0, last: { winner: chair, points: scored, blocked: false } };
    }
    return after;
  }

  if (moves.length || (action.type !== 'draw' && action.type !== 'pass')) return s;
  const open = Object.values(openEnds(tableOf(s.line, variant))).reduce((mask, p) => mask | (1 << p), 0);
  const canDraw = variant !== 'block' && s.stock.length > 0;
  const voids = s.voids.slice();
  if (action.type === 'draw') {
    if (!canDraw) return s;
    const hands = s.hands.slice();
    hands[chair] = [...hands[chair], s.stock[s.stock.length - 1]];
    // An unseen tile joins the hand, so only what it lacks right now stays known.
    voids[chair] = open;
    return { ...s, hands, voids, stock: s.stock.slice(0, -1), passes: 0, event: { chair, kind: 'draw' } };
  }
  if (canDraw) return s;
  voids[chair] |= open;
  const passed: Dominoes = { ...s, voids, passes: s.passes + 1, turn: next, event: { chair, kind: 'pass' } };
  return passed.passes === s.chairs ? close(passed, null) : passed;
}

const whole = (n: unknown, low: number, high: number): n is number =>
  Number.isSafeInteger(n) && (n as number) >= low && (n as number) <= high;
const list = (a: unknown, length: number): a is unknown[] => Array.isArray(a) && a.length <= length;
const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((n, i) => n === b[i]);

// A save is checked against its own seed: the deal is repeated, and every tile must be where
// that deal, the boneyard's order and the line allow. All work is bounded by the 28 tiles.
function valid(state: unknown, _mode: Mode): boolean {
  if (!state || typeof state !== 'object') return false;
  const s = state as Dominoes;
  const n = s.chairs;
  if (s.version !== 1 || !whole(s.seed, 0, 4294967295) || !whole(n, 2, 4) || !whole(s.hand, 1, Number.MAX_SAFE_INTEGER - 1)) return false;
  if (!list(s.hands, 4) || s.hands.length !== n || !s.hands.every(h => list(h, 28) && h.every(t => whole(t, 0, 27)))) return false;
  if (!list(s.stock, 28) || !s.stock.every(t => whole(t, 0, 27)) || !list(s.line, 28)) return false;
  if (!list(s.voids, 4) || s.voids.length !== n || !s.voids.every(v => whole(v, 0, 127))) return false;
  if (!list(s.scores, 4) || s.scores.length !== n) return false;

  if (s.phase === 'choose') {
    return s.variant === null && s.hand === 1 && s.turn === 0 && s.target === 100 && s.spinner === null &&
      s.passes === 0 && s.last === null && s.event === null && !s.stock.length && !s.line.length &&
      s.hands.every(h => !h.length) && s.scores.every(v => v === 0) && s.voids.every(v => v === 0);
  }
  if (s.phase !== 'play' && s.phase !== 'summary' && s.phase !== 'over') return false;
  const variant = s.variant;
  if (variant !== 'draw' && variant !== 'block' && variant !== 'fives') return false;
  const fives = variant === 'fives', target = targetFor(variant);
  if (s.target !== target || !s.scores.every(v => whole(v, 0, target + 400) && (!fives || v % 5 === 0))) return false;
  const reached = s.scores.filter(v => v >= target).length;
  if (reached !== (s.phase === 'over' ? 1 : 0)) return false;
  if (!whole(s.turn, 0, n - 1) || (s.phase !== 'play' && s.turn !== 0)) return false;
  if (!whole(s.passes, 0, n) || (s.phase === 'play' && s.passes === n)) return false;

  // `last` belongs to the previous hand while one is being played, to this one afterwards.
  const last = s.last;
  if (s.phase === 'play' && s.hand === 1) {
    if (last !== null) return false;
  } else if (!last || typeof last !== 'object' || typeof last.blocked !== 'boolean' || !whole(last.points, 0, 400) ||
    (last.winner === null ? !last.blocked || last.points !== 0 : !whole(last.winner, 0, n - 1))) return false;
  if (!fives && s.hand === 1 && s.phase === 'play' && s.scores.some(v => v !== 0)) return false;

  // Conservation: 28 tiles, each once, the boneyard untouched below what has been drawn.
  const dealt = shuffled(s.seed, s.hand, n);
  if (s.line.some(l => !l || typeof l !== 'object' || !whole(l.tile, 0, 27))) return false;
  const laid = s.line.map(l => l.tile);
  const all = [...s.hands.flat(), ...s.stock, ...laid];
  if (all.length !== 28 || new Set(all).size !== 28) return false;
  if (s.stock.length > dealt.stock.length || !same(s.stock, dealt.stock.slice(0, s.stock.length))) return false;
  if (variant === 'block' && s.stock.length !== dealt.stock.length) return false;
  if (dealt.hands.some((h, i) => h.some(t => !s.hands[i].includes(t) && !laid.includes(t)))) return false;

  // The line must replay, tile by tile.
  let table = emptyTable();
  for (const [i, l] of s.line.entries()) {
    if (i === 0 ? l.end !== 'start' : !ARMS.includes(l.end as End)) return false;
    const next = attach(table, l.tile, l.end === 'start' ? 'right' : l.end, variant);
    if (!next || l.outer !== next.outer) return false;
    table = next;
  }
  if (s.spinner !== table.spinner) return false;

  // While a hand is in play `last` is older than the lead; afterwards the lead is no longer on record.
  const leader = s.phase === 'play' ? s.last?.winner ?? null : null;
  const forced = s.phase === 'play' ? leader === null : s.hand === 1;
  if (s.line.length) {
    if (forced && laid[0] !== topTile(dealt.hands)) return false;
    if (leader !== null && !dealt.hands[leader].includes(laid[0])) return false;
  }

  const e = s.event;
  if (!s.line.length) {
    const lead = leader ?? dealt.hands.findIndex(h => h.includes(topTile(dealt.hands)));
    return s.phase === 'play' && e === null && s.turn === lead && s.passes === 0 &&
      s.stock.length === dealt.stock.length && s.voids.every(v => v === 0);
  }
  if (!e || typeof e !== 'object' || !whole(e.chair, 0, n - 1)) return false;
  const after = (e.chair + 1) % n;
  const scored = fivesScore(table, variant) || undefined;
  if (e.kind === 'play') {
    if (s.passes !== 0 || e.tile !== laid[laid.length - 1] || e.scored !== scored) return false;
    if (s.phase === 'play' && s.turn !== after) return false;
  } else if (e.kind === 'draw') {
    if (s.phase !== 'play' || s.passes !== 0 || e.chair !== s.turn || e.tile !== undefined || e.scored !== undefined ||
      s.stock.length === dealt.stock.length) return false;
  } else if (e.kind === 'pass') {
    if (s.passes < 1 || e.tile !== undefined || e.scored !== undefined) return false;
    if (s.phase === 'play' && s.turn !== after) return false;
  } else return false;

  const stuck = (chair: number) => !s.hands[chair].some(t => ARMS.some(end => attach(table, t, end, variant)));
  if (s.passes) {
    if (variant !== 'block' && s.stock.length) return false;
    for (let i = 0; i < s.passes; i++) if (!stuck((e.chair - i + n) % n)) return false;
  }
  const empty = s.hands.map((h, i) => h.length ? -1 : i).filter(i => i >= 0);
  if (s.phase === 'play') return !empty.length;

  const end = last!;
  if (s.phase === 'over' && (end.winner === null || s.scores[end.winner] < target)) return false;
  if (end.blocked || (s.phase === 'summary' && s.passes)) {
    const want = settle(s.hands, variant, null);
    return end.blocked && s.passes === n && !empty.length && end.winner === want.winner && end.points === want.points &&
      (end.winner === null || s.scores[end.winner] >= end.points);
  }
  const winner = end.winner!;
  if (e.kind !== 'play' || e.chair !== winner || s.scores[winner] < end.points) return false;
  if (empty.length) return same(empty, [winner]) && end.points === settle(s.hands, variant, winner).points;
  // All Fives can be won by a scoring play in the middle of a hand.
  return s.phase === 'over' && fives && end.points === scored;
}

function result(s: Dominoes, mode: Mode): string | null {
  if (s.phase !== 'over') return null;
  const winner = s.scores.findIndex(v => v >= s.target);
  const points = s.scores[winner];
  if (mode === 'solo' && winner === 0) return `You win! ${points} points`;
  // A rival's line avoids "wins", so that ending() in sound.ts hears a loss for every name.
  return mode === 'solo' ? `${chairName(winner, mode)} takes the match, ${points} points` :
    `${chairName(winner, mode)} wins! ${points} points`;
}

export const dominoRules: DominoRules = {
  initial,
  chairs: s => s.chairs,
  valid,
  turn: s => s.turn,
  result,
  move,
  cpu: s => chooseAction(s),
  legal,
  ends: s => s.variant ? openEnds(tableOf(s.line, s.variant)) : {},
  count: s => s.variant ? openCount(tableOf(s.line, s.variant)) : 0,
};
