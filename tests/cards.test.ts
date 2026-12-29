import { expect, test } from 'bun:test';
import {
  type Klondike, type Golf, type Eights, type Pile, klondike as k, golf as g, eights as e,
  HOME, WASTE, rank, suit, top, legalGolf, matches, playable, canFinish
} from '../src/cards/rules';

const deck = Array.from({ length: 52 }, (_, i) => i);
const rest = (...piles: Pile[]) => deck.filter(card => !piles.some(p => p.includes(card)));
function frozen<T>(s: T): T {
  if (s && typeof s === 'object') {
    Object.freeze(s);
    Object.values(s).forEach(frozen);
  }
  return s;
}
function conserved(piles: Pile[]) {
  expect(piles.flat().sort((a, b) => a - b)).toEqual(deck);
}
function table(up: Pile[], down: Pile[] = [], homes: Pile[] = [[], [], [], []], waste: Pile = []): Klondike {
  const columns = Array.from({ length: 7 }, (_, i) => ({ down: down[i] ?? [], up: up[i] ?? [] }));
  const stock = rest(...up, ...down, ...homes, waste);
  return { stock, waste, columns, homes };
}
const move = (from: number, to: number, count = 1) => ({ type: 'move' as const, from, to, count });
const draw = { type: 'draw' as const };
const finish = { type: 'finish' as const };
const play = (card: number, choice?: number) => ({ type: 'play' as const, card, suit: choice });
const pass = { type: 'pass' as const };
function fairway(columns: Pile[], discard: number, stock: Pile = []): Golf {
  const waste = [...rest(...columns, [discard], stock), discard];
  return { columns: Array.from({ length: 7 }, (_, i) => columns[i] ?? []), stock, waste };
}
function round(a: Pile, b: Pile, discard: Pile, stock = rest(a, b, discard)): Eights {
  return { hands: [a, b], stock, discard, suit: suit(top(discard)), turn: 0 };
}

test('Klondike recycles the waste without changing draw order or history', () => {
  const start = frozen(table([[0], [1], [2], [3], [4], [5], [6]], [[], [7], [8, 9], [10, 11, 12],
    [13, 14, 15, 16], [17, 18, 19, 20, 21], [22, 23, 24, 25, 26, 27]]));
  const order = [...start.stock].reverse();
  let s = start;
  for (let cycle = 0; cycle < 3; cycle++) {
    for (const card of order) {
      s = k.move(frozen(s), draw);
      expect(top(s.waste)).toBe(card);
      expect(k.valid(s, 'solo')).toBe(true);
    }
    expect(s.stock).toEqual([]);
    s = k.move(frozen(s), draw);
    expect(s).toEqual(start);
  }
});

test('52 unique cards, deal geometry and strict mode-aware JSON round trips', () => {
  for (let i = 0; i < 25; i++) {
    const a = k.initial('solo'), b = g.initial('solo'), c = e.initial('together');
    expect(a.columns.map(col => [col.down.length, col.up.length])).toEqual(deck.slice(0, 7).map(n => [n, 1]));
    expect([a.stock.length, a.waste.length, ...a.homes.map(h => h.length)]).toEqual([24, 0, 0, 0, 0, 0]);
    expect(b.columns.map(p => p.length)).toEqual(Array(7).fill(5));
    expect([b.waste.length, b.stock.length]).toEqual([1, 16]);
    expect([c.stock.length, c.discard.length, ...c.hands.map(h => h.length)]).toEqual([37, 1, 7, 7]);
    expect(rank(top(c.discard))).not.toBe(8);
    expect(c.suit).toBe(suit(top(c.discard)));
    conserved([a.stock, a.waste, ...a.homes, ...a.columns.flatMap(col => [col.down, col.up])]);
    conserved([b.stock, b.waste, ...b.columns]);
    conserved([c.stock, c.discard, ...c.hands]);
    for (const [game, state, mode] of [[k, a, 'solo'], [g, b, 'solo'], [e, c, 'together']] as const) {
      expect(game.valid(JSON.parse(JSON.stringify(state)), mode)).toBe(true);
      // Eights deals the same table for computer rivals and a shared screen.
      expect(game.valid(state, mode === 'solo' ? 'together' : 'solo')).toBe(game.id === 'eights');
      for (const bad of [null, 1, {}, [], { ...state, extra: '<svg>' }, { ...state, stock: [] },
        ...[-1, 52, 2.2, '2', null, [], {}, state.stock[1]].map(x => ({ ...state, stock: [x, ...state.stock.slice(1)] }))]) {
        expect(game.valid(bad, mode)).toBe(false);
      }
      expect(game.turn(state as never)).toBe(0);
    }
  }
});

