import { expect, test } from 'bun:test';
import { lights, pegs, slide, sudoku, mines, puzzles } from '../src/puzzles';
import { pig, shut, dice } from '../src/dice';
import { yacht, points } from '../src/yacht';
import { spider } from '../src/spider';
import { step, create } from '../src/library';

const peers = Array.from({ length: 81 }, (_, i) =>
  Array.from({ length: 81 }, (_, j) => j).filter(
    (j) =>
      i !== j &&
      (Math.floor(i / 9) === Math.floor(j / 9) ||
        i % 9 === j % 9 ||
        (Math.floor(i / 27) === Math.floor(j / 27) && Math.floor((i % 9) / 3) === Math.floor((j % 9) / 3))),
  ),
);
function solutions(grid: number[], limit = 2): number {
  let choice = -1,
    possible: number[] = [];
  for (let i = 0; i < 81; i++)
    if (!grid[i]) {
      const options = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => !peers[i].some((j) => grid[j] === v));
      if (!options.length) return 0;
      if (choice < 0 || possible.length > options.length) {
        choice = i;
        possible = options;
        if (options.length === 1) break;
      }
    }
  if (choice < 0) return 1;
  let n = 0;
  for (const digit of possible) {
    grid[choice] = digit;
    n += solutions(grid, limit - n);
    grid[choice] = 0;
    if (n >= limit) break;
  }
  return n;
}

for (const game of [...puzzles, ...dice, yacht, spider])
  test(`${game.name} valid, unfinished fresh games and malformed imports`, () => {
    for (let i = 0; i < 20; i++) {
      const s = game.initial('solo');
      expect(game.valid(JSON.parse(JSON.stringify(s)), 'solo')).toBe(true);
      expect(game.result(s, 'solo')).toBeNull();
    }
    for (const bad of [null, '', {}, [], { turn: 1, stock: [0] }])
      expect(game.valid(bad, 'solo')).toBe(false);
  });

test('Sudoku randomized puzzles each have a single solution, protected clues, edits and conflicts', () => {
  for (let i = 0; i < 4; i++) {
    const s = sudoku.initial('solo');
    expect(solutions(s.digits)).toBe(1);
    const clue = s.givens.findIndex(Boolean);
    expect(sudoku.move(s, [clue, 0])).toBe(s);
    const j = s.digits.indexOf(0),
      written = sudoku.move(s, [j, 5]);
    expect(sudoku.move(written, [j, 0])).toEqual(s);
  }
  const digits = Array.from(
    '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
    Number,
  );
  const s = { givens: digits.slice(), digits };
  expect(sudoku.result(s, 'solo')).toBeTruthy();
  digits[0] = 4;
  expect(sudoku.result(s, 'solo')).toBeNull();
});

