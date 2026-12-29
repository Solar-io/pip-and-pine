import { cardDrag } from './cards/drag';
import type { Context, Game } from './contract';
import { back, color, element, face, nameOf } from './cards/art';
import { chairName, seatStrip } from './seats';
import {
  type Klondike, type Golf, type Eights, type Transfer, type KAction, type GAction, type EAction,
  klondike, golf, eights, WASTE, HOME, top, rank, ranks, suit, suits, suitNames,
  legalK, legalGolf, source, canFinish, playable, drawCount, matches, DREW, PASSED
} from './cards/rules';

function control(label: string, click?: () => void, classes = '') {
  const button = element('button', `pc-control ${classes}`);
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.disabled = !click;
  if (click) button.onclick = click;
  return button;
}
function textButton(text: string, click: () => void) {
  const button = control(text, click, 'pc-action');
  button.textContent = text;
  return button;
}
function table<A>(root: HTMLElement, ctx: Context<A>, id: string, status: string, cancel?: () => void) {
  const board = element('section', `pc-table pc-${id}`);
  board.dataset.game = id;
  const bar = element('div', 'pc-status');
  const message = element('span', 'pc-prompt', status);
  message.setAttribute('role', 'status');
  bar.append(message);
  board.append(bar);
  root.replaceChildren(board);
  board.onkeydown = event => {
    if (event.key === 'Escape' && cancel) {
      event.preventDefault();
      cancel();
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    const buttons = Array.from(board.querySelectorAll<HTMLButtonElement>('button:enabled'));
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    event.preventDefault();
    const delta = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    buttons[(i + delta + buttons.length) % buttons.length].focus();
  };
  // The shell replaces the game synchronously. Restore keyboard position only
  // inside the newly mounted table; never move focus through a handoff veil.
  function send(action: A, focus?: string) {
    const keyboard = board.matches(':focus-within') && document.activeElement?.matches(':focus-visible');
    if (ctx.busy) return;
    ctx.dispatch(action);
    if (keyboard && focus) restore(root, focus);
  }
  return { board, bar, message, send };
}
function restore(root: HTMLElement, key: string) {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('.pc-table button:enabled'));
  (buttons.find(btn => btn.dataset.focus === key) ?? buttons[0])?.focus({ preventScroll: true });
}
function deckSlot(n: number, click?: () => void, recycle = false) {
  const label = recycle ? 'Recycle waste' : n ? `Draw one, ${n} left` : 'Empty deck';
  const button = control(label, click, 'pc-slot pc-deck');
  button.dataset.focus = 'deck';
  button.append(n && !recycle ? back() : element('span', 'pc-card pc-space', recycle ? '↻' : '–'));
  if (n || recycle) button.append(element('span', 'pc-count', recycle ? 'Reset' : String(n)));
  return button;
}
function empty(i: number) {
  return i >= HOME ? element('span', `pc-card pc-space ${color(i - HOME)}`, suits[i - HOME])
    : element('span', 'pc-card pc-space', i === WASTE ? '–' : 'K');
}
function strip(board: HTMLElement) {
  const row = element('div', 'pc-grid');
  board.append(row);
  return row;
}
function renderK(root: HTMLElement, s: Klondike, ctx: Context<KAction>) {
  type Pick = { from: number; count: number };
  const drag = cardDrag<Pick, number>(root, (pick, to) => {
    const move: Transfer = { ...pick, type: 'move', to };
    if (legalK(s, move)) ctx.dispatch(move);
  });
  function paint(pick?: Pick, focus?: string) {
    const done = klondike.result(s, ctx.mode);
    const progress = s.homes.reduce((n, p) => n + p.length, 0);
    const hint = pick ? `${nameOf(source(s, pick.from).at(-pick.count)!)}${pick.count > 1 ? ` · ${pick.count} cards` : ''}` : 'Pick a card or draw one.';
    const { board, bar, message, send } = table(root, ctx, 'klondike', done ?? hint, pick ? () => paint(undefined, focus) : undefined);
    const locked = ctx.busy || !!done;
    const counter = element('strong', 'pc-stat', `${progress} / 52`);
    bar.prepend(counter);
    if (pick) bar.append(textButton('Cancel', () => paint(undefined, focus)));
    else if (!locked && canFinish(s)) bar.append(textButton('Finish', () => send({ type: 'finish' })));
    function slot(id: number, count: number) {
      const pile = source(s, id);
      const card = pile.at(-count);
      const key = `${id}-${count}`;
      const pileName = id < WASTE ? `Column ${id + 1}` : id === WASTE ? 'Waste' : `${suitNames[id - HOME]} foundation`;
      const isPick = pick?.from === id && pick.count === count;
      const going: Transfer | undefined = pick && { ...pick, type: 'move', to: id };
      const target = going && legalK(s, going) && count === 1;
      const auto: Transfer | undefined = card !== undefined && count === 1 ? { type: 'move', from: id, count, to: HOME + suit(card) } : undefined;
      const canAuto = isPick && auto && legalK(s, auto);
      const text = `${pileName}, ${card === undefined ? 'empty' : nameOf(card)}${count > 1 ? ` and ${count - 1} below` : ''}`;
      function tap() {
        if (target) send(going!, `${id}-1`);
        else if (canAuto) send(auto!, `${id}-1`);
        else if (card === undefined) message.textContent = 'That move isn’t allowed.';
        else paint(isPick ? undefined : { from: id, count }, key);
      }
      const button = control(text, !locked && ((pick && id !== WASTE) || card !== undefined) ? tap : undefined, 'pc-slot');
      button.dataset.focus = key;
      if (!locked && card !== undefined) drag.source(button, { from: id, count }, count);
      if (id !== WASTE && count === 1) drag.target(button, id);
      if (card !== undefined) button.setAttribute('aria-pressed', String(isPick));
      if (pick?.from === id && count <= pick.count) button.classList.add('pc-selected');
      button.append(card === undefined ? empty(id) : face(card));
      return button;
    }
    const row = strip(board);
    const cycle = !s.stock.length && !!s.waste.length;
    row.append(deckSlot(s.stock.length, !locked && (cycle || s.stock.length) ? () => send({ type: 'draw' }, 'deck') : undefined, cycle),
      slot(WASTE, 1), element('span', 'pc-gap'), ...s.homes.map((_, i) => slot(HOME + i, 1)));
    const columns = strip(board);
    s.columns.forEach(({ down, up }, i) => {
      const col = element('div', 'pc-column');
      if (down.length) {
        const hidden = element('div', 'pc-hidden');
        hidden.setAttribute('aria-label', `${down.length} face down`);
        for (let j = 0; j < down.length; j++) hidden.append(back());
        col.append(hidden);
      }
      if (!up.length) col.append(slot(i, 1));
      up.forEach((_, j) => col.append(slot(i, up.length - j)));
      columns.append(col);
    });
    if (focus) restore(root, focus);
  }
  paint();
  return drag;
}

