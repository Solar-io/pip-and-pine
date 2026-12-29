import type { Game, Context } from './contract';
import { mineHold } from './mine-hold';
import {
  editSudoku,
  levels,
  newSudoku,
  solved,
  validSudoku,
  type Sudoku,
  type SudokuAction,
} from './sudoku-model';
import { renderSudoku } from './sudoku-view';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
function shuffled<T>(items: T[]) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const integer = (x: unknown, n: number): x is number =>
  Number.isInteger(x) && Number(x) >= 0 && Number(x) < n;
const vector = (x: unknown, n: number, values: number): x is number[] =>
  Array.isArray(x) && x.length === n && x.every((i) => integer(i, values));
const dimensions = (a: number, b: number, n: number) => [
  Math.abs((a % n) - (b % n)),
  Math.abs(Math.floor(a / n) - Math.floor(b / n)),
];
function adjacent(a: number, b: number, n: number) {
  const [x, y] = dimensions(a, b, n);
  return x + y === 1;
}
function square(label: string, text: string, act?: () => void, cls = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = text;
  b.setAttribute('aria-label', label);
  b.disabled = !act;
  if (act) b.onclick = act;
  return b;
}
function panel(root: HTMLElement, id: string, prompt: string, meter: string, n: number) {
  const node = document.createElement('section');
  node.className = `ppz ppz-${id}`;
  node.innerHTML =
    '<div class="ppz-head"><strong></strong><span role="status"></span></div><div class="ppz-grid"></div><div class="ppz-actions"></div>';
  node.querySelector('strong')!.textContent = meter;
  node.querySelector('span')!.textContent = prompt;
  node.style.setProperty('--cols', String(n));
  root.replaceChildren(node);
  const grid = node.querySelector<HTMLElement>('.ppz-grid')!;
  grid.onkeydown = (e) => {
    const dir: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n };
    if (!Object.hasOwn(dir, e.key)) return;
    e.preventDefault();
    const cells = [...grid.querySelectorAll('button')];
    let i = cells.indexOf(document.activeElement as HTMLButtonElement) + dir[e.key];
    while (cells[i]?.disabled) i += dir[e.key];
    cells[i]?.focus();
  };
  return { grid, actions: node.querySelector<HTMLElement>('.ppz-actions')! };
}
function send<A>(root: HTMLElement, ctx: Context<A>, a: A, idx: number) {
  const keyboard = document.activeElement?.matches(':focus-visible');
  ctx.dispatch(a);
  if (keyboard) {
    const buttons = root.querySelectorAll<HTMLButtonElement>('.ppz-grid button');
    (buttons[idx]?.disabled
      ? root.querySelector<HTMLButtonElement>('.ppz-grid button:enabled')
      : buttons[idx]
    )?.focus({ preventScroll: true });
  }
}
const coord = (i: number, n: number) => `Row ${Math.floor(i / n) + 1}, column ${1 + (i % n)}`;

