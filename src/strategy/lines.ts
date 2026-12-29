import { controls, other, range, search, start, validated, winner, type Board, type State } from './core';
import { render } from './table';

// Precompute every unbroken window, including both diagonals. An overline
// includes a winning window. Only windows touching the last stone can win.
function lineWindows(size: number, goal: number) {
  const indices = range(size * size);
  const windows: number[][] = [];
  for (const at of indices) {
    for (const [dx, dy] of [[1,0], [0,1], [1,1], [-1,1]]) {
      const x = at % size + dx * (goal - 1);
      if (x < 0 || x >= size || Math.floor(at / size) + dy * (goal - 1) >= size) continue;
      windows.push(range(goal).map(i => at + i * (dx + dy * size)));
    }
  }
  const through = indices.map(i => windows.filter(line => line.includes(i)));
  return { indices, windows, through };
}
const five = lineWindows(13, 5);
const six = lineWindows(13, 6);

// Three stones in the middle four can become a four with two winning ends.
// Occupy the missing spot now, including the gap of a split three.
function openThree(s: State) {
  for (const [left, a, b, c, d, right] of six.through[s.history.at(-1)!]) {
    if (s.cells[left] || s.cells[right]) continue;
    let gap = -1;
    for (const i of [a, b, c, d]) {
      if (s.cells[i] === 1) continue;
      if (s.cells[i] || gap !== -1) { gap = -1; break; }
      gap = i;
    }
    if (gap >= 0) return gap;
  }
}

export function gomokuReply(s: State, level: 'easy' | 'normal', random: () => number) {
  // Only our stones can anchor a finish. Check around those rather than
  // scoring the whole board for every possible reply in an opening.
  const open: number[] = [], nearby: number[] = [], blocks: number[] = [], extensions: number[] = [];
  const notice = level === 'normal' || random() < 0.68;
  for (const i of s.history) {
    const stone = s.cells[i];
    if (stone === 1 && !notice) continue;
    // A winning window starts at the first stone or one space before it.
    for (const w of five.through[i]) {
      if (w[0] !== i && (w[1] !== i || s.cells[w[0]])) continue;
      let gap = -1;
      for (const j of w) {
        if (s.cells[j] === stone) continue;
        if (s.cells[j] || gap !== -1) { gap = -1; break; }
        gap = j;
      }
      if (gap < 0) continue;
      if (stone === 2) return gap;
      blocks.push(gap);
    }
  }
  const pick = (choices: number[]) => choices[Math.floor(random() * choices.length)];
  if (blocks.length) return pick(blocks);
  const threat = openThree(s);
  if (threat !== undefined && (level === 'normal' || random() < 0.7)) return threat;
  // Easy usually follows the last play. Normal also builds its own lines.
  const last = s.history.at(-1)!;
  for (const i of five.indices) {
    if (s.cells[i]) continue;
    open.push(i);
    if (Math.abs(i % 13 - last % 13) <= 1 && Math.abs(Math.floor(i / 13) - Math.floor(last / 13)) <= 1) nearby.push(i);
  }
  if (random() < (level === 'normal' ? 0.62 : 0.27)) {
    for (const w of five.windows) {
      if (!w.some(i => s.cells[i] === 2) || w.some(i => s.cells[i] === 1)) continue;
      for (const i of w) if (!s.cells[i]) extensions.push(i);
    }
    if (extensions.length && random() < 0.75) return pick(extensions);
  }
  return pick(nearby.length && random() < 0.7 ? nearby : open);
}

function lineGame(size: number, goal: number): Board {
  const small = goal === 3;
  const initial = () => start(size * size);
  const { indices, windows, through } = small ? lineWindows(size, goal) : five;
  function line({ cells, history }: State) {
    const last = history.at(-1);
    return last === undefined ? undefined : through[last].find(w => w.every(i => cells[i] === cells[last]));
  }
  const move = (s: State, at: number): State => {
    if (!Number.isInteger(at) || s.cells[at] !== 0 || line(s)) return s;
    const cells = s.cells.slice();
    cells[at] = s.turn + 1;
    return { cells, history: [...s.history, at], turn: other(s.turn) };
  };
  function computer(s: State) {
    if (small) return search(s, () => [4,0,2,6,8,1,3,5,7], move, 9 - s.history.length,
      next => line(next) ? (next.turn ? -1 : 1) * (10 - next.history.length) : 0);
    // Weigh all uncontested five-stone windows at once. A win outranks
    // every block, then an immediate block outranks any developing threat.
    const scores = indices.map(i => size - Math.abs(i % size - 6) - Math.abs(Math.floor(i / size) - 6));
    for (const w of windows) {
      let us = 0, them = 0;
      for (const i of w) {
        if (s.cells[i] === 2) us++;
        if (s.cells[i] === 1) them++;
      }
      if (us && them) continue;
      const weight = us ? [0,4,36,900,1e8][us] : [0,3,30,670,1e6][them];
      for (const i of w) scores[i] += weight;
    }
    return indices.filter(i => !s.cells[i]).reduce((best, i) => scores[i] > scores[best] ? i : best);
  }
  return {
    ...(small ? {
      id: 'tictactoe' as const, name: 'Tic Tac Toe', minutes: '1–2 min',
      blurb: 'Three marks in a row wins.',
      pitch: 'Take turns marking a square with X or O. Get three in a row before your opponent does.',
      rules: ['You play X against the computer’s O, or Player 1 plays X. X starts.',
        `${controls} Mark one empty square per turn. Marks stay put.`,
        'Three of your marks across, down or diagonally win. A full board without a line is a draw.'],
    } : {
      id: 'gomoku' as const, name: 'Gomoku', minutes: '5–15 min',
      blurb: 'Build a line of five stones on a wooden grid.',
      pitch: 'Set stones on the crossings and block your rival’s lines. Make five in a row to win.',
      rules: ['Freestyle on a compact 13 × 13 board. You play black against the white computer, or Player 1 plays black. Black starts anywhere.',
        `${controls} Place one stone on an empty crossing each turn. No stones move or come off.`,
        'Make five or more in a row across, down or diagonally. There are no forbidden moves. A full board without a line is a draw.'],
    }),
    modes: ['solo','together'], initial, turn: s => s.turn, valid: validated(initial, move, size * size), move,
    result: (s, mode) => line(s) ? winner(other(s.turn), mode) : s.history.length === size * size ? 'Draw' : null,
    cpu: computer,
    render(root, s, ctx) {
      render(root, s, ctx, {
        id: small ? 'tictactoe' : 'gomoku', size, names: small ? ['X','O'] : ['Black','White'],
        hint: small ? 'Mark a square' : 'Place a stone', goal: small ? '3 in a row' : '5 in a row',
        highlights: line(s), actions: line(s) ? [] : indices.filter(i => !s.cells[i]),
      });
    },
  };
}
export const tic = lineGame(3,3);
export const gomoku = lineGame(13,5);
