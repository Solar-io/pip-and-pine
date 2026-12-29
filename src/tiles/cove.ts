import type { Game } from '../contract';
import { int, keyboard, neighbors, range, seeded, settle, table, vector } from './grid';

const width = 8;
const names = ['coral', 'lagoon', 'sun', 'lilac'];
const stamps = [
  'M16 30Q24 17 32 30T48 30V36Q40 48 32 36T16 36Z',
  'M32 14Q49 35 41 42Q32 51 23 42Q15 35 32 14',
  'M32 13L37 26L50 31L37 36L32 50L27 36L14 31L27 26Z',
  'M20 25Q32 13 44 25L39 43H25ZM24 26L28 39H30L28 25ZM36 25L34 39H36L40 26Z',
];
function bubble(v: number) {
  return `<svg aria-hidden="true" viewBox="0 0 64 64"><circle cx="32" cy="33" r="29" fill="currentColor"/>
    <circle cx="32" cy="30" r="26" fill="none" stroke="#fff8cc" stroke-opacity=".52" stroke-width="2"/>
    <path d="M11 26Q16 12 30 11" fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/>
    <path d="${stamps[v - 1]}" fill-rule="evenodd" fill="#153e35" opacity=".64"/>
    <circle cx="47" cy="46" r="3" fill="#fffdec"/></svg>`;
}
function shoal(board: number[], i: number) {
  const group = new Set<number>();
  if (board[i]) group.add(i);
  for (const p of group) {
    for (const q of neighbors(p, width, board.length)) if (board[q] === board[i]) group.add(q);
  }
  return group;
}
function remaining(board: number[]) {
  return board.filter(Boolean).length;
}
function end(board: number[]) {
  const left = remaining(board);
  if (!left) return 'Perfect clear!';
  if (board.some((v, i) => v && ((i % width && v === board[i - 1]) || v === board[i - width]))) return null;
  return left <= 6 ? `Cove saved · ${64 - left} popped!` : `Tide out · ${left} left`;
}
export const cove: Game<number[], number> = {
  id: 'cove',
  name: 'Bubble Cove',
  modes: ['solo'],
  minutes: '2–5 min',
  blurb: 'Pop shoals of bubbles before the tide goes out.',
  pitch:
    'Tap clusters of two or more matching bubbles to pop them. Leave six or fewer when the cove runs out of pairs.',
  rules: [
    'Tap a bubble to pop its whole group of matching marks and colors, joined along edges, not corners. Single bubbles stay put.',
    'Bubbles sink into gaps. When a column empties, the columns to its right slide left. No new bubbles arrive. Try to reunite stranded singles.',
    'Play until no pair touches. Leave at most six bubbles to win, or clear the whole cove for a perfect finish.',
    keyboard,
  ],
  turn: () => 0,
  initial() {
    const rng = seeded();
    const board = range(64).map(() => 1 + rng.roll(4));
    board[1] = board[8] = board[0];
    board[62] = board[63];
    return board;
  },
  valid(s) {
    if (!vector(s, 64, 0, 4) || remaining(s) === 63) return false;
    return s.every(
      (v, i) => !v || ((i >= 56 || !!s[i + width]) && (i % width === 0 || !!s[56 + (i % width) - 1])),
    );
  },
  result: end,
  move(s, i) {
    if (!int(i, 0, 63) || !s[i]) return s;
    const group = shoal(s, i);
    if (group.size < 2) return s;
    const board = s.map((v, p) => (group.has(p) ? 0 : v));
    settle(board, width, 0, () => 0);
    const cols = range(width).filter((x) => board[56 + x]);
    return board.map((_, p) => (p % width < cols.length ? board[p - (p % width) + cols[p % width]] : 0));
  },
  render(root, s, ctx) {
    const left = remaining(s);
    const ui = table(root, ctx, 'cove', width, `${left} left`, end(s) ?? 'Tap a group of 2 or more');
    ui.counter.textContent = 'Goal · 6 or fewer';
    s.forEach((v, i) => {
      const count = shoal(s, i).size;
      const b = ui.add(
        i,
        v ? `${names[v - 1]} bubble, group of ${count}` : 'water',
        v ? bubble(v) : '',
        () => {
          if (count > 1) ui.send(i, i);
          else ui.hint.textContent = 'A lone bubble needs a matching neighbor';
        },
        !v,
      );
      b.className = `pt-foam-${v}`;
    });
  },
};