test('Klondike moves only alternating descending runs and flips exactly one', () => {
  const s = frozen(table([[5], [17, 3], [43], [12], [24], [], [16]], [[], [35], [0, 1], [2, 4, 6],
    [7, 8, 9, 10], [], [11, 13, 14, 15, 18, 19]], [[], [], deck.slice(26, 30), deck.slice(39, 43)]));
  expect(k.valid(s, 'solo')).toBe(true);
  for (const bad of [move(1, 0), move(1, 2, 2), move(1, 5, 2), move(1, WASTE), move(1, HOME, 2),
    move(1, 0, 3), move(1, 0, 0), move(1, 0, 1.1), move(1, 0, -1), move(1, 12), move(-1, 2)])
    expect(k.move(s, bad)).toBe(s);
  const next = k.move(s, move(1, 0, 2));
  expect(next.columns[0].up).toEqual([5, 17, 3]);
  expect(next.columns[1]).toEqual({ down: [], up: [35] });
  expect(k.valid(next, 'solo')).toBe(true);
  expect(k.move(next, move(3, 5)).columns[5].up).toEqual([12]);
  expect(k.move(next, move(4, 5))).toBe(next);
  expect(k.move(s, finish)).toBe(s);
  expect(k.valid({ ...s, columns: s.columns.map((c, i) => i === 1 ? { up: [...c.up].reverse(), down: c.down } : c) }, 'solo')).toBe(false);
});

test('Klondike suit piles take single cards in order and allow moving back', () => {
  const s = frozen(table([[1], [15], [14]], [], [[], [13], deck.slice(26, 39), deck.slice(39, 52)], [2, 0]));
  expect(k.move(s, move(WASTE, HOME + 1))).toBe(s);
  expect(k.move(s, move(WASTE, 1, 2))).toBe(s);
  expect(k.move(s, move(0, HOME))).toBe(s);
  const a = k.move(s, move(WASTE, HOME));
  expect(a.waste).toEqual([2]);
  expect(a.homes[0]).toEqual([0]);
  const b = k.move(frozen(a), move(0, HOME));
  expect(b.homes[0]).toEqual([0, 1]);
  expect(k.move(b, move(HOME, 1, 2))).toBe(b);
  expect(k.move(b, move(HOME, 1)).columns[1].up).toEqual([15, 1]);
  expect(k.valid({ ...s, homes: [[2], [13], [], []] }, 'solo')).toBe(false);
});

test('Klondike finish and manual last move conserve cards, game over is final', () => {
  const s = frozen(table([[51]], [], [deck.slice(0, 13), deck.slice(13, 26), deck.slice(26, 39), deck.slice(39, 51)]));
  expect(canFinish(s)).toBe(true);
  expect(k.move(s, draw)).toBe(s);
  const won = k.move(s, move(0, HOME + 3));
  expect(k.result(won, 'solo')).toMatch(/\bhome/i);
  expect(k.move(s, finish)).toEqual(won);
  expect(k.move(won, move(HOME, 0))).toBe(won);
  expect(k.valid(won, 'solo')).toBe(true);
  expect(k.valid(k.move(table([[6, 18], [10]]), finish), 'solo')).toBe(true);
});

test('Klondike distinguishes a dead deal from a playable later stock card', () => {
  // Bury all aces and kings and expose only same-color tops. Keep all
  // opposite-color neighbors of those tops buried too.
  const up = [1, 2, 3, 4, 5, 40, 41].map(n => [n]);
  const buried = [0, 12, 13, 25, 26, 38, 39, 51, ...deck.slice(14, 20), ...deck.slice(27, 33), 50];
  const s = table(up, Array.from({ length: 7 }, (_, i) => buried.splice(0, i)));
  expect(k.valid(s, 'solo')).toBe(true);
  expect(k.result(s, 'solo')).toMatch(/no moves/i);
  expect(k.move(s, draw)).toBe(s);
  const live = { ...s, stock: [...s.stock.slice(0, -1), 0], columns: s.columns.map((c, i) => i === 1 ? { ...c, down: [top(s.stock)] } : c) };
  expect(k.valid(live, 'solo')).toBe(true);
  expect(k.result(live, 'solo')).toBeNull();
});

