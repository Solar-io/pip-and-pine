import type { Context } from '../contract';

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export function int(x: unknown, min: number, max: number): x is number {
  return Number.isInteger(x) && Number(x) >= min && Number(x) <= max;
}
export function vector(a: unknown, n: number, min: number, max: number): a is number[] {
  if (!Array.isArray(a) || a.length !== n) return false;
  for (const v of a) if (!int(v, min, max)) return false;
  return true;
}
export function neighbors(i: number, w: number, size: number) {
  const list: number[] = [];
  if (i % w) list.push(i - 1);
  if (i % w < w - 1) list.push(i + 1);
  if (i >= w) list.push(i - w);
  if (i + w < size) list.push(i + w);
  return list;
}

// Keep refills repeatable across Undo and backup restores.
export function seeded(seed = Math.floor(Math.random() * 0x100000000)) {
  return {
    seed,
    roll(n: number) {
      this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
      return Math.floor((this.seed * n) / 0x100000000);
    },
  };
}

// Compact each column towards the bottom. Obstacles partition it into pockets.
export function settle(board: number[], w: number, empty: number, refill: () => number, wall?: number) {
  for (let x = 0; x < w; x++) {
    let dest = board.length - w + x;
    for (let i = dest; i >= x; i -= w) {
      if (board[i] === wall) {
        while (dest > i) {
          board[dest] = refill();
          dest -= w;
        }
        dest = i - w;
      } else if (board[i] !== empty) {
        board[dest] = board[i];
        dest -= w;
      }
    }
    while (dest >= x) {
      board[dest] = refill();
      dest -= w;
    }
  }
}

export function table<A>(
  root: HTMLElement,
  ctx: Context<A>,
  id: string,
  w: number,
  meter: string,
  tip: string,
) {
  const section = document.createElement('section');
  section.className = `pt-game pt-${id}`;
  section.innerHTML =
    '<div class="pt-meter"><strong></strong><span></span></div><div class="pt-board"></div><div class="pt-foot"><span role="status"></span></div>';
  section.querySelector('strong')!.textContent = meter;
  const counter = section.querySelector<HTMLElement>('.pt-meter span')!;
  const hint = section.querySelector<HTMLElement>('.pt-foot span')!;
  hint.textContent = tip;
  const grid = section.querySelector<HTMLElement>('.pt-board')!;
  grid.style.setProperty('--cols', String(w));
  root.replaceChildren(section);
  const cells: HTMLButtonElement[] = [];
  function add(i: number, label: string, art: string, click: () => void, disabled = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.cell = String(i);
    button.setAttribute('aria-label', `Row ${1 + Math.floor(i / w)}, column ${1 + (i % w)}, ${label}`);
    button.innerHTML = art;
    button.disabled = ctx.busy || disabled;
    button.onclick = click;
    grid.append(button);
    cells.push(button);
    return button;
  }
  function send(action: A, index: number) {
    const keyboard = document.activeElement?.matches(':focus-visible');
    ctx.dispatch(action);
    if (keyboard) {
      const next = root.querySelectorAll<HTMLButtonElement>('.pt-board button');
      (next[index]?.disabled
        ? root.querySelector<HTMLButtonElement>('.pt-board button:enabled')
        : next[index]
      )?.focus({ preventScroll: true });
    }
  }
  grid.onkeydown = (event) => {
    const dirs: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -w, ArrowDown: w };
    if (!Object.hasOwn(dirs, event.key)) return;
    event.preventDefault();
    const step = dirs[event.key];
    const from = cells.indexOf(document.activeElement as HTMLButtonElement);
    for (let i = from + step; cells[i]; i += step) {
      if (Math.abs(step) === 1 && Math.floor(i / w) !== Math.floor(from / w)) break;
      if (!cells[i].disabled) {
        cells[i].focus();
        break;
      }
    }
  };
  return { add, send, cells, hint, counter };
}

export const keyboard = 'Use the arrow keys to move focus and Enter or Space to tap.';
