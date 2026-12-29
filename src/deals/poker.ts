import type { Mode } from '../contract';
import { chairName } from '../seats';
import { rank, suit } from '../cards/rules';
import { cards, index, list, record, shuffled } from '../deck/common';
import { best, high } from './rank';

export const streets = {
  draw: ['Opening', 'Final round'],
  holdem: ['Pre-flop', 'Flop', 'Turn', 'River'],
  stud: ['Third street', 'Fourth street', 'Fifth street', 'Sixth street', 'Seventh street']
};
export type Kind = keyof typeof streets;
export type Action = 'bet' | 'big' | 'raise' | 'call' | 'check' | 'fold' | 'next' | number[];
// Old deals have only deal + plays. New matches checkpoint the opening balance
// (before the ante); current pot, stacks and payout always come from replay.
// Version 2 is heads-up (`stack` is seat 0's balance); version 3 seats three or
// four, with every balance and the opening seat.
export interface Poker {
  deal: number[]; plays: Action[];
  version?: 2 | 3; hand?: number; stack?: number; stacks?: number[]; first?: number; mode?: Mode;
}
export interface Pot { amount: number; winners: number[]; contested: boolean }
export interface Round {
  hands: number[][]; board: number[]; points: number;
  street: number; turn: number; first: number; due: number; raised: boolean; exchange: boolean;
  swapped: number; folded: boolean[]; out: boolean[]; showdown: boolean; over: boolean;
  stacks: number[]; mode?: Mode;
  put: number[]; paid: number[]; // chips in: this round, and this hand
  queue: number[]; bettor: number; // seats still to act, in order; last to bet or raise
  acts: string[]; fresh: boolean; // what each seat last did; cleared by the next round's first action
  pots: Pot[];
}
const start = 20; // chips per chair
export const initial = (mode: Mode, chairs = 2): Poker => chairs === 3 || chairs === 4
  ? { version: 3, hand: 1, first: 0, stacks: Array(chairs).fill(start), mode, deal: shuffled(), plays: [] }
  : { version: 2, hand: 1, stack: start, mode, deal: shuffled(), plays: [] };
export const chairs = (s: Poker) => s.version === 3 ? s.stacks!.length : 2;
export const finished = (r: Round) => r.over;
export const holding = (r: Round, seat: number) => best([...r.hands[seat], ...r.board]);
export const hidden = (kind: Kind, i: number) => kind !== 'stud' || i < 2 || i === 6;
export const player = (r: Round, seat: number) => chairName(seat, r.mode ?? 'solo');

const live = (r: Round, seat: number) => !r.folded[seat] && !r.out[seat];
const able = (r: Round, seat: number) => live(r, seat) && r.stacks[seat] > 0;
/** Seats clockwise, beginning at `from`. */
const around = (r: Round, from: number) => r.stacks.map((_, i) => (from + i) % r.stacks.length);
const owed = (r: Round, seat: number) => Math.min(Math.max(...r.put) - r.put[seat], r.stacks[seat]);

// Side pots come from what each seat put in: every level of contribution is
// contested only by the players still in who matched it. Odd chips go one at a
// time, clockwise from the opening player.
function settle(r: Round) {
  r.over = true;
  r.queue = [];
  const order = around(r, r.first);
  const standing = order.filter(i => live(r, i));
  r.showdown = standing.length > 1;
  const pots: (Pot & { eligible: number[] })[] = [];
  if (!r.showdown) pots.push({ amount: r.points, eligible: standing, winners: [], contested: true });
  else {
    let below = 0, carried = 0;
    for (const level of [...new Set(r.paid)].filter(Boolean).sort((a, b) => a - b)) {
      let amount = carried;
      for (const paid of r.paid) amount += Math.max(0, Math.min(paid, level) - below);
      const eligible = standing.filter(i => r.paid[i] >= level);
      const contested = r.paid.filter(paid => paid >= level).length > 1;
      below = level;
      const last = pots.at(-1);
      carried = eligible.length || last ? 0 : amount;
      if (!eligible.length) { if (last) last.amount += amount; }
      else if (last && last.eligible.join() === eligible.join() && last.contested === contested) last.amount += amount;
      else pots.push({ amount, eligible, winners: [], contested });
    }
  }
  for (const pot of pots) {
    const top = r.showdown ? Math.max(...pot.eligible.map(i => holding(r, i).key)) : 0;
    pot.winners = pot.eligible.filter(i => !r.showdown || holding(r, i).key === top);
    const share = Math.floor(pot.amount / pot.winners.length);
    pot.winners.forEach((i, n) => r.stacks[i] += share + (n < pot.amount % pot.winners.length ? 1 : 0));
  }
  r.pots = pots.map(({ amount, winners, contested }) => ({ amount, winners, contested }));
  // Pin the recap to the opener: Next hand must always cross the host veil.
  // In solo it must wait for a human, never the CPU timer.
  r.turn = r.mode === 'together' ? r.first : 0;
}

