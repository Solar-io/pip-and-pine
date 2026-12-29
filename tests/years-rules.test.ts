import { describe, expect, test } from 'bun:test';
import { CAREERS as JOBS, HOUSES, ROADS, SPACES } from '../src/years/board';
import { CARDS } from '../src/years/cards';
import { CAREERS, CARDS_IN_DOC, HOUSES_IN_DOC, SPACES_IN_DOC, ROADS_IN_DOC } from './years-doc';
import { engine, game, on, payments, play, spins, types } from './years-kit';

describe('data', () => {
  test('spaces, careers, houses, cards and roads are the ones src/years/TABLES.md lists', () => {
    expect(SPACES.map((s) => [s.kind, s.label])).toEqual(SPACES_IN_DOC);
    expect(JOBS.map((c) => [c.name, c.school, c.pay, c.raise])).toEqual(CAREERS);
    expect(HOUSES.map((h) => [h.name, h.price, h.low, h.high])).toEqual(HOUSES_IN_DOC);
    expect(CARDS.map((c) => [c.text, [c.effect.do, 'amount' in c.effect ? c.effect.amount : ''].join(' ').trim()])).toEqual(CARDS_IN_DOC);
    expect(ROADS.map((r) => [r.name, r.to, r.cost, r.note])).toEqual(ROADS_IN_DOC);
  });

  test('a full trip is 83 spaces, or 82 by Market Road', () => {
    const length = (first: number) => {
      let at = first;
      let count = 1;
      while (SPACES[at].next.length) [at, count] = [SPACES[at].next[0], count + 1];
      return count;
    };
    expect([length(1), length(12)]).toEqual([83, 82]);
  });
});

describe('moving', () => {
  test('a stop ends the move early and keeps the turn', () => {
    let s = on(29);
    const stop = play(s, { type: 'spin' }, spins(10, 4));
    expect(stop.state.players[0].at).toBe(31);
    expect(types(stop.events)).toEqual(['spin', 'move', 'land', 'family', 'spin', 'cash', 'again']);
    expect([stop.state.seat, stop.state.stage, payments(stop.events)]).toEqual([0, 'spin', [[1, 0, 4_000, 'wedding']]]);
  });

  test('payday is collected once, on passing and on landing, before the landing', () => {
    const turn = play(on(12), { type: 'spin' }, spins(4));
    expect(types(turn.events)).toEqual(['spin', 'move', 'cash', 'move', 'cash', 'land', 'turn']);
    expect(turn.events.flatMap((e) => (e.type === 'move' ? [e.path] : []))).toEqual([[13], [14, 15, 16]]);
    expect(payments(turn.events)).toEqual([[null, 0, 50_000, 'payday'], [null, 0, 50_000, 'payday']]);
  });

  test('a service space pays its career holder, the bank if none, and nothing for your own', () => {
    expect(payments(play(on(22, 2, 0), { type: 'spin' }, spins(1)).events)).toEqual([]);
    const other = on(22, 2, 1);
    other.players[1].career = 0;
    expect(payments(play(other, { type: 'spin' }, spins(1)).events)).toEqual([[0, 1, 10_000, 'fee']]);
    expect(payments(play(on(22, 2, 1), { type: 'spin' }, spins(1)).events)).toEqual([[0, null, 10_000, 'fee']]);
  });

  test('a short payer borrows before paying, also on another player\u2019s turn', () => {
    const s = on(30);
    s.players[1].cash = 3_000;
    const turn = play(s, { type: 'spin' }, spins(1, 10));
    expect(turn.events.find((e) => e.type === 'loan')).toEqual({ type: 'loan', seat: 1, amount: 10_000, loans: 1 });
    expect([turn.state.players[1].cash, turn.state.players[1].loans]).toEqual([3_000, 1]);
  });

  test('a full wagon gets a keepsake, and twins with one seat add one child', () => {
    const s = on(47);
    s.players[0].children = 3;
    expect(play(s, { type: 'spin' }, spins(1)).state.players[0].children).toBe(4);
    s.players[0].children = 4;
    expect(play(s, { type: 'spin' }, spins(1)).state.players[0].keepsakes).toEqual([48]);
  });

  test('retired players are skipped', () => {
    const s = on(12, 3);
    Object.assign(s.players[1], { at: 109, place: 1 });
    expect(play(s, { type: 'spin' }, spins(3)).state.seat).toBe(2);
  });
});

