import type { Context, Mode, Seat } from '../contract';
import { count, flips, player, winningLine, type Position } from '../boards';

type Render = (root: HTMLElement, s: Position, ctx: Context<number>) => void;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, classes: string, text?: string) {
  const node = document.createElement(tag);
  node.className = classes;
  if (text) node.textContent = text;
  return node;
}

function control(root: HTMLElement, ctx: Context<number>, action: number, label: string, classes: string) {
  const button = element('button', classes);
  button.type = 'button';
  button.disabled = ctx.busy;
  button.dataset.move = String(action);
  button.setAttribute('aria-label', label);
  button.addEventListener('click', event => {
    if (ctx.busy) return;
    ctx.dispatch(action);
    // The host replaces the whole table synchronously. Keep keyboard users nearby.
    if (event.detail === 0) {
      const legal = root.querySelectorAll<HTMLButtonElement>('.pp-board button:enabled');
      const target = Array.from(legal).find(b => b.dataset.move === String(action)) ?? legal[0];
      target?.focus({ preventScroll: true });
    }
  });
  return button;
}

function seatLabel(seat: Seat, mode: Mode, piece: string) {
  return `${player(seat, mode)} · ${piece}`;
}
function table(root: HTMLElement, kind: string, s: Position, ctx: Context<number>, sides: string[],
               counts: number[], prompt: string, caption: string, done: boolean) {
  const group = element('div', `pp-board pp-${kind} pp-turn-${s.turn}`);
  const status = element('div', 'pp-status');
  for (const seat of [0, 1] as const) {
    const active = !done && seat === s.turn;
    const side = element('div', `pp-side pp-seat-${seat}${active ? ' pp-active' : ''}`);
    if (active) side.setAttribute('aria-current', 'true');
    side.append(element('span', 'pp-token'), element('span', 'pp-name', seatLabel(seat, ctx.mode, sides[seat])),
      element('strong', 'pp-tally', String(counts[seat])));
    status.append(side);
  }
  const message = element('div', 'pp-message', done ? 'Game over' : ctx.busy ? 'Computer is thinking…' : prompt);
  message.setAttribute('role', 'status');
  const surface = element('div', 'pp-surface');
  surface.setAttribute('role', 'group');
  surface.setAttribute('aria-label', caption);
  group.append(status, message, surface);
  root.replaceChildren(group);
  return surface;
}

export const renderFour: Render = (root, s, ctx) => {
  const { cells, last } = s;
  const line = winningLine(s);
  const done = !!line.length || !cells.includes(0);
  const board = table(root, 'four', s, ctx, ['Red', 'Yellow'], [count(cells, 1), count(cells, 2)],
    'Choose a column to drop a chip.', 'Four in a Row', done);
  for (let col = 0; col < 7; col++) {
    const open = !done && !cells[col];
    const slots = Array.from({ length: 6 }, (_, row) => col + 7 * row);
    const stack = slots.filter(i => cells[i]).map(i => cells[i] === 1 ? 'red' : 'yellow').reverse();
    const label = `Column ${col + 1}, bottom up: ${stack.join(', ') || 'empty'}. Drop ${s.turn ? 'yellow' : 'red'}`;
    const column = open ? control(root, ctx, col, label, 'pp-column') : element('div', 'pp-column');
    column.append(element('span', 'pp-guide'));
    for (const i of slots) {
      const hole = element('span', 'pp-hole');
      if (cells[i]) {
        const chip = element('span', `pp-token pp-seat-${cells[i] - 1}`);
        if (last === i) chip.classList.add('pp-last');
        if (line.includes(i)) chip.classList.add('pp-won');
        hole.append(chip);
      }
      column.append(hole);
    }
    board.append(column);
  }
};

export const renderReversi: Render = (root, s, ctx) => {
  const { cells, last, turn } = s;
  const options = cells.map((_, i) => flips(cells, i, turn).length);
  const done = !options.some(Boolean);
  const pass = last !== null && cells[last] === turn + 1;
  const prompt = pass ? `${player(turn ? 0 : 1, ctx.mode)} passed. Play again.` : 'Place a disc on a marked square.';
  const board = table(root, 'reversi', s, ctx, ['Black', 'White'], [count(cells, 1), count(cells, 2)], prompt, 'Reversi', done);
  cells.forEach((v, i) => {
    const coord = 'ABCDEFGH'[i % 8] + (1 + Math.floor(i / 8));
    const n = options[i];
    const tile = n ? control(root, ctx, i, `${coord}, flip ${n} ${n === 1 ? 'disc' : 'discs'}`, 'pp-tile') : element('div', 'pp-tile');
    if (v) tile.append(element('span', `pp-token pp-seat-${v - 1}${i === last ? ' pp-last' : ''}`));
    if (n) tile.append(element('span', 'pp-target'));
    board.append(tile);
  });
};

// Stone placement is stable across turns and reloads. Large heaps tuck under the count.
function pitContents(pit: HTMLElement, stones: number, seed: number) {
  const pile = element('span', 'pp-pile');
  pile.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < Math.min(stones, 22); i++) {
    const pebble = element('span', `pp-stone pp-glass-${(i + seed) % 5}`);
    const angle = 2.4 * i + seed;
    const radius = 34 * Math.sqrt((i + 1) / Math.max(4, Math.min(22, stones)));
    pebble.style.left = `${50 + Math.cos(angle) * radius}%`;
    pebble.style.top = `${50 + Math.sin(angle) * radius}%`;
    pebble.style.transform = `translate(-50%, -50%) rotate(${(i * 53 + seed * 27) % 90 - 45}deg)`;
    pile.append(pebble);
  }
  pit.append(pile, element('span', 'pp-amount', String(stones)));
}
export const renderKalah: Render = (root, s, ctx) => {
  const { cells, turn, history, last } = s;
  const done = cells[6] + cells[13] === 48;
  const from = history[history.length - 1];
  const bonus = last === 6 || last === 13;
  const capture = last !== null && !cells[last] && !done;
  const row = turn ? 'top' : 'bottom';
  const prompt = bonus ? `Extra turn! Choose a ${row} pit.` : `${capture ? 'Capture! ' : ''}Choose a ${row} pit.`;
  const board = table(root, 'kalah', s, ctx, ['Bottom', 'Top'], [cells[6], cells[13]], prompt, 'Mancala · Kalah', done);
  for (const i of [13,12,11,10,9,8,7,6,0,1,2,3,4,5]) {
    const store = i === 6 || i === 13;
    const legal = !store && !!cells[i] && (i < 6 ? 0 : 1) === turn;
    const label = `${row} pit ${i < 6 ? i + 1 : 13 - i} from left, ${cells[i]} ${cells[i] === 1 ? 'stone' : 'stones'}`;
    const pit = legal ? control(root, ctx, i, label, 'pp-pit') : element('div', 'pp-pit');
    if (store) pit.classList.add('pp-bank', i === 6 ? 'pp-right' : 'pp-left');
    if (last === i) pit.classList.add('pp-last');
    if (from === i) pit.classList.add('pp-from');
    pitContents(pit, cells[i], i);
    board.append(pit);
  }
};
