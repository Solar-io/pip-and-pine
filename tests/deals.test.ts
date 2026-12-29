import { expect, test } from 'bun:test';
import { deals } from '../src/deals';
import { best } from '../src/deals/rank';
import { decide, discard, hidden, holding, outcome, play, round, validPoker, type Action, type Kind, type Poker } from '../src/deals/poker';
import { canDraw, choose, drawOne, field, matches, moveRush, result, validRush, type Rush } from '../src/deals/color';

function deck(first: number[], n = 52) {
  return [...first, ...Array.from({ length: n }, (_, i) => i).filter(c => !first.includes(c))];
}
function poker(kind: Kind, plays: Action[], first: number[] = []) {
  const s: Poker = { deal: deck(first), plays };
  expect(validPoker(kind, s)).toBe(true);
  return round(kind, s);
}
const checks = (n: number): Action[] => Array(n * 2).fill('check');

test('All hand classes, wheel, royal, kickers and best five of seven', () => {
  const hands = [
    [0, 2, 5, 10, 25], [0, 13, 4, 10, 25], [0, 13, 12, 25, 6], [0, 13, 26, 10, 25],
    [0, 14, 2, 3, 4], [0, 3, 6, 9, 10], [0, 13, 26, 4, 17], [0, 13, 26, 39, 25], [9, 10, 11, 12, 0]
  ];
  hands.forEach((hand, i) => {
    expect(best(hand).tier).toBe(i);
    if (i) expect(best(hand).key).toBeGreaterThan(best(hands[i - 1]).key);
    expect(best(hand.slice().reverse()).key).toBe(best(hand).key);
  });
  expect(best(hands[8]).label).toBe('Royal flush');
  expect(best([1, 2, 3, 4, 18]).key).toBeGreaterThan(best(hands[4]).key);
  expect(best([10, 11, 12, 0, 14]).tier).toBe(0); // cannot wrap
  expect(best([0, 13, 12, 11, 9]).key).toBeGreaterThan(best([0, 13, 12, 11, 8]).key);
  expect(best([0, 13, 26, 11, 24, 37, 12]).key).toBe(best([0, 13, 26, 11, 24]).key);
  expect(best([12, 25, 38, 51, 2, 13, 1]).key).toBe(best([12, 25, 38, 51, 13]).key);
  expect(best([0, 1, 2, 3, 4, 5, 6]).cards).toEqual([2, 3, 4, 5, 6]);
});

test('Hold’em streets, call in either position, playing the board and splitting points', () => {
  const first = [1, 2, 3, 4, 22, 23, 24, 25, 13];
  const plays: Action[] = ['check', 'bet', 'call', 'bet', 'call', 'check', 'check', 'check', 'check'];
  expect(poker('holdem', [], first).board).toEqual([]);
  expect(poker('holdem', plays.slice(0, 3), first).board).toEqual([22, 23, 24]);
  expect(poker('holdem', plays.slice(0, 5), first).board).toHaveLength(4);
  const r = poker('holdem', plays, first);
  expect(r.board).toHaveLength(5);
  expect(holding(r, 0).label).toBe('Royal flush');
  expect(outcome(r)).toContain('3 points each');
  expect(outcome(poker('holdem', ['bet', 'fold']))).toContain('You win');
  expect(outcome(poker('holdem', ['check', 'bet', 'fold']))).toContain('Pine wins');
});

test('Stud deals two down, four up and one down; no shared cards', () => {
  const r = poker('stud', checks(5));
  expect(r.showdown).toBe(true);
  expect(r.board).toEqual([]);
  expect(r.hands).toEqual([[0, 1, 2, 6, 8, 10, 12], [3, 4, 5, 7, 9, 11, 13]]);
  expect(r.hands[1].map((_, i) => hidden('stud', i))).toEqual([true, true, false, false, false, false, true]);
  expect(holding(r, 0).cards).toHaveLength(5);
});

test('Draw: disjoint replacement cards, stand pat, limited exchange and sensible CPU holds', () => {
  const r = poker('draw', [...checks(1), [0, 1, 3], [1, 3], ...checks(1)]);
  expect(r.hands).toEqual([[10, 11, 2, 12, 4], [5, 13, 7, 14, 9]]);
  expect(r.showdown).toBe(true);
  expect(poker('draw', [...checks(1), [], []]).hands[0]).toEqual([0, 1, 2, 3, 4]);
  expect(discard([0, 13, 4, 8, 12])).toEqual([2, 3, 4]);
  expect(discard([4, 17, 8, 21, 13])).toEqual([4]);
  expect(discard([0, 13, 26, 39, 12])).toEqual([]); // stand pat on four aces
  expect(discard([0, 1, 2, 3, 4])).toEqual([]);
  expect(discard([11, 7, 2, 5, 14])).toEqual([4]);
  const pending = poker('draw', checks(1));
  expect(pending.exchange).toBe(true);
  for (const bad of [[1, 1], [-1], [0, 1, 2, 3], [5], [1.5], 'check', [null]]) {
    expect(validPoker('draw', { deal: deck([]), plays: [...checks(1), bad] })).toBe(false);
  }
});

