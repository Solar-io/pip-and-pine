import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import type { Mode } from '../src/contract';
import { create, decode, empty, portable, recover, slot, step, type Library } from '../src/library';
import { orchardYears } from '../src/years/game';
import { departures } from '../src/years/view';
import { onPage } from './harbor-dom';
import { engine, game, on, play, seeded, yearsLastTurn } from './years-kit';
import { OLD_YEARS } from './years-old-saves';

const years = games.find((g) => g.id === 'years')!;
const spin = { type: 'spin' } as const;

test('the shelf opens the new Orchard Years in solo and Together', () => {
  expect(years).toBe(orchardYears);
  expect(years.modes).toEqual(['solo', 'together']);
  expect(years.noUndo).toBe(true);
  expect(typeof years.mountSession).toBe('function');
  for (const mode of years.modes) {
    const s = years.initial(mode);
    expect(s).toMatchObject({ version: 4, mode, stage: 'setup' });
    expect(years.valid(s, mode)).toBe(true);
  }
  for (const line of departures) expect(years.rules.filter((rule) => rule.endsWith(`</b> ${line}`))).toHaveLength(1);
});

test('the app treats every seat but the first as the computer', () => {
  const s = on(50, 3);
  expect(years.turn(s)).toBe(0);
  s.stage = 'spin';
  s.seat = 2;
  expect(years.turn(s)).toBe(1);
  expect(years.cpu!(s)).toEqual({ type: 'spin' });
});

test('a match reloaded between decisions keeps its position', () => {
  for (const mode of ['solo', 'together'] as const) {
    const s = play(game(2, mode), { type: 'road', to: 1 }).state;
    const moved = play(s, spin, seeded(3)).state;
    const book = empty();
    book.slots[slot('years', mode)] = { state: moved, past: [], at: 5 };
    const loaded = decode(portable(book)!.text, games).slots[slot('years', mode)].state;
    expect(loaded).toEqual(moved);
  }
});

test('the result names who won, and the next match keeps the record', () => {
  const { state } = yearsLastTurn();
  expect(years.valid(state, 'together')).toBe(true);
  expect(years.result(state, 'together')).toBeNull();
  const over = years.move(state, spin);
  expect(years.result(over, 'together')).toMatch(/won/);
  const next = years.restart!(over, 'together');
  expect(next.stage).toBe('setup');
  expect(next.record).toEqual(over.record);
  expect(next.record.games).toBe(1);
});

// A library as an earlier version left it: the old match beside other games.
function oldLibrary(mode: Mode, state: unknown): Library {
  const book = empty();
  book.mode = mode;
  book.slots[slot('years', mode)] = { state, past: [], at: 7 };
  for (const id of ['harbor', 'chess', 'klondike'] as const) {
    const other = games.find((g) => g.id === id)!;
    const m = other.modes.includes(mode) ? mode : other.modes[0];
    book.slots[slot(id, m)] = { state: other.initial(m), past: [], at: 8 };
  }
  return book;
}

for (const [label, { mode, state }] of Object.entries(OLD_YEARS))
  test(`an old Orchard Years save (${label}) loads, is retired and leaves other games alone`, () => {
    const book = oldLibrary(mode, state);
    const text = JSON.stringify(book);
    const imported = decode(text, games); // backup import is all or nothing
    expect(imported).toEqual(book);
    expect(recover(text, games).skipped).toEqual([]);
    expect(Object.keys(imported.slots)).toHaveLength(4);
    expect(years.result(state, mode)).toBe('Orchard Years has new rules');
    expect(years.turn(state)).toBe(0);
    expect(years.move(state, spin)).toBe(state);
    const round = imported.slots[slot('years', mode)];
    expect(step(years, round, mode, spin)).toBe(round);
    const fresh = create(years, mode, round).state as ReturnType<typeof engine.create>;
    expect(fresh.stage).toBe('setup');
    expect(fresh.record).toEqual({ games: 0, wins: 0, best: 0 });
    expect(years.valid(fresh, mode)).toBe(true);
  });

test('an old save shows the new-rules card, mounted or drawn, and nothing to press', () =>
  onPage((page, root) => {
    const { mode, state } = OLD_YEARS['second edition, version 2'];
    const session = years.mountSession!(root as unknown as HTMLElement, state, () => {
      throw Error('an old match must never be saved again');
    });
    expect(root.textContent).toContain('saved with the earlier game');
    expect(page.body.querySelectorAll('button')).toHaveLength(0);
    session.destroy();
    years.render(root as unknown as HTMLElement, state, { mode, busy: false, dispatch() {} });
    expect(root.textContent).toContain('saved with the earlier game');
  }));

test('a future or damaged Orchard Years save is still refused', () => {
  for (const state of [{ version: 9 }, { version: 3 }, { version: 4 }, null, [], 'old'])
    expect(years.valid(state, 'solo')).toBe(false);
});
