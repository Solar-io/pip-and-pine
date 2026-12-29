// Two to four chairs for Color Rush, Crazy Eights and Memory: the computers play
// fair, saves stay strict and no rival's hand reaches the page.
import { expect, test } from 'bun:test';
import { cards } from '../src/cards';
import { nameOf } from '../src/cards/art';
import { chooseEights, DREW, eights, type Eights } from '../src/cards/rules';
import type { Game, Mode } from '../src/contract';
import { choose, drawOne, field, initial, moveRush, title, validRush, type Rush } from '../src/deals/color';
import { color } from '../src/deals/rush';
import { chooseFlip, pairs, type Memory } from '../src/deck/memory';
import { random } from './relays-play';

function seeded<T>(seed: number, run: () => T) {
  const prior = Math.random;
  try { Math.random = random(seed); return run(); } finally { Math.random = prior; }
}
/** Every chair played by the computer until the table finishes, reloading each step. */
function playOut(game: Game, mode: Mode, chairs: number) {
  let s = game.initial(mode, chairs);
  const turns = new Set<number>();
  for (let i = 0; game.result(s, mode) === null; i++) {
    expect(i).toBeLessThan(1500);
    expect(game.turn(s)).toBeLessThan(chairs);
    turns.add(game.turn(s));
    const next = game.move(s, game.cpu!(s));
    expect(next).not.toBe(s);
    s = JSON.parse(JSON.stringify(next));
    expect(game.valid(s, mode)).toBeTrue();
  }
  expect(game.chairs!(s)).toBe(chairs);
  expect(turns.size).toBe(chairs);
  return { state: s, result: game.result(s, mode)! };
}

test('every table size offered finishes, with computers or people in the chairs', () => {
  const memory = pairs as Game;
  for (const game of [color, cards[2], memory]) for (const mode of ['solo', 'together'] as const)
    for (const n of game.seats![mode]!.filter(n => n > 1)) for (let seed = 1; seed <= 12; seed++) seeded(seed, () => {
      const { result } = playOut(game, mode, n);
      expect(result).toMatch(mode === 'solo' ? /^(You|Pine|Juniper|Alder|Blocked|Tie)/ : /^(Player|Blocked|Tie)/);
      if (mode === 'together') expect(result).not.toMatch(/You|Pine|Juniper|Alder/);
    });
  expect([color.seats!.solo![0], cards[2].seats!.solo![0], pairs.seats!.solo![0]]).toEqual([2, 2, 1]);
});

test('Color Rush turns run clockwise, +2 hits the next chair and Rush goes again', () => {
  // Four hands of six, then the opener (Coral 1) and the stock.
  const first = [8, 1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 7, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 0];
  const deal = [...first, ...Array.from({ length: 40 }, (_, i) => i).filter(i => !first.includes(i))];
  const start: Rush = { deal, plays: [], chairs: 4 };
  expect(validRush(start)).toBeTrue();
  const two = moveRush(start, { card: 8 });
  expect(field(two).turn).toBe(1);
  expect(field(two).hands.map(h => h.length)).toEqual([5, 8, 6, 6]);
  expect(field(two).last).toBe('You played Coral +2 · Pine drew 2.');
  expect(field(two, 'together').last).toBe('Player 1 played Coral +2 · Player 2 drew 2.');
  const after = moveRush(two, { card: 6 });
  expect(field(after).turn).toBe(2);
  const rush = moveRush(after, { card: 7 });
  expect(field(rush).turn).toBe(2);
  expect(field(rush).last).toBe('Juniper played Coral Rush · plays again.');
});

test('a three or four player stock refills from the played cards, the same on every replay', () => {
  let refilled = 0;
  for (let seed = 1; seed <= 20; seed++) seeded(seed, () => {
    let s = initial(4), empty = false;
    while (color.result(s, 'solo') === null) {
      const f = field(s);
      if (!f.left && f.discard.length && choose(f).card === drawOne) {
        const next = field(moveRush(s, { card: drawOne }));
        expect(next.hands[f.turn].length).toBe(f.hands[f.turn].length + 1);
        expect(field(moveRush(s, { card: drawOne }))).toEqual(next);
        empty = true;
      }
      s = moveRush(s, choose(f));
      const now = field(s);
      expect(new Set([...now.hands.flat(), ...now.stock, ...now.discard, now.top]).size).toBe(40);
    }
    if (empty) refilled++;
  });
  expect(refilled).toBeGreaterThan(0);
});