test('Poker replay rejects duplicate cards, forged streets, wrong responses and play after settlement', () => {
  for (const kind of ['draw', 'holdem', 'stud'] as const) {
    const s: Poker = { deal: deck([]), plays: [] };
    for (const a of ['call', 'fold', [], null, false, ['abc'], {}, { deal: [] }]) {
      expect(play(kind, s, a as Action)).toBe(s);
      expect(validPoker(kind, { ...s, plays: [a] })).toBe(false);
    }
    for (const invalid of [null, [], { ...s, deal: s.deal.slice(1) }, { ...s, deal: Array(52).fill(1) },
      { ...s, plays: ['bet', 'bet'] }, { ...s, plays: ['check', 'bet', 'check'] }, { ...s, street: 3 },
      { ...s, plays: ['bet', 'fold', 'check'] }, { ...s, plays: Array(100).fill('call') }]) {
      expect(validPoker(kind, invalid)).toBe(false);
    }
    const bet = play(kind, s, 'bet');
    expect(s.plays).toEqual([]);
    expect(play(kind, bet, 'check')).toBe(bet);
    const done = play(kind, bet, 'fold');
    expect(play(kind, done, 'call')).toBe(done);
    expect(round(kind, done).showdown).toBe(false);
  }
});

function rush(hand: number[], top: number, opponent = [11, 12, 13, 14, 15, 16]): Rush {
  return { deal: deck([...hand, ...opponent, top], 40), plays: [] };
}
test('Color Rush special chain, forced draw, rank match and color call', () => {
  const s = rush([7, 8, 36, 22, 27, 32], 1);
  expect(validRush(s)).toBe(true);
  expect(moveRush(s, { card: 22 })).toBe(s);
  expect(moveRush(s, { card: drawOne })).toBe(s);
  expect(moveRush(s, { card: 36 })).toBe(s);
  expect(moveRush(s, { card: 36, color: 4 })).toBe(s);
  expect(moveRush(s, { card: 7, color: 0 })).toBe(s);
  const again = moveRush(s, { card: 7 });
  expect(field(again).turn).toBe(0);
  const plus = moveRush(again, { card: 8 });
  expect(field(plus).turn).toBe(1);
  expect(field(plus).left).toBe(25);
  expect(field(plus).hands[1]).toHaveLength(8);
  expect(matches(field(plus), 17)).toBe(true);
  const called = field(moveRush(s, { card: 36, color: 2 }));
  expect(called.color).toBe(2);
  expect(matches(called, 18)).toBe(true);
  expect(matches(called, 0)).toBe(false);
  expect(matches(called, 37)).toBe(true);
  expect(s.plays).toEqual([]);
  const stuck = rush([19, 20, 21, 22, 23, 24], 0);
  expect(canDraw(field(stuck))).toBe(true);
  expect(field(moveRush(stuck, { card: drawOne })).hands[0]).toHaveLength(7);
});
test('Color Rush backup cannot smuggle extra wilds, illegal draws or invented plays', () => {
  const s = rush([7, 8, 36, 22, 27, 32], 1);
  for (const bad of [null, false, [1], { ...s, deal: [...s.deal, 1] }, { ...s, deal: Array(40).fill(0) },
    { ...s, top: 3 }, { ...s, plays: [null] }, { ...s, plays: [{ card: 11 }] }, { ...s, plays: [{ card: drawOne }] },
    { ...s, plays: [{ card: 7 }, { card: 7 }] }, { ...s, plays: [{ card: 36, color: '1' }] }, { ...s, plays: Array(109).fill({ card: 1 }) }]) {
    expect(validRush(bad)).toBe(false);
  }
  const f = field(s);
  f.passes = 2;
  expect(result(f)).toContain('Tie');
  f.hands[0].pop();
  expect(result(f)).toContain('You win');
});
test('Complete solo games: legal CPU, finite endings, immutable and importable after each action', () => {
  for (const g of deals) {
    expect(g.modes).toEqual(['solo', 'together']);
    expect(g.noUndo).toBe(true);
    for (let trial = 0; trial < (g.id === 'color' ? 24 : 3); trial++) {
      let s = g.initial('solo');
      // A Color Rush deal is the same for computer rivals and a shared screen.
      expect(g.valid(s, 'together')).toBe(g.id === 'color');
      for (let i = 0; i <= (g.id === 'color' ? 108 : 4000); i++) {
        const saved = JSON.stringify(s);
        expect(g.valid(JSON.parse(saved), 'solo')).toBe(true);
        if (g.result(s, 'solo')) break;
        const a = g.turn(s) ? g.cpu!(s) : g.id === 'color' ? choose(field(s)) : decide(g.id as Kind, round(g.id as Kind, s));
        const next = g.move(s, a);
        expect(next).not.toBe(s);
        expect(JSON.stringify(s)).toBe(saved);
        s = next;
      }
      expect(g.result(s, 'solo')).not.toBeNull();
      expect(g.move(s, 'check')).toBe(s);
    }
  }
});
