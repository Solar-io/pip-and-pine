import { expect, test } from 'bun:test';
import saved from './table-old-saves.json';
import { deals } from '../src/deals';
import { type Kind, finished, outcome, prices, result, round } from '../src/deals/poker';
import { blackjack, round as hand } from '../src/deck/blackjack';

// Captured from 0.19.0, before tables seated more than one rival: every
// recorded save must still validate and replay to the same cards and chips.
test('saved poker hands validate and replay as they did before 3–4 player tables', () => {
  expect(saved.poker.length).toBeGreaterThan(100);
  for (const { kind, mode, state, expect: was } of saved.poker) {
    const game = deals.find(g => g.id === kind)!;
    expect(game.valid(structuredClone(state), mode as 'solo')).toBe(true);
    expect(game.chairs!(state)).toBe(2);
    const r = round(kind as Kind, state as never);
    expect({ hands: r.hands, board: r.board, points: r.points, street: r.street, turn: r.turn, exchange: r.exchange,
      showdown: r.showdown, stacks: r.stacks, due: finished(r) ? null : r.due, prices: finished(r) ? null : prices(r),
      outcome: outcome(r), result: result(r) }).toEqual(was as never);
  }
});

test('saved Blackjack hands and matches validate and settle as they did before rivals', () => {
  expect(saved.jacks.length).toBeGreaterThan(40);
  for (const { state, expect: was } of saved.jacks) {
    const s = state as any;
    expect(blackjack.valid(structuredClone(s), 'solo')).toBe(true);
    const shown = 'version' in s ? s.hand && hand(s.hand) : hand(s);
    expect({ shown: shown ?? null, result: blackjack.result(s, 'solo'), turn: blackjack.turn(s),
      next: 'version' in s && shown?.result ? blackjack.move(s, 'next') : null }).toEqual(was as never);
  }
});
