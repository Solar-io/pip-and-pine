import { cardDrag } from '../cards/drag';
import type { Game } from '../contract';
import { type Pile, rank, red, suit, suits, suitNames, top } from '../cards/rules';
import { color, element, face, nameOf } from '../cards/art';
import { action, cards, control, index, keyboard, list, restore, shuffled, table } from './common';

// 0–7 columns, 8–11 holding cells, 12–15 foundations in suit order.
export type FreeCell = Pile[];
export type Move = { from: number; count: number; to: number };
const stacks = (a: number, b: number) => red(a) !== red(b) && rank(a) === rank(b) + 1;
function run(p: Pile) {
  let n = 1;
  while (n < p.length && stacks(p[p.length - n - 1], p[p.length - n])) n++;
  return p.length ? n : 0;
}
export function legal(s: FreeCell, { from, count, to }: Move) {
  if (!index(from, 12) || !index(to, 16) || from === to || !index(count, 14) || !count || count > run(s[from])) return false;
  const card = s[from][s[from].length - count], dest = s[to];
  if (to >= 12) return count === 1 && to === 12 + suit(card) && rank(card) === dest.length + 1;
  if (to >= 8) return count === 1 && !dest.length;
  if (dest.length && !stacks(top(dest), card)) return false;
  if (count === 1) return true;
  const cells = s.slice(8, 12).filter(p => !p.length).length;
  const spaces = s.slice(0, 8).filter((p, i) => !p.length && i !== to).length;
  return count <= (cells + 1) * 2 ** spaces;
}
function progress(s: FreeCell) {
  return s.slice(12).reduce((n, p) => n + p.length, 0);
}
function result(s: FreeCell) {
  if (progress(s) === 52) return 'All four suits home!';
  // With any free space there is a single-card move. With none, every
  // transferable run must end on the same card as a legal first step.
  if (s.slice(0, 12).some(p => !p.length)) return null;
  for (let from = 0; from < 12; from++) {
    for (let to = 0; to < 16; to++) if (legal(s, { from, count: 1, to })) return null;
  }
  return 'No moves left';
}
function finishable(s: FreeCell) {
  return s.slice(0, 8).every(p => p.every((c, i) => !i || rank(p[i - 1]) > rank(c)));
}
export const freecell: Game<FreeCell, Move | 'finish'> = {
  id: 'freecell', name: 'FreeCell', modes: ['solo'], minutes: '10–20 min',
  blurb: 'Park cards in four spare cells to free the aces.',
  pitch: 'Build each suit from ace to king. Use four free cells to move cards out of the way and uncover the next rank.',
  rules: [
    'Move all 52 cards to the four suit spaces at the top right, ace first and king last. Cards that go home stay there.',
    'Drag a card or run to a pile, or tap the card then the pile. Tap it again to cancel. Build columns downward, alternating red and black. Any card can start an empty column. Each cell at the top left holds one card.',
    'Tap the first card of a descending, alternating run to move it as a group. You can carry one card plus one per free cell. Each empty column doubles that limit, not counting the destination.',
    'Finish appears when every column runs downward in rank, so all cards can go home. If there are no legal transfers, the deal ends.', keyboard + ' Escape cancels a selection.'
  ],
  initial() {
    const s: FreeCell = Array.from({ length: 16 }, () => []);
    shuffled().forEach((card, i) => s[i % 8].push(card));
    return s;
  },
  valid(s, mode) {
    return mode === 'solo' && list(s, 16) && s.every((p, i) => i < 8 ? cards(p, 0, 19) : i < 12 ? cards(p, 0, 1)
      : cards(p, 0, 13) && p.every((c, j) => c === (i - 12) * 13 + j)) && cards(s.flat(), 52);
  },
  turn: () => 0, result,
  move(s, a) {
    if (!a || result(s)) return s;
    if (a === 'finish') {
      if (!finishable(s)) return s;
      return s.map((_, i) => i < 12 ? [] : Array.from({ length: 13 }, (_, j) => (i - 12) * 13 + j));
    }
    if (!legal(s, a)) return s;
    const next = s.slice();
    next[a.to] = s[a.to].concat(s[a.from].slice(-a.count));
    next[a.from] = s[a.from].slice(0, -a.count);
    return next;
  },
  render(root, s, ctx) {
    type Pick = Omit<Move, 'to'>;
    const drag = cardDrag<Pick, number>(root, (pick, to) => {
      const move = { ...pick, to };
      if (legal(s, move)) ctx.dispatch(move);
    });
    function paint(pick?: Pick, focus?: string) {
      const prompt = pick ? 'Selection ready.' : 'Pick a card or a run.';
      const { board, bar, message, locked, send } = table(root, ctx, 'freecell', `${progress(s)} / 52`, prompt, result(s),
        pick && (() => paint(undefined, focus)));
      function slot(i: number, count = 1) {
        const card = s[i].at(-count), key = `${i}-${count}`;
        const place = i < 8 ? `Column ${i + 1}` : i < 12 ? `Cell ${i - 7}` : `${suitNames[i - 12]} foundation`;
        const target = pick && count === 1 && legal(s, { ...pick, to: i });
        const selectable = i < 12 && count <= run(s[i]);
        const picked = pick?.from === i && count === pick.count;
        const label = `${place}, ${card === undefined ? 'empty' : nameOf(card)}${count > 1 ? ` and ${count - 1} below` : ''}`;
        function tap() {
          if (target) send({ ...pick!, to: i }, key);
          else if (!selectable) message.textContent = 'That move isn’t allowed.';
          else paint(picked ? undefined : { from: i, count }, key);
        }
        const btn = control(key, label, !locked && ((pick && count === 1) || selectable) ? tap : undefined);
        if (selectable && !locked) drag.source(btn, { from: i, count }, count);
        if (count === 1) drag.target(btn, i);
        if (selectable) btn.setAttribute('aria-pressed', String(picked));
        if (pick?.from === i && count <= pick.count) btn.classList.add('pc-selected');
        btn.append(card !== undefined ? face(card) : i >= 12 ? element('span', `pc-card pc-space ${color(i - 12)}`, suits[i - 12])
          : element('span', 'pc-card pc-space', i >= 8 ? '◇' : ''));
        return btn;
      }
      const rail = element('div', 'pc-grid pd-rail');
      for (let i = 8; i < 16; i++) rail.append(slot(i));
      const grid = element('div', 'pc-grid pd-columns');
      s.slice(0, 8).forEach((p, i) => {
        const column = element('div', 'pc-column');
        if (!p.length) column.append(slot(i));
        p.forEach((_, j) => column.append(slot(i, p.length - j)));
        grid.append(column);
      });
      board.append(rail, grid);
      if (pick) {
        bar.append(action('cancel', 'Cancel', () => paint(undefined, focus)));
      } else if (!locked && finishable(s)) bar.append(action('finish', 'Finish', () => send('finish', 'finish')));
      if (focus) restore(root, focus);
    }
    paint();
    return drag;
  }
};
