import { cardDrag } from './cards/drag';
import type { Game } from './contract';
import { back, face, element } from './cards/art';
import { ranks } from './cards/rules';

type Spider = { cols: { hidden: number[]; shown: number[] }[]; stock: number[]; sets: number };
type Move = 'deal' | [number, number, number];
const validIndex = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n < max;
const run = (cards: number[]) => cards.every((v, i) => !i || cards[i - 1] === v + 1);
const dealable = (s: Spider) => !!s.stock.length && s.cols.every((c) => c.shown.length);
function can(s: Spider, a: number, start: number, b: number) {
  if (!validIndex(a, 10) || !validIndex(b, 10) || a === b) return false;
  const src = s.cols[a].shown,
    dest = s.cols[b].shown;
  return (
    validIndex(start, src.length) &&
    run(src.slice(start)) &&
    (!dest.length || dest.at(-1) === src[start] + 1)
  );
}
function end(s: Spider) {
  if (s.sets === 8) return 'All eight suits cleared!';
  if (dealable(s)) return null;
  for (const [a, col] of s.cols.entries())
    for (let start = col.shown.length - 1; start >= 0 && run(col.shown.slice(start)); start--) {
      if (s.cols.some((_, b) => can(s, a, start, b))) return null;
    }
  return 'No more moves';
}
export const spider: Game<Spider, Move> = {
  id: 'spider',
  name: 'Spider Solitaire',
  modes: ['solo'],
  minutes: '12–25 min',
  blurb: 'Build eight king-to-ace runs in this one-suit solitaire.',
  pitch:
    'Stack spades in descending order to clear complete runs from king to ace. Deal a fresh row when you need more options.',
  rules: [
    'This one-suit variation uses eight sets of spades. Build down one rank at a time. Ace is low.',
    'Drag a card or a descending run to a column one rank higher, or tap the card then the column. An empty column accepts any card or run. Tap the selected card again to deselect it.',
    'Completing a king-to-ace run removes it and turns up the next hidden card. Clear all eight runs to win.',
    'Deal row adds a card to every column. Fill all empty columns first. Use Undo to try another approach.',
  ],
  initial() {
    const stock = Array.from({ length: 104 }, (_, i) => i % 13);
    for (let i = 103; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [stock[i], stock[j]] = [stock[j], stock[i]];
    }
    return {
      stock,
      cols: Array.from({ length: 10 }, (_, i) => ({
        hidden: stock.splice(0, i < 4 ? 5 : 4),
        shown: [stock.pop()!],
      })),
      sets: 0,
    };
  },
  valid(x) {
    const s = x as Spider;
    if (
      !s ||
      !validIndex(s.sets, 9) ||
      !Array.isArray(s.cols) ||
      s.cols.length !== 10 ||
      !Array.isArray(s.stock) ||
      s.stock.length > 50 ||
      s.stock.length % 10
    )
      return false;
    const all = s.stock.slice();
    for (const [i, c] of s.cols.entries()) {
      if (
        !c ||
        !Array.isArray(c.hidden) ||
        !Array.isArray(c.shown) ||
        c.hidden.length > (i < 4 ? 5 : 4) ||
        c.shown.length > 104 ||
        (c.hidden.length && !c.shown.length)
      )
        return false;
      all.push(...c.hidden, ...c.shown);
    }
    return (
      all.length === 104 - 13 * s.sets &&
      all.every((v) => validIndex(v, 13)) &&
      ranks.every((_, i) => all.filter((v) => v === i).length === 8 - s.sets)
    );
  },
  turn: () => 0,
  result: end,
  move(s, m) {
    if (end(s)) return s;
    const next = structuredClone(s);
    if (m === 'deal') {
      if (!dealable(s)) return s;
      for (const c of next.cols) c.shown.push(next.stock.pop()!);
    } else {
      if (!Array.isArray(m) || !can(s, ...m)) return s;
      const [a, i, b] = m;
      next.cols[b].shown.push(...next.cols[a].shown.splice(i));
    }
    for (const c of next.cols) {
      while (c.shown.length >= 13 && run(c.shown.slice(-13))) {
        c.shown.splice(-13);
        next.sets++;
      }
      if (!c.shown.length && c.hidden.length) c.shown.push(c.hidden.pop()!);
    }
    return next;
  },
  render(root, s, ctx) {
    const drag = cardDrag<[number, number], number>(root, ([from, start], to) => {
      if (can(s, from, start, to)) ctx.dispatch([from, start, to]);
    });
    function paint(a = -1, start = -1) {
      const wrap = element('section', 'pc-table pc-spider');
      const bar = element('div', 'pc-status'),
        tip = element(
          'span',
          'pc-prompt',
          a >= 0
            ? 'Selection ready'
            : s.stock.length && !dealable(s)
              ? 'Deal unavailable'
              : 'Pick a card or run',
        );
      tip.setAttribute('role', 'status');
      const deal = element('button', 'pc-control pc-action', `Deal row · ${s.stock.length / 10}`);
      deal.disabled = ctx.busy || !dealable(s);
      deal.onclick = () => ctx.dispatch('deal');
      bar.append(element('strong', 'pc-stat', `${s.sets} / 8`), tip, deal);
      const grid = element('div', 'pc-grid');
      wrap.append(bar, grid);
      root.replaceChildren(wrap);
      for (const [b, c] of s.cols.entries()) {
        const col = element('div', 'pc-column');
        grid.append(col);
        if (c.hidden.length) {
          const h = element('div', 'pc-hidden');
          for (const _ of c.hidden) h.append(back());
          col.append(h);
        }
        for (let i = 0; i < Math.max(1, c.shown.length); i++) {
          const card = c.shown[i],
            target = i >= c.shown.length - 1 && can(s, a, start, b),
            selected = b === a && i >= start;
          const btn = element(
            'button',
            'pc-control pc-slot' + (selected ? ' pc-selected' : ''),
          );
          btn.setAttribute(
            'aria-label',
            `Column ${b + 1}, ${card == null ? 'empty' : ranks[card] + ' of spades'}`,
          );
          btn.disabled = ctx.busy || (card == null ? a < 0 : !run(c.shown.slice(i)));
          if (!btn.disabled && card != null) drag.source(btn, [b, i], c.shown.length - i);
          if (i >= c.shown.length - 1) drag.target(btn, b);
          btn.dataset.stack = `${b}-${i}`;
          btn.append(card == null ? element('span', 'pc-card pc-space', '–') : face(39 + card));
          btn.onclick = () => {
            if (target) ctx.dispatch([a, start, b]);
            else if (card == null) tip.textContent = 'That move isn’t allowed.';
            else {
              if (b === a && i === start) paint();
              else paint(b, i);
              root
                .querySelector<HTMLButtonElement>(`[data-stack="${b}-${i}"]`)
                ?.focus({ preventScroll: true });
            }
          };
          col.append(btn);
        }
      }
    }
    paint();
    return drag;
  },
};