// Advance past closed betting rounds. An all-in still gets the draw, never
// another bet. Once fewer than two players can bet, the rest runs out at once.
function closeStreet(kind: Kind, deal: number[], r: Round) {
  r.due = 0;
  r.raised = false;
  r.put.fill(0);
  r.fresh = true;
  const n = r.stacks.length;
  for (;;) {
    if (r.street + 1 === streets[kind].length) return settle(r);
    if (kind === 'draw' && !r.exchange) {
      r.exchange = true;
      r.queue = around(r, r.first).filter(i => live(r, i));
      break;
    }
    r.exchange = false;
    r.street++;
    if (kind === 'holdem') r.board = deal.slice(2 * n, 2 * n + 2 + r.street);
    if (kind === 'stud') for (let i = 0; i < n; i++) if (live(r, i)) r.hands[i].push(deal[n * (r.street + 2) + i]);
    r.queue = around(r, r.first).filter(i => able(r, i));
    if (r.queue.length > 1) break;
  }
  r.turn = r.queue[0];
}
function begin(kind: Kind, s: Poker): Round {
  const size = kind === 'draw' ? 5 : kind === 'stud' ? 3 : 2;
  const balances = s.version === 3 ? s.stacks! : [s.stack ?? start, 2 * start - (s.stack ?? start)];
  const n = balances.length;
  const first = s.version === 3 ? s.first! : s.hand && s.hand % 2 === 0 ? 1 : 0;
  const ante = balances.map(b => Math.min(1, b));
  const r: Round = { hands: balances.map((b, i) => b ? s.deal.slice(i * size, (i + 1) * size) : []), board: [],
    points: ante.reduce((a, b) => a + b, 0), street: 0, turn: first, first, due: 0, raised: false, exchange: false,
    swapped: 0, folded: Array(n).fill(false), out: balances.map(b => !b), showdown: false, over: false,
    stacks: balances.map((b, i) => b - ante[i]), mode: s.mode, put: Array(n).fill(0), paid: ante,
    queue: [], bettor: first, acts: Array(n).fill(''), fresh: false, pots: [] };
  r.queue = around(r, first).filter(i => able(r, i));
  if (r.queue.length < 2) closeStreet(kind, s.deal, r);
  else r.turn = r.queue[0];
  return r;
}

