import { expect, test } from 'bun:test';
import { deals } from '../src/deals';
import { type Action, type Kind, type Poker, decide, finished, round, validPoker } from '../src/deals/poker';
import { advise, blackjack, seated } from '../src/deck/blackjack';
import { create, decode, empty, step } from '../src/library';

const [, draw, holdem, stud] = deals;
const games = [draw, holdem, stud];
const deck = (...top: number[]) => [...top, ...Array.from({ length: 52 }, (_, i) => i).filter(i => !top.includes(i))];
const table = (stacks: number[], extra: Partial<Poker> = {}): Poker =>
  ({ version: 3, hand: 2, first: 0, stacks, mode: 'solo', deal: deck(), plays: [], ...extra });
const chips = (kind: Kind, s: Poker) => {
  const r = round(kind, s);
  return r.stacks.reduce((a, b) => a + b, finished(r) ? 0 : r.points);
};
function seeded<T>(seed: number, run: () => T) {
  const original = Math.random;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try { return run(); } finally { Math.random = original; }
}
function acts(kind: Kind, s: Poker, ...plays: Action[]) {
  const game = deals.find(g => g.id === kind)!;
  for (const a of plays) {
    const next = game.move(s, a);
    expect(next).not.toBe(s);
    expect(game.valid(next, s.mode ?? 'solo')).toBe(true);
    s = next;
  }
  return s;
}

test('three and four players ante, act clockwise and pass the opening seat on', () => {
  for (const g of games) {
    expect(g.seats).toEqual({ solo: [2, 3, 4], together: [2, 3, 4] });
    expect(g.initial('solo')).toMatchObject({ version: 2, stack: 20 });
    expect(g.chairs!(g.initial('solo'))).toBe(2);
    for (const n of [3, 4]) {
      const s = g.initial('together', n) as Poker;
      expect(s).toMatchObject({ version: 3, hand: 1, first: 0, stacks: Array(n).fill(20) });
      expect(g.chairs!(s)).toBe(n);
      expect(g.valid(s, 'together')).toBe(true);
      expect(g.valid(s, 'solo')).toBe(false);
      const r = round(g.id as Kind, s);
      expect([r.points, r.turn, ...r.stacks]).toEqual([n, 0, ...Array(n).fill(19)]);
    }
  }
  let s = holdem.initial('together', 4) as Poker;
  for (const seat of [0, 1, 2, 3]) {
    expect(holdem.turn(s)).toBe(seat);
    s = acts('holdem', s, 'check');
  }
  expect(round('holdem', s).board).toHaveLength(3);
  expect(holdem.turn(s)).toBe(0);
  // A fold wins nothing until only one player is left; the next hand moves the opener.
  s = acts('holdem', s, 'bet', 'fold', 'call', 'fold');
  expect(round('holdem', s).folded).toEqual([false, true, false, true]);
  s = acts('holdem', s, 'check');
  expect(holdem.turn(s)).toBe(2); // folded seat 1 is skipped
  s = acts('holdem', s, 'bet', 'fold');
  const over = round('holdem', s);
  expect(finished(over) && !over.showdown).toBe(true);
  expect(over.stacks).toEqual([17, 19, 25, 19]);
  expect(chips('holdem', s)).toBe(80);
  const next = holdem.move(s, 'next') as Poker;
  expect(next).toMatchObject({ hand: 2, first: 1, stacks: [17, 19, 25, 19], plays: [] });
  expect(holdem.turn(next)).toBe(1);
  expect(holdem.valid(next, 'together')).toBe(true);
});

test('one raise per round, and every other player must answer it', () => {
  let s = acts('holdem', table([20, 20, 20, 20]), 'check', 'bet', 'raise');
  let r = round('holdem', s);
  expect([r.turn, r.due, r.bettor]).toEqual([3, 4, 2]);
  expect(holdem.move(s, 'raise')).toBe(s);
  expect(holdem.move(s, 'check')).toBe(s);
  s = acts('holdem', s, 'call', 'call');
  r = round('holdem', s);
  expect([r.turn, r.due]).toEqual([1, 2]); // the first bettor still owes the raise
  s = acts('holdem', s, 'call');
  r = round('holdem', s);
  expect([r.street, r.turn, r.due, r.points]).toEqual([1, 0, 0, 20]);
});

