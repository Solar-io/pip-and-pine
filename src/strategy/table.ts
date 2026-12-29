import type { Context } from '../contract';
import { coordinate, player, range, type State } from './core';

type Table = {
  id: 'checkers' | 'morris' | 'dots' | 'tictactoe' | 'gomoku';
  names: [string,string];
  size: number;
  actions: number[];
  goal: string;
  hint: string;
  scores?: string[];
  highlights?: number[];
  stride?: number;
  forced?: number | null;
};
function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) {
  const el = document.createElement(tag);
  el.className = 'st-' + cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
const ring = [[0,0],[3,0],[6,0],[6,3],[6,6],[3,6],[0,6],[0,3]];
function location(id: Table['id'], i: number, size: number) {
  if (id === 'morris') {
    const r = Math.floor(i / 8);
    return ring[i % 8].map(n => n === 3 ? n : n ? 6 - r : r);
  }
  if (id === 'dots') return i < 20 ? [i % 4 + .5, Math.floor(i / 4)] : [i % 5, Math.floor((i - 20) / 5) + .5];
  return [i % size, Math.floor(i / size)];
}
function place(el: HTMLElement, [x,y]: number[], size: number) {
  el.style.left = `${100 * x / (size - 1)}%`;
  el.style.top = `${100 * y / (size - 1)}%`;
}
function decorate(field: HTMLElement, s: State, table: Table) {
  if (table.id === 'dots') {
    for (const i of range(16)) {
      const owner = s.cells[40 + i];
      if (!owner) continue;
      const box = node('span','box', String(owner));
      box.dataset.piece = String(owner);
      box.setAttribute('aria-hidden','true');
      place(box, [i % 4 + .5, Math.floor(i / 4) + .5], 5);
      field.append(box);
    }
    for (const i of range(25)) {
      const dot = node('i','pin');
      place(dot, [i % 5, Math.floor(i / 5)], 5);
      field.append(dot);
    }
  }
  if (table.id === 'morris') {
    for (const cls of ['outer','middle','inner','horizontal','vertical','rose']) field.append(node('i',cls));
  }
  if (table.id === 'gomoku') {
    for (const i of [42,48,84,120,126]) {
      const dot = node('i','pin');
      place(dot, location(table.id,i,13),13);
      field.append(dot);
    }
  }
}

export function render(root: HTMLElement, s: State, ctx: Context<number>, table: Table) {
  const { id, size, actions, stride, names, forced } = table;
  const outer = node('section','game');
  outer.dataset.board = id;
  const status = node('div','status');
  status.setAttribute('role','status');
  const prompt = node('strong','prompt');
  const middle = node('div','call');
  const thinking = ctx.busy && actions.length > 0 && ctx.mode === 'solo' && s.turn === 1;
  middle.append(prompt, node('span','goal', table.goal));
  for (const seat of [0,1] as const) {
    const card = node('div','player');
    card.dataset.piece = String(seat + 1);
    const marker = node('span','piece');
    marker.setAttribute('aria-hidden','true');
    const who = node('b','name', player(seat,ctx.mode));
    const label = node('span','label', names[seat] + (table.scores ? ` · ${table.scores[seat]}` : ''));
    const title = node('div','title');
    title.append(who,label);
    card.append(marker, title);
    if (seat === s.turn && (!ctx.busy || thinking)) {
      card.classList.add('st-active');
      card.setAttribute('aria-current','true');
    }
    status.append(card);
    if (!seat) status.append(middle);
  }
  const board = node('div','board');
  const field = node('div','field');
  field.style.setProperty('--st-size',String(size));
  board.append(field);
  decorate(field,s,table);
  outer.append(status,board);
  root.append(outer);

  const last = s.history.at(-1);
  const length = id === 'dots' ? 40 : s.cells.length;
  const spots = range(length).map(i => location(id,i,size));
  const sources = new Set(stride ? actions.map(action => Math.floor(action / stride) - 1) : []);
  let selected = forced ?? null;
  const targets = new Map<number,number>();
  const buttons = spots.map(([x,y],i) => {
    const b = node('button','spot');
    b.type = 'button';
    b.dataset.spot = String(i);
    b.dataset.piece = String(s.cells[i]);
    const name = coordinate(y * size + x, size);
    let label = `${name}, empty`;
    if (id === 'dots') {
      b.classList.add(i < 20 ? 'st-across' : 'st-down');
      label = i < 20 ? `Across from ${coordinate(Math.floor(i / 4) * 5 + i % 4,5)}` : `Down from ${coordinate(i - 20,5)}`;
      if (s.cells[i]) label += `, ${names[s.cells[i] - 1]}`;
    } else if (s.cells[i]) {
      label = `${name}, ${names[(s.cells[i]-1) % 2]}${s.cells[i] > 2 ? ' king' : ''}`;
      b.append(node('span','piece'));
    }
    if (id === 'checkers' && (x+y)%2) b.classList.add('st-dark');
    if (id === 'morris' || id === 'gomoku' || id === 'dots') place(b, [x,y], size);
    if (table.highlights?.includes(i)) b.classList.add('st-line');
    if (last !== undefined && last % (stride ?? length) === i) b.classList.add('st-last');
    b.setAttribute('aria-label',label);
    b.onclick = e => {
      if (ctx.busy) return;
      const action = targets.get(i);
      if (action !== undefined) {
        ctx.dispatch(action);
        // Only restore focus for keyboard activation, never on initial render.
        if (!e.detail) root.querySelector<HTMLButtonElement>('.st-spot:not(:disabled)')?.focus({ preventScroll: true });
      } else if (sources.has(i) && forced == null) {
        selected = selected === i ? null : i;
        refresh();
      }
    };
    field.append(b);
    return b;
  });
  function refresh() {
    targets.clear();
    for (const action of actions) {
      if (!stride) targets.set(action, action);
      else if (selected !== null && Math.floor(action / stride) - 1 === selected) targets.set(action % stride, action);
    }
    prompt.textContent = ctx.busy ? thinking ? 'Thinking…' : 'Game over' :
      selected === null ? table.hint : forced != null ? 'Keep jumping' : 'Choose a landing';
    buttons.forEach((b,i) => {
      const target = !ctx.busy && targets.has(i);
      const source = !ctx.busy && sources.has(i) && forced == null;
      b.disabled = !target && !source;
      b.classList.toggle('st-target',target);
      b.classList.toggle('st-source',source);
      b.classList.toggle('st-selected',selected === i);
      if (source) b.setAttribute('aria-pressed',String(selected === i));
    });
  }
  refresh();
  // For sparse boards choose the closest playable point in that direction,
  // favoring the same row or column. Tab always follows the native order.
  field.onkeydown = e => {
    const here = buttons.indexOf(e.target as HTMLButtonElement);
    if (here < 0) return;
    if (e.key === 'Escape' && forced == null && selected !== null) {
      e.stopPropagation();
      const from = selected;
      selected = null;
      refresh();
      buttons[from].focus();
      return;
    }
    if (!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    let best = Infinity, next = here;
    const horizontal = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
    const sign = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    spots.forEach(([x,y],i) => {
      if (buttons[i].disabled) return;
      const dx = x - spots[here][0], dy = y - spots[here][1];
      const along = (horizontal ? dx : dy) * sign;
      const distance = along + Math.abs(horizontal ? dy : dx) * 2;
      if (along > 0 && distance < best) { next = i; best = distance; }
    });
    buttons[next].focus();
  };
}