function renderGolf(root: HTMLElement, s: Golf, ctx: Context<GAction>) {
  const done = golf.result(s, ctx.mode);
  const drag = cardDrag<number, 'discard'>(root, column => {
    if (legalGolf(s, column)) ctx.dispatch({ type: 'play', column });
  });
  const left = s.columns.flat().length;
  const { board, bar, message, send } = table(root, ctx, 'golf', done ?? 'Choose a card or draw.');
  bar.prepend(element('strong', 'pc-stat', `${left} left`));
  const row = strip(board);
  s.columns.forEach((pile, i) => {
    const col = element('div', 'pc-column');
    if (!pile.length) col.append(element('span', 'pc-card pc-space', '✓'));
    pile.forEach((card, j) => {
      if (j < pile.length - 1) col.append(face(card));
      else {
        const btn = control(`Column ${i + 1}, ${nameOf(card)}`, done || ctx.busy ? undefined : () => {
          if (legalGolf(s, i)) send({ type: 'play', column: i }, `g${i}`);
          else message.textContent = 'That card doesn’t fit.';
        }, 'pc-slot');
        btn.dataset.focus = `g${i}`;
        if (!btn.disabled) drag.source(btn, i);
        btn.append(face(card));
        col.append(btn);
      }
    });
    row.append(col);
  });
  const green = element('div', 'pc-green');
  const deck = deckSlot(s.stock.length, !done && !ctx.busy && s.stock.length ? () => send({ type: 'draw' }, 'deck') : undefined);
  const discard = element('div', 'pc-discard');
  discard.setAttribute('aria-label', `Discard, ${nameOf(top(s.waste))}`);
  discard.append(face(top(s.waste)));
  drag.target(discard, 'discard');
  green.append(deck, discard);
  board.append(green);
  return drag;
}