test('Klondike plays a full 52-card deal to completion with no skipped cards', () => {
  // Arrange each column so it uncovers the next card of a suit. Draw
  // the last two suits in order from the stock instead of using Finish.
  const order = deck.slice(0, 28);
  const columns = Array.from({ length: 7 }, (_, i) => {
    const cards = order.splice(0, i + 1).reverse();
    return { down: cards.slice(0, -1), up: cards.slice(-1) };
  });
  let s: Klondike = { stock: deck.slice(28).reverse(), waste: [], columns, homes: [[], [], [], []] };
  for (const card of deck) {
    expect(k.valid(s, 'solo')).toBe(true);
    expect(k.result(s, 'solo')).toBeNull();
    const from = s.columns.findIndex(col => top(col.up) === card);
    if (from < 0) s = k.move(frozen(s), draw);
    s = k.move(frozen(s), move(from < 0 ? WASTE : from, HOME + suit(card)));
    expect(top(s.homes[suit(card)])).toBe(card);
    conserved([s.stock, s.waste, ...s.homes, ...s.columns.flatMap(c => [c.down, c.up])]);
  }
  expect(k.valid(s, 'solo')).toBe(true);
  expect(k.result(s, 'solo')).toMatch(/\bhome/i);
});

test('Golf adjacency is symmetric across suits, without ace-king wrap', () => {
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) {
    const s = frozen(fairway([[j + 13]], i, [40]));
    const next = g.move(s, { type: 'play', column: 0 });
    expect(next !== s).toBe(Math.abs(i - j) === 1);
    if (next !== s) {
      expect(top(next.waste)).toBe(j + 13);
      expect(g.valid(next, 'solo')).toBe(true);
      expect(g.result(next, 'solo')).toMatch(/cleared/i);
      expect(g.move(next, draw)).toBe(next);
    }
  }
});

test('Golf bottom only, optional draws, final chain after deck runs out and dead ends', () => {
  const s = frozen(fairway([[1, 3], [5]], 0, [4]));
  expect(g.move(s, { type: 'play', column: 0 })).toBe(s);
  expect(g.move(s, { type: 'play', column: 7 })).toBe(s);
  const a = g.move(s, draw);
  expect(g.move(a, draw)).toBe(a);
  expect(g.result(a, 'solo')).toBeNull();
  const b = g.move(frozen(a), { type: 'play', column: 0 });
  expect(g.result(b, 'solo')).toBe('2 cards left');
  const c = fairway([[1, 2], [3]], 0, [4]);
  let next = g.move(c, draw);
  for (const column of [1, 0, 0]) next = g.move(frozen(next), { type: 'play', column });
  expect(g.result(next, 'solo')).toMatch(/cleared/i);
  expect(g.valid(next, 'solo')).toBe(true);
  expect(g.result(fairway([[3]], 0), 'solo')).toBe('1 card left');
});

test('Eights enforces ownership, suit, rank, wild choice and turn privacy', () => {
  expect(e.privateHands).toBe(true);
  const s = frozen(round([2, 16, 7, 48], [17, 20, 43], [3]));
  for (const bad of [pass, draw, play(17), play(48), play(7), play(7, 4), play(7, -1), play(2, 1)])
    expect(e.move(s, bad)).toBe(s);
  for (const card of [2, 16]) {
    const a = e.move(s, play(card));
    expect(a.suit).toBe(suit(card));
    expect(e.turn(a)).toBe(1);
    expect(a.hands[0]).not.toContain(card);
    expect(e.valid(a, 'together')).toBe(true);
  }
  for (let choice = 0; choice < 4; choice++) {
    const a = e.move(s, play(7, choice));
    expect(a.suit).toBe(choice);
    expect(matches(a, 17)).toBe(choice === 1);
    expect(matches(a, 20)).toBe(true);
    expect(e.valid(a, 'together')).toBe(true);
  }
});