// A scramble is a sequence of legal toggles. Reversing them always solves it.
function toggle(lamps: number[], i: number) {
  return lamps.map((v, k) => (i === k || adjacent(i, k, 5) ? 1 - v : v));
}
export const lights: Game<number[], number> = {
  id: 'lights',
  name: 'Lights Out',
  modes: ['solo'],
  minutes: '3–8 min',
  blurb: 'Switch off every lantern by flipping little crosses of light.',
  pitch: 'Each tap flips a lantern and its neighbors. Find a pattern that leaves the whole board dark.',
  rules: [
    'Tap any square to switch it and the squares immediately above, below, left and right. Diagonals stay as they are.',
    'Aim for a completely dark board. You can tap dark lanterns too.',
    'Try working down from the top row: tap just below any light that’s still on. Undo lets you try a different opening.',
  ],
  initial: () => {
    let a = Array(25).fill(0);
    for (const i of shuffled(range(25)).slice(0, 9)) a = toggle(a, i);
    return a.some(Boolean) ? a : toggle(a, 12);
  },
  valid: (s) => vector(s, 25, 2),
  turn: () => 0,
  result: (s) => (s.some(Boolean) ? null : 'All lights out!'),
  move: (s, i) => (integer(i, 25) && s.some(Boolean) ? toggle(s, i) : s),
  render(root, s, c) {
    const { grid } = panel(root, 'lights', 'Tap to flip a cross', `${s.filter(Boolean).length} lit`, 5);
    s.forEach((v, i) =>
      grid.append(
        square(
          `${coord(i, 5)}, ${v ? 'lit' : 'off'}`,
          v ? '✦' : '·',
          c.busy ? undefined : () => send(root, c, i, i),
          v ? 'lit' : '',
        ),
      ),
    );
  },
};
function slideTile(s: number[], i: number) {
  const hole = s.indexOf(0);
  if (!integer(i, 16) || !adjacent(hole, i, 4)) return s;
  const a = s.slice();
  [a[hole], a[i]] = [a[i], 0];
  return a;
}
const sorted = (s: number[]) => s.every((v, i) => v === (i + 1) % 16);
export const slide: Game<number[], number> = {
  id: 'slide',
  name: 'Fifteen',
  modes: ['solo'],
  minutes: '5–15 min',
  blurb: 'Slide the numbered tiles into order using one empty space.',
  pitch:
    'Slide one tile at a time to put the numbers in order from 1 to 15. Leave the empty space in the bottom right.',
  rules: [
    'Tap a tile beside the gap to move it into the empty space. Only horizontal and vertical slides are allowed.',
    'Arrange the numbers from left to right and top to bottom: 1–4 on the first row, then 5–8, 9–12 and 13–15 followed by the gap.',
    'The brass marks show tiles already in place. Start with the top row, then the left column.',
  ],
  initial: () => {
    let a = range(16).map((i) => (i + 1) % 16),
      last = -1;
    for (let j = 0; j < 90; j++) {
      const hole = a.indexOf(0);
      a = slideTile(a, shuffled(range(16).filter((i) => i !== last && adjacent(i, hole, 4)))[0]);
      last = hole;
    }
    return sorted(a) ? slideTile(a, 14) : a;
  },
  valid: (s) => {
    if (!vector(s, 16, 16) || new Set(s).size !== 16) return false;
    let inversions = 0;
    for (let i = 0; i < 16; i++) if (s[i]) for (let j = 0; j < i; j++) if (s[j] > s[i]) inversions++;
    return (inversions + Math.floor(s.indexOf(0) / 4)) % 2 === 1;
  },
  turn: () => 0,
  result: (s) => (sorted(s) ? 'All in order!' : null),
  move: (s, i) => (sorted(s) ? s : slideTile(s, i)),
  render(root, s, c) {
    const hole = s.indexOf(0);
    const { grid } = panel(
      root,
      'slide',
      'Slide a tile into the gap',
      `${s.filter((v, i) => v === i + 1).length} / 15`,
      4,
    );
    s.forEach((v, i) =>
      grid.append(
        square(
          v ? `Tile ${v}` : 'Gap',
          v ? String(v) : '',
          !c.busy && adjacent(i, hole, 4) ? () => send(root, c, i, i) : undefined,
          !v ? 'gap' : v === i + 1 ? 'right' : '',
        ),
      ),
    );
  },
};
const cross = range(49).map((i) => Math.abs((i % 7) - 3) < 2 || Math.abs(Math.floor(i / 7) - 3) < 2);
const canJump = (s: number[], a: number, b: number) =>
  integer(a, 49) &&
  integer(b, 49) &&
  s[a] === 1 &&
  s[b] === 0 &&
  s[(a + b) / 2] === 1 &&
  dimensions(a, b, 7).sort().join() === '0,2';
function jumps(s: number[], a: number) {
  return [a - 2, a + 2, a - 14, a + 14].filter((b) => canJump(s, a, b));
}
export const pegs: Game<number[], [number, number]> = {
  id: 'pegs',
  name: 'Peg Solitaire',
  modes: ['solo'],
  minutes: '5–15 min',
  blurb: 'Jump one peg over another until only one remains.',
  pitch:
    'Leap over a peg into an empty hole to remove the peg you jumped. Can you finish with a single survivor?',
  rules: [
    'Choose a highlighted peg and then a marked hole two spaces away. Move horizontally or vertically only.',
    'The peg in between is removed. Every jump takes one peg off the board.',
    'Leave just one peg anywhere to win. If you run out of jumps, use Undo to explore another path.',
  ],
  initial: () => cross.map((ok, i) => (!ok ? 2 : i === 24 ? 0 : 1)),
  valid: (s) => vector(s, 49, 3) && s.every((v, i) => (v !== 2) === cross[i]) && s.includes(1),
  turn: () => 0,
  result: (s) =>
    s.some((_, i) => jumps(s, i).length)
      ? null
      : s.filter((v) => v === 1).length === 1
        ? 'One peg left — you win!'
        : 'No more jumps',
  move(s, [a, b]) {
    if (!canJump(s, a, b)) return s;
    const out = s.slice();
    out[a] = out[(a + b) / 2] = 0;
    out[b] = 1;
    return out;
  },
  render(root, s, c) {
    function show(selected = -1) {
      const { grid } = panel(
        root,
        'pegs',
        selected < 0 ? 'Pick a marked peg' : 'Choose a landing hole',
        `${s.filter((v) => v === 1).length} pegs`,
        7,
      );
      s.forEach((v, i) => {
        const dest = canJump(s, selected, i),
          ok = !!jumps(s, i).length;
        const button = square(
          `${coord(i, 7)}, ${dest ? 'jump here' : v ? 'peg' : 'hole'}`,
          dest ? '✧' : '',
          c.busy || !(dest || ok)
            ? undefined
            : () => {
                if (dest) send(root, c, [selected, i], i);
                else {
                  show(selected === i ? -1 : i);
                  root
                    .querySelectorAll<HTMLButtonElement>('.ppz-grid button')
                    [i].focus({ preventScroll: true });
                }
              },
          v === 2
            ? 'blank'
            : dest
              ? 'target'
              : v
                ? 'marble' + (i === selected ? ' chosen' : ok ? ' ready' : '')
                : 'hole',
        );
        if (v === 2) button.setAttribute('aria-hidden', 'true');
        grid.append(button);
      });
    }
    show();
  },
};

