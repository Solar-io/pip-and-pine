import { matchesPuzzle, pickPuzzle } from './sudoku-engine';

export const levels = ['Easy', 'Medium', 'Hard', 'Expert'] as const;
// The original v1 snapshots only have givens and digits. They keep their own
// grid until a new game, even after the player adds notes to a restored save.
export interface Sudoku {
  givens: number[];
  digits: number[];
  level?: number;
  ticket?: number[];
  notes?: number[];
  wins?: number[];
}
export type SudokuAction = [number, number] | ['note', number, number] | ['level', number];

const cells = Array.from({ length: 81 }, (_, i) => i);
const box = (i: number) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
export const peers = cells.map((i) =>
  cells.filter(
    (j) => i !== j && (i % 9 === j % 9 || Math.floor(i / 9) === Math.floor(j / 9) || box(i) === box(j)),
  ),
);
export const conflict = (s: Sudoku, i: number) =>
  !!s.digits[i] && peers[i].some((j) => s.digits[i] === s.digits[j]);
export const solved = (s: Sudoku) => s.digits.every((v, i) => v && !conflict(s, i));
export const remaining = (s: Sudoku, digit: number) =>
  Math.max(0, 9 - s.digits.filter((v) => v === digit).length);
export const goal = (wins: number) => (wins < 1 ? 1 : wins < 5 ? 5 : 10 * (1 + Math.floor(wins / 10)));
const emptyNotes = (): number[] => Array(81).fill(0);
const emptyRecord = () => levels.map(() => 0);

export function newSudoku(previous?: Sudoku, level = previous?.level ?? 0): Sudoku {
  const { givens, ticket } = pickPuzzle(level, previous?.ticket);
  const wins = previous?.wins?.slice() ?? emptyRecord();
  if (previous && !previous.wins && solved(previous)) wins[0] = 1;
  return { givens, ticket, level, digits: givens.slice(), notes: emptyNotes(), wins };
}

// Old grids were uniquely solvable by naked singles alone. Each pass must
// remove a blank. Don't branch on guesses or run a generator on an import.
function legacyGrid(givens: number[]): boolean {
  if (givens.filter(Boolean).length !== 30) return false;
  const grid = givens.slice();
  if (grid.some((v, i) => v && peers[i].some((j) => grid[j] === v))) return false;
  let blanks = 51;
  while (blanks) {
    const before = blanks;
    for (const i of cells) {
      if (grid[i]) continue;
      let mask = 0x1ff;
      for (const j of peers[i]) if (grid[j]) mask &= ~(1 << (grid[j] - 1));
      if (!mask) return false;
      if (!(mask & (mask - 1))) {
        grid[i] = 32 - Math.clz32(mask);
        blanks--;
      }
    }
    if (before === blanks) return false;
  }
  return true;
}
const integer = (n: unknown, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;
const vector = (a: unknown, size: number, max: number): a is number[] =>
  Array.isArray(a) && a.length === size && a.every((n) => integer(n, max));

export function validSudoku(x: unknown): boolean {
  const s = x as Sudoku;
  if (
    !s ||
    !vector(s.givens, 81, 9) ||
    !vector(s.digits, 81, 9) ||
    !s.givens.every((v, i) => !v || s.digits[i] === v)
  )
    return false;
  const legacy = s.level === undefined && s.ticket === undefined;
  if (!legacy || s.notes !== undefined || s.wins !== undefined) {
    if (
      !vector(s.notes, 81, 511) ||
      !s.notes.every((m, i) => !m || !s.digits[i]) ||
      !vector(s.wins, levels.length, Number.MAX_SAFE_INTEGER)
    )
      return false;
  }
  // A terminal move credits this difficulty in the same snapshot. Only a
  // pre-record v1 finish can legitimately lack that credit.
  if (!legacy && !integer(s.level, levels.length - 1)) return false;
  if (s.wins && solved(s) && !s.wins[s.level ?? 0]) return false;
  return legacy ? legacyGrid(s.givens) : matchesPuzzle(s.level!, s.ticket, s.givens);
}

export function editSudoku(s: Sudoku, action: SudokuAction): Sudoku {
  if (!Array.isArray(action) || solved(s)) return s;
  if (action[0] === 'level') {
    return action.length === 2 && integer(action[1], levels.length - 1) ? newSudoku(s, action[1]) : s;
  }
  const pencil = action[0] === 'note';
  const [i, v] = pencil ? [action[1], action[2]] : action;
  if (action.length !== (pencil ? 3 : 2) || !integer(i, 80) || !integer(v, 9) || s.givens[i]) return s;
  const notes = s.notes?.slice() ?? emptyNotes();
  const wins = s.wins ?? emptyRecord();
  if (pencil) {
    if (!v || s.digits[i]) return s;
    notes[i] ^= 1 << (v - 1);
    return { ...s, notes, wins };
  }
  if (s.digits[i] === v && !notes[i]) return s;
  // Clearing or replacing a cell is a single undoable change. Other pencil
  // marks are the player's own reasoning, not computed candidate lists.
  notes[i] = 0;
  const digits = s.digits.slice();
  digits[i] = v;
  const next = { ...s, digits, notes, wins };
  if (solved(next)) {
    const level = s.level ?? 0;
    next.wins = wins.slice();
    next.wins[level] = Math.min(Number.MAX_SAFE_INTEGER, wins[level] + 1);
  }
  return next;
}
