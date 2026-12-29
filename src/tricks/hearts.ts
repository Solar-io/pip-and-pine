import type { Mode } from '../contract';
import { chairName } from '../seats';
import { heartsChoice } from './hearts-ai';
import { inOrder, list, record, replays, same, table, untouched, whole } from './check';
import { TWO_CLUBS, dealerOf, dealt, legalNow, playCard, points, seats, sorted } from './common';
import type { Hearts, HeartsAction, Rules } from './types';

const cycle = ['left', 'right', 'across', 'hold'] as const;
export const passingFor = (hand: number) => cycle[(hand - 1) % 4];
/** Seats to the left a chair's cards travel. */
export const passStep = (passing: Hearts['passing']) => ({ left: 1, right: 3, across: 2, hold: 0 })[passing];
const holder = (hands: number[][]) => hands.findIndex(h => h.includes(TWO_CLUBS));
const nobody = (): (number[] | null)[] => [null, null, null, null];

export function newHearts(seed: number): Hearts {
  return deal(seed >>> 0, 1, [0, 0, 0, 0]);
}

function deal(seed: number, hand: number, scores: number[]): Hearts {
  const hands = dealt(seed, hand);
  const passing = passingFor(hand);
  const hold = passing === 'hold';
  return {
    version: 1, seed, hand, dealer: dealerOf(hand), turn: hold ? holder(hands) : 0, hands, trick: [], winner: null,
    tricks: [0, 0, 0, 0], taken: [[], [], [], []], phase: hold ? 'play' : 'pass', passing, passed: nobody(),
    received: [[], [], [], []], broken: false, scores, last: null,
  };
}

function handScore(taken: number[][]) {
  const own = taken.map(t => t.reduce((sum, c) => sum + points(c), 0));
  const moon = own.indexOf(26);
  return moon < 0 ? { points: own, moon: null } : { points: own.map((_, c) => c === moon ? 0 : 26), moon };
}

/** The winning chair, or null while the match goes on. A shared low score plays on. */
export function heartsWinner(scores: number[]): number | null {
  if (Math.max(...scores) < 100) return null;
  const low = Math.min(...scores);
  return scores.filter(n => n === low).length > 1 ? null : scores.indexOf(low);
}

function score(s: Hearts): Hearts {
  const last = handScore(s.taken);
  const scores = s.scores.map((n, c) => n + last.points[c]);
  return { ...s, turn: 0, scores, last, phase: heartsWinner(scores) === null ? 'summary' : 'over' };
}

function move(s: Hearts, action: HeartsAction): Hearts {
  if (!action) return s;
  if (action.type === 'pass') {
    const chosen = action.cards;
    if (s.phase !== 'pass' || !Array.isArray(chosen) || chosen.length !== 3 || new Set(chosen).size !== 3
      || !chosen.every(c => s.hands[s.turn].includes(c))) return s;
    const passed = s.passed.map((p, c) => c === s.turn ? sorted(chosen) : p);
    if (passed.includes(null)) return { ...s, passed, turn: s.turn + 1 };
    const from = (c: number) => (c + 4 - passStep(s.passing)) % 4;
    const received = seats.map(c => passed[from(c)]!);
    const hands = seats.map(c => sorted([...s.hands[c].filter(x => !passed[c]!.includes(x)), ...received[c]]));
    return { ...s, hands, received, passed: nobody(), phase: 'play', turn: holder(hands) };
  }
  if (action.type === 'play') {
    if (!legalNow('hearts', s).includes(action.card)) return s;
    const next: Hearts = { ...s, ...playCard('hearts', s, action.card) };
    return next.hands.every(h => !h.length) ? score(next) : next;
  }
  if (action.type === 'deal' && s.phase === 'summary') return deal(s.seed, s.hand + 1, s.scores);
  return s;
}

const KEYS = 'version seed hand dealer turn hands trick winner tricks taken phase passing passed received broken scores last';

function valid(value: unknown): value is Hearts {
  if (!record(value, KEYS) || !table(value)) return false;
  const s = value as unknown as Hearts;
  if (!['pass', 'play', 'summary', 'over'].includes(s.phase) || typeof s.broken !== 'boolean') return false;
  if (s.passing !== passingFor(s.hand)) return false;
  if (!list(s.passed, 4) || !s.passed.every(p => p === null || inOrder(p, 3, 3))) return false;
  if (!list(s.received, 4) || !s.received.every(r => inOrder(r, 0, 3))) return false;
  const done = s.phase === 'summary' || s.phase === 'over';
  const played = done ? s.hand : s.hand - 1;
  // Each finished hand adds 26 points, or 78 when somebody shoots the moon.
  if (!list(s.scores, 4) || !s.scores.every(n => whole(n, 0, 26 * played))) return false;
  const sum = s.scores.reduce((a, b) => a + b, 0);
  if (sum % 26 || sum < 26 * played || sum > 78 * played) return false;
  if ((heartsWinner(s.scores) !== null) !== (s.phase === 'over')) return false;
  const start = dealt(s.seed, s.hand);

  if (s.phase === 'pass') {
    return s.passing !== 'hold' && s.passed.every((p, c) => (p !== null) === (c < s.turn) && (!p || p.every(x => start[c].includes(x))))
      && s.received.every(r => !r.length) && untouched(s) && !s.broken && s.last === null
      && seats.every(c => same(s.hands[c], start[c]));
  }
  if (s.passed.some(p => p !== null)) return false;
  const step = passStep(s.passing);
  if (!s.received.every((r, c) => r.length === (step ? 3 : 0) && r.every(x => start[(c + 4 - step) % 4].includes(x)))) return false;
  const after = seats.map(c => sorted([...start[c].filter(x => !s.received[(c + step) % 4].includes(x)), ...s.received[c]]));
  if (!done) return s.last === null && s.hands.some(h => h.length) && replays('hearts', s, after, holder(after));
  if (s.hands.some(h => h.length) || s.turn !== 0 || !replays('hearts', { ...s, turn: s.winner ?? 0 }, after, holder(after))) return false;
  const want = handScore(s.taken);
  return record(s.last, 'points moon') && list(s.last.points, 4) && same(s.last.points as number[], want.points)
    && s.last.moon === want.moon && s.scores.every((n, c) => s.hand > 1 ? n >= want.points[c] : n === want.points[c]);
}

function result(s: Hearts, mode: Mode): string | null {
  if (s.phase !== 'over') return null;
  const w = heartsWinner(s.scores)!;
  const low = `low score of ${s.scores[w]}`;
  if (mode === 'solo') return w ? `Computer wins: ${chairName(w, mode)} with a ${low}` : `You win! A ${low}`;
  return `${chairName(w, mode)} wins! A ${low}`;
}

export const hearts: Rules<Hearts, HeartsAction> = {
  initial: () => newHearts(Math.floor(Math.random() * 0x100000000)),
  valid: (state): state is Hearts => {
    try { return valid(state); } catch { return false; }
  },
  turn: s => s.turn,
  result,
  move,
  cpu: heartsChoice,
  legal: s => legalNow('hearts', s),
};