// The field is generated on the first reveal, with a safe opening around it.
const mineLevels = [10, 14, 18] as const;
type MineCount = (typeof mineLevels)[number];
const mineNames = { 10: 'Easy', 14: 'Normal', 18: 'Hard' };
const isMineCount = (n: unknown): n is MineCount => mineLevels.some((count) => count === n);
type Field = { bombs: number[]; open: number[]; flags: number[]; flagging: boolean; mineCount?: MineCount };
// Untagged v1 fields always use the original ten mines.
const countMines = (s: Field) => s.mineCount ?? 10;
const near = range(81).map((i) => range(81).filter((j) => i !== j && Math.max(...dimensions(i, j, 9)) <= 1));
const adjacentMines = (s: Field, i: number) => near[i].filter((j) => s.bombs.includes(j)).length;
const distinct = (a: unknown, max: number): a is number[] =>
  Array.isArray(a) && a.length <= max && a.every((i) => integer(i, 81)) && new Set(a).size === a.length;
function fieldEnd(s: Field) {
  return s.open.some((i) => s.bombs.includes(i))
    ? 'Mine hit!'
    : s.open.length === 81 - countMines(s)
      ? 'Field cleared!'
      : null;
}
type MineAction = number | { flag: number } | { mineCount: MineCount };
export const mines: Game<Field, MineAction> = {
  id: 'mines',
  name: 'Minesweeper',
  modes: ['solo'],
  minutes: '4–10 min',
  noUndo: true,
  blurb: 'Choose a level and use the clues to clear every safe square.',
  pitch:
    'Uncover safe ground without hitting a mine. A number tells you how many of its eight neighbors hide a mine.',
  rules: [
    'Before your first dig, choose Easy (10 mines), Normal (14) or Hard (18). The level locks when you dig.',
    'Tap a square to dig. Your first dig is safe. Empty areas open automatically.',
    'Numbers count mines touching that square, including diagonally.',
    'Press and hold a covered square to add or remove a flag without switching modes.',
    'Switch to Flag to mark a suspected mine. Tap a flag in that mode to remove it. Switch back to Dig to continue.',
    'Open every safe square to win. Flags alone don’t count. A mine ends the game.',
  ],
  initial: () => ({ bombs: [], open: [], flags: [], flagging: false }),
  turn: () => 0,
  result: fieldEnd,
  valid(x) {
    const s = x as Field;
    if (!s || (s.mineCount !== undefined && !isMineCount(s.mineCount))) return false;
    const count = countMines(s);
    return (
      typeof s.flagging === 'boolean' &&
      distinct(s.bombs, count) &&
      distinct(s.flags, count) &&
      distinct(s.open, 81 - count) &&
      (s.open.length ? s.bombs.length === count : !s.bombs.length) &&
      s.flags.every((i) => !s.open.includes(i)) &&
      s.open.filter((i) => s.bombs.includes(i)).length <= 1
    );
  },
  move(s, action) {
    if (fieldEnd(s)) return s;
    if (action === -1) return { ...s, flagging: !s.flagging };
    const count = countMines(s);
    if (action && typeof action === 'object' && 'mineCount' in action) {
      const { mineCount } = action;
      if (s.open.length || !isMineCount(mineCount) || mineCount === count || mineCount < s.flags.length) return s;
      return { ...s, mineCount };
    }
    const i = typeof action === 'number' ? action : action?.flag;
    if (!integer(i, 81) || s.open.includes(i)) return s;
    if (s.flagging || typeof action !== 'number') {
      if (s.flags.includes(i)) return { ...s, flags: s.flags.filter((j) => j !== i) };
      return s.flags.length >= count ? s : { ...s, flags: [...s.flags, i] };
    }
    if (s.flags.includes(i)) return s;
    const out = {
      ...s,
      open: s.open.slice(),
      bombs: s.bombs.length
        ? s.bombs
        : shuffled(range(81).filter((j) => i !== j && !near[i].includes(j))).slice(0, count),
    };
    const todo = [i];
    while (todo.length) {
      const j = todo.pop()!;
      if (out.open.includes(j) || out.flags.includes(j)) continue;
      out.open.push(j);
      if (!out.bombs.includes(j) && !adjacentMines(out, j)) todo.push(...near[j]);
    }
    return out;
  },
  render(root, s, c) {
    const count = countMines(s);
    const { grid, actions } = panel(
      root,
      'mines',
      s.flagging ? 'Mark or remove a flag' : s.open.length ? 'Uncover safe ground' : 'Your first dig is safe',
      `${mineNames[count]} · ${count - s.flags.length} flags left`,
      9,
    );
    if (!s.open.length && !c.busy) {
      const levels = document.createElement('div');
      levels.className = 'ppz-mine-levels';
      levels.setAttribute('role', 'group');
      levels.setAttribute('aria-label', 'Difficulty before first dig');
      for (const mineCount of mineLevels) {
        const b = square(
          `${mineNames[mineCount]}, ${mineCount} mines`,
          `${mineNames[mineCount]} · ${mineCount}`,
          mineCount < s.flags.length
            ? undefined
            : () => {
                c.dispatch({ mineCount });
                root.querySelector<HTMLButtonElement>(`[data-mines="${mineCount}"]`)?.focus({ preventScroll: true });
              },
        );
        b.setAttribute('data-mines', String(mineCount));
        b.setAttribute('aria-pressed', String(mineCount === count));
        levels.append(b);
      }
      grid.before(levels);
    }
    for (const i of range(81)) {
      const flag = s.flags.includes(i),
        open = s.open.includes(i),
        bomb = s.bombs.includes(i),
        n = adjacentMines(s, i);
      const text = c.busy && bomb ? '✹' : flag ? '⚑' : open && n ? String(n) : '';
      grid.append(
        square(
          `${coord(i, 9)}, ${text || (open ? 'empty' : 'covered')}`,
          text,
          c.busy || open || (!s.flagging && flag) ? undefined : () => send(root, c, i, i),
          c.busy && bomb ? 'mine' : flag ? 'flag' : open ? `dug clue-${n}` : '',
        ),
      );
    }
    for (const [i, label] of ['Dig', 'Flag'].entries()) {
      const b = square(
        label,
        label,
        c.busy
          ? undefined
          : () => {
              if (!!i !== s.flagging) c.dispatch(-1);
            },
      );
      b.setAttribute('aria-pressed', String(!!i === s.flagging));
      actions.append(b);
    }
    if (!c.busy) return mineHold(grid, (flag) => c.dispatch({ flag }));
  },
};

