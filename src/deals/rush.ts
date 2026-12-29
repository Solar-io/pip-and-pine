import type { Context, Game } from '../contract';
import { chairName, seatStrip } from '../seats';
import { element } from '../cards/art';
import { action, control, keyboard, restore, table } from '../deck/common';
import { canDraw, chairs, choose, colors, drawable, drawOne, field, initial, labels, mark, matches, moveRush, paint, result,
  title, validRush, wild, type Choice, type Rush } from './color';

// Each ink has its own silhouette, printed on both the corner and center.
const cuts = [
  'M20 0 24 11 34 6 29 16 40 20 29 24 34 34 24 29 20 40 16 29 6 34 11 24 0 20 11 16 6 6 16 11Z',
  'M20 0Q22 6 32 16C50 42 -10 49 8 16Q18 6 20 0Z',
  'M1 20 11 3H29L39 20 29 37H11Z',
  'M20 1 35 20H29L40 34H24V39H16V34H0L11 20H5Z'
];
function cut(color: number) {
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('viewBox', '0 0 40 40');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', cuts[color]);
  path.setAttribute('fill', 'currentColor');
  icon.append(path);
  return icon;
}
function print(card?: number) {
  const el = element('span', 'pc-card dl-print');
  el.setAttribute('aria-hidden', 'true');
  if (card === undefined || wild(card)) {
    el.classList.add(card === undefined ? 'dl-back' : 'dl-wild');
    el.append(element('b', '', card === undefined ? 'R' : 'W'));
  } else {
    const ink = paint(card), label = labels[mark(card)];
    el.classList.add(`dl-ink-${ink}`);
    const index = element('span', 'dl-index', mark(card) === 7 ? '»' : label);
    index.append(cut(ink));
    el.append(index, cut(ink), element('b', mark(card) === 7 ? 'dl-fast' : '', label));
  }
  return el;
}
function swatch(i: number) {
  const tag = element('span', `dl-chip dl-ink-${i}`, colors[i]);
  tag.append(cut(i));
  return tag;
}
function render(root: HTMLElement, s: Rush, ctx: Context<Choice>) {
  const f = field(s, ctx.mode), done = result(f, ctx.mode, s.plays.length), shared = ctx.mode === 'together';
  // Only one hand is ever built: the person's, or the shared screen's player to move.
  const seat = shared ? f.turn : 0, mine = f.turn === seat, hand = f.hands[seat];
  const draw = canDraw(f), more = drawable(f), stock = more ? 'Draw one' : 'Pass';
  function show(pick?: number, focus?: string) {
    const extra = pick !== undefined ? 'Choose the next color.' : !mine ? `${chairName(f.turn, ctx.mode)}’s turn…`
      : draw ? `${stock} to end your turn.` : f.again ? 'Rush! Play again.' : 'Your turn.';
    const cancel = () => show(undefined, `play-${pick}`);
    const recap = !shared && !f.turn && f.lastPine;
    const stat = shared ? chairName(f.turn, ctx.mode) : f.hands.length === 2 ? `Pine · ${f.hands[1].length}` : `Stock · ${f.left}`;
    const { board, message, locked, send } = table(root, ctx, 'color', stat, `${recap === f.last ? '' : f.last} ${extra}`.trim(), done,
      pick === undefined ? undefined : cancel);
    board.classList.add('dl-table');
    const players = seatStrip(f.hands.map((h, i) => ({ name: chairName(i, ctx.mode),
      info: `${h.length} ${h.length === 1 ? 'card' : 'cards'}`, note: f.notes[i], active: !done && i === f.turn })));
    board.append(players);
    if (recap && !ctx.busy) board.append(element('div', 'dl-recap', recap));
    const middle = element('div', 'dl-crossing');
    const take = !locked && mine && draw ? () => send({ card: drawOne }, 'draw') : undefined;
    const pile = control('draw', `${stock}, ${f.left} left`, take, 'pc-slot dl-stock');
    if (more) pile.append(print());
    pile.append(element('span', 'dl-count', f.left || !more ? String(f.left) : '↻'));
    const top = print(f.top);
    const info = element('div', 'dl-call');
    if (pick !== undefined) {
      const choices = element('div', 'dl-palette');
      colors.forEach((name, color) => {
        const key = `color-${color}`;
        const btn = control(key, `Call ${name}`, () => send({ card: pick, color }, key), 'dl-swatch');
        btn.append(swatch(color));
        choices.append(btn);
      });
      info.append(choices, action('cancel', 'Cancel', cancel));
    } else {
      info.append(element('span', '', `On top · ${title(f.top)}`), swatch(f.color));
      if (!done) info.append(action('take', stock, take));
    }
    middle.append(pile, top, info);
    board.append(middle);
    if (done && shared) return;
    const row = element('div', 'pc-hand dl-rush-hand');
    for (const card of hand) {
      const legal = matches(f, card) && !locked && mine;
      const key = `play-${card}`;
      const click = () => wild(card) ? show(card, 'color-0') : send({ card }, key);
      const cls = pick === card ? ' pc-selected' : '';
      const btn = control(key, `Play ${title(card)}`, locked || !mine ? undefined : legal ? click : () => { message.textContent = 'That card doesn’t match.'; }, 'pc-slot' + cls);
      if (wild(card)) btn.setAttribute('aria-pressed', String(pick === card));
      btn.append(print(card));
      row.append(btn);
    }
    board.append(element('div', 'dl-count-line', `${shared ? `${chairName(seat, ctx.mode)}’s` : 'Your'} hand · ${hand.length}`), row);
    if (focus) restore(root, focus);
  }
  show();
}
export const color: Game<Rush, Choice> = {
  id: 'color', name: 'Color Rush', modes: ['solo', 'together'], noUndo: true, minutes: '2–5 min',
  privateHands: true, publicFinish: true,
  seats: { solo: [2, 3, 4], together: [2, 3, 4] }, chairs,
  blurb: 'Match the ink or number. Race to go out.',
  pitch: 'Empty your hand first by matching a color or rank. Chain Rush cards for extra turns or use a wild to choose the next color. Play one to three computer rivals, or share one device with two to four people.',
  rules: [
    'Two to four players start with six cards each. Solo, you play one to three computer rivals; together, everyone passes one device. Turns go in order around the table and the first to empty their hand wins. Play one card matching the color or rank on top. Each color has a distinct symbol: coral star, lake drop, honey hexagon or fern tree.',
    'The 40 cards include 1 through 7, Rush and +2 in each color, plus four wilds. A Rush (») gives you another turn. A +2 makes the next player draw up to two cards before taking their usual turn. Match these cards by color or by their special symbol.',
    'A wild (W) fits anywhere. Pick a color to play it, or Cancel to go back. Only that color or another wild can follow. Going out wins immediately, before special effects.',
    'No match? Draw one to end your turn, even if the new card fits. With three or four players, an empty stock is refilled by shuffling the played cards under the top one. When there is nothing to draw, pass. If every player passes in a row, the game ends: fewest cards wins, and sharing the fewest is a tie. A round of three or four that reaches 400 turns ends the same way.', keyboard
  ],
  cpuBeats(root, s, choice) {
    const board = root.firstElementChild as HTMLElement;
    const prompt = root.querySelector<HTMLElement>('.pc-prompt')!;
    const f = field(s), name = chairName(f.turn, 'solo');
    function beat(ms: number, phase: string, target: string, text: string) {
      return { ms, show() {
        board.dataset.beat = phase;
        board.dataset.target = target;
        prompt.textContent = text;
      } };
    }
    // No hand index or face in markup until the play is public. A draw
    // remains face down even in its recap; stock size distinguishes a pass.
    if (!choice) {
      const drawn = s.plays.at(-1)?.card === drawOne;
      return [beat(1650, 'result', drawn ? (f.passes ? 'pass' : 'fan') : 'top', f.lastPine!)];
    }
    const picking = choice.card !== drawOne;
    return [
      beat(850, 'read', '', f.again && f.turn ? `${name} plays again…` : `${f.last} ${name}’s turn.`.trim()),
      picking ? beat(1250, 'choice', 'fan', `${name} picks a card…`)
        : drawable(f) ? beat(1250, 'choice', 'stock', `${name} draws one…`) : beat(1250, 'choice', 'pass', `${name} must pass.`),
    ];
  },
  initial: (_mode, n) => initial(n), valid: (s, mode) => (mode === 'solo' || mode === 'together') && validRush(s),
  turn: s => field(s).turn, result: (s, mode) => result(field(s, mode), mode, s.plays.length),
  move: moveRush, cpu: s => choose(field(s)), render
};
