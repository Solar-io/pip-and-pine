import type { Context } from '../contract';
import { arrows, art, button, table } from './table';
import { square, notation, names, type Position, type Move } from './chess';

// Cut-paper profiles, with a shared turned plinth and a contrasting engraved line.
const carvings = [
  '',
  'M17 36Q23 31 23 24A9 9 0 1 1 33 24Q33 31 39 36Z',
  'M12 36Q13 27 28 20L23 18 15 24 9 21 20 8 19 3 28 7Q45 7 43 36Z',
  'M14 36Q22 31 20 26Q9 19 28 3Q47 19 36 26Q34 31 42 36Z',
  'M14 36L18 21 12 17V6H19V12H24V6H32V12H37V6H44V17L38 21 42 36Z',
  'M14 36L8 12 20 22 19 9 28 20 37 9 36 22 48 12 42 36Z',
  'M14 36Q21 31 14 24Q8 12 25 16V11H20V6H25V2H31V6H36V11H31V16Q48 12 42 24Q35 31 42 36Z',
];
const cuts = [
  '',
  'M22 15Q23 11 27 10',
  'M23 13h1M29 11Q40 15 38 28M13 20h1',
  'M24 14L30 21M21 27H35',
  'M18 21H38M23 25L22 31',
  'M17 29H39M26 25L28 23 30 25 28 27Z',
  'M28 18Q21 18 26 29M28 18Q35 18 30 29M20 30H36',
];
function carving(p: number) {
  const i = Math.abs(p);
  const jewels =
    i === 5
      ? [
          [8, 12],
          [19, 9],
          [37, 9],
          [48, 12],
        ]
          .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8"/>`)
          .join('')
      : '';
  return art(
    '0 0 56 56',
    `<g stroke-linejoin="round" stroke-linecap="round" stroke="${p > 0 ? '#493426' : '#102c26'}" stroke-width="2.2" fill="${p > 0 ? '#fff6d6' : '#153c36'}"><path d="${carvings[i]}"/>${jewels}<path d="M13 35H43L41 40Q48 43 47 48L45 50H11L9 48Q8 43 15 40Z"/><path d="${cuts[i]} M16 40H40 M14 46H42" stroke="${p > 0 ? '#985125' : '#8ab5a3'}" fill="none" stroke-width="2.3"/></g>`,
  );
}
function label(s: Position, i: number) {
  const p = s.cells[i];
  return `${square(i)}${p ? `, ${p > 0 ? 'white' : 'black'} ${names[Math.abs(p)]}` : ''}`;
}
export function renderChess(
  root: HTMLElement,
  s: Position & { history: string },
  ctx: Context<string>,
  moves: Move[],
  title: string,
  check: boolean,
) {
  const last = s.history.match(/[a-h][1-8][a-h][1-8][qrbn]?$/)?.[0] || '';
  const { board, hint, play } = table(
    root,
    'chess',
    ctx,
    title,
    (check ? 'Check!  ' : '') + (last ? last.slice(0, 2) + ' → ' + last.slice(2) : 'White starts'),
  );
  const sources = new Set(moves.map((m) => m.from));
  let source = -1;
  const buttons = s.cells.map((p, i) => {
    const b = button('square', label(s, i));
    b.dataset.spot = square(i);
    if (((i >> 3) + i) % 2) b.classList.add('cl-dark');
    if (last.includes(square(i))) b.classList.add('cl-last');
    if (check && p === (s.turn ? -6 : 6)) b.classList.add('cl-check');
    if (i % 8 === 0) b.dataset.rank = String(8 - (i >> 3));
    if (i >= 56) b.dataset.file = square(i)[0];
    if (p) b.append(carving(p));
    b.onclick = (e) => {
      if (b.disabled) return;
      const targets = moves.filter((m) => m.from === source && m.to === i);
      if (targets.length === 1) return play(notation(targets[0]), e);
      if (targets.length) {
        hint.textContent = 'Promote';
        for (const m of targets) {
          const choice = button('choice', 'Promote to ' + names[m.promote]);
          choice.append(carving(m.promote * (s.turn ? -1 : 1)));
          choice.onclick = (ev) => play(notation(m), ev);
          hint.append(choice);
        }
        const cancel = button('choice', 'Cancel promotion', 'Cancel');
        cancel.onclick = () => {
          update();
          b.focus();
        };
        hint.append(cancel);
        if (!e.detail) hint.querySelector('button')?.focus();
        return;
      }
      source = source === i ? -1 : i;
      update();
    };
    board.append(b);
    return b;
  });
  function update() {
    hint.textContent = ctx.busy
      ? moves.length
        ? 'Computer is thinking…'
        : title
      : source < 0
        ? check
          ? 'In check · protect your king'
          : 'Choose a piece'
        : `${label(s, source)} · Choose a square`;
    buttons.forEach((b, i) => {
      const target = moves.some((m) => m.from === source && m.to === i);
      b.disabled = ctx.busy || (!sources.has(i) && !target);
      b.classList.toggle('cl-source', sources.has(i) && source < 0);
      b.classList.toggle('cl-chosen', i === source);
      b.classList.toggle('cl-target', target);
      b.classList.toggle('cl-capture', target && !!s.cells[i]);
      b.setAttribute('aria-pressed', String(i === source));
      b.setAttribute('aria-label', label(s, i) + (target ? (s.cells[i] ? ', capture' : ', move here') : ''));
    });
  }
  update();
  arrows(board, 8);
}