test('a short all-in wins only what it matched; the rest makes a side pot', () => {
  // Seat 0: aces. Seat 1: kings. Seats 2 and 3: nothing. Board pairs no one.
  const deal = deck(0, 13, 12, 25, 1, 15, 2, 16, 34, 46, 37, 11, 49);
  let s = table([3, 33, 24, 20], { first: 1, deal });
  expect(holdem.valid(s, 'solo')).toBe(true);
  s = acts('holdem', s, 'big', 'call', 'call', 'call');
  let r = round('holdem', s);
  expect([r.stacks[0], r.points, r.paid]).toEqual([0, 21, [3, 6, 6, 6]]);
  for (let i = 0; i < 20 && !finished(round('holdem', s)); i++) s = acts('holdem', s, 'check');
  r = round('holdem', s);
  expect(r.pots).toEqual([{ amount: 12, winners: [0], contested: true }, { amount: 9, winners: [1], contested: true }]);
  expect(r.stacks).toEqual([12, 36, 18, 14]);
  expect(holdem.result(s, 'solo')).toBeNull();
});

test('a bet nobody could fully call returns the excess', () => {
  // Seat 1 has 20 behind, folds; seat 2 can only put in 2 of seat 0’s 5.
  const deal = deck(1, 16, 2, 17, 0, 13, 34, 46, 5, 32, 37);
  const s = acts('holdem', table([33, 24, 3], { deal }), 'big', 'fold', 'call');
  const r = round('holdem', s);
  expect(finished(r)).toBe(true);
  expect(r.pots).toEqual([{ amount: 7, winners: [2], contested: true }, { amount: 3, winners: [0], contested: false }]);
  expect(r.stacks).toEqual([30, 23, 7]);
});

test('tied players split, odd chips going first to the opening seat onward', () => {
  // The board is a royal flush: everyone still in plays it.
  const deal = deck(1, 2, 14, 15, 27, 28, 9, 10, 11, 12, 0);
  for (const [first, stacks] of [[0, [21, 20, 19]], [1, [19, 21, 20]]] as const) {
    let s = table([20, 20, 20], { deal, first });
    s = acts('holdem', s, 'bet');
    s = acts('holdem', s, 'call', 'fold');
    for (let i = 0; i < 12 && !finished(round('holdem', s)); i++) s = acts('holdem', s, 'check');
    const r = round('holdem', s);
    expect(r.points).toBe(7);
    expect(r.stacks).toEqual([...stacks]);
  }
});

test('busted players sit out; the match ends with one stack, or when the person is out', () => {
  let s = table([40, 0, 20], { mode: 'together' });
  let r = round('stud', s);
  expect(r.out).toEqual([false, true, false]);
  expect(r.hands[1]).toEqual([]);
  s = acts('stud', s, 'check');
  expect(stud.turn(s)).toBe(2);
  s = acts('stud', s, 'bet', 'fold');
  expect((stud.move(s, 'next') as Poker).first).toBe(2); // skips the empty chair
  // Seat 2 (aces over queens) beats an all-in of one chip: the person is out, rivals remain.
  const deal = deck(1, 15, 2, 16, 0, 13, 34, 46, 37, 11, 49);
  let end = table([1, 38, 21], { deal, first: 1 });
  for (let i = 0; i < 12 && !finished(round('holdem', end)); i++) end = acts('holdem', end, 'check');
  expect(holdem.result(end, 'solo')).toContain('You’re out of chips');
  expect(holdem.move(end, 'next')).toBe(end);
  // The same table shared by people plays on.
  const shared = { ...end, mode: 'together' as const };
  expect(holdem.result(shared, 'together')).toBeNull();
  expect(holdem.move(shared, 'next')).not.toBe(shared);
  const won = table([1, 1, 58], { deal, mode: 'together' });
  expect(finished(round('holdem', won))).toBe(true);
  expect(holdem.result(won, 'together')).toBe('Player 3 wins the match · 60 chips');
});

