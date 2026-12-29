import { controls, count, drawn, other, position, range, search, start, validated, winner, type Board, type Reversible } from './core';
import { render } from './table';

interface Checkers extends Reversible { forced: number | null }
const squares = range(64);
function initial(): Checkers {
  const s = start(64);
  for (const i of squares) {
    const row = Math.floor(i / 8);
    if ((row + i) % 2) s.cells[i] = row < 3 ? 2 : row > 4 ? 1 : 0;
  }
  return { ...s, forced: null, positions: [position(s)] };
}
const side = (piece: number) => (piece - 1) % 2;
function actions({ cells, turn, forced }: Checkers) {
  const steps: number[] = [], jumps: number[] = [];
  for (const from of forced === null ? squares : [forced]) {
    if (side(cells[from]) !== turn) continue;
    for (const dy of [-8,8]) {
      if (cells[from] < 3 && (turn ? dy < 0 : dy > 0)) continue;
      for (const dx of [-1,1]) {
        const x = from % 8 + dx, near = from + dx + dy;
        if (x < 0 || x >= 8 || cells[near] === undefined) continue;
        if (!cells[near]) steps.push((from + 1) * 64 + near);
        else if (side(cells[near]) !== turn && x + dx >= 0 && x + dx < 8 && cells[near + dx + dy] === 0)
          jumps.push((from + 1) * 64 + near + dx + dy);
      }
    }
  }
  return jumps.length || forced !== null ? jumps : steps;
}
const quiet = 80;
function result(s: Checkers, mode: 'solo' | 'together') {
  if (!actions(s).length) return winner(other(s.turn), mode);
  return s.forced === null && drawn(s, quiet) ? 'Draw' : null;
}
function move(s: Checkers, action: number): Checkers {
  if (!Number.isInteger(action) || !actions(s).includes(action) || (s.forced === null && drawn(s, quiet))) return s;
  const from = Math.floor(action / 64) - 1, to = action % 64;
  const cells = s.cells.slice();
  const capture = Math.abs(to - from) > 9;
  const crown = cells[from] <= 2 && (to < 8 || to >= 56);
  cells[to] = cells[from] + (crown ? 2 : 0);
  cells[from] = 0;
  if (capture) cells[(from + to) / 2] = 0;
  const next: Checkers = { cells, turn: s.turn, history: [...s.history, action], forced: null, positions: [] };
  if (capture && !crown) {
    next.forced = to;
    if (actions(next).length) return next;
    next.forced = null;
  }
  next.turn = other(s.turn);
  const key = position(next);
  next.positions = capture || crown ? [key] : [...s.positions, key];
  return next;
}
function value(s: Checkers) {
  if (!actions(s).length) return s.turn ? -10000 : 10000;
  if (s.forced === null && drawn(s, quiet)) return 0;
  return s.cells.reduce((score, piece, i) => {
    if (!piece) return score;
    const row = Math.floor(i / 8);
    const points = piece > 2 ? 170 : 100 + (piece === 2 ? row : 7 - row) * 4;
    return score + (side(piece) ? points : -points);
  }, 0);
}
export { actions as checkersActions };

// Sometimes overlook the counter-jump. Even then the generator enforces captures
// and restricts a continuing jump to the piece that started it.
export function checkersReply(s: Checkers, level: 'easy' | 'normal', random: () => number): number {
  const legal = actions(s);
  if (legal.length === 1) return legal[0];
  if (level === 'easy' && random() >= 0.95) return legal[Math.floor(random() * legal.length)];
  const depth = level === 'normal' && random() < 0.16 ? 4 : 2;
  return search(s, actions, move, depth, value);
}

export const checkers: Board<Checkers> = {
  id: 'checkers', name: 'Checkers', modes: ['solo','together'], minutes: '10–20 min',
  blurb: 'Jump, crown kings and trap your rival.',
  pitch: 'Move diagonally and jump opposing pieces to take them. Win by leaving your rival without a move.',
  rules: [
    'English checkers. You play red from the bottom against the black computer, or Player 1 plays red. Red starts.',
    `${controls} Choose a piece with a brass rim, then a marked landing. Choose it again to cancel. Men move one dark square diagonally forward.`,
    'If any jump is available, you must jump. Hop forward over one opposing piece to the empty square beyond it and take the piece. Choose any available jump, then keep jumping with that piece while you can.',
    'Reaching the far row crowns a king and ends that turn, even on a jump. Kings step or jump in either diagonal direction.',
    'Take every opposing piece or block all opposing moves to win. Here a third occurrence of a position with the same player to move, or 40 turns each without a capture or crowning, draws.',
  ],
  initial, turn: s => s.turn, move, result,
  // At most 23 captures and 24 crowns can restart the quiet counter.
  valid: validated(initial, move, 48 * quiet + 23),
  cpu: s => search(s, actions, move, 4, value),
  render(root, s, ctx) {
    const legal = s.forced === null && drawn(s, quiet) ? [] : actions(s);
    const hint = s.forced !== null ? 'Keep jumping' : legal.some(a => Math.abs(a % 64 - (Math.floor(a / 64) - 1)) > 9)
      ? 'Jump required' : 'Choose a piece';
    render(root, s, ctx, {
      id: 'checkers', size: 8, names: ['Red','Black'], actions: legal, stride: 64, forced: s.forced,
      hint, goal: 'Take or trap all', scores: [1,2].map(n => String(count(s.cells,n) + count(s.cells,n + 2))),
    });
  },
};
