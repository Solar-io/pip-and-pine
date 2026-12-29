import type { Context } from '../contract';
import { player, range } from '../strategy/core';
import { arrows, art, button, node, table } from './table';
import {
  bar,
  choices,
  colors,
  count,
  off,
  pip,
  remaining,
  raceResult,
  type Race,
  type Step,
} from './backgammon';

function cube(value: number, dim: boolean, pine: boolean) {
  const pips = [
    [0, 0],
    [-1, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [1, 0],
    [-1, 0],
  ];
  const indices = [[], [0], [1, 2], [1, 2, 0], [1, 2, 3, 4], [1, 2, 3, 4, 0], [1, 2, 3, 4, 5, 6]][value];
  const die = node('span', 'die');
  if (pine) die.classList.add('cl-pine');
  if (dim) die.classList.add('cl-spent');
  die.setAttribute('aria-label', `${value}${dim ? ' used' : ''}`);
  die.append(
    art(
      '0 0 32 32',
      indices
        .map(
          (i) =>
            `<circle cx="${16 + pips[i][0] * 9}" cy="${16 + pips[i][1] * 9}" r="3.2" fill="currentColor"/>`,
        )
        .join(''),
    ),
  );
  return die;
}
export function renderRace(root: HTMLElement, s: Race, ctx: Context<'roll' | 'pass' | Step>) {
  const end = raceResult(s),
    legal = choices(s),
    dice = remaining(s);
  const { board, header, hint, play } = table(
    root,
    'backgammon',
    ctx,
    end || (s.opening ? 'Opening roll' : `${colors[s.turn]} · ${player(s.turn, ctx.mode)}`),
    s.opening ? 'One die each' : `Pips  ${pip(s.cells, 0)} / ${pip(s.cells, 1)}`,
  );
  const roll = node('div', 'roll');
  if (!end && (!s.roll.length || !legal.length)) {
    const action = s.roll.length ? 'pass' : 'roll';
    const b = button(
      'action',
      action === 'pass' ? 'Pass turn' : s.opening ? 'Roll to start' : 'Roll dice',
      action === 'pass' ? 'Pass' : s.opening ? 'Roll to start' : 'Roll dice',
    );
    b.dataset.action = action;
    b.disabled = ctx.busy;
    b.onclick = (e) => play(action, e);
    roll.append(b);
  }
  if (s.roll.length) {
    const used = s.used.map((m) => m.die);
    for (const d of dice) roll.append(cube(d, false, !!s.turn));
    for (const d of used) roll.append(cube(d, true, !!s.turn));
  }
  header.append(roll);
  const field = node('div', 'points');
  board.append(field);
  let selected = -1;
  const spots = new Map<number, HTMLButtonElement>();
  for (const [above, indices] of [
    [true, range(12).map((i) => i + 13)],
    [false, range(12).map((i) => 12 - i)],
  ] as const) {
    indices.forEach((i, k) => {
      const n = s.cells[i];
      const label = `Point ${i}, ${n ? Math.abs(n) + ' ' + colors[Number(n < 0)] : 'empty'}`;
      const b = button('point', label);
      b.dataset.point = String(i);
      b.classList.add(above ? 'cl-north' : 'cl-south');
      if (i % 2) b.classList.add('cl-ochre');
      b.style.gridColumn = String(k + 1 + Number(k > 5));
      b.style.gridRow = above ? '1' : '2';
      b.append(node('span', 'number', String(i)));
      if (n) {
        const stack = node('span', 'stack');
        for (let j = 0; j < Math.min(5, Math.abs(n)); j++) {
          const man = node('span', 'man', j === 4 && Math.abs(n) > 5 ? String(Math.abs(n)) : '');
          if (n < 0) man.classList.add('cl-pine');
          stack.append(man);
        }
        b.append(stack);
      }
      field.append(b);
      spots.set(i, b);
    });
  }
  const bridge = node('div', 'bridge');
  bridge.append(
    art(
      '0 0 32 100',
      '<g fill="#ffe4a3"><path d="M16 2 28 23 19 21 30 40H2L13 21 4 23Z M14 38H18V49H14Z M16 99 28 78 19 80 30 61H2L13 80 4 78Z M14 63H18V52H14Z"/></g>',
    ),
  );
  field.append(bridge);
  const trays = node('div', 'trays');
  for (const seat of [0, 1] as const) {
    const home = node('div', 'home');
    const waiting = Math.abs(s.cells[bar(seat)]),
      done = 15 - count(s.cells, seat);
    const disc = node('span', 'man');
    if (seat) disc.classList.add('cl-pine');
    const enter = button('tray', `${colors[seat]} bar, ${waiting}`, `Bar ${waiting}`);
    const bear = button('tray', `${colors[seat]} off, ${done}`, `Off ${done}`);
    home.append(disc, enter, bear);
    trays.append(home);
    if (seat === s.turn) {
      spots.set(bar(seat), enter);
      spots.set(off, bear);
    } else enter.disabled = bear.disabled = true;
  }
  board.append(trays);
  function update() {
    const source = selected === bar(s.turn) ? 'Bar' : String(selected);
    const direction = s.turn ? '1 → 24' : '24 → 1';
    hint.textContent =
      end ||
      (ctx.busy
        ? 'Computer is playing…'
        : s.opening
          ? 'Higher die starts · Ivory first die'
          : !dice.length
            ? s.last || 'Roll to move'
            : !legal.length
              ? 'No legal step · pass'
              : selected >= 0
                ? `From ${source} · choose a landing`
                : s.cells[bar(s.turn)]
                  ? 'Re-enter from the bar'
                  : `Choose a stack · ${direction}`);
    for (const [i, b] of spots) {
      const moves = legal.filter((m) => m.from === selected && m.to === i).sort((a, b) => b.die - a.die);
      const start = legal.some((m) => m.from === i);
      b.disabled = ctx.busy || (!start && !moves.length);
      b.classList.toggle('cl-source', start && selected < 0);
      b.classList.toggle('cl-target', !!moves.length);
      b.classList.toggle('cl-chosen', selected === i);
      b.setAttribute('aria-pressed', String(selected === i));
      b.setAttribute('aria-label', b.title + (moves.length ? `, use ${moves[0].die}` : ''));
      b.onclick = (e) => {
        if (b.disabled) return;
        if (moves.length) return play(moves[0], e);
        selected = selected === i ? -1 : i;
        update();
      };
    }
  }
  update();
  arrows(board, 12);
}