test('full computer matches keep every chip, stay valid and compact, and end', () => {
  seeded(11, () => {
    for (const g of games) for (const n of [3, 4]) {
      let s = g.initial('solo', n) as Poker, hands = 0, most = 0;
      for (let step = 0; step < 6000 && !g.result(s, 'solo'); step++) {
        const kind = g.id as Kind, r = round(kind, s);
        const a = decide(kind, r);
        const next = g.move(s, a) as Poker;
        expect(next).not.toBe(s);
        expect(validPoker(kind, next, 'solo')).toBe(true);
        expect(chips(kind, next)).toBe(20 * n);
        const shown = round(kind, next).hands.flat().concat(round(kind, next).board);
        expect(new Set(shown).size).toBe(shown.length);
        if (a === 'next') hands++;
        most = Math.max(most, JSON.stringify(next).length);
        s = next;
      }
      expect(g.result(s, 'solo')).not.toBeNull();
      expect(hands).toBeGreaterThan(1);
      expect(most).toBeLessThan(1500);
    }
  });
});

test('forged multi-seat poker saves are refused', () => {
  const s = holdem.initial('solo', 4) as Poker;
  for (const bad of [{ version: 2 }, { stacks: [20, 20] }, { stacks: [20, 20, 20, 20, 0] }, { stacks: [20, 20, 20, 21] },
    { stacks: [20, 20, 20, '20'] }, { stacks: { length: 4 } }, { first: 4 }, { first: 1 }, { first: -1 }, { hand: 0 },
    { stack: 20 }, { paid: 1 }, { mode: 'together' }, { plays: ['next'] }, { plays: ['fold'] }, { plays: ['raise'] },
    { plays: Array(200).fill('check') }, { deal: s.deal.slice(1) },
    { hand: 2, stacks: [0, 40, 20, 20] }, { hand: 2, first: 1, stacks: [40, 0, 20, 20] }]) {
    expect(holdem.valid({ ...s, ...bad }, 'solo')).toBe(false);
  }
  const book = empty();
  book.slots['solo:holdem'] = create(holdem, 'solo', undefined, 4);
  book.slots['solo:holdem'] = step(holdem, book.slots['solo:holdem'], 'solo', 'bet');
  expect(decode(JSON.stringify(book), deals).slots['solo:holdem']).toEqual(book.slots['solo:holdem']);
});

test('computers decide the same whatever the hidden cards are', () => {
  for (const g of games) for (const n of [3, 4]) {
    const kind = g.id as Kind;
    const base = acts(kind, table(Array(n).fill(20), { deal: seeded(3, () => (g.initial('solo') as Poker).deal) }), 'bet');
    const r = round(kind, base);
    // Keep the actor’s cards and everything face up; reverse all the rest of the deck.
    const open = new Set([...r.hands[r.turn], ...r.board,
      ...(kind === 'stud' ? r.hands.map(h => h[2]) : [])]);
    const secret = base.deal.filter(c => !open.has(c)).reverse();
    const other = { ...base, deal: base.deal.map(c => open.has(c) ? c : secret.shift()!) };
    expect(other.deal).not.toEqual(base.deal);
    for (let seed = 1; seed < 20; seed++) {
      expect(seeded(seed, () => decide(kind, round(kind, other)))).toEqual(seeded(seed, () => decide(kind, round(kind, base))));
    }
  }
});

type Table = { version: 3; chips: number[]; hand: { deal: number[]; bets: number[]; plays: ('hit' | 'stand' | 'double')[] } | null };
const act = (s: Table, a: any) => {
  const next = blackjack.move(s as any, a) as unknown as Table;
  expect(next).not.toBe(s);
  expect(blackjack.valid(next, 'solo')).toBe(true);
  return next;
};

