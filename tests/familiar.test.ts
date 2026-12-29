import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty, slot, step } from '../src/library';
import { pebbleContest } from './relays-fixtures';
import { pebble } from '../src/relays/pebble';
import { oldPebble } from './pebble-old';

for (const old of [pebble]) {
  const g = oldPebble;
  const latest = 2;
  test(`${old.name}: start directly with a roll; keep the pending choice`, () => {
    const s = g.initial('solo');
    expect(s.version).toBe(latest);
    expect(g.rules.join(' ').split(/\s+/).length).toBeLessThan(160);
    const pending = g.move(s, 'roll');
    expect(pending).not.toBe(s);
    expect(g.valid(JSON.parse(JSON.stringify(pending)), 'solo')).toBe(true);
    expect(g.move(pending, 'roll')).toBe(pending);
    expect(g.rulesFor!(pending)).toEqual(g.rules);
    for (const version of [0, 1, '2', 3, 4, null]) expect(g.valid({ ...s, version }, 'solo')).toBe(false);
  });
  test(`${old.name}: 0.9.2 resumes unchanged; only New game switches rules`, () => {
    const book = empty();
    const key = slot(g.id, 'together');
    const state = pebbleContest();
    book.slots[key] = { state, past: [], at: 99 };
    const saved = decode(JSON.stringify(book), games).slots[key];
    expect(saved).toEqual(book.slots[key]);
    expect(g.rulesFor!(saved.state)).toEqual(old.rules);
    expect(g.valid({ ...state, version: 2 }, 'together')).toBe(false);
    expect(g.valid({ ...state, version: 9 }, 'together')).toBe(false);
    const next = step(g, saved, 'together', g.cpu!(saved.state));
    expect(next).not.toBe(saved);
    expect(old.valid(next.state, 'together')).toBe(true);
    expect(create(g, 'together', next).state).toEqual(expect.objectContaining({ version: latest }));
  });
}
