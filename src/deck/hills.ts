import type { Context, Game } from '../contract';
import { cardDrag } from '../cards/drag';
import { rank } from '../cards/rules';
import { back, element, face, nameOf } from '../cards/art';
import { action, cards, control, index, keyboard, list, record, restore, shuffled, stock, table } from './common';

// Both layouts number the tableau 0–27 from the top, left to right. Keep the
// deal and a short play log so a backup must describe a reachable position.
export type HillMove = 'draw' | number[];
export interface Hill { deal: number[]; plays: HillMove[] }
interface Spot { x: number; y: number; below: number[] }
const triangle: Spot[] = [], peaks: Spot[] = [];
for (let y = 0; y < 7; y++) {
  for (let i = 0; i <= y; i++) {
    const child = triangle.length + y + 1;
    triangle.push({ x: i + (6 - y) / 2, y, below: y === 6 ? [] : [child, child + 1] });
  }
}
for (let y = 0; y < 3; y++) {
  for (let peak = 0; peak < 3; peak++) {
    for (let i = 0; i <= y; i++) {
      // In the last row the three bases join into one ten-card strip.
      const child = peaks.length + (y + 1) * 3 + (y === 2 ? 0 : peak);
      peaks.push({ x: peak * 3 + i + (3 - y) / 2, y, below: [child, child + 1] });
    }
  }
}
for (let x = 0; x < 10; x++) peaks.push({ x, y: 3, below: [] });
const adjacent = (a: number, b: number) => [1, 12].includes(Math.abs(rank(a) - rank(b)));

