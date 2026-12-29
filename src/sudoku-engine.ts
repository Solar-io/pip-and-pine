import { bank } from './sudoku-bank';

// Persist ranks, not a PRNG seed. Each axis has one permutation of its three
// bands/stacks and three independent permutations of the rows/columns inside.
const axes = 6 ** 4;
const labels = 362880; // 9!
const draw = (n: number) => Math.floor(Math.random() * n);
const validLevel = (level: number) => Number.isInteger(level) && level >= 0 && level < bank.length;

function permutation(n: number, rank: number) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n; i > 1; i--) {
    const j = rank % i;
    [order[i - 1], order[j]] = [order[j], order[i - 1]];
    rank = Math.floor(rank / i);
  }
  return order;
}

function axis(rank: number) {
  return permutation(3, rank % 6).flatMap((band) => {
    rank = Math.floor(rank / 6);
    return permutation(3, rank % 6).map((offset) => band * 3 + offset);
  });
}

function transform(grid: string, ticket: number[]) {
  const rows = axis(ticket[1]),
    cols = axis(ticket[2]);
  const digits = [0, ...permutation(9, ticket[3]).map((n) => n + 1)];
  return rows.flatMap((r) => cols.map((c) => digits[Number(grid[ticket[4] ? c * 9 + r : r * 9 + c])]));
}

export function pickPuzzle(level: number, avoid?: number[]): { givens: number[]; ticket: number[] } {
  if (!validLevel(level)) throw new RangeError('Unknown Sudoku level');
  const tier = bank[level];
  const last = avoid?.[0];
  const skip = last !== undefined && Number.isInteger(last) && last >= 0 && last < tier.length;
  let base = draw(tier.length - Number(skip));
  if (skip && base >= last) base++;
  const ticket = [base, draw(axes), draw(axes), draw(labels), draw(2)];
  return { givens: transform(tier[base], ticket), ticket };
}

// Untrusted JSON: check all dimensions before indexing the bank. Compare only
// the printed clues; editable guesses and the solution are never needed here.
export function matchesPuzzle(level: number, ticket: unknown, givens: number[]): boolean {
  if (
    !validLevel(level) ||
    !Array.isArray(ticket) ||
    ticket.length !== 5 ||
    !Array.isArray(givens) ||
    givens.length !== 81
  )
    return false;
  const limits = [bank[level].length, axes, axes, labels, 2];
  if (!limits.every((limit, i) => Number.isInteger(ticket[i]) && ticket[i] >= 0 && ticket[i] < limit))
    return false;
  return transform(bank[level][ticket[0]], ticket).every((value, i) => value === givens[i]);
}
