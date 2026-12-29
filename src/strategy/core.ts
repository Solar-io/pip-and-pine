import type { Game, Mode, Seat } from '../contract';

// 0 is empty. Seat 0 owns 1 and 3 (king), seat 1 owns 2 and 4.
export interface State {
  cells: number[];
  turn: Seat;
  history: number[];
}
export type Board<S extends State = State> = Game<S, number>;
export const other = (turn: Seat): Seat => turn ? 0 : 1;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const start = (n: number): State => ({ cells: Array(n).fill(0), turn: 0, history: [] });
export const count = (cells: number[], piece: number) => cells.filter(c => c === piece).length;
export const player = (seat: Seat, mode: Mode) => mode === 'solo' ? seat ? 'Computer' : 'You' : `Player ${seat + 1}`;
export const winner = (seat: Seat, mode: Mode) => player(seat, mode) + (mode === 'solo' && !seat ? ' win!' : ' wins!');
export const coordinate = (i: number, width: number) => String.fromCharCode(65 + i % width) + (1 + Math.floor(i / width));
export const controls = 'Tap a spot. Keyboard: use Tab or the arrows, then Enter or Space.';

// Replay only bounded, legal histories. Compare every field (including pending
// decisions and repetition records), irrespective of JSON key order.
export function validated<S extends State>(initial: () => S, move: Board<S>['move'], limit: number) {
  return (value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const s = value as S;
    let state = initial();
    if (!Array.isArray(s.history) || s.history.length > limit || !Array.isArray(s.cells) ||
        s.cells.length !== state.cells.length || Object.keys(s).length !== Object.keys(state).length) return false;
    for (const action of s.history) {
      if (!Number.isInteger(action)) return false;
      const next = move(state, action);
      if (next === state) return false;
      state = next;
    }
    return Object.keys(state).every(key => {
      if (!Object.hasOwn(s, key)) return false;
      const expected = state[key as keyof S], actual = s[key as keyof S];
      if (!Array.isArray(expected)) return expected === actual;
      return Array.isArray(actual) && expected.length === actual.length && expected.every((v, i) => v === actual[i]);
    });
  };
}

// Seat 1 maximizes. Captures can leave the same side to play at the next ply.
export function search<S extends State>(state: S, choices: (s: S) => number[], move: Board<S>['move'],
    depth: number, evaluate: (s: S) => number) {
  let pick = -1;
  function visit(s: S, left: number, alpha: number, beta: number): number {
    if (!left) return evaluate(s);
    let best = s.turn ? -Infinity : Infinity;
    for (const action of choices(s)) {
      const next = move(s, action);
      if (next === s) continue;
      const score = visit(next, left - 1, alpha, beta);
      if (s === state && score > best) pick = action;
      if (s.turn) alpha = best = Math.max(best, score);
      else beta = best = Math.min(best, score);
      if (alpha >= beta) break;
    }
    return Number.isFinite(best) ? best : evaluate(s);
  }
  visit(state, depth, -Infinity, Infinity);
  return pick;
}

export interface Reversible extends State { positions: string[] }
// Keep only completed turns since the last irreversible move. All positions
// are fixed width; the first character distinguishes whose turn it is.
export const position = (s: State) => s.turn + s.cells.join('');
export function drawn(s: Reversible, quietLimit: number) {
  return s.positions.length > quietLimit || countOccurrences(s.positions, position(s)) >= 3;
}
function countOccurrences(keys: string[], current: string) {
  return keys.filter(key => key === current).length;
}
