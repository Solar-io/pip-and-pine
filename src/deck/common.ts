import { back, element } from '../cards/art';
import type { Context } from '../contract';

export function shuffled(cards = Array.from({ length: 52 }, (_, i) => i)) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function record(value: unknown, keys: string): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) return false;
  const names = keys.split(' ');
  return Object.keys(value).length === names.length && names.every(k => Object.hasOwn(value, k));
}
export function list(value: unknown, min: number, max = min): value is unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max || Object.keys(value).length !== value.length) return false;
  for (let i = 0; i < value.length; i++) if (!Object.hasOwn(value, i)) return false;
  return true;
}
export function index(n: unknown, size: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < size;
}
export function cards(value: unknown, min: number, max = min): value is number[] {
  return list(value, min, max) && value.every(c => index(c, 52)) && new Set(value).size === value.length;
}

export const keyboard = 'Keyboard: Tab or use the arrows between buttons. Press Space or Enter to play.';
export function control(key: string, label: string, click?: () => void, classes = 'pc-slot') {
  const btn = element('button', `pc-control ${classes}`);
  btn.type = 'button';
  btn.dataset.focus = key;
  btn.setAttribute('aria-label', label);
  btn.disabled = !click;
  if (click) btn.onclick = click;
  return btn;
}
export function action(key: string, label: string, click?: () => void) {
  const btn = control(key, label, click, 'pc-action');
  btn.textContent = label;
  return btn;
}
export function stock(n: number, draw?: () => void) {
  const btn = control('draw', n ? `Draw one, ${n} left` : 'Empty deck', draw, 'pc-slot pc-deck');
  btn.append(n ? back() : element('span', 'pc-card pc-space', '–'));
  if (n) btn.append(element('span', 'pc-count', String(n)));
  return btn;
}
function restore(root: HTMLElement, key: string) {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('.pd-table button:enabled'));
  (buttons.find(b => b.dataset.focus === key) ?? buttons[0])?.focus({ preventScroll: true });
}
export function table<A>(root: HTMLElement, ctx: Context<A>, id: string, stat: string, prompt: string, done: string | null,
  cancel?: () => void) {
  const board = element('section', `pc-table pd-table pd-${id}`);
  board.dataset.game = id;
  const locked = ctx.busy || !!done;
  const bar = element('div', 'pc-status');
  const message = element('span', 'pc-prompt', done ?? prompt);
  message.setAttribute('role', 'status');
  bar.append(element('strong', 'pc-stat', stat), message);
  board.append(bar);
  root.replaceChildren(board);
  board.onkeydown = e => {
    if (e.key === 'Escape' && cancel) {
      e.preventDefault();
      cancel();
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const buttons = Array.from(board.querySelectorAll<HTMLButtonElement>('button:enabled'));
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    buttons[(i + delta + buttons.length) % buttons.length].focus();
  };
  function send(move: A, focus: string) {
    if (locked) return;
    const keyboard = board.matches(':focus-within') && document.activeElement?.matches(':focus-visible');
    ctx.dispatch(move);
    if (keyboard) restore(root, focus);
  }
  return { board, bar, message, locked, send };
}
export { restore };
