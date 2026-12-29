import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty, portable, slot } from '../src/library';
import { switchbackPost } from '../src/post/game';
import { engine } from '../src/post/engine';
import type { State } from '../src/post/types';
import { game, holding, move, seeded } from './post-kit';

const post = games.find((g) => g.id === 'post')!;

test('the shelf opens the new Switchback Post in solo and Together', () => {
  expect(post).toBe(switchbackPost);
  expect(post.modes).toEqual(['solo', 'together']);
  expect([post.noUndo, post.privateHands]).toEqual([true, undefined]);
  expect([typeof post.mountSession, typeof post.preferences]).toEqual(['function', 'function']);
  expect(post.rules.join(' ').split(/\s+/).length).toBeLessThan(180);
  for (const mode of ['solo', 'together'] as const) {
    const s = create(post, mode).state as State;
    expect([s.version, s.stage]).toEqual([4, 'setup']);
    const under = post.move(s, { type: 'begin', pieces: ['owl', 'goat'], level: 'relaxed' });
    expect(under.players).toHaveLength(2);
    expect(post.valid(JSON.parse(JSON.stringify(under)), mode)).toBe(true);
    expect(post.result(under, mode)).toBeNull();
  }
});

test('the app treats every seat but the first as the computer', () => {
  const s = game(3);
  expect(post.turn(s)).toBe(0);
  s.seat = 2;
  expect(post.turn(s)).toBe(1);
  expect(post.cpu!(s)).toEqual({ type: 'draw' });
});

test('old matches are kept, shown as finished, never played, and records start over', () => {
  for (const old of [{ deck: [0, 1], log: [] }, { version: 2, teams: [] }, { version: 3, seat: 1 }]) {
    const book = empty();
    book.slots[slot('post', 'solo')] = { state: old, past: [], at: 5 };
    const loaded = decode(portable(book)!.text, games).slots[slot('post', 'solo')];
    expect(loaded.state).toEqual(old);
    expect(post.result(loaded.state, 'solo')).toBe('Switchback Post has new rules');
    expect(post.turn(loaded.state)).toBe(0);
    expect(post.move(loaded.state, { type: 'draw' })).toBe(loaded.state);
    const fresh = create(post, 'solo', loaded).state as State;
    expect([fresh.stage, fresh.record]).toEqual(['setup', { games: 0, wins: 0 }]);
  }
});

test('the result names who won, and the next match keeps the record', () => {
  const won = move(holding([[64, 64, 60], [30, 0, 0]], '5'), 'w2:5').state;
  expect(post.result(won, 'solo')).toBe('You won: all three couriers delivered.');
  const next = create(post, 'solo', { state: won, past: [], at: 1 }).state as State;
  expect([next.stage, next.record]).toEqual(['setup', { games: 1, wins: 1 }]);
});

test('a match reloaded between draw and move keeps the same card', () => {
  for (const mode of ['solo', 'together'] as const) {
    const drawn = engine.act(game(2, mode), { type: 'draw' }, seeded(3)).state;
    const book = empty();
    book.slots[slot('post', mode)] = { state: drawn, past: [], at: 5 };
    const loaded = decode(portable(book)!.text, games).slots[slot('post', mode)].state;
    expect(loaded).toEqual(drawn);
    expect(post.move(loaded, { type: 'draw' })).toBe(loaded);
  }
});
