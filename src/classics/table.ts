import type { Context, Id } from '../contract';

export function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) {
  const el = document.createElement(tag);
  el.className = 'cl-' + cls;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function button(cls: string, label: string, text?: string) {
  const b = node('button', cls, text);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.title = label;
  return b;
}

// All art is static drawing data. Imported values and player labels are never parsed as markup.
export function art(viewBox: string, drawing: string) {
  const el = node('span', 'art');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg">${drawing}</svg>`;
  return el;
}

export function table<A>(root: HTMLElement, id: Id, ctx: Context<A>, title: string, detail: string) {
  const outer = node('section', 'game');
  outer.dataset.board = id;
  const header = node('div', 'header');
  const info = node('div', 'info');
  const hint = node('div', 'hint');
  hint.setAttribute('role', 'status');
  info.append(node('strong', 'title', title), node('span', 'detail', detail));
  header.append(info);
  const board = node('div', 'board');
  outer.append(header, board, hint);
  root.append(outer);
  function play(action: A, event: MouseEvent) {
    if (ctx.busy) return;
    ctx.dispatch(action);
    if (!event.detail)
      root.querySelector<HTMLButtonElement>('.cl-game button:not(:disabled)')?.focus({ preventScroll: true });
  }
  return { board, header, hint, play };
}

// Roving with the arrow keys is optional; native Tab/Enter works for every decision.
export function arrows(board: HTMLElement, columns: number) {
  board.onkeydown = (e) => {
    const step = new Map([
      ['ArrowRight', 1],
      ['ArrowLeft', -1],
      ['ArrowUp', -columns],
      ['ArrowDown', columns],
    ]).get(e.key);
    if (!step) return;
    const spots = Array.from(board.querySelectorAll('button'));
    let at = spots.indexOf(e.target as HTMLButtonElement);
    if (at < 0) return;
    e.preventDefault();
    for (let i = 0; i < spots.length; i++) {
      at = (at + step + spots.length) % spots.length;
      if (!spots[at].disabled) {
        spots[at].focus();
        return;
      }
    }
  };
}

export function record(value: unknown, keys: string): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join(' ') === keys
  );
}
