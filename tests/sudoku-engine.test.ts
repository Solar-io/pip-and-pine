import { expect, test } from 'bun:test';
import { grade } from '../scripts/sudoku-grade';
import { layout, solutions } from '../scripts/sudoku-generate';
import { bank } from '../src/sudoku-bank';
import { matchesPuzzle, pickPuzzle } from '../src/sudoku-engine';

test('all printed layouts are distinct even under the permitted Sudoku symmetries', () => {
  expect(bank.length).toBe(4);
  const layouts = new Set<string>();
  for (const tier of bank) {
    expect(tier.length).toBeGreaterThanOrEqual(32);
    for (const grid of tier) {
      expect(grid).toMatch(/^[0-9]{81}$/);
      const signature = layout([...grid].map(Number));
      expect(layouts.has(signature)).toBe(false);
      layouts.add(signature);
    }
  }
});

for (const [level, tier] of bank.entries()) {
  test(`level ${level}: every base has one solution, needs this tier and finishes without guesses`, () => {
    for (const grid of tier) {
      const clues = [...grid].map(Number);
      expect(solutions(clues)).toBe(1);
      expect(grade(clues, level)).toBe(level);
      if (level) expect(grade(clues, level - 1)).toBeNull();
    }
  });

  test(`level ${level}: transforms preserve layout, logical difficulty and uniqueness`, () => {
    let last: number[] | undefined;
    for (let i = 0; i < 32; i++) {
      const { givens, ticket } = pickPuzzle(level, last);
      expect(ticket[0]).not.toBe(last?.[0]);
      expect(layout(givens)).toBe(layout([...tier[ticket[0]]].map(Number)));
      expect(grade(givens)).toBe(level);
      expect(solutions(givens)).toBe(1);
      const [saved, printed] = JSON.parse(JSON.stringify([ticket, givens]));
      expect(matchesPuzzle(level, saved, printed)).toBe(true);
      expect(matchesPuzzle((level + 1) % 4, saved, printed)).toBe(false);
      last = ticket;
    }
  });
}

test('independent search rejects contradictions and caps ambiguous counts at two', () => {
  const grid = Array(81).fill(0);
  expect(solutions(grid)).toBe(2);
  grid[0] = grid[10] = 1;
  expect(solutions(grid)).toBe(0);
});

test('restore rejects oversized, sparse, malformed and out-of-range tickets and changed clues', () => {
  const { ticket, givens } = pickPuzzle(0);
  for (const bad of [
    null,
    {},
    false,
    0,
    ticket.join(''),
    Array(5),
    ticket.slice(1),
    [...ticket, 0],
    Array(10000),
  ]) {
    expect(matchesPuzzle(0, bad, givens)).toBe(false);
  }
  for (const [i, limit] of [bank[0].length, 1296, 1296, 362880, 2].entries()) {
    for (const value of [-1, limit, 0.1, NaN, Infinity, null, '0', false, [], {}]) {
      const bad: unknown[] = ticket.slice();
      bad[i] = value;
      expect(matchesPuzzle(0, bad, givens)).toBe(false);
    }
  }
  for (const level of [-1, 4, 0.5, NaN, Infinity]) {
    expect(matchesPuzzle(level, ticket, givens)).toBe(false);
    expect(() => pickPuzzle(level)).toThrow(RangeError);
  }
  for (const bad of [Array(81), givens.slice(1), [...givens, 0]])
    expect(matchesPuzzle(0, ticket, bad)).toBe(false);
  for (let i = 0; i < 81; i++) {
    const altered = givens.slice();
    altered[i] = givens[i] ? 0 : 1;
    expect(matchesPuzzle(0, ticket, altered)).toBe(false);
  }
});
