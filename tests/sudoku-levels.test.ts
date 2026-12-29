import { expect, test } from 'bun:test';
import type { Game } from '../src/contract';
import { create, decode, empty, HISTORY, step, undo, type Round } from '../src/library';
import { sudoku } from '../src/puzzles';
import { goal, peers, remaining, type Sudoku } from '../src/sudoku-model';

const game: Game = sudoku;

test('Sudoku counts include mistakes but not pencil marks, and goals advance separately', () => {
  const s = old();
  const n = remaining(s, 5);
  const marked = sudoku.move(s, ['note', 2, 5]);
  expect(remaining(marked, 5)).toBe(n);
  expect(remaining(sudoku.move(marked, [2, 5]), 5)).toBe(n - 1);
  expect(remaining({ ...s, digits: Array(81).fill(5) }, 5)).toBe(0);
  expect([0, 1, 4, 5, 9, 10, 20].map(goal)).toEqual([1, 5, 5, 10, 10, 20, 30]);
});

// Drive the same move path as the keypad. Solve only in this test, from the
// displayed clues, so an Expert win does not depend on a saved answer key.
function fill(grid: number[]): boolean {
  let cell = -1;
  let options: number[] = [];
  for (let i = 0; i < 81; i++) {
    if (grid[i]) continue;
    const choices = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !peers[i].some((j) => grid[j] === d));
    if (!choices.length) return false;
    if (cell < 0 || choices.length < options.length) {
      cell = i;
      options = choices;
    }
  }
  if (cell < 0) return true;
  for (const d of options) {
    grid[cell] = d;
    if (fill(grid)) return true;
  }
  grid[cell] = 0;
  return false;
}

test('Sudoku rolls all four completed levels into a portable record without double credit', () => {
  let round = create(game, 'solo');
  const wins = [0, 0, 0, 0];
  for (const level of [2, 0, 3, 1]) {
    round = play(round, ['level', level]);
    const { givens } = round.state as Sudoku;
    const solution = givens.slice();
    expect(fill(solution)).toBe(true);
    for (const [i, d] of solution.entries()) if (!givens[i]) round = play(round, [i, d]);
    expect(game.result(round.state, 'solo')).toBeTruthy();
    expect((undo(round).state as Sudoku).wins).toEqual(wins);
    wins[level]++;
    expect((restore(round).state as Sudoku).wins).toEqual(wins);
    round = create(game, 'solo', round);
    expect((round.state as Sudoku).wins).toEqual(wins);
  }
});
const old = () => {
  const givens = Array.from(
    '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
    Number,
  );
  return { givens, digits: givens.slice() };
};
const legacy = (): Round => ({ state: old(), past: [], at: 1 });
const restore = (round: Round) => {
  const book = empty();
  book.slots['solo:sudoku'] = round;
  return decode(JSON.stringify(book), [game]).slots['solo:sudoku'];
};
const play = (r: Round, a: unknown) => step(game, r, 'solo', a);

test('Sudoku starts a rated Easy grid and restarts at the selected difficulty without answers', () => {
  const start = game.initial('solo');
  expect(start.level).toBe(0);
  expect(Object.keys(start).sort()).toEqual(['digits', 'givens', 'level', 'notes', 'ticket', 'wins']);
  for (const level of [1, 2, 3, 0]) {
    const state = game.move(start, ['level', level]);
    expect(state.level).toBe(level);
    expect(state.digits).toEqual(state.givens);
    expect(state.givens).not.toEqual(start.givens);
    expect(game.valid(state, 'solo')).toBe(true);
    const fresh = game.restart!(state, 'solo');
    expect(fresh.level).toBe(level);
    expect(fresh.givens).not.toEqual(state.givens);
    expect(fresh.wins).toEqual([0, 0, 0, 0]);
  }
});

test('Sudoku pencil toggles and local erase survive a mixed legacy v1 history', () => {
  const before = restore(legacy());
  const one = play(before, ['note', 2, 1]);
  expect(one).not.toBe(before);
  const two = play(one, ['note', 2, 9]);
  const marked = play(two, ['note', 3, 1]);
  expect((marked.state as any).notes.slice(2, 4)).toEqual([257, 1]);
  expect((play(two, ['note', 2, 1]).state as any).notes[2]).toBe(256);
  expect((play(two, [2, 0]).state as any).notes[2]).toBe(0);
  const placed = play(marked, [2, 1]);
  expect((placed.state as any).notes.slice(2, 4)).toEqual([0, 1]);
  expect(play(placed, ['note', 2, 4])).toBe(placed);
  expect(undo(restore(placed)).state).toEqual(marked.state);
  expect(undo(restore(one)).state).toEqual(old());
  const switched = play(marked, ['level', 3]);
  expect((switched.state as any).notes.every((m: number) => !m)).toBe(true);
  expect(undo(restore(switched)).state).toEqual(marked.state);
});