test('table sizes in saves are strict', () => {
  seeded(3, () => {
    const s = initial(3);
    for (const bad of [{ ...s, chairs: 2 }, { ...s, chairs: 5 }, { ...s, chairs: '3' }, { ...s, extra: 1 },
      { deal: s.deal, plays: [], chairs: 1 }]) expect(color.valid(bad, 'solo')).toBeFalse();
    const e = eights.initial('solo', 3);
    for (const bad of [{ ...e, hands: [e.hands.flat()] }, { ...e, hands: [...e.hands, [], []] }, { ...e, turn: 3 },
      { ...e, last: [-1, -1] }, { ...e, last: [-1, -1, '<b>'] }, { ...e, last: [-1, -1, 54] }, { ...e, extra: 1 }])
      expect(eights.valid(bad, 'solo')).toBeFalse();
    const m = pairs.initial('solo', 3);
    const flipped = pairs.move(m, 0);
    expect(pairs.valid(flipped, 'solo')).toBeTrue();
    for (const bad of [{ ...m, chairs: 1 }, { ...m, chairs: 5 }, { ...m, seen: [16] }, { ...m, seen: [1] },
      { ...m, seen: Array(14).fill(0) }, { ...flipped, seen: [1] }, { ...m, found: [3, ...m.found.slice(1)] },
      { deal: m.deal, found: m.found, up: [], tries: 0, together: false, chairs: 3 }])
      expect(pairs.valid(bad, 'solo')).toBeFalse();
    expect(pairs.valid(m, 'together')).toBeFalse();
  });
});

/** Reverse the unseen cards among their own places; the decision must not notice. */
function reversed(piles: number[][]) {
  const all = piles.flat().reverse();
  return piles.map(p => all.splice(0, p.length));
}

test('Color Rush computers never read another hand or the stock', () => {
  for (let seed = 1; seed <= 30; seed++) seeded(seed, () => {
    let s = initial(4);
    while (color.result(s, 'solo') === null) {
      const f = field(s), others = f.hands.filter((_, i) => i !== f.turn);
      const hidden = reversed([...others, f.stock]);
      const blind = { ...f, stock: hidden.pop()!, hands: f.hands.map((h, i) => i === f.turn ? h : hidden.shift()!) };
      expect(choose(blind)).toEqual(choose(f));
      s = moveRush(s, choose(f));
    }
  });
});

test('Crazy Eights computers never read another hand or the stock', () => {
  for (let seed = 1; seed <= 30; seed++) seeded(seed, () => {
    let s = eights.initial('solo', 4);
    while (eights.result(s, 'solo') === null) {
      const hidden = reversed([...s.hands.filter((_, i) => i !== s.turn), s.stock]);
      const stock = hidden.pop()!;
      const blind: Eights = { ...s, stock, hands: s.hands.map((h, i) => i === s.turn ? h : hidden.shift()!) };
      expect(chooseEights(blind)).toEqual(chooseEights(s));
      s = eights.move(s, chooseEights(s));
    }
  });
});

test('Memory computers know only the last few cards turned face up', () => {
  for (let seed = 1; seed <= 30; seed++) seeded(seed, () => {
    let s = pairs.initial('solo', 4);
    while (pairs.result(s, 'solo') === null) {
      // Recalled: the last eight earlier flips. Public: face-up and matched cards.
      const recalled = new Set([...s.seen!.slice(0, s.seen!.length - s.up.length).slice(-8), ...s.up]);
      const hidden = s.deal.map((_, i) => i).filter(i => !recalled.has(i) && s.found[s.deal[i] % 13] === null);
      const deal = s.deal.slice();
      hidden.forEach((i, k) => { deal[i] = s.deal[hidden[hidden.length - 1 - k]]; });
      expect(chooseFlip({ ...s, deal })).toEqual(chooseFlip(s));
      s = pairs.move(s, chooseFlip(s));
    }
  });
  // It does use what it saw: both aces were shown, so it takes them.
  const s: Memory = { deal: [0, 1, 2, 3, 4, 5, 6, 7, 13, 14, 15, 16, 17, 18, 19, 20],
    found: Array(8).fill(null), up: [], tries: 2, together: false, chairs: 3, seen: [0, 1, 8, 2] };
  expect([0, 8]).toContain(chooseFlip(s) as number);
  expect(chooseFlip({ ...s, up: [8], seen: [...s.seen!, 8] })).toBe(0);
});