test('Blackjack seats up to three rivals against one dealer, one decision at a time', () => {
  expect(blackjack.seats).toEqual({ solo: [1, 2, 3, 4] });
  expect(blackjack.initial('solo')).toEqual({ version: 2, chips: 20, hand: null });
  expect(blackjack.initial('solo', 1)).toEqual({ version: 2, chips: 20, hand: null });
  const start = blackjack.initial('solo', 4) as unknown as Table;
  expect(start).toEqual({ version: 3, chips: [20, 20, 20, 20], hand: null });
  expect(blackjack.chairs!(start as any)).toBe(4);
  // You 10+9, Pine 5+6, Juniper 10+6, Alder 10+10, dealer 10+7; then a 10 and a 5.
  const top = [9, 4, 22, 35, 48, 8, 5, 18, 51, 6, 12, 19];
  let s: Table = { ...start, hand: { deal: deck(...top), bets: [5, 2, 1, 5], plays: [] } };
  expect(blackjack.valid(s, 'solo')).toBe(true);
  expect(blackjack.turn(s as any)).toBe(0);
  s = act(s, 'stand');
  expect(blackjack.turn(s as any)).toBe(1);
  expect(blackjack.cpu!(s as any)).toBe('double');
  s = act(s, 'double');
  expect(blackjack.turn(s as any)).toBe(2);
  expect(blackjack.cpu!(s as any)).toBe('hit');
  s = act(s, 'hit');
  expect(blackjack.turn(s as any)).toBe(3);
  expect(seated(s.chips, s.hand!)!.dealer).toHaveLength(1);
  s = act(s, 'stand');
  const now = seated(s.chips, s.hand!)!;
  expect(now.done).toBe(true);
  expect(blackjack.turn(s as any)).toBe(0);
  expect(now.chips).toEqual([25, 24, 19, 25]); // 19, 21, bust and 20 against 17
  expect(blackjack.move(s as any, 'hit')).toBe(s as any);
  expect(act(s, 'next')).toEqual({ version: 3, chips: [25, 24, 19, 25], hand: null });
});

test('Blackjack rivals play whole matches and sit out at 0 or 40', () => {
  seeded(5, () => {
    for (const n of [2, 3, 4]) {
      let s = blackjack.initial('solo', n) as unknown as Table;
      for (let step = 0; step < 4000 && !blackjack.result(s as any, 'solo'); step++) {
        const a = !s.hand ? 'max' : blackjack.turn(s as any) ? blackjack.cpu!(s as any)
          : seated(s.chips, s.hand)!.done ? 'next' : 'stand';
        s = act(s, step % 7 ? a : !s.hand ? 2 : a);
        for (const c of s.chips) expect(c >= 0 && c <= 40).toBe(true);
      }
      expect(blackjack.result(s as any, 'solo')).not.toBeNull();
      expect(create(blackjack, 'solo', { state: s, past: [], at: 1 }, n).state).toEqual(blackjack.initial('solo', n));
    }
  });
  const out: Table = { version: 3, chips: [20, 0, 40, 20], hand: null };
  const dealt = act(out, 1);
  expect(dealt.hand!.bets).toEqual([1, 0, 0, 5]);
  expect(blackjack.turn(act(dealt, 'stand') as any)).toBe(3);
});

test('forged Blackjack table saves are refused', () => {
  const live = act(blackjack.initial('solo', 3) as unknown as Table, 2);
  const h = live.hand!;
  for (const bad of [{ version: 4 }, { chips: [20] }, { chips: [20, 20, 20, 20, 20] }, { chips: [0, 20, 20] },
    { chips: [40, 20, 20] }, { chips: [20, 41, 20] }, { paid: true }, { hand: { ...h, bets: [2, 3, 1] } },
    { hand: { ...h, bets: [3, 2, 1] } }, { hand: { ...h, bets: [2, 2] } }, { hand: { ...h, plays: ['next'] } },
    { hand: { ...h, plays: Array(60).fill('stand') } }, { hand: { ...h, plays: ['stand', 'stand', 'stand', 'stand'] } },
    { hand: { ...h, deal: h.deal.slice(1) } }, { hand: { ...h, extra: 1 } }]) {
    expect(blackjack.valid({ ...live, ...bad }, 'solo')).toBe(false);
  }
  expect(blackjack.valid(live, 'together')).toBe(false);
});

test('a rival’s Blackjack choice ignores the hole card, other hands and the deck', () => {
  seeded(9, () => {
    for (let i = 0; i < 40; i++) {
      const s = act(act(blackjack.initial('solo', 4) as unknown as Table, 2), 'stand');
      const h = s.hand!;
      // Pine holds deal[1] and deal[6]; the dealer shows deal[4].
      const open = new Set([h.deal[1], h.deal[6], h.deal[4]]);
      const secret = h.deal.filter(c => !open.has(c)).reverse();
      const other = { ...s, hand: { ...h, deal: h.deal.map(c => open.has(c) ? c : secret.shift()!) } };
      expect(blackjack.cpu!(other as any)).toBe(blackjack.cpu!(s as any));
    }
  });
  expect(advise([9, 5], 9, false)).toBe('hit');
});