describe('choices', () => {
  test('the first fork charges for college, or deals three open careers', () => {
    const college = play(game(), { type: 'road', to: 1 }).state;
    expect([college.stage, college.players[0].loans, college.players[0].cash]).toEqual(['spin', 6, 0]);
    const market = play(game(), { type: 'road', to: 12 });
    expect([market.state.stage, market.state.offer.length]).toEqual(['career', 3]);
    expect(market.state.offer.every((c) => !JOBS[c].school)).toBe(true);
  });

  test('keeping a career at Night School is a raise', () => {
    const s = on(50, 2, 6);
    s.stage = 'road';
    const school = play(s, { type: 'road', to: 60 }).state;
    expect(school.offer[0]).toBe(6);
    const kept = play(school, { type: 'career', career: 6 });
    expect(types(kept.events)).toEqual(['raise', 'again']);
    expect(engine.salary(kept.state, 0)).toBe(80_000);
  });

  test('a claim or duel waits for a choice with three, and is automatic with two', () => {
    for (const players of [2, 3]) {
      const s = on(23, players);
      s.deck = [22, ...s.deck.filter((c) => c !== 22)];
      const drawn = play(s, { type: 'spin' }, spins(1, 5, 5));
      if (players === 3) {
        expect([drawn.state.stage, engine.options(drawn.state).targets]).toEqual(['pick', [1, 2]]);
        const duel = play(drawn.state, { type: 'pick', seat: 2 }, spins(5, 5));
        expect(payments(duel.events)).toEqual([[2, 0, 30_000, 'card']]); // the drawer wins ties
      } else expect(payments(drawn.events)).toEqual([[1, 0, 30_000, 'card']]);
    }
  });

  test('an illegal action returns the same state and no events', () => {
    const s = game();
    for (const a of [
      { type: 'spin' },
      { type: 'road', to: 51 },
      { type: 'career', career: 0 },
      { type: 'pick', seat: 1 },
      { type: 'begin', pieces: ['fox', 'owl'] },
      { type: 'sail' },
    ] as any[]) {
      const turn = engine.act(s, a);
      expect([turn.state, turn.events]).toEqual([s, []]);
      expect(turn.state).toBe(s);
      expect(engine.problem(s, a)).not.toBeNull();
    }
  });
});

test('the last retirement counts houses, children, loans, then keepsakes', () => {
  const s = on(108);
  Object.assign(s.players[1], { at: 109, place: 1, children: 2, cash: 0, loans: 100 });
  Object.assign(s.players[0], { house: 0, loans: 1, keepsakes: [2, 4] });
  const end = play(s, { type: 'spin' }, spins(1, 6, 1, 10));
  expect(payments(end.events)).toEqual([
    [null, 0, 30_000, 'retire'],
    [null, 0, 50_000, 'home'],
    [null, 1, 60_000, 'children'],
    [0, null, 12_000, 'loans'],
    [1, null, 60_000, 'loans'], // all the cash there is; the rest is forgiven
    [null, 0, 10_000, 'keepsake'],
    [null, 0, 50_000, 'keepsake'],
  ]);
  expect([end.state.stage, end.state.winners, end.state.record]).toEqual(['done', [0], { games: 1, wins: 1, best: 628_000 }]);
  expect(engine.lines(end.events, end.state).filter((line) => line?.includes(' opened '))).toEqual([
    'You opened “You meet your best friend”: $10,000',
    'You opened “An old photograph”: $50,000',
  ]);
});

test('lines read plainly, and people in Together are their drivers', () => {
  const cake = play(Object.assign(on(22, 2, 1), { seat: 1 }), { type: 'spin' }, spins(1));
  expect(cake.state.log).toContain('Marlowe paid $10,000 for a cake');
  expect(engine.name(game(2, 'together'), 1)).toBe('Hedgehog');
});
