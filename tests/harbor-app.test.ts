import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty, portable, recover, slot, step, type Library } from '../src/library';
import { harborHouses } from '../src/harbor/game';
import { departures, tell, wanted } from '../src/harbor/view/words';
import { engine, game, harborLastTurn, own, seeded } from './harbor-kit';
import { OLD_HARBOR } from './harbor-old-saves';
import type { Mode } from '../src/contract';

const harbor = games.find((g) => g.id === 'harbor')!;
const roll = { type: 'roll' } as const;

test('the shelf opens the new Harbor Houses in solo and Together', () => {
  expect(harbor).toBe(harborHouses);
  expect(harbor.modes).toEqual(['solo', 'together']);
  expect(harbor.noUndo).toBe(true);
  expect(typeof harbor.mountSession).toBe('function');
  for (const mode of ['solo', 'together'] as const) {
    const s = create(harbor, mode).state as ReturnType<typeof engine.create>;
    expect(s.version).toBe(4);
    expect(s.stage).toBe('setup');
    expect(s.lots).toHaveLength(40);
    const under = harbor.move(s, { type: 'begin', pieces: ['gull', 'crab'], level: 'relaxed' });
    expect(under.players.map((p: { cash: number }) => p.cash)).toEqual([1500, 1525]);
    expect(harbor.valid(JSON.parse(JSON.stringify(under)), mode)).toBe(true);
    expect(harbor.result(under, mode)).toBeNull();
  }
});

test('the app treats every seat but the first as the computer', () => {
  const s = game(3);
  expect(harbor.turn(s)).toBe(0);
  s.actor = s.seat = 2;
  s.stage = 'roll';
  expect(harbor.turn(s)).toBe(1);
  expect(harbor.cpu!(s)).toEqual({ type: 'roll' });
});

test('How to play lists all five departures', () => {
  expect(departures()).toHaveLength(5);
  for (const { text } of departures()) expect(harbor.rules).toContain(text);
  expect(departures()[4].text).toBe(
    'Going later is paid for: players start with $1,500, $1,525, $1,550 and $1,575 in turn order.',
  );
});

test('a match reloaded between decisions keeps its dice and position', () => {
  for (const mode of ['solo', 'together'] as const) {
    const s = game(2, mode);
    const moved = engine.act(s, roll, seeded(3)).state;
    const book = empty();
    book.slots[slot('harbor', mode)] = { state: moved, past: [], at: 5 };
    const loaded = decode(portable(book)!.text, games).slots[slot('harbor', mode)].state;
    expect(loaded).toEqual(moved);
    expect(harbor.move(loaded, roll)).toBe(loaded); // the roll cannot be taken again
  }
});

test('the result names who won, and the next match keeps the record', () => {
  const s = own(game(2), 0, 1, 3);
  const over = harbor.move(s, { type: 'concede' });
  expect(harbor.result(over, 'solo')).toBe('Marlowe won the match');
  const next = harbor.restart!(over, 'solo');
  expect(next.stage).toBe('setup');
  expect(next.record).toEqual({ games: 1, wins: 0, best: over.record.best });
});

// A library as an earlier version left it: the old match beside other games.
function oldLibrary(mode: Mode, state: unknown): Library {
  const book = empty();
  book.mode = mode;
  book.slots[slot('harbor', mode)] = { state, past: [], at: 7 };
  for (const id of ['years', 'chess', 'klondike'] as const) {
    const other = games.find((g) => g.id === id)!;
    const m = other.modes.includes(mode) ? mode : other.modes[0];
    book.slots[slot(id, m)] = { state: other.initial(m), past: [], at: 8 };
  }
  return book;
}

for (const [label, { mode, state }] of Object.entries(OLD_HARBOR))
  test(`an old Harbor save (${label}) loads, is retired and leaves other games alone`, () => {
    const book = oldLibrary(mode, state);
    const text = JSON.stringify(book);
    const imported = decode(text, games); // backup import is all or nothing
    expect(imported).toEqual(book);
    expect(recover(text, games).skipped).toEqual([]);
    expect(Object.keys(imported.slots)).toHaveLength(4);
    expect(harbor.result(state, mode)).toBe('Harbor Houses has new rules');
    expect(harbor.turn(state)).toBe(0);
    expect(harbor.move(state, roll)).toBe(state);
    const round = imported.slots[slot('harbor', mode)];
    expect(step(harbor, round, mode, roll)).toBe(round);
    const fresh = create(harbor, mode, round).state as ReturnType<typeof engine.create>;
    expect(fresh.stage).toBe('setup');
    expect(fresh.record).toEqual({ games: 0, wins: 0, best: 0 });
    expect(harbor.valid(fresh, mode)).toBe(true);
  });

test('a future or damaged Harbor save is still refused', () => {
  for (const state of [{ version: 9 }, { version: 4 }, null, [], 'old'])
    expect(harbor.valid(state, 'solo')).toBe(false);
});

test('the smoke script’s last-turn position is a real save one decision from a result', () => {
  const { state } = harborLastTurn();
  expect(harbor.valid(state, 'together')).toBe(true);
  expect(harbor.result(state, 'together')).toBeNull();
  expect(harbor.result(harbor.move(state, { type: 'end' }), 'together')).toBe('Gull and Crab shared the win');
});

test('a refused trade says how much more cash would do it, and that amount does', () => {
  const s = own(game(2), 0, 1);
  own(s, 1, 6);
  const offer = { from: 0, to: 1, give: { lots: [1], cash: 0, passes: 0 }, get: { lots: [6], cash: 0, passes: 0 } } as const;
  const asked = engine.act(s, { type: 'offer', offer: structuredClone(offer) as never }).state;
  expect(engine.choose(asked)).toEqual({ type: 'decline' });
  const more = wanted(engine, asked, asked.offer!)!;
  expect(more).toBeGreaterThan(0);
  expect(more % 10).toBe(0);
  const answer = (cash: number) =>
    engine.choose({ ...asked, offer: { ...asked.offer!, give: { ...asked.offer!.give, cash } } }).type;
  expect([answer(more - 10), answer(more)]).toEqual(['decline', 'accept']);

  const refused = engine.act(asked, { type: 'decline' });
  const at = refused.events.findIndex((e) => e.type === 'answer');
  expect(tell(engine, asked, refused.state, refused.events, at, engine.shown(asked))!.note).toBe(
    `Marlowe wants about $${more} more.`,
  );

  s.players[0].cash = more - 10; // not enough to reach it: no amount is promised
  expect(wanted(engine, s, structuredClone(offer) as never)).toBeNull();
});