test('Sudoku records a finish exactly once, reverses credit on Undo and retains it on replay', () => {
  const state = old();
  state.digits = Array.from(
    '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
    Number,
  );
  state.digits[2] = 0;
  const r = restore({ ...legacy(), state });
  const wrong = play(r, [2, 5]);
  expect(game.result(restore(wrong).state, 'solo')).toBeNull();
  const finish = restore(play(wrong, [2, 4]));
  expect((finish.state as any).wins).toEqual([1, 0, 0, 0]);
  expect(game.result(finish.state, 'solo')).toBeTruthy();
  expect(game.move(finish.state, [2, 0])).toBe(finish.state);
  expect(undo(finish).state).toEqual(wrong.state);
  expect(play(undo(finish), [2, 4]).state).toEqual(finish.state);
  const next = create(game, 'solo', finish);
  expect(next.past).toEqual([]);
  expect((play(next, ['level', 2]).state as any).wins).toEqual([1, 0, 0, 0]);
});

test('Sudoku rejects zero-credit completions but carries completed pre-record v1 saves forward', () => {
  const puzzle = game.move(game.initial('solo'), ['level', 3]);
  expect(fill(puzzle.digits)).toBe(true);
  puzzle.wins = [1, 2, 3, 0];
  expect(() => restore({ ...legacy(), state: puzzle })).toThrow('Invalid game in backup.');
  puzzle.wins[3] = 1;
  expect(restore({ ...legacy(), state: puzzle }).state).toEqual(puzzle);
  const original = old();
  expect(fill(original.digits)).toBe(true);
  const completed = restore({ ...legacy(), state: original });
  expect(game.restart!(completed.state, 'solo').wins).toEqual([1, 0, 0, 0]);
});

test('Sudoku rejects corrupt labels, marks, records and fixed clues even deep in history', () => {
  const s = game.initial('solo');
  const notes = Array(81).fill(0);
  notes[s.givens.findIndex(Boolean)] = 1;
  const clue = s.givens.slice();
  clue[clue.findIndex(Boolean)] = 0;
  for (const change of [
    { level: 3 },
    { level: -1 },
    { givens: clue },
    { notes },
    { notes: Array(81).fill(512) },
    { notes: [] },
    { wins: [0, 0, -1, 0] },
    { wins: [0, 0, 1.5, 0] },
    { wins: [0, 0, 0] },
    { ticket: null },
    { ticket: [1, 2] },
    { ticket: Array(10000).fill(0) },
  ]) {
    const invalid = { ...s, ...change };
    expect(game.valid(invalid, 'solo')).toBe(false);
    expect(() => restore({ state: s, past: [invalid, s], at: 1 })).toThrow();
  }
  expect(game.valid({ ...old(), level: 3 }, 'solo')).toBe(false);
  expect(game.valid({ ...old(), givens: Array(81).fill(0) }, 'solo')).toBe(false);
});

test('Sudoku clues, empty erases and malformed edits never consume Undo', () => {
  const r = legacy();
  for (const a of [
    [0, 0],
    [2, 0],
    ['note', 0, 5],
    ['note', 2, 0],
    ['note', 2, 10],
    ['note', 81, 5],
    ['level', 4],
    ['level', 1.5],
    [-1, 4],
    [2, 11],
    [2, 1, 3],
    [],
    null,
  ])
    expect(play(r, a)).toBe(r);
});

test('Sudoku validates a full Expert history without generating a replacement or searching for answers', () => {
  const state = game.move(game.initial('solo'), ['level', 3]);
  expect(state.level).toBe(3);
  const round = { state, past: Array(HISTORY).fill(state), at: 1 };
  const start = performance.now();
  expect(restore(round).past).toHaveLength(HISTORY);
  expect(performance.now() - start).toBeLessThan(500);
});