export const sudoku: Game<Sudoku, SudokuAction> = {
  id: 'sudoku',
  name: 'Sudoku',
  modes: ['solo'],
  minutes: 'Full match',
  blurb: 'Four levels, from simple singles to advanced patterns.',
  pitch:
    'Place 1 through 9 exactly once in every row, column and outlined box. Choose a level and pencil in possibilities as you go.',
  rules: [
    'Select a square by tapping it or using the arrow keys. Tap or type a digit to enter it. Each number has its own color. Printed clues are fixed; a dot marks your entries.',
    'Notes (N) lets you pencil several digits into an empty square. Repeat one to remove it. Turn Notes off to write a number. Writing replaces the notes in that square only.',
    'Erase or Backspace clears the selected entry or all its notes. Undo restores an edit, including any notes it replaced. You decide when to change notes elsewhere.',
    'Small keypad counts show how many of each digit remain out of nine, including your entries. Red shows repeats, not necessarily the original mistake. Finish without repeats to win.',
    'Turn on Guides to highlight the selected row, column and 3×3 box. Hide used removes digits already in those squares from the keypad. These optional aids never check your answers.',
    'Open the level control to choose a new puzzle and see your finishes. Easy uses naked singles. Medium needs hidden singles. Hard adds locked candidates and pairs. Expert needs triples.',
    'Reach 1, 5, 10 and then every 10 finishes at each level. New game and Play again keep your records and level, but clear Undo history.',
  ],
  initial: () => newSudoku(),
  restart: (s) => newSudoku(s),
  valid: validSudoku,
  turn: () => 0,
  result: (s) => (solved(s) ? `${levels[s.level ?? 0]} complete!` : null),
  move: editSudoku,
  render: renderSudoku,
};
export const puzzles: Game[] = [sudoku, mines, lights, slide, pegs];
