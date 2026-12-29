import type { Game, Mode, Seat } from './contract';
import { boardLevels } from './board-levels';
import { renderFour, renderReversi, renderKalah } from './boards/table';

// Grid cells: 0 empty, 1/2 for seats 0/1. Kalah cells are stone counts.
// History contains only choices (not pass or sweep events), so imports can be replayed.
export interface Position {
  cells: number[];
  turn: Seat;
  history: number[];
  last: number | null;
}
type Board = Game<Position, number>;
type Step = (s: Position, action: number) => Position;
const other = (seat: Seat): Seat => seat === 0 ? 1 : 0;
const start = (cells: number[]): Position => ({ cells, turn: 0, history: [], last: null });
const inRange = (a: number, length: number) => Number.isInteger(a) && a >= 0 && a < length;
export const player = (seat: Seat, mode: Mode) => mode === 'together' ? `Player ${seat + 1}` : seat ? 'Computer' : 'You';
export const count = (cells: number[], chip: number) => cells.filter(n => n === chip).length;
const scores = (a: number, b: number, mode: Mode) => {
  const title = a === b ? 'Draw' : winner(a > b ? 0 : 1, mode);
  return `${title} · ${a}–${b}`;
};
function winner(seat: Seat, mode: Mode) {
  return player(seat, mode) + (mode === 'solo' && seat === 0 ? ' win!' : ' wins!');
}

function validator(initial: () => Position, move: Step, max: number) {
  return (value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const s = value as Position;
    let replay = initial();
    if (Object.keys(s).length !== 4 || !['cells','turn','last','history'].every(k => Object.hasOwn(s, k)) ||
        !Array.isArray(s.cells) || s.cells.length !== replay.cells.length ||
        !Array.isArray(s.history) || s.history.length > max) return false;
    for (const action of s.history) {
      const next = move(replay, action);
      if (next === replay) return false;
      replay = next;
    }
    return replay.turn === s.turn && replay.last === s.last && replay.cells.every((n, i) => s.cells[i] === n);
  };
}

// Seat 1 maximizes. Read the actual turn at every ply (passes and bonus moves).
function computer(move: Step, choices: number[], depth: number, evaluate: (s: Position) => number) {
  return (state: Position) => {
    function search(s: Position, left: number, alpha: number, beta: number): number {
      if (!left) return evaluate(s);
      let best = s.turn ? -Infinity : Infinity;
      for (const action of choices) {
        const next = move(s, action);
        if (next === s) continue;
        const value = search(next, left - 1, alpha, beta);
        if (s.turn) alpha = best = Math.max(best, value);
        else beta = best = Math.min(best, value);
        if (beta <= alpha) break;
      }
      return Number.isFinite(best) ? best : evaluate(s);
    }
    let high = -Infinity, pick = -1;
    for (const action of choices) {
      const next = move(state, action);
      if (next === state) continue;
      const value = search(next, depth - 1, high, Infinity);
      if (value > high) { high = value; pick = action; }
    }
    return pick;
  };
}

