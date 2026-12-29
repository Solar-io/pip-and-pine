import { expect, test } from 'bun:test';
import { current } from '../src/years/save';
import type { State } from '../src/years/types';
import { engine, game, play, seeded } from './years-kit';

const match = (seed: number, players: number, check: (s: State) => void) => {
  const random = seeded(seed);
  let s = game(players);
  for (let step = 0; step < 600 && s.stage !== 'done'; step++) {
    check(s);
    s = play(s, engine.choose(s, random), random).state;
  }
  return s;
};

test('rivals finish every match, and every position replays and reloads', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const end = match(seed, 2 + (seed % 3), (s) => expect(current(JSON.parse(JSON.stringify(s)), 'solo')).toBe(true));
    expect([end.stage, current(end, 'solo')]).toEqual(['done', true]);
  }
});

test('a rival decides without the order of the deck', () => {
  for (let seed = 1; seed <= 20; seed++)
    match(seed, 4, (s) => {
      const stacked = { ...s, deck: [...s.deck].reverse() };
      expect(engine.choose(stacked, seeded(5))).toEqual(engine.choose(s, seeded(5)));
    });
});