// Tableau and waste slots use deal indices. Only the current waste is in play.
export function position({ deal, plays }: Hill, pyramid: boolean) {
  const layout = pyramid ? triangle : peaks;
  const removed = new Set<number>();
  const waste: number[] = [];
  let next = 28;
  if (!pyramid) waste.push(next++);
  const free = (i: number) => !removed.has(i) && layout[i].below.every(j => removed.has(j));
  const exposed = () => layout.flatMap((_, i) => free(i) ? [i] : []);
  const clear = () => removed.size === 28;
  const discard = () => waste.at(-1);
  function legal(a: HillMove) {
    if (clear()) return false;
    if (a === 'draw') return next < 52;
    if (!list(a, 1, pyramid ? 2 : 1) || !a.every(i => index(i, 52) && (i < 28 ? free(i) : i === discard()))) return false;
    if (!pyramid) return a[0] < 28 && adjacent(deal[a[0]], deal[discard()!]);
    return a[0] !== a[1] && a.reduce((sum, i) => sum + rank(deal[i]), 0) === 13;
  }
  for (const play of plays) {
    if (!legal(play)) return null;
    if (play === 'draw') waste.push(next++);
    else for (const i of play) {
      if (i < 28) removed.add(i);
      if (!pyramid) waste.push(i);
      else if (i >= 28) waste.pop();
    }
  }
  const open = exposed();
  const last = discard();
  if (pyramid && last !== undefined) open.push(last);
  const playable = open.filter(i => legal([i]) || (pyramid && open.some(j => legal([i, j]))));
  const left = 28 - removed.size;
  const result = clear() ? (pyramid ? 'Pyramid cleared!' : 'All three peaks cleared!')
    : next < 52 || playable.length ? null : `No moves · ${left} left`;
  return { layout, removed, last, open, playable, left, result, stockSize: 52 - next, legal };
}
function logic(pyramid: boolean) {
  return {
    modes: ['solo'] as ['solo'],
    initial: (): Hill => ({ deal: shuffled(), plays: [] }),
    valid(s: unknown, mode: string) {
      return mode === 'solo' && record(s, 'deal plays') && cards(s.deal, 52) && list(s.plays, 0, pyramid ? 54 : 51)
        && !!position({ deal: s.deal, plays: s.plays as HillMove[] }, pyramid);
    },
    turn: () => 0 as const,
    result: (s: Hill) => position(s, pyramid)!.result,
    move(s: Hill, a: HillMove) {
      const p = position(s, pyramid)!;
      return !p.result && p.legal(a) ? { ...s, plays: [...s.plays, a === 'draw' ? a : a.slice()] } : s;
    },
    render(root: HTMLElement, s: Hill, ctx: Context<HillMove>) {
      const { layout, removed, last, open, left, result, stockSize, legal } = position(s, pyramid)!;
      const kingSlot = -1; // outside the deal; never stored in a play
      const drag = cardDrag<number, number>(root, (from, to) => {
        if (ctx.busy || result || (!pyramid && to !== last)) return;
        const move = pyramid && to !== kingSlot ? [from, to] : [from];
        if (legal(move)) ctx.dispatch(move);
      });
      function paint(pick?: number) {
        const cancel = () => paint();
        const prompt = pyramid ? 'Pair to 13. Kings go alone.' : 'Choose a card or draw.';
        const { board, bar, message, locked, send } = table(root, ctx, pyramid ? 'pyramid' : 'tripeaks', `${left} left`, prompt, result,
          pick === undefined ? undefined : cancel);
        if (pick !== undefined) bar.append(action('cancel', 'Cancel', cancel));
        function slot(i: number) {
          const exposed = i === last || open.includes(i), show = pyramid || exposed;
          const pair = pick !== undefined && legal([pick, i]);
          const active = open.includes(i) && !locked;
          const key = `card-${i}`;
          const place = i === last ? (pyramid ? 'Waste' : 'Discard') : `Row ${layout[i].y + 1}, card ${i + 1}`;
          const label = `${place}, ${show ? nameOf(s.deal[i]) : 'face down'}${!exposed ? ', covered' : ''}`;
          function tap() {
            if (pair) send([pick!, i], 'draw');
            else if (legal([i])) send([i], 'draw');
            else if (pyramid) paint(pick === i ? undefined : i);
            else message.textContent = 'That card doesn’t fit.';
          }
          const btn = control(key, label, active ? tap : undefined);
          if (active) {
            drag.source(btn, i);
            if (pyramid) drag.target(btn, i);
          }
          if (pick === i) btn.classList.add('pc-selected');
          if (pyramid && active) btn.setAttribute('aria-pressed', String(pick === i));
          if (!exposed) btn.classList.add('pd-covered');
          btn.append(show ? face(s.deal[i]) : back());
          return btn;
        }
        const hill = element('div', 'pd-hill');
        layout.forEach(({ x, y }, i) => {
          if (removed.has(i)) return;
          const btn = slot(i);
          btn.style.left = `${100 * x / (pyramid ? 7 : 10)}%`;
          btn.style.top = `calc(${y} * var(--rise))`;
          hill.append(btn);
        });
        const tray = element('div', 'pc-green');
        const draw = stock(stockSize, stockSize && !locked ? () => send('draw', 'draw') : undefined);
        const waste = last === undefined ? element('span', 'pc-card pc-space', '–') : slot(last);
        tray.append(draw, waste);
        if (pyramid) {
          const kings = element('span', 'pc-card pc-space pd-kings', 'K');
          kings.setAttribute('role', 'img');
          kings.setAttribute('aria-label', 'Drop a king here to remove it');
          if (!locked) drag.target(kings, kingSlot);
          tray.append(kings);
        } else if (!locked && last !== undefined) {
          drag.target(waste, last);
        }
        board.append(hill, tray);
        if (pick !== undefined) restore(root, `card-${pick}`);
      }
      paint();
      return drag;
    }
  };
}
export const pyramid: Game<Hill, HillMove> = {
  ...logic(true), id: 'pyramid', name: 'Pyramid', minutes: '3–6 min',
  blurb: 'Find pairs worth thirteen and take down the pyramid.',
  pitch: 'Clear the pyramid by pairing uncovered cards that add up to 13. Kings go on their own.',
  rules: [
    'Remove all 28 pyramid cards. A card is free when neither of the two cards below it covers it.',
    'Tap two free cards totaling 13, or drag one onto the other. An ace is 1, a jack 11 and a queen 12. Tap a selected card again to cancel.',
    'Remove a king on its own: tap it once or drag it to the K space beside the waste. Undo takes back one play or draw.',
    'Tap the deck to turn one card onto the waste. Its top card can play just like a free card. Removing it uncovers the card beneath. There is only one trip through the deck.',
    'You win as soon as the pyramid is empty. If you run out of draws and plays first, the deal ends.', keyboard + ' Escape cancels a selection.'
  ]
};
export const tripeaks: Game<Hill, HillMove> = {
  ...logic(false), id: 'tripeaks', name: 'Tri Peaks', minutes: '3–5 min',
  blurb: 'Climb three peaks one rank at a time.',
  pitch: 'Clear all three peaks by playing exposed cards one rank higher or lower than the discard. Draw for a fresh start when you get stuck.',
  rules: [
    'Clear all 28 cards. Tap an exposed card or drag it onto the discard beside the deck. Go up or down one rank in any suit. Ace connects both king and two.',
    'Undo takes back one play or draw.',
    'Clearing both cards below a face-down card reveals it. The peaks share the bottom row, so clearing a gap may help two peaks.',
    'Tap the deck at any time to replace the discard. There is no redeal. After the last draw, play on until the peaks are clear or you have no moves left.', keyboard
  ]
};
