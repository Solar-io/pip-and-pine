import type { Game } from '../contract';
import { int, keyboard, neighbors, range, seeded, settle, table, vector } from './grid';

const width = 6,
  size = 42,
  crate = 4,
  basket = 5;
const stages = [
  { name: 'Pear hill', turns: 9, target: 1, need: 9, crates: [] },
  { name: 'The shed', turns: 10, target: 0, need: 0, crates: [13, 16, 25, 28, 32, 33] },
  { name: 'Berry bend', turns: 13, target: 2, need: 10, crates: [8, 9, 18, 23, 26, 27, 37, 40] },
];
const names = ['apple', 'pear', 'berry', 'lemon', 'crate', 'basket'];
const prints = [
  '<path fill="#eb4635" d="M32 22C1 7 7 50 22 56Q27 58 32 55Q52 64 55 32Q54 14 32 22"/><path d="M19 30L17 36" stroke="#ffcf92" stroke-width="5" stroke-linecap="round"/>',
  '<path fill="#88ba31" d="M22 26Q24 15 32 15Q40 15 42 26C43 32 55 36 50 49Q47 58 32 58T14 49C9 36 21 32 22 26"/><path d="M23 38L20 44" stroke="#ecffae" stroke-width="5" stroke-linecap="round"/>',
  '<g fill="#7545ba"><circle cx="20" cy="29" r="11"/><circle cx="43" cy="29" r="11"/><circle cx="22" cy="43" r="11"/><circle cx="42" cy="43" r="11"/><circle cx="32" cy="51" r="10"/></g><circle cx="24" cy="25" r="3" fill="#f7d8ff"/>',
  '<path d="M9 42Q9 16 36 17L48 14L54 26Q60 49 28 55L13 54Z" fill="#ffba15"/><path d="M16 37Q18 28 27 26" fill="none" stroke="#fff69b" stroke-width="5" stroke-linecap="round"/>',
  '<path d="M5 9H59V57H5Z" fill="#c27536"/><path d="M5 14H59M5 50H59M9 49L55 15" stroke="#fed48d" stroke-width="8"/><path d="M12 14h2M49 50h2" stroke="#60361d" stroke-width="5"/>',
  '<path d="M10 29Q32 -9 54 29" stroke="#7b430e" stroke-width="5" fill="none"/><path fill="#f57727" d="M5 23H59L50 55H14Z"/><path d="M8 29H56M11 42H53" stroke="#fff7b9" stroke-width="5"/><path d="M32 16L37 30L50 33L37 38L32 52L27 38L14 33L27 30Z" fill="#ffea58" stroke="#673312" stroke-width="2"/>',
];
function fruit(v: number) {
  const stem =
    v < crate
      ? '<path d="M32 22Q32 4 21 5" stroke="#774110" stroke-width="4" fill="none"/><path fill="#146138" d="M32 16Q31 2 50 3Q48 17 32 16"/>'
      : '';
  return `<svg aria-hidden="true" viewBox="0 0 64 64">${stem}${prints[v]}</svg>`;
}
interface Harvest {
  stage: number;
  board: number[];
  moves: number;
  need: number;
  seed: number;
}
const around = (i: number) => neighbors(i, width, size);
const boxes = (board: number[]) => board.filter((v) => v === crate).length;
function ready(board: number[]) {
  return board.some(
    (v, i) => v === basket || (v < crate && around(i).filter((j) => board[j] === v).length >= 2),
  );
}
function start(stage: number, rng: ReturnType<typeof seeded>) {
  const level = stages[stage];
  const board = range(size).map(() => rng.roll(4));
  for (const i of level.crates) board[i] = crate;
  for (const i of [0, 1, 2, 3, 4]) board[i] = level.target;
  return { stage, moves: level.turns, need: level.need, board, seed: rng.seed };
}
function end(s: Harvest) {
  if (!s.need && !boxes(s.board)) return 'All three orchards harvested!';
  return !s.moves ? `Out of turns at ${stages[s.stage].name}` : null;
}
function legal(board: number[], path: number[]) {
  if (!vector(path, path?.length, 0, size - 1) || path.length > size || !path.length) return false;
  const v = board[path[0]];
  if (v === basket) return path.length === 1;
  return (
    v < crate &&
    path.length >= 3 &&
    new Set(path).size === path.length &&
    path.every((i, k) => board[i] === v && (!k || around(path[k - 1]).includes(i)))
  );
}
export const orchard: Game<Harvest, number[]> = {
  id: 'orchard',
  name: 'Orchard Trail',
  modes: ['solo'],
  minutes: '6–12 min',
  blurb: 'Pick winding fruit trails and crack open crates.',
  pitch:
    'Join matching fruit in paths of three or more to meet each harvest goal. Grow special baskets to help clear the three orchards before turns run out.',
  rules: [
    'Tap a fruit, then tap matching fruit one by one along a path. Turn corners, but never go diagonally or visit a fruit twice. Tap an earlier fruit to trim the trail or the first to cancel. Tap Pick to gather three or more for one turn.',
    'Pick nine pears on Pear hill. At The shed break every crate by picking next to it, along an edge. At Berry bend collect ten berries and break every crate. Each orchard starts with fresh turns; miss a goal and the trip ends.',
    'Pick five or more to grow a basket at the last spot. Tap a basket on its own to gather its entire row and column in one turn, including crates. Other baskets in that cross are collected, not triggered.',
    'Fruit falls and refills above each crate, and new fruit grows below it too. If no path or basket remains, the top three fruit ripen together.',
    `${keyboard} Press P on the board to pick a trail, or Escape to cancel.`,
  ],
  turn: () => 0,
  initial: () => start(0, seeded()),
  valid(value) {
    const s = value as Harvest;
    if (!s || !int(s.stage, 0, 2) || !int(s.seed, 0, 0xffffffff) || !vector(s.board, size, 0, basket))
      return false;
    const level = stages[s.stage];
    if (
      !int(s.moves, 0, level.turns) ||
      !int(s.need, 0, level.need) ||
      !ready(s.board) ||
      s.board.some((v, i) => v === crate && !level.crates.includes(i)) ||
      s.board.filter((v) => v === basket).length > level.turns - s.moves
    )
      return false;
    if (
      s.moves === level.turns &&
      (s.need !== level.need ||
        boxes(s.board) !== level.crates.length ||
        s.board.slice(0, 5).some((v) => v !== level.target))
    )
      return false;
    return s.stage === 2 || !!s.need || !!boxes(s.board);
  },
  result: end,
  move(s, path) {
    if (end(s) || !legal(s.board, path)) return s;
    const level = stages[s.stage],
      rng = seeded(s.seed);
    const board = s.board.slice();
    const last = path[path.length - 1];
    const picked = new Set(path);
    if (board[last] === basket) {
      for (const i of range(size)) {
        if (i % width === last % width || Math.floor(i / width) === Math.floor(last / width)) picked.add(i);
      }
    } else {
      for (const i of path) for (const j of around(i)) if (board[j] === crate) picked.add(j);
    }
    let need = s.need;
    for (const i of picked) {
      if (board[i] === level.target && need) need--;
      board[i] = -1;
    }
    if (!need && !board.includes(crate) && s.stage < 2) return start(s.stage + 1, rng);
    if (path.length >= 5) board[last] = basket;
    settle(board, width, -1, () => rng.roll(4), crate);
    if (!ready(board)) board[0] = board[1] = board[2] = level.target;
    return { stage: s.stage, moves: s.moves - 1, seed: rng.seed, need, board };
  },
  render(root, s, ctx) {
    const level = stages[s.stage];
    const prompt = 'Link 3 or more · Tap a basket to burst';
    const ui = table(root, ctx, 'orchard', width, `${s.stage + 1}/3 · ${level.name}`, end(s) ?? prompt);
    const goals = [
      s.need ? `${s.need} ${s.stage ? 'berries' : 'pears'}` : '',
      boxes(s.board) ? `${boxes(s.board)} crates` : '',
      `${s.moves} turns`,
    ];
    ui.counter.textContent = goals.filter(Boolean).join(' · ');
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'pt-pick';
    pick.textContent = 'Pick';
    pick.disabled = true;
    ui.hint.after(pick);
    let trail: number[] = [];
    pick.onclick = () => ui.send(trail, trail[trail.length - 1]);
    function update(message: string) {
      pick.disabled = trail.length < 3;
      ui.hint.textContent = message;
      ui.cells.forEach((b, i) => {
        const k = trail.indexOf(i);
        b.setAttribute('aria-pressed', String(k >= 0));
        b.dataset.order = k >= 0 ? String(k + 1) : '';
      });
    }
    function tap(i: number) {
      if (s.board[i] === basket) {
        ui.send([i], i);
        return;
      }
      if (trail.includes(i)) trail = trail.slice(0, trail.indexOf(i) + (trail[0] === i ? 0 : 1));
      else if (
        !trail.length ||
        (s.board[trail[0]] === s.board[i] && around(trail[trail.length - 1]).includes(i))
      )
        trail.push(i);
      else {
        update('Follow matching neighbors or tap the first to cancel');
        return;
      }
      update(
        !trail.length
          ? prompt
          : trail.length < 3
            ? 'Tap the next matching fruit'
            : trail.length < 5
              ? `${trail.length} linked · 5 makes a basket`
              : `${trail.length} linked · Basket ready`,
      );
    }
    s.board.forEach((v, i) => {
      const b = ui.add(i, names[v], fruit(v), () => tap(i), v === crate);
      b.className = `pt-fruit-${v}`;
      if (v !== crate) b.setAttribute('aria-pressed', 'false');
      b.onkeydown = (e) => {
        if (e.key === 'Escape' && trail.length) {
          trail = [];
          update(prompt);
        }
        if (
          e.key.toLowerCase() === 'p' &&
          !e.ctrlKey &&
          !e.altKey &&
          !e.metaKey &&
          !e.repeat &&
          !pick.disabled
        ) {
          e.preventDefault();
          pick.click();
        }
      };
    });
  },
};