// Only the last drop can complete a new line. Check column bounds before stepping.
export function winningLine({ cells, last }: Position): number[] {
  if (last === null) return [];
  for (const [dx, dy] of [[1,0], [0,1], [1,1], [1,-1]]) {
    const line = [last];
    for (const sign of [-1, 1]) {
      for (let x = last % 7 + dx * sign, i = last + sign * (dx + dy * 7);
           x >= 0 && x < 7 && cells[i] === cells[last]; x += dx * sign, i += sign * (dx + dy * 7)) {
        line.push(i);
      }
    }
    if (line.length >= 4) return line;
  }
  return [];
}
const fourStart = () => start(Array(42).fill(0));
const drop: Step = (s, column) => {
  if (!inRange(column, 7) || s.cells[column] || winningLine(s).length) return s;
  let last = 35 + column;
  while (s.cells[last]) last -= 7;
  const cells = s.cells.slice();
  cells[last] = s.turn + 1;
  return { cells, last, turn: other(s.turn), history: [...s.history, column] };
};
export function fourReply(s: Position, level: 'easy' | 'normal', random: () => number) {
  // Read a fork occasionally on Easy and more often on Normal.
  if (random() < (level === 'normal' ? 0.5 : 0.18)) return four.cpu!(s);
  const open: number[] = [], blocks: number[] = [];
  const notice = level === 'normal' || random() < 0.98;
  for (let column = 0; column < 7; column++) {
    const next = drop(s, column);
    if (next === s) continue;
    if (winningLine(next).length) return column;
    if (notice) {
      // Try the other color at the same landing spot on the private copy.
      next.cells[next.last!] = 1;
      if (winningLine(next).length) blocks.push(column);
    }
    open.push(column);
    // Normal favors central files, but doesn't read ahead for forks.
    if (level === 'normal' && Math.abs(column - 3) <= 1) open.push(column, column);
  }
  const choices = blocks.length ? blocks : open;
  return choices[Math.floor(random() * choices.length)];
}
export const four: Board = {
  id: 'four', name: 'Four in a Row', modes: ['solo', 'together'], minutes: '3–8 min',
  blurb: 'Drop chips into columns to line up four before your opponent does.',
  rules: [
    'You play red against the yellow computer, or take turns on one screen. Red always starts.',
    'Tap anywhere in a column, or Tab to it and press Enter or Space. Your chip falls to the lowest open spot. Full columns are closed.',
    'Connect four or more of your chips across, down or diagonally to win. Watch for a line you need to block. If all 42 slots fill without a line, it’s a draw.',
  ],
  initial: fourStart, turn: s => s.turn, valid: validator(fourStart, drop, 42), move: drop,
  result: (s, mode) => winningLine(s).length ? winner(other(s.turn), mode) : s.history.length === 42 ? 'Draw' : null,
  cpu: computer(drop, [3,2,4,1,5,0,6], 4, s => {
    if (winningLine(s).length) return (s.turn ? -1 : 1) * (1000 - s.history.length);
    if (s.history.length === 42) return 0;
    return s.cells.reduce((score, chip, i) => score + (chip === 2 ? 1 : chip === 1 ? -1 : 0) * (4 - Math.abs(i % 7 - 3)), 0);
  }),
  render: renderFour,
};

function reversiStart() {
  const cells = Array(64).fill(0);
  cells[27] = cells[36] = 2;
  cells[28] = cells[35] = 1;
  return start(cells);
}
const directions = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
export function flips(cells: number[], at: number, seat: Seat) {
  const captured: number[] = [];
  if (!inRange(at, 64) || cells[at]) return captured;
  for (const [dx, dy] of directions) {
    const before = captured.length;
    let x = at % 8 + dx, i = at + dx + 8 * dy;
    while (x >= 0 && x < 8 && cells[i] === 2 - seat) {
      captured.push(i);
      x += dx;
      i += dx + 8 * dy;
    }
    if (x < 0 || x >= 8 || cells[i] !== seat + 1) captured.length = before;
  }
  return captured;
}
const canPlay = (cells: number[], seat: Seat) => cells.some((v, i) => !v && flips(cells, i, seat).length);
const place: Step = (s, at) => {
  const captured = flips(s.cells, at, s.turn);
  if (!captured.length) return s;
  const cells = s.cells.slice();
  for (const i of [at, ...captured]) cells[i] = s.turn + 1;
  const opponent = other(s.turn);
  const turn = canPlay(cells, opponent) ? opponent : s.turn;
  return { cells, turn, last: at, history: [...s.history, at] };
};
// Corners are permanent. Squares touching an open corner often give it away.
const corners = [0,7,56,63];
function reversiValue({ cells }: Position) {
  let score = count(cells, 2) - count(cells, 1);
  let moves = 0;
  cells.forEach((v, i) => {
    if (v) return;
    const white = flips(cells, i, 1).length > 0, black = flips(cells, i, 0).length > 0;
    if (white || black) moves++;
    score += 4 * (Number(white) - Number(black));
  });
  if (!moves) return Math.sign(score) * 10000 + score;
  for (const corner of corners) {
    const x = corner % 8 ? -1 : 1, y = corner >= 56 ? -8 : 8;
    if (cells[corner]) score += cells[corner] === 2 ? 160 : -160;
    else for (const i of [corner+x, corner+y, corner+x+y]) {
      if (cells[i]) score += cells[i] === 2 ? -25 : 25;
    }
  }
  return score;
}
export function reversiReply(s: Position, level: 'easy' | 'normal', random: () => number) {
  // Count flips like a beginner. Normal also recognizes vulnerable corner neighbors.
  const positional = level === 'normal' || random() < 0.1;
  let best = -Infinity;
  const choices: number[] = [];
  for (let i = 0; i < 64; i++) {
    let score = flips(s.cells, i, 1).length;
    if (!score) continue;
    if (positional) {
      if (corners.includes(i)) score += 64;
      else if (corners.some(c => !s.cells[c] && Math.abs(c % 8 - i % 8) <= 1 && Math.abs((c >> 3) - (i >> 3)) <= 1)) score -= 8;
    }
    if (score > best) { best = score; choices.length = 0; }
    if (score === best) choices.push(i);
  }
  return choices[Math.floor(random() * choices.length)];
}
export const reversi: Board = {
  id: 'reversi', name: 'Reversi', modes: ['solo', 'together'], minutes: '8–15 min',
  blurb: 'Trap and flip opposing discs to finish with more of your color.',
  rules: [
    'You play black against the white computer, or take turns on one screen. Black starts from the four center discs.',
    'Tap a marked square, or Tab to it and press Enter or Space. You must trap at least one opposing disc between the new disc and one of your own, with no gaps.',
    'All trapped lines flip to your color at once, across, down and diagonally. Corners can never be flipped.',
    'If you have no legal move, your turn passes automatically. When neither side can move, even with empty squares left, the most discs wins. Equal counts draw.',
  ],
  initial: reversiStart, turn: s => s.turn, valid: validator(reversiStart, place, 60), move: place,
  result: ({ cells, turn }, mode) => canPlay(cells, turn) ? null : scores(count(cells, 1), count(cells, 2), mode),
  cpu: computer(place, Array.from({ length: 64 }, (_, i) => i), 2, reversiValue), render: renderReversi,
};

