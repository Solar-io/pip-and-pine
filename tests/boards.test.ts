import { describe, expect, test } from 'bun:test';
import { boards } from '../src/boards';
import type { Game } from '../src/contract';

const [four, reversi, kalah] = boards;
function play(game: Game, moves: number[]) {
  let state = game.initial('together');
  for (const action of moves) {
    const next = game.move(state, action);
    expect(next).not.toBe(state);
    state = next;
  }
  return state;
}
const columns = (moves: string) => play(four, [...moves].map(Number));

test('board contract: both modes and stable listing order', () => {
  expect(boards.map(g => g.id)).toEqual(['four', 'reversi', 'kalah']);
  for (const game of boards) {
    expect(game.modes).toEqual(['solo', 'together']);
    expect(game.turn(game.initial('solo'))).toBe(0);
  }
});

for (const game of boards) {
  test(`${game.name}: reject malformed moves and forged imports`, () => {
    const s = game.initial('solo');
    for (const bad of [-1, 64, 1.5, '1', null, NaN, {}, [0]]) expect(game.move(s, bad)).toBe(s);
    for (const bad of [null, false, [], {}, { ...s, turn: 1 }, { ...s, cells: [] },
      { ...s, cells: s.cells.map(() => 2) }, { ...s, last: 99 }, { ...s, extra: 1 },
      { ...s, history: ['1'] }, { ...s, history: [-1] }, { ...s, history: Array(10000).fill(0) }]) {
      expect(game.valid(bad, 'solo')).toBe(false);
    }
  });
  test(`${game.name}: legal CPU replies to completion, immutable moves and validated JSON`, () => {
    let s = game.initial('solo');
    for (let step = 0; step < 512; step++) {
      const json = JSON.stringify(s);
      expect(game.valid(JSON.parse(json), 'solo')).toBe(true);
      if (game.result(s, 'solo')) {
        for (let i = 0; i < 64; i++) expect(game.move(s, i)).toBe(s);
        expect(game.valid({ ...s, history: [...s.history, 0] }, 'solo')).toBe(false);
        return;
      }
      const move = game.turn(s) ? game.cpu!(s) : s.cells.findIndex((_: number, i: number) => game.move(s, i) !== s);
      const next = game.move(s, move);
      expect(next).not.toBe(s);
      expect(JSON.stringify(s)).toBe(json);
      s = next;
    }
    throw Error('game did not finish');
  });
}

describe('Four in a Row', () => {
  test('gravity, full columns and four axes without edge wrap', () => {
    const s = columns('000000');
    expect(s.last).toBe(0);
    expect(four.move(s, 0)).toBe(s);
    for (const seq of ['0011223', '0101010', '01123223353', '65543443313']) {
      expect(four.result(columns(seq), 'together')).toContain('Player 1');
    }
    expect(four.result(columns('5060012'), 'solo')).toBeNull();
  });
  test('full grid draw and no post-win imports', () => {
    expect(four.result(columns('541246433624030434033556222050511201156661'), 'solo')).toMatch(/draw/i);
    const s = columns('0101010');
    expect(four.valid({ ...s, history: [...s.history, 2] }, 'solo')).toBe(false);
  });
  test('computer wins first, otherwise blocks an immediate threat', () => {
    expect(four.cpu!(columns('0101012'))).toBe(1);
    expect(four.cpu!(columns('00112'))).toBe(3);
    expect(four.cpu!(columns('01010'))).toBe(0);
  });
});

describe('Reversi', () => {
  test('only bracket moves, no wrapping, flips in multiple directions', () => {
    const s = reversi.initial('solo');
    expect(s.cells.map((_: number, i: number) => i).filter((i: number) => reversi.move(s, i) !== s)).toEqual([19, 26, 37, 44]);
    const next = play(reversi, [19,18,17,9,1,0,26,2,10,11,3]);
    expect([10, 11].map(i => next.cells[i])).toEqual([1, 1]);
    expect(reversi.move(next, 3)).toBe(next);
  });
  test('computer claims an available corner', () => {
    expect(reversi.cpu!(play(reversi, [19, 18, 17, 9, 1]))).toBe(0);
  });
  test('neither seat can play when one color disappears, even on an open grid', () => {
    const s = play(reversi, [37,45,19,20,21,38,39,29,53]);
    expect(s.cells.includes(0)).toBe(true);
    expect(reversi.result(s, 'solo')).toContain('13–0');
    expect(reversi.valid(s, 'together')).toBe(true);
  });
  test('forced passes let the same seat play again', () => {
    const s = play(reversi, [19,18,17,9,1,0,26,2,10,11,3,4,8,16,37,12,5,6]);
    expect(reversi.turn(s)).toBe(1);
    expect(reversi.result(s, 'solo')).toBeNull();
    expect(reversi.turn(reversi.move(s, 13))).toBe(1);
    expect(reversi.valid({ ...s, turn: 0 }, 'solo')).toBe(false);
  });
});

describe('Mancala', () => {
  test('sow counterclockwise, skip the opposing store, earn a bonus turn', () => {
    const s = play(kalah, [2]);
    expect(s.cells).toEqual([4,4,0,5,5,5,1,4,4,4,4,4,4,0]);
    expect(kalah.turn(s)).toBe(0);
    for (const pit of [2, 6, 7, 13, 14]) expect(kalah.move(s, pit)).toBe(s);
    expect(play(kalah, [5,12]).cells).toEqual([5,5,5,4,4,0,1,5,5,5,4,4,0,1]);
  });
  test('computer sets up a winning sweep instead of taking an extra turn', () => {
    const s = play(kalah, [0,7,1,2,7,3,7,4]);
    expect(kalah.cpu!(s)).toBe(7);
    expect(kalah.result(play(kalah, [...s.history, 7, 5]), 'solo')).toContain('Computer');
  });
  test('capture the last stone and those opposite into your own store', () => {
    const s = play(kalah, [3,9,11,5,9,0]);
    expect(s.cells).toEqual([0,6,6,1,6,0,9,0,5,0,7,0,6,2]);
  });
  test('sweep remaining stones, score a win or tie', () => {
    const s = play(kalah, [0,7,1,2,7,3,7,4,7,5]);
    expect(s.cells).toEqual([0,0,0,0,0,0,12,0,0,0,0,0,0,36]);
    expect(kalah.result(s, 'solo')).toContain('Computer');
    const draw = play(kalah, [5,12,4,11,5,3,12,10,5,4,12,11,2,9,5,4,12,11,3,10]);
    expect(kalah.result(draw, 'together')).toMatch(/draw/i);
  });
});
