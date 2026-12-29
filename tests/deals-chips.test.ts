import { expect, test } from 'bun:test';
import { deals } from '../src/deals';
import { type Kind, type Action, type Poker, round, decide, finished } from '../src/deals/poker';
import { create, step, slot, empty, decode } from '../src/library';

const [draw, holdem, stud] = deals.slice(1);
const deck = (...top: number[]) => [...top, ...Array.from({ length: 52 }, (_, i) => i).filter(i => !top.includes(i))];

test('Draw: a fold pays once, Next hand carries chips and rotates the opener', () => {
  const book = empty(), key = slot('draw', 'solo');
  book.slots[key] = create(draw, 'solo');
  function reload() { return decode(JSON.stringify(book), deals).slots[key] as { state: Poker; past: unknown[]; at: number }; }
  function act(a: Action) { book.slots[key] = step(draw, reload(), 'solo', a); }
  act('bet');
  expect(round('draw', reload().state).points).toBe(4);
  act('fold');
  for (let i = 0; i < 3; i++) {
    const paid = reload().state;
    expect(draw.result(paid, 'solo')).toBeNull();
    expect(draw.turn(paid)).toBe(0);
    expect(draw.move(paid, 'fold')).toBe(paid);
    expect(round('draw', paid).stacks).toEqual([21, 19]);
  }
  act('next');
  const next = reload().state;
  expect(next.hand).toBe(2);
  expect(draw.turn(next)).toBe(1);
  expect(round('draw', next).stacks).toEqual([20, 18]);
  expect(draw.move(next, 'next')).toBe(next);
});

test('all-in Draw still exchanges; no raise past the short stack or extra bets', () => {
  const s = { ...draw.initial('solo'), deal: deck(9, 10, 11, 12, 0), hand: 3, stack: 3 };
  expect(draw.valid(s, 'solo')).toBe(true);
  expect(draw.move(s, 'big')).toBe(s);
  const facing = draw.move(s, 'bet');
  expect(draw.move(facing, 'raise')).toBe(facing);
  const called = draw.move(facing, 'call');
  expect(round('draw', called).exchange).toBe(true);
  const won = draw.move(draw.move(called, []), []);
  expect(draw.valid(won, 'solo')).toBe(true);
  expect(round('draw', won).stacks).toEqual([6, 34]);
  expect(draw.result(won, 'solo')).toBeNull();
  const lost = { ...won, stack: 37, mode: 'together' };
  expect(round('draw', lost).stacks).toEqual([40, 0]);
  expect(draw.result(lost, 'together')).toContain('Player 1');
  expect(draw.move(lost, 'next')).toBe(lost);
  expect(create(draw, 'solo', { state: lost, past: [], at: 1 }).state).toMatchObject({ stack: 20 });
});

test('automatic runout respects splits and one-chip antes on either seat', () => {
  const deal = deck(1, 2, 3, 4, 22, 23, 24, 25, 13);
  for (const stack of [1, 39]) {
    const s = { ...holdem.initial('solo'), deal, hand: 4, stack };
    expect(holdem.valid(s, 'solo')).toBe(true);
    expect(round('holdem', s).stacks).toEqual([stack, 40 - stack]);
    expect(round('holdem', s).showdown).toBe(true);
    expect(holdem.result(s, 'solo')).toBeNull();
    expect(holdem.move(s, 'next').stack).toEqual(stack);
    const drawState = round('draw', s);
    expect(drawState.exchange).toBe(true);
    expect(drawState.turn).toBe(1);
    expect(round('stud', s).hands[1]).toHaveLength(7);
  }
});

test('raise price, fold refund and capped call from the second opener', () => {
  const s = { ...stud.initial('together'), hand: 2, stack: 12 };
  const raised = stud.move(stud.move(s, 'big'), 'raise');
  expect(stud.valid(raised, 'together')).toBe(true);
  expect(stud.move(raised, 'raise')).toBe(raised);
  expect(round('stud', raised).due).toBe(5);
  expect(round('stud', stud.move(raised, 'fold')).stacks).toEqual([18, 22]);
  const call = stud.move(raised, 'call');
  expect(round('stud', call).stacks).toEqual([1, 17]);
  const short = stud.move(call, 'bet');
  expect(round('stud', short).due).toBe(1);
  const paid = stud.move(short, 'call');
  expect(round('stud', paid).showdown).toBe(true);
  expect(stud.valid(paid, 'together')).toBe(true);
});

test('v1 poker remains replayable, malformed match states and forged payouts do not', () => {
  for (const g of [draw, holdem, stud]) {
    const old = { deal: deck(), plays: ['check', 'bet'] };
    expect(g.valid(old, 'solo')).toBe(true);
    expect(g.valid(old, 'together')).toBe(false);
    expect(g.result(g.move(old, 'fold'), 'solo')).toContain('Pine wins');
    const s = g.initial('solo');
    for (const bad of [{ version: 3 }, { stack: 0 }, { stack: 40 }, { stack: 19 }, { hand: 0 },
      { hand: 1.5 }, { stack: 3.1 }, { paid: true }, { plays: ['next'] }, { plays: ['raise'] },
      { plays: ['check', 'big', 'raise', 'raise'] }, { plays: ['bet', 'fold', 'call'] }]) {
      expect(g.valid({ ...s, ...bad }, 'solo')).toBe(false);
    }
  }
});

test('Pine sees no hidden opponent cards or undealt cards', () => {
  const original = Math.random;
  try {
    for (const g of [draw, holdem, stud]) {
      const kind = g.id as Kind;
      const s = { ...g.initial('solo'), deal: deck(), plays: ['bet'] };
      const other = { ...s, deal: deck() };
      [other.deal[0], other.deal[51]] = [51, 0];
      function decision(state: typeof s) {
        let n = 42;
        Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
        return decide(kind, round(kind, state));
      }
      expect(finished(round(kind, s))).toBe(false);
      expect(decision(other)).toEqual(decision(s));
    }
  } finally { Math.random = original; }
});