const kalahStart = () => start([4,4,4,4,4,4,0,4,4,4,4,4,4,0]);
const owns = (i: number, seat: Seat) => i >= 7 * seat && i < 7 * seat + 6;
const sow: Step = (s, pit) => {
  if (!inRange(pit, 14) || !owns(pit, s.turn) || !s.cells[pit]) return s;
  const cells = s.cells.slice();
  const store = 7 * s.turn + 6;
  let stones = cells[pit], last = pit;
  cells[pit] = 0;
  while (stones) {
    last = (last + 1) % 14;
    if (last === 19 - store) continue;
    cells[last]++;
    stones--;
  }
  const opposite = 12 - last;
  if (owns(last, s.turn) && cells[last] === 1 && cells[opposite]) {
    cells[store] += cells[opposite] + 1;
    cells[opposite] = cells[last] = 0;
  }
  if (!cells.slice(0,6).some(Boolean) || !cells.slice(7,13).some(Boolean)) {
    for (let i = 0; i < 6; i++) {
      cells[6] += cells[i];
      cells[13] += cells[7+i];
      cells[i] = cells[7+i] = 0;
    }
  }
  return { cells, turn: last === store ? s.turn : other(s.turn), last, history: [...s.history, pit] };
};
const swept = (cells: number[]) => cells[6] + cells[13] === 48;
const kalah: Board = {
  id: 'kalah', name: 'Mancala', modes: ['solo', 'together'], minutes: '5–12 min',
  blurb: 'Sow stones around the pits to collect the most in your store.',
  rules: [
    'Play Kalah with six pits per side and four stones in each. You start at the bottom against the computer, or Player 1 starts in local play. Bottom owns the right store; top owns the left. On narrow screens the stores sit below and above their rows instead.',
    'Tap a lit pit on your side, or Tab to it and press Enter or Space. Its stones drop one by one counterclockwise: right along the bottom, left along the top. Include your store but skip the other store.',
    'Land the last stone in your store to go again. Land it in an empty pit on your own side with stones opposite to capture those stones and the last stone into your store.',
    'As soon as either row is empty, the other side banks all its remaining stones. The larger store wins; 24 each is a draw.',
  ],
  initial: kalahStart, turn: s => s.turn, move: sow,
  // The distance of each pit stone to the next store is at most six. A move
  // decreases total distance or banks a stone, so at most 48 × 7 choices.
  valid: validator(kalahStart, sow, 48 * 7),
  result: ({ cells }, mode) => swept(cells) ? scores(cells[6], cells[13], mode) : null,
  cpu: computer(sow, [12,11,10,9,8,7,5,4,3,2,1,0], 5, ({ cells }) => {
    const diff = cells[13] - cells[6];
    return swept(cells) ? diff * 100 : diff;
  }),
  render: renderKalah,
};

export const boards: Game[] = [boardLevels(four, fourReply), boardLevels(reversi, reversiReply), kalah];
