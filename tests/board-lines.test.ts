import { expect, test } from 'bun:test';
import { four, fourReply, reversi, reversiReply } from '../src/boards';
import { dots, dotsReply } from '../src/strategy/dots';
import { gomoku, gomokuReply } from '../src/strategy/lines';
import type { Board, State } from '../src/strategy/core';

function play<S extends State>(game: Board<S>, actions: number[]) {
  const s = actions.reduce(game.move, game.initial('solo'));
  expect(s.history).toEqual(actions);
  expect(s.turn).toBe(1);
  return s;
}

function exercise<S extends State>(game: Board<S>, reply: (s: S, level: 'easy' | 'normal', random: () => number) => number) {
  for (const level of ['easy', 'normal'] as const) {
    test(`${game.name} ${level}: reproducible legal replies through a full game`, () => {
      let s = game.initial('solo');
      while (!game.result(s, 'solo')) {
        const before = structuredClone(s);
        const random = () => (s.history.length * 0.37) % 1;
        const action = s.turn ? reply(s, level, random) : s.cells.findIndex((_, i) => game.move(s, i) !== s);
        if (s.turn) expect(reply(before, level, random)).toBe(action);
        expect(s).toEqual(before);
        const next = game.move(s, action);
        expect(next).not.toBe(s);
        s = next;
      }
      expect(game.valid(s, 'solo')).toBe(true);
    });
    test(`${game.name} ${level}: opening varies with the supplied draw`, () => {
      const start = game.initial('solo');
      const s = play(game, [start.cells.findIndex((_, i) => game.move(start, i) !== start)]);
      const choices = Array.from({ length: 20 }, (_, i) => reply(s, level, () => i / 20));
      expect(new Set(choices).size).toBeGreaterThan(1);
    });
  }
}
exercise(four, fourReply);
exercise(reversi, reversiReply);
exercise(gomoku, gomokuReply);
exercise(dots, dotsReply);

for (const level of ['easy', 'normal'] as const) {
  test(`${level}: finish a line even when the opponent also threatens to win`, () => {
    expect(fourReply(play(four, [0,1,0,1,0,1,2]), level, () => 0.99)).toBe(1);
    expect(gomokuReply(play(gomoku, [0,13,1,14,2,15,3,16,80]), level, () => 0.99)).toBe(17);
  });
  test(`${level}: close both boxes and retain the turn`, () => {
    const s = play(dots, [0,1,4,5,20,22,39]);
    const next = dots.move(s, dotsReply(s, level, () => 0));
    expect(next.cells.slice(40,42)).toEqual([2,2]);
    expect(next.turn).toBe(1);
  });
}

test('Gomoku: prevent the open three before either end becomes a forced win', () => {
  const row = play(gomoku, [84,116,85,60,83]);
  for (const roll of [0, 0.5, 0.99]) {
    expect([82,86]).toContain(gomokuReply(row, 'normal', () => roll));
  }
  // A broken three needs the gap, not a random end.
  const split = play(gomoku, [84,116,85,60,87]);
  expect(gomokuReply(split, 'normal', () => 0.1)).toBe(86);
});

test('Normal spots threats, corners and safe edges', () => {
  expect(fourReply(play(four, [0,0,1,1,2]), 'normal', () => 0)).toBe(3);
  expect(gomokuReply(play(gomoku, [0,13,14,26,28,39,42]), 'normal', () => 0)).toBe(56);
  expect(reversiReply(play(reversi, [19,18,17,9,1]), 'normal', () => 0)).toBe(0);
  const s = play(dots, [0,4,1]);
  expect([5,20,21]).not.toContain(dotsReply(s, 'normal', () => 0));
});
