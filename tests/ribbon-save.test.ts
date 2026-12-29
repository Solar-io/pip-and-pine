import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty, slot } from '../src/library';
import { ribbonWoods as game } from '../src/ribbon/game';
import { current, retired } from '../src/ribbon/save';
import type { State } from '../src/ribbon/types';
import { begin, ribbonLastTurn, seeded } from './ribbon-kit';
import { engine } from '../src/ribbon/engine';

// The two shapes the earlier game wrote.
const unversioned = {
  seat: 1,
  pair: [
    { step: 1, lane: 0, lights: 1 },
    { step: 0, lane: 1, lights: 0 },
  ],
  card: -1,
  log: [3, 0],
};
const version2 = { ...unversioned, version: 2, starter: 0, winner: null, log: [6, 3, 0] };
const reload = (s: unknown) => JSON.parse(JSON.stringify(s));

test('every position of a match survives a backup round trip', () => {
  for (const mode of ['solo', 'together'] as const) {
    const random = seeded(3);
    let s = engine.create(mode);
    expect(current(reload(s), mode)).toBe(true);
    s = begin(mode, 4, random);
    const book = empty();
    book.mode = mode;
    for (let i = 0; i < 2000; i++) {
      book.slots[slot('ribbon', mode)] = { state: s, past: [], at: 1 };
      expect(decode(JSON.stringify(book), games)).toEqual(book);
      if (s.stage === 'done') break;
      s = game.move(s, { type: 'draw' });
    }
    expect(s.stage).toBe('done');
    expect(game.result(s, mode)).toMatch(/wins?!$/);
    const again = create(game, mode, book.slots[slot('ribbon', mode)]).state as State;
    expect(again).toEqual(engine.create(mode, s.record));
  }
});

test('earlier saves load, cannot be played and start a fresh record', () => {
  const book = empty();
  book.mode = 'together';
  for (const old of [unversioned, version2]) {
    const s = reload(old) as State;
    expect(retired(s)).toBe(true);
    expect(game.valid(s, 'together')).toBe(true);
    expect(game.result(s, 'together')).toBe('Ribbon Woods has new rules');
    expect(game.turn(s)).toBe(0);
    expect(game.move(s, { type: 'draw' })).toBe(s);
    expect(game.restart!(s, 'together')).toEqual(engine.create('together'));
    book.slots['together:ribbon'] = { state: s, past: [], at: 1 };
    expect(decode(JSON.stringify(book), games)).toEqual(book);
  }
});

test('an earlier save shows the new-rules card, never imported text', () => {
  class Node {
    children: Node[] = [];
    className = '';
    textContent = '';
    dataset: Record<string, string> = {};
    append(...kids: Node[]) {
      this.children.push(...kids);
    }
    replaceChildren(...kids: Node[]) {
      this.children = kids;
    }
  }
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => new Node() } });
  try {
    const s = { ...version2, log: ['<img onerror=x>'] } as unknown as State;
    const root = new Node();
    const element = root as unknown as HTMLElement;
    const check = () => {
      expect(root.children[0].dataset.board).toBe('ribbon');
      expect(root.children[0].children[0].textContent).toContain('earlier game');
      expect(root.children[0].children[0].textContent).not.toContain('<');
    };
    game.render(element, s, { mode: 'together', busy: false, dispatch: () => expect.unreachable() });
    check();
    const session = game.mountSession!(element, s, () => expect.unreachable());
    check();
    session.pause();
    session.destroy();
    expect(root.children).toEqual([]);
  } finally {
    if (prior) Object.defineProperty(globalThis, 'document', prior);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});

test('malformed or impossible saves are refused', () => {
  const s = begin();
  const done = game.move(ribbonLastTurn().state, { type: 'draw' });
  expect(current(reload(s), 'together')).toBe(true);
  expect(current(reload(done), 'together')).toBe(true);
  const [a, b] = s.players;
  for (const bad of [
    null,
    [],
    'x',
    { ...s, version: 4 },
    { ...s, mode: 'solo' },
    { ...s, stage: 'setup' },
    { ...s, stage: 'done' },
    { ...s, seat: 2 },
    { ...s, winner: 0 },
    { ...s, turns: -1 },
    { ...s, record: { games: 0, wins: 1 } },
    { ...s, players: [a] },
    { ...s, players: [a, a] },
    { ...s, players: [a, { ...b, piece: 'wolf' }] },
    { ...s, players: [a, { ...b, at: 999 }] },
    { ...s, players: [a, { ...b, stuck: true }] },
    { ...s, players: [a, null] },
    { ...s, deck: s.deck.slice(1) },
    { ...s, deck: [s.deck[1], ...s.deck.slice(1)] },
    { ...s, deck: [99, ...s.deck.slice(1)] },
    { ...s, used: null },
    { ...s, log: [1] },
    { ...s, log: Array(31).fill('x') },
    { ...s, log: ['x'.repeat(201)] },
    { ...s, padding: 'x'.repeat(100_000) },
    { ...done, winner: 1 },
    { ...done, winner: null },
    { ...done, stage: 'draw', winner: null },
  ])
    expect(game.valid(bad, 'together')).toBe(false);
});