test('Memory passes the turn round the table and only says whether a try matched', () => {
  const deal = [0, 1, 2, 3, 4, 5, 6, 7, 13, 14, 15, 16, 17, 18, 19, 20];
  let s: Memory = { deal, found: Array(8).fill(null), up: [], tries: 0, together: true, chairs: 3, seen: [] };
  const seats = [];
  for (const [a, b] of [[0, 8], [1, 2], [3, 4], [5, 6], [1, 9]]) {
    seats.push(pairs.turn(s));
    s = pairs.move(pairs.move(s, a), b);
    if (s.up.length) s = pairs.move(s, 'continue');
    expect(pairs.valid(s, 'together')).toBeTrue();
  }
  expect(seats).toEqual([0, 0, 1, 2, 0]);
  expect(s.found[0]).toBe(0);
  expect(s.found[1]).toBe(0);
});

class Node {
  className = ''; textContent = ''; disabled = false; type = ''; onclick?: () => void;
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  children: Node[] = [];
  classList = { add: (c: string) => { this.className += ` ${c}`; } };
  setAttribute(k: string, v: string) { this.attributes[k] = v; }
  cloneNode() { return this; }
  append(...nodes: Node[]) { this.children.push(...nodes); }
  prepend(...nodes: Node[]) { this.children.unshift(...nodes); }
  replaceChildren(...nodes: Node[]) { this.children = nodes; }
  matches() { return false; }
  focus() {}
  querySelector() { return null; }
  querySelectorAll() { return this.all().filter(n => !n.disabled && n.onclick); }
  all(): Node[] { return [this, ...this.children.flatMap(c => c.all())]; }
  words() { return this.all().flatMap(n => [n.textContent, ...Object.values(n.attributes), ...Object.values(n.dataset)]).join('|'); }
}
function paint(game: Game, s: unknown, mode: Mode, busy: boolean) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const create = () => new Node();
  Object.defineProperty(globalThis, 'document', { value: { createElement: create, createElementNS: create }, configurable: true });
  try {
    const root = create();
    game.render(root as unknown as HTMLElement, s, { mode, busy, dispatch() {} });
    return root;
  } finally {
    if (prior) Object.defineProperty(globalThis, 'document', prior);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}
const cls = (root: Node, name: string) => root.all().filter(n => n.className.split(' ').includes(name));

test('a rival’s turn shows four players, keeps your own hand and no one else’s', () => seeded(8, () => {
  const rush = initial(4);
  const waiting = moveRush(rush, choose(field(rush)));
  const open = field(waiting);
  if (open.turn) {
    const root = paint(color, waiting, 'solo', true);
    expect(cls(root, 'pp-chair')).toHaveLength(4);
    const hand = cls(root, 'dl-rush-hand')[0];
    expect(hand.children.map(b => b.attributes['aria-label'])).toEqual(open.hands[0].map(c => `Play ${title(c)}`));
    expect(hand.children.every(b => b.disabled)).toBeTrue();
  }
  let s = eights.initial('solo', 4);
  s = eights.move(s, chooseEights(s));
  expect(s.turn).toBeGreaterThanOrEqual(s.last![0] === DREW ? 0 : 1);
  const root = paint(cards[2], s, 'solo', s.turn > 0);
  expect(cls(root, 'pp-chair')).toHaveLength(4);
  expect(cls(root, 'pc-hand')[0].children).toHaveLength(s.hands[0].length);
  for (const card of [...s.stock, ...s.hands.slice(1).flat()]) expect(root.words()).not.toContain(nameOf(card));
}));

test('a finished shared Color Rush or Eights table shows no hand', () => {
  for (const game of [color, cards[2]]) seeded(4, () => {
    const { state } = playOut(game, 'together', 4);
    const root = paint(game, state, 'together', true);
    expect(cls(root, 'pc-hand')).toHaveLength(0);
    expect(cls(root, 'pp-chair')).toHaveLength(4);
  });
});