test('Fifteen rejects impossible parity, jumps and duplicate tiles; slides into a win', () => {
  const s = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 15];
  expect(slide.valid(s, 'solo')).toBe(true);
  expect(slide.move(s, 0)).toBe(s);
  expect(slide.valid([2, 1, ...s.slice(2)], 'solo')).toBe(false);
  expect(slide.valid([2, ...s.slice(1)], 'solo')).toBe(false);
  expect(slide.result(slide.move(s, 15), 'solo')).toBeTruthy();
});
test('Lights Out flips a cross, not wrapped edges, and finishes', () => {
  const cross = Array.from({ length: 25 }, (_, i) => +[3, 4, 9].includes(i));
  const s = lights.move(cross, 4);
  expect(s.filter(Boolean)).toHaveLength(0);
  expect(lights.result(s, 'solo')).toBeTruthy();
  expect(lights.move(s, 1)).toBe(s);
});
test('Peg jump consumes the middle marble, diagonal not accepted', () => {
  const s = pegs.initial('solo');
  expect(pegs.move(s, [8, 24])).toBe(s);
  const next = pegs.move(s, [10, 24]);
  expect(next[10] + next[17]).toBe(0);
  expect(next[24]).toBe(1);
  expect(s[10]).toBe(1);
  const last = s.map((x, i) => (x === 2 ? 2 : +[10, 17].includes(i)));
  expect(pegs.result(pegs.move(last, [10, 24]), 'solo')).toContain('win');
});
test('Minesweeper opening is safe, flags protect a square, and win/loss lock the field', () => {
  let s = mines.initial('solo');
  s = mines.move(mines.move(s, -1), 41);
  s = mines.move(mines.move(s, -1), 40);
  expect(s.open).not.toContain(41);
  expect(s.bombs).toHaveLength(10);
  expect(new Set(s.bombs).size).toBe(10);
  expect(s.bombs.some((i) => [30, 31, 32, 39, 40, 41, 48, 49, 50].includes(i))).toBe(false);
  const hit = mines.move(s, s.bombs[0]);
  expect(mines.result(hit, 'solo')).toContain('Mine');
  expect(mines.move(hit, 41)).toBe(hit);
  s = mines.move(mines.move(mines.move(s, -1), 41), -1);
  for (let i = 0; i < 81; i++) if (!s.bombs.includes(i)) s = mines.move(s, i);
  expect(mines.result(s, 'solo')).toContain('cleared');
});
test('Shut the Box checks sums, locked tiles, one-die rule and final score', () => {
  let s = shut.initial('solo');
  expect(shut.move(s, 'one')).toBe(s);
  s = { ...s, dice: [3, 3] };
  expect(shut.move(s, [3, 3])).toBe(s);
  expect(shut.move(s, [1, 2])).toBe(s);
  expect(shut.move(s, [1, 2, 3]).up).toEqual([4, 5, 6, 7, 8, 9]);
  expect(shut.result({ ...s, up: [5] }, 'solo')).toContain('5 points');
  const last = shut.move({ up: [1, 2, 3], dice: [], one: false }, 'one');
  expect(last.one).toBe(true);
  expect(shut.result(shut.move({ ...last, dice: [6] }, [1, 2, 3]), 'solo')).toContain('shut');
});
test('Pig holds to win, with no undo on a dice roll', () => {
  const s = {
    ...pig.initial('solo'),
    scores: [0, 95] as [number, number],
    seat: 1 as const,
    round: 5,
    last: 5,
  };
  expect(pig.cpu!(s)).toBe('hold');
  const done = pig.move(s, 'hold');
  expect(pig.result(done, 'solo')).toBe('Pine wins!');
  expect(pig.move(done, 'roll')).toBe(done);
  expect(step(pig, create(pig, 'solo'), 'solo', 'roll').past).toEqual([]);
});
test('Yacht combinations, kept dice, scoring and all 24 turns', () => {
  expect(points([1, 2, 4, 3, 5], 9)).toBe(30);
  expect(points([6, 4, 2, 3, 5], 10)).toBe(30);
  expect(points([6, 6, 6, 6, 6], 11)).toBe(50);
  expect(points([6, 6, 6, 6, 6], 8)).toBe(0);
  expect(points([5, 5, 5, 5, 3], 7)).toBe(20);
  expect(points([4, 4, 4, 6, 6], 8)).toBe(24);
  let s = yacht.move(yacht.initial('solo'), 'roll');
  const first = s.dice[0];
  s = yacht.move(yacht.move(s, { keep: 0 }), 'roll');
  expect(s.dice[0]).toBe(first);
  for (let i = 0; i < 260 && !yacht.result(s, 'solo'); i++) {
    const n = yacht.move(s, yacht.cpu!({ ...s, sheets: [s.sheets[s.turn ? 0 : 1], s.sheets[s.turn]] }));
    expect(n).not.toBe(s);
    s = n;
    expect(yacht.valid(s, 'solo')).toBe(true);
  }
  expect(yacht.result(s, 'solo')).toBeTruthy();
  expect(s.sheets.flat().filter((v) => v === null)).toHaveLength(0);
});
test('Spider deals 104 cards, validates counts, detects complete runs and rejects illegal deals', () => {
  const s = spider.initial('solo');
  const n = spider.move(s, 'deal');
  expect(s.stock).toHaveLength(50);
  expect(n.stock).toHaveLength(40);
  expect(spider.valid(n, 'solo')).toBe(true);
  const last = {
    sets: 7,
    stock: [],
    cols: Array.from({ length: 10 }, (_, i) => ({
      hidden: [],
      shown: i === 0 ? [0] : i === 1 ? [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] : [],
    })),
  };
  expect(spider.valid(last, 'solo')).toBe(true);
  expect(spider.move(last, 'deal')).toBe(last);
  expect(spider.move(last, [0, 0, 0])).toBe(last);
  const complete = spider.move(last, [0, 0, 1]);
  expect(spider.valid(complete, 'solo')).toBe(true);
  expect(spider.result(complete, 'solo')).toBeTruthy();
});

test('Sudoku rejects impossible fixed clues but accepts mistaken guesses', () => {
  const givens = Array.from(
    '123456780000000009000000000234567891567891234891000000000000000000000000000000000',
    Number,
  );
  expect(givens.filter(Boolean)).toHaveLength(30);
  expect(sudoku.valid({ givens, digits: givens.slice() }, 'solo')).toBe(false);
  const start = sudoku.initial('solo');
  const i = start.givens.indexOf(0);
  const bad = sudoku.move(start, [i, start.givens[peers[i].find((j) => !!start.givens[j])!]]);
  expect(bad).not.toBe(start);
  expect(sudoku.valid(bad, 'solo')).toBe(true);
});