/** The most the player to act can put in beyond a call: nobody can bet more than another can match. */
export function prices(r: Round) {
  const seat = r.turn, level = Math.max(...r.put);
  const match = r.stacks.map((stack, i) => i !== seat && live(r, i) ? stack + r.put[i] - level : 0);
  const cap = Math.max(0, Math.min(r.stacks[seat] - r.due, Math.max(...match)));
  // A raise costs the call plus one more bet (or the effective stack if shorter).
  // Buttons, replay and the computers all use the same cap.
  return { bet: r.mode ? Math.min(2, cap) : 1, big: r.mode && cap > 2 ? Math.min(5, cap) : 0,
    raise: r.mode && !r.raised ? Math.min(level, cap) : 0 };
}
function advance(kind: Kind, deal: number[], r: Round, a: unknown): a is Action {
  if (finished(r)) return false;
  const seat = r.turn, n = r.stacks.length;
  const note = (text: string) => {
    if (r.fresh) { r.acts.fill(''); r.fresh = false; }
    r.acts[seat] = text;
  };
  const next = () => {
    if (!r.queue.length) return closeStreet(kind, deal, r);
    r.turn = r.queue[0];
    r.due = r.exchange ? 0 : owed(r, r.turn);
  };
  if (r.exchange) {
    if (!list(a, 0, 3) || !a.every(i => index(i, 5)) || new Set(a).size !== a.length) return false;
    for (const i of a) r.hands[seat][i as number] = deal[5 * n + r.swapped++];
    note(a.length ? `Drew ${a.length}` : 'Stood pat');
    r.queue.shift();
    next();
    return true;
  }
  if (a === 'fold' && r.due) {
    r.folded[seat] = true;
    note('Folded');
    r.queue.shift();
    if (r.stacks.filter((_, i) => live(r, i)).length === 1) settle(r);
    else next();
    return true;
  }
  const cost = prices(r);
  let extra = 0;
  if (r.due) {
    if (a === 'raise' && cost.raise) { extra = cost.raise; r.raised = true; }
    else if (a !== 'call') return false;
  } else if (a === 'bet') extra = cost.bet;
  else if (a === 'big' && cost.big) extra = cost.big;
  else if (a !== 'check') return false;
  const pay = r.due + extra;
  const word = a === 'raise' ? `Raised +${extra}` : extra ? `Bet ${extra}` : r.due ? `Called ${pay}` : 'Checked';
  r.points += pay;
  r.stacks[seat] -= pay;
  r.put[seat] += pay;
  r.paid[seat] += pay;
  note(pay && !r.stacks[seat] ? `${word} · all in` : word);
  r.queue.shift();
  if (extra) {
    r.bettor = seat;
    r.queue = around(r, seat + 1).filter(i => i !== seat && able(r, i));
  }
  next();
  return true;
}
export function round(kind: Kind, s: Poker) {
  const r = begin(kind, s);
  for (const a of s.plays) advance(kind, s.deal, r, a);
  return r;
}
const matchOver = (r: Round) => r.stacks.filter(Boolean).length < 2 || (r.mode === 'solo' && !r.stacks[0]);
export function validPoker(kind: Kind, s: unknown, mode: Mode = 'solo'): s is Poker {
  let seats = 2;
  if (record(s, 'version hand stack mode deal plays')) {
    if (s.version !== 2 || s.mode !== mode || !index(s.hand, Number.MAX_SAFE_INTEGER + 1) || !s.hand ||
      !index(s.stack, 2 * start) || !s.stack || (s.hand === 1 && s.stack !== start)) return false;
  } else if (record(s, 'version hand first stacks mode deal plays')) {
    if (s.version !== 3 || s.mode !== mode || !index(s.hand, Number.MAX_SAFE_INTEGER + 1) || !s.hand ||
      !list(s.stacks, 3, 4)) return false;
    seats = s.stacks.length;
    const stacks = s.stacks, total = start * seats;
    if (!stacks.every(b => index(b, total)) || (stacks as number[]).reduce((a, b) => a + b, 0) !== total ||
      !index(s.first, seats) || !stacks[s.first] || (mode === 'solo' && !stacks[0]) ||
      (s.hand === 1 && (s.first !== 0 || stacks.some(b => b !== start)))) return false;
  } else if (mode !== 'solo' || !record(s, 'deal plays')) return false;
  const most = seats === 2 ? 4 * streets[kind].length + (kind === 'draw' ? 2 : 0)
    : 3 * seats * streets[kind].length + (kind === 'draw' ? seats : 0);
  if (!cards(s.deal, 52) || !list(s.plays, 0, most)) return false;
  const r = begin(kind, s as unknown as Poker), deal = s.deal;
  return s.plays.every(a => advance(kind, deal, r, a));
}
export function play(kind: Kind, s: Poker, a: Action): Poker {
  const r = round(kind, s);
  if (a === 'next' && s.hand && finished(r) && !matchOver(r)) {
    const fresh = { ...s, hand: s.hand === Number.MAX_SAFE_INTEGER ? 2 : s.hand + 1, deal: shuffled(), plays: [] };
    if (s.version !== 3) return { ...fresh, stack: r.stacks[0] };
    const first = around(r, r.first + 1).find(i => r.stacks[i])!;
    return { ...fresh, first, stacks: r.stacks.slice() };
  }
  if (!advance(kind, s.deal, r, a)) return s;
  return { ...s, plays: [...s.plays, Array.isArray(a) ? a.slice() : a] };
}
const wins = (who: string) => who === 'You' ? 'win' : 'wins';
export function outcome(r: Round) {
  if (!finished(r)) return null;
  const pots = r.pots.filter(p => p.contested);
  const [main] = pots;
  const names = (p: Pot) => p.winners.map(i => player(r, i)).join(' and ');
  if (r.stacks.length === 2 && main.winners.length > 1) return `Tie · ${r.points / 2} ${r.mode ? 'each' : 'points each'}`;
  if (pots.length > 1) return pots.map((p, i) => `${i ? 'Side' : 'Main'} pot ${p.amount}: ${names(p)}`).join(' · ');
  if (main.winners.length > 1) return `${names(main)} split ${main.amount}`;
  const win = main.winners[0], who = player(r, win);
  let reason = '';
  if (!r.showdown) {
    const loser = r.folded.indexOf(true);
    reason = r.stacks.length > 2 ? 'Everyone else folds · '
      : `${player(r, loser)} ${loser || r.mode === 'together' ? 'folds' : 'fold'} · `;
  }
  if (!r.mode) return `${reason}${who} ${wins(who)} · ${r.points} points`;
  const gain = main.amount - r.paid[win];
  return `${reason}${who} ${wins(who)} · +${gain} ${gain === 1 ? 'chip' : 'chips'}`;
}
export function result(r: Round) {
  if (!r.mode) return outcome(r);
  if (!finished(r) || !matchOver(r)) return null;
  const holders = r.stacks.filter(Boolean).length;
  if (holders > 1) return `You’re out of chips · ${r.stacks.map((n, i) => i ? `${player(r, i)} ${n}` : '').filter(Boolean).join(', ')}`;
  const seat = r.stacks.findIndex(Boolean);
  const who = player(r, seat);
  const score = r.stacks.length === 2 ? `${r.stacks[0]}–${r.stacks[1]}` : `${r.stacks[seat]} chips`;
  return `${who} ${wins(who)} the match · ${score}`;
}