test('Eights draws once, plays a fitting draw, otherwise turns over immediately', () => {
  for (const card of [0, 15, 20, 51]) {
    const s = round([19], [18], [2]);
    s.stock = s.stock.filter(c => c !== card).concat(card);
    const a = e.move(frozen(s), draw);
    expect(a.hands[0]).toEqual([19, card]);
    expect(e.turn(a)).toBe(card === 51 ? 1 : 0);
    expect(e.valid(a, 'together')).toBe(true);
    if (card !== 51) {
      expect(e.move(a, draw)).toBe(a);
      expect(e.turn(e.move(a, play(card, card === 20 ? 1 : undefined)))).toBe(1);
    }
  }
});

test('Eights recycles only earlier discards, preserves called suit, and never mutates', () => {
  const s = round([19], rest([19, 0, 1, 7]), [0, 1, 7], []);
  s.suit = 2;
  expect(e.move(s, pass)).toBe(s);
  const a = e.move(frozen(s), draw);
  expect(a.discard).toEqual([7]);
  expect(a.suit).toBe(2);
  expect(a.turn).toBe(1);
  expect([...a.stock, top(a.hands[0])].sort()).toEqual([0, 1]);
  expect(e.valid(a, 'together')).toBe(true);
});

test('Eights empty deck pass, last wild and no post-win handoff', () => {
  const s = frozen(round([19], rest([19, 0]), [0], []));
  expect(e.move(s, draw)).toBe(s);
  expect(e.turn(e.move(s, pass))).toBe(1);
  for (const card of [7, 1]) {
    const a = e.move(round([card], [14], [0]), play(card, card === 7 ? 1 : undefined));
    expect(e.result(a, 'together')).toBe('Player 1 wins!');
    expect(e.turn(a)).toBe(0);
    expect(e.valid(a, 'together')).toBe(true);
    expect(e.move(a, play(14))).toBe(a);
  }
});

test('Malformed nested backup data never reaches render', () => {
  const a = k.initial('solo'), b = g.initial('solo'), c = e.initial('together');
  for (const bad of [null, '<img>', {}, Array(7), [[], [], [], [], [], [], [52]], Array(53).fill(0)]) {
    expect(k.valid({ ...a, columns: bad }, 'solo')).toBe(false);
    expect(k.valid({ ...a, homes: bad }, 'solo')).toBe(false);
    expect(g.valid({ ...b, columns: bad }, 'solo')).toBe(false);
    expect(e.valid({ ...c, hands: bad }, 'together')).toBe(false);
  }
  for (const bad of [{ suit: (c.suit + 1) % 4 }, { turn: 2 }, { turn: '0' }, { discard: [] }, { hands: [[], []] }])
    expect(e.valid({ ...c, ...bad }, 'together')).toBe(false);
  expect(g.valid({ ...b, waste: [], stock: b.stock.concat(b.waste) }, 'solo')).toBe(false);
});

test('Full Golf and Eights playouts preserve history and all 52 cards through termination', () => {
  for (let i = 0; i < 30; i++) {
    let s = g.initial('solo');
    for (let n = 0; n < 52 && !g.result(s, 'solo'); n++) {
      const column = s.columns.findIndex((_, j) => legalGolf(s, j));
      const next = g.move(frozen(s), column < 0 ? draw : { type: 'play', column });
      expect(next).not.toBe(s);
      expect(g.valid(next, 'solo')).toBe(true);
      s = next;
    }
    expect(g.result(s, 'solo')).not.toBeNull();
    let a = e.initial('together');
    for (let n = 0; n < 500 && !e.result(a, 'together'); n++) {
      const card = a.hands[a.turn].find(c => matches(a, c));
      const next = e.move(frozen(a), card === undefined ? (a.stock.length || a.discard.length > 1 ? draw : pass)
        : play(card, rank(card) === 8 ? n % 4 : undefined));
      expect(next).not.toBe(a);
      expect(e.valid(next, 'together')).toBe(true);
      a = next;
    }
    expect(e.result(a, 'together')).not.toBeNull();
    expect(playable(a)).toBe(false);
  }
});
