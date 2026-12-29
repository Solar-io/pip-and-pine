import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty, slot } from '../src/library';
import { valid } from '../src/pebble/save';
import type { State } from '../src/pebble/types';
import { dashV2 } from '../src/relays/dash-v2';
import { camp, roll, table } from './pebble-kit';
import { oldPebble } from './pebble-old';
import { pebbleContest } from './relays-fixtures';

const game = games.find((g) => g.id === 'pebble')!;

test('matches from both earlier games still load, are never played, and a new match starts fresh', () => {
  const second = dashV2.move({ ...dashV2.initial('solo'), die: 2 }, 'A');
  for (const old of [pebbleContest(), second, oldPebble.initial('solo')]) {
    const book = empty();
    const key = slot('pebble', 'solo');
    book.slots[key] = { state: old, past: [], at: 5 };
    expect(decode(JSON.stringify(book), games).slots[key]).toEqual(book.slots[key]);
    expect(game.result(old, 'solo')).toBe('Pebble Dash has new rules');
    expect(game.turn(old)).toBe(0);
    expect(game.move(old, { type: 'roll' })).toBe(old);
    expect(create(game, 'solo', book.slots[key]).state).toMatchObject({ version: 3, stage: 'setup' });
  }
});

test('a new match carries the record', () => {
  const s = { ...game.initial('solo'), record: { games: 4, wins: 2 } };
  expect(game.restart!(s, 'solo').record).toEqual({ games: 4, wins: 2 });
});

test('broken and forged saves are refused', () => {
  const good = roll(table([[3, -1, -1, -1], [7, -1, -1, -1]]), 2).state;
  expect(valid(good, 'solo')).toBeTrue();
  expect(valid(game.initial('together'), 'together')).toBeTrue();
  expect(valid(good, 'together')).toBeFalse();
  const forged: Partial<Record<keyof State, unknown>>[] = [
    { version: 4 },
    { stage: 'fly' },
    { level: 'cruel' },
    { seat: 2 },
    { die: 7 },
    { die: null },
    { stage: 'roll' },
    { stage: 'done', die: null, winner: 0 },
    { winner: 1 },
    { record: { games: 0, wins: 1 } },
    { log: Array(41).fill('x') },
    { log: [{}] },
    { log: ['<img src=x onerror=alert(1)>'] },
    { players: good.players.slice(0, 1) },
    { players: [good.players[0], good.players[0]] },
    { pieces: [camp()] },
    { pieces: [[3, 3, -1, -1], camp()] },
    { pieces: [[32, -1, -1, -1], camp()] },
    { pieces: [[14, -1, -1, -1], [0, -1, -1, -1]] }, // two players on one stone
    { pieces: [[28, 29, 30, 31], camp()] }, // finished but not marked so
  ];
  for (const change of forged) expect(valid({ ...good, ...change }, 'solo')).toBeFalse();
  for (const junk of [null, 3, 'x', [], {}, { log: false }, { version: 2 }]) expect(valid(junk, 'solo')).toBeFalse();
});