// Keep made hands, pairs and four-card draws. This policy sees only Pine’s
// cards; it commits to the discards before any replacements are dealt to it.
export function discard(hand: number[]) {
  const { tier } = best(hand);
  if (tier >= 4) return [];
  const toss = (keep: (c: number) => boolean) => hand.flatMap((c, i) => keep(c) ? [] : [i]);
  if (tier) return toss(c => hand.some(other => other !== c && rank(other) === rank(c)));
  for (const card of hand) {
    const off = toss(c => suit(c) === suit(card));
    if (off.length === 1) return off;
  }
  for (let low = 1; low <= 10; low++) {
    const off = toss(c => {
      const value = low === 1 ? rank(c) : high(c);
      return value >= low && value <= low + 4;
    });
    if (off.length === 1) return off;
  }
  return hand.map((_, i) => i).sort((a, b) => high(hand[a]) - high(hand[b])).slice(0, 3);
}

// Estimate showdown chances against unseen cards, never the actual deal.
// Stud's public upcards are the only opponent cards passed into the estimate.
export function equity(kind: Kind, own: number[], board: number[], rivals: number[][]) {
  const known = new Set([...own, ...board, ...rivals.flat()]);
  const pool = Array.from({ length: 52 }, (_, i) => i).filter(c => !known.has(c));
  const shared = kind === 'holdem', size = shared ? 2 : kind === 'stud' ? 7 : 5;
  let wins = 0;
  const samples = 64;
  for (let i = 0; i < samples; i++) {
    const unseen = shuffled(pool.slice());
    const fill = (visible: number[], size: number) => [...visible, ...unseen.splice(0, size - visible.length)];
    const community = shared ? fill(board, 5) : [];
    const score = (visible: number[]) => best([...fill(visible, size), ...community]).key;
    const mine = score(own);
    const theirs = rivals.map(score), top = Math.max(...theirs);
    wins += mine > top ? 1 : mine === top ? 1 / (1 + theirs.filter(k => k === top).length) : 0;
  }
  return wins / samples;
}
export function decide(kind: Kind, r: Round): Action {
  if (finished(r)) return 'next';
  const seat = r.turn;
  if (r.exchange) return discard(r.hands[seat]);
  const rivals = r.hands.flatMap((hand, i) =>
    i !== seat && live(r, i) ? [hand.filter((_, k) => !hidden(kind, k))] : []);
  const chance = equity(kind, r.hands[seat], r.board, rivals);
  // Scale so an average hand reads as one half however many are still in.
  const strength = chance * (rivals.length + 1) / 2;
  const cost = prices(r);
  if (r.due) {
    if (chance + Math.random() * .10 < r.due / (r.points + r.due)) return 'fold';
    return cost.raise && (strength > .72 || Math.random() < .05) ? 'raise' : 'call';
  }
  // With no legal bet (nobody left who can match it), only a check remains.
  if (!cost.bet || (strength <= .57 && Math.random() >= .14)) return 'check';
  return cost.big && (strength > .74 || Math.random() < .18) ? 'big' : 'bet';
}
