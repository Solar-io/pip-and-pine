import type { Context, Game, Mode, Seat } from '../contract';

export type Table<S> = Game<S, number> & { cpu(s: S): number; restart?(previous: S, mode: Mode): S };
export const other = (seat: Seat): Seat => (seat ? 0 : 1);
export const name = (i: number, m: Mode) => (m === 'solo' ? (i ? 'Computer' : 'You') : `Player ${i + 1}`);
export const win = (i: number, m: Mode) => name(i, m) + (m === 'solo' && i === 0 ? ' win!' : ' wins!');
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const controls =
  'Tap a button or use Tab and Enter or Space. You start against the computer, or Player 1 starts on a shared screen.';
export function best(list: number[], value: (a: number) => number) {
  return list.reduce((pick, a) => (value(a) > value(pick) ? a : pick));
}

// Recreate each decision, including chance outcomes, without rolling again.
// All other fields are derived; compare only against the bounded, shallow model.
export function same(a: unknown, b: unknown): boolean {
  if (!a || typeof a !== 'object') return a === b;
  if (!b || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && same(Reflect.get(a, k), Reflect.get(b, k)))
  );
}
export function replay<S extends { log: number[] }>(
  start: () => S,
  play: (s: S, a: number) => S,
  limit: number,
) {
  return (raw: unknown) => {
    if (!raw || typeof raw !== 'object') return false;
    const { log } = raw as S;
    if (!Array.isArray(log) || log.length > limit) return false;
    let state = start();
    for (const a of log) {
      if (!Number.isSafeInteger(a)) return false;
      const next = play(state, a);
      if (next === state) return false;
      state = next;
    }
    return same(state, raw);
  };
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const node = document.createElement(tag);
  node.className = cls;
  if (text) node.textContent = text;
  return node;
}
// Only locally drawn vector paths, palette constants and computed coordinates.
export function print(parent: HTMLElement, view: string, paths: string, cls = '') {
  const node = el('span', `jy-print ${cls}`);
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${paths}</svg>`;
  parent.append(node);
  return node;
}
export function button(
  ctx: Context<number>,
  id: string,
  title: string,
  note: string,
  action: number | null,
  cls = '',
) {
  const b = el('button', cls);
  b.type = 'button';
  b.dataset.jy = id;
  b.disabled = ctx.busy || action === null;
  b.setAttribute('aria-label', title + (note ? ' · ' + note : ''));
  b.append(el('b', '', title));
  if (note) b.append(el('small', '', note));
  if (action !== null)
    b.onclick = (e) => {
      if (b.disabled) return;
      const root = e.detail === 0 ? b.closest('section')?.parentElement : null;
      ctx.dispatch(action);
      root?.querySelector<HTMLButtonElement>('.jy button:not(:disabled)')?.focus();
    };
  return b;
}
export function table(
  root: HTMLElement,
  id: string,
  ctx: Context<number>,
  seat: Seat,
  stamp: string,
  prompt: string,
  summary: (i: Seat) => string,
  done: boolean,
) {
  const board = el('section', `jy jy-${id}`);
  board.dataset.board = id;
  const top = el('div', 'jy-top');
  top.setAttribute('role', 'status');
  top.append(el('span', '', stamp), el('strong', '', done ? prompt : `${name(seat, ctx.mode)} · ${prompt}`));
  const tally = el('div', 'jy-tally');
  for (const i of [0, 1] as const) {
    const card = el('div', !done && i === seat ? 'jy-active' : '');
    card.append(el('b', '', `${i + 1}  ${name(i, ctx.mode)}`), el('span', '', summary(i)));
    tally.append(card);
  }
  const scene = el('div', 'jy-scene'),
    panel = el('div', 'jy-panel');
  board.append(top, tally, scene, panel);
  root.append(board);
  return { scene, panel };
}
