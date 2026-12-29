import type { Game } from '../contract';
import { accepts, lowerBound, shuffle, vocabulary } from './lexicon';
import { renderDew } from './dew-view';

export const duration = 120_000;
const routes = ['PINE', 'ROSE', 'MINT', 'LAKE', 'WIND', 'SAND', 'TIDE', 'NEST', 'FERN', 'LEAF', 'STAR', 'RAIN'];
// The top edge is always readable; the next rows vary the available crossings.
const row = () => routes[Math.floor(Math.random() * routes.length)];
const common = 'ETAONRIS';
function possibleDeal(board: string) {
  // Twelve of the sixteen letters in two seed words plus the common pool.
  for (const a of routes) for (const b of routes) {
    let pool = a + b + common;
    for (const letter of board.slice(4)) pool = pool.replace(letter, '');
    if (pool.length === 4) return true;
  }
  return false;
}
function deal() {
  const first = row();
  return first + shuffle(row() + row() + common).slice(0, 12);
}
export type Dew = {
  board: string;
  phase: 'ready' | 'running' | 'paused' | 'practice' | 'over';
  left: number;
  finds: number[][];
};
export type DewAction =
  | { type: 'start' | 'resume' | 'practice' | 'finish' }
  | { type: 'pause' | 'expire'; left: number }
  | { type: 'word'; path: number[]; left: number };

export function adjacent(a: number, b: number) {
  return a !== b && Math.abs(a % 4 - b % 4) <= 1 && Math.abs((a >> 2) - (b >> 2)) <= 1;
}
const neighbors = Array.from({ length: 16 }, (_, a) =>
  Array.from({ length: 16 }, (_, b) => b).filter(b => adjacent(a, b)),
);
export const spell = (board: string, path: number[]) => path.map(i => board[i]).join('');
export const drop = (count: number) => (1 + count * 7) % 16;
export const points = (path: number[], count: number) => path.length - 2 + (path.includes(drop(count)) ? 3 : 0);
export const dewScore = (s: Dew) => s.finds.reduce((sum, path, i) => sum + points(path, i), 0);

export function trailError(board: string, path: number[], seen: Set<string>) {
  if (!Array.isArray(path) || path.length < 3 || path.length > 9) return 'Trace 3 to 9 letters';
  if (path.some((v, i) => !Number.isInteger(v) || v < 0 || v >= 16 || (i && !adjacent(path[i - 1], v))))
    return 'Letters must touch';
  if (new Set(path).size !== path.length) return 'Use each tile once';
  const word = spell(board, path);
  if (seen.has(word)) return 'Already collected';
  if (!accepts(word)) return 'Not in the word list';
  return '';
}

// Retain one example trail per spelling, not one per possible route. On a
// repeated-letter board memoize equivalent futures to bound imported games.
export function solutions(board: string) {
  const words = vocabulary(), paths = new Map<string, number[]>(), path: number[] = [];
  const visited = new Set<number>();
  function search(i: number, mask: number, prefix: string, from: number) {
    if (mask & (1 << i)) return;
    const next = prefix + board[i], start = lowerBound(next, from);
    if (!words[start]?.startsWith(next)) return;
    mask |= 1 << i;
    const key = (start * 65536 + mask) * 16 + i;
    if (visited.has(key)) return;
    visited.add(key);
    path.push(i);
    if (words[start] === next && !paths.has(next)) paths.set(next, path.slice());
    if (path.length < 9) for (const j of neighbors[i]) search(j, mask, next, start);
    path.pop();
  }
  for (let i = 0; i < 16; i++) search(i, 0, '', 0);
  return paths;
}

function valid(s: Dew) {
  if (typeof s?.board !== 'string' || !/^[A-Z]{16}$/.test(s.board) || !routes.includes(s.board.slice(0, 4)) ||
      !Number.isInteger(s.left) || s.left < 0 || s.left > duration || !Array.isArray(s.finds) ||
      s.finds.length > 5000 || !['ready', 'running', 'paused', 'over', 'practice'].includes(s.phase)) return false;
  if (!possibleDeal(s.board) || (s.phase === 'ready' && s.finds.length)) return false;
  if ((s.phase === 'ready' || s.phase === 'practice') && s.left !== duration) return false;
  if (s.phase !== 'over' && !s.left) return false;
  const seen = new Set<string>();
  for (const path of s.finds) {
    if (trailError(s.board, path, seen)) return false;
    seen.add(spell(s.board, path));
  }
  return true;
}

export function dewMove(s: Dew, a: DewAction): Dew {
  if (s.phase === 'over') return s;
  if (a?.type === 'resume') return s.phase === 'running' ? { ...s } : s;
  if (a?.type === 'start') return s.phase === 'ready' || s.phase === 'paused' ? { ...s, phase: 'running' } : s;
  if (a?.type === 'practice') return s.phase === 'ready' ? { ...s, phase: 'practice' } : s;
  if (s.phase !== 'practice' && s.phase !== 'running') return s;
  if (a?.type === 'finish') return { ...s, phase: 'over' };
  if (!a || typeof a !== 'object' || !('left' in a) || !Number.isInteger(a.left) || a.left < 0 || a.left > s.left) return s;
  if (a.type === 'expire') return s.phase === 'running' && !a.left ? { ...s, phase: 'over', left: 0 } : s;
  if (!a.left) return s;
  if (a.type === 'pause') return s.phase === 'running' ? { ...s, phase: 'paused', left: a.left } : s;
  if (a.type !== 'word' || (s.phase === 'practice' && a.left !== duration) || s.finds.length >= 5000) return s;
  const seen = new Set(s.finds.map(p => spell(s.board, p)));
  if (trailError(s.board, a.path, seen)) return s;
  return { ...s, left: a.left, finds: [...s.finds, a.path.slice()] };
}
export const dewdrop: Game<Dew, DewAction> = {
  id: 'dewdrop', name: 'Dewdrop Words', modes: ['solo'], minutes: '2 min', noUndo: true,
  blurb: 'Chase a wandering drop through a garden of letters.',
  pitch: 'Trace words in two minutes or practice at your own pace. Catch the moving drop for three extra points.',
  rules: [
    'Choose two minutes or untimed practice. Drag through touching letters and release to collect, or tap letters and choose Gather. Keyboard: arrow between tiles, Space to select, Enter on Gather. Backspace or Undo trims your trail; trace back one step to trim while dragging.',
    'Move in any direction, even diagonally. Use a tile only once per word. Find different English words of 3–9 letters. The offline ENABLE list may miss names, recent words and regional spellings.',
    'Score one point for the third letter and each beyond it. Include the blue drop for +3. It hops after each new word. Pause stops the clock. Finish early or let time run out to see your haul and missed words.',
  ],
  initial: () => ({ board: deal(), phase: 'ready', left: duration, finds: [] }),
  valid: (s, mode) => mode === 'solo' && valid(s as Dew),
  turn: () => 0,
  result: s => s.phase === 'over' ? `${dewScore(s)} points · ${s.finds.length} word${s.finds.length === 1 ? '' : 's'}` : null,
  move: dewMove,
  render: renderDew,
};