function renderEights(root: HTMLElement, s: Eights, ctx: Context<EAction>) {
  function paint(wild?: number) {
    const shared = ctx.mode === 'together';
    // Only one hand is ever built: the person's, or the shared screen's player to move.
    const seat = shared ? s.turn : 0, mine = s.turn === seat;
    const done = eights.result(s, ctx.mode);
    const locked = ctx.busy || !!done || !mine;
    const canPlay = playable(s);
    const count = drawCount(s);
    const prompt = wild !== undefined ? 'Choose a suit.' : mine ? 'Your turn.' : `${chairName(s.turn, ctx.mode)} is playing…`;
    const { board, bar, message, send } = table(root, ctx, 'eights', done ?? prompt, wild !== undefined ? () => paint() : undefined);
    bar.prepend(element('strong', 'pc-stat', chairName(s.turn, ctx.mode)));
    board.append(seatStrip(s.hands.map((h, i) => {
      const last = s.last?.[i] ?? -1;
      return { name: chairName(i, ctx.mode), info: `${h.length} ${h.length === 1 ? 'card' : 'cards'}`, active: !done && i === s.turn,
        note: last < 0 ? '' : last === DREW ? 'Drew one' : last === PASSED ? 'Passed' : `Played ${ranks[rank(last) - 1]}${suits[suit(last)]}` };
    })));
    const center = element('div', 'pc-center');
    const draw = !locked && !canPlay && count ? () => send({ type: 'draw' }, 'last-drawn') : undefined;
    const deck = deckSlot(count, draw);
    const discard = element('div', 'pc-discard');
    discard.append(face(top(s.discard)));
    discard.setAttribute('aria-label', `Discard, ${nameOf(top(s.discard))}`);
    center.append(deck, discard);
    const side = element('div', 'pc-call');
    if (wild !== undefined) {
      const choices = element('div', 'pc-choices');
      suits.forEach((symbol, i) => {
        const btn = control(`Call ${suitNames[i]}`, () => send({ type: 'play', card: wild, suit: i }), `pc-choice ${color(i)}`);
        btn.textContent = symbol;
        choices.append(btn);
      });
      side.append(choices, textButton('Cancel', () => paint()));
    } else {
      const call = element('strong', `pc-called ${color(s.suit)}`, `${suits[s.suit]} ${suitNames[s.suit]}`);
      side.append(call);
      if (!locked && !canPlay && !count) side.append(textButton('Pass', () => send({ type: 'pass' })));
    }
    center.append(side);
    board.append(center);
    if (shared && (done || ctx.busy)) return;
    const hand = element('div', 'pc-hand');
    hand.setAttribute('aria-label', shared ? `Player ${seat + 1} hand` : 'Your hand');
    // Only the active hand is constructed. Never create opponent or stock
    // faces in the DOM, even under a back or during suit selection.
    for (const card of [...s.hands[seat]].sort((a, b) => a - b)) {
      const legal = matches(s, card);
      const play = () => rank(card) === 8 ? paint(card) : send({ type: 'play', card });
      const btn = control(nameOf(card), locked ? undefined : legal ? play : () => { message.textContent = 'That card doesn’t match.'; }, 'pc-slot');
      if (card === wild) btn.classList.add('pc-selected');
      // The rules append a draw to the hand before display sorting.
      if (card === top(s.hands[seat])) btn.dataset.focus = 'last-drawn';
      btn.append(face(card));
      hand.append(btn);
    }
    board.append(hand);
    if (wild !== undefined) board.querySelector<HTMLButtonElement>('.pc-choice')?.focus({ preventScroll: true });
  }
  paint();
}

export const cards: Game[] = [
  { ...klondike, render: renderK },
  { ...golf, render: renderGolf },
  { ...eights, render: renderEights }
];
