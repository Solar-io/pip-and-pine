import type { Session } from './contract';

// A move destroys this grid synchronously. Only a completed short press on the
// current grid can authorize a pointer click. No cooldown or shared game state.
export function mineHold(grid: HTMLElement, flag: (index: number) => void): Session {
  const cells = [...grid.querySelectorAll('button')];
  const life = new AbortController();
  const opts = { signal: life.signal };
  let press: { id: number; cell: HTMLButtonElement; x: number; y: number } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let tap: EventTarget | null = null;

  function cancel() {
    clearTimeout(timer);
    press = undefined;
  }
  function pause() {
    cancel();
    tap = null;
  }
  function inside(cell: HTMLElement, x: number, y: number) {
    const r = cell.getBoundingClientRect();
    return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
  }
  grid.addEventListener('pointerdown', (e) => {
    pause();
    if (!e.isPrimary || e.button !== 0) return;
    const { clientX: x, clientY: y, pointerId: id } = e;
    // Dig flags remain natively disabled; CSS directs those presses to the grid.
    const i = e.target === grid
      ? cells.findIndex(b => b.disabled && b.classList.contains('flag') && inside(b, x, y))
      : cells.indexOf(e.target as HTMLButtonElement);
    const cell = cells[i];
    if (!cell || (cell.disabled && !cell.classList.contains('flag'))) return;
    (e.target as HTMLElement).setPointerCapture(id);
    press = { id, cell, x, y };
    timer = setTimeout(() => {
      cancel();
      flag(i);
    }, 500);
  }, opts);
  function moved(e: PointerEvent) {
    if (!press || press.id !== e.pointerId) return;
    const { clientX: x, clientY: y } = e;
    if (Math.hypot(x - press.x, y - press.y) > 9 || !inside(press.cell, x, y)) cancel();
  }
  grid.addEventListener('pointermove', moved, opts);
  grid.addEventListener('pointerup', (e) => {
    moved(e);
    if (press?.id !== e.pointerId) return;
    tap = press.cell;
    cancel();
  }, opts);
  for (const name of ['pointercancel', 'lostpointercapture'] as const) {
    grid.addEventListener(name, (e) => {
      if (press?.id === e.pointerId) cancel();
    }, opts);
  }
  document.addEventListener('scroll', pause, { capture: true, ...opts });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') pause();
  }, opts);
  grid.addEventListener('contextmenu', (e) => {
    if (press || (e as PointerEvent).pointerType === 'touch') e.preventDefault();
  }, opts);
  // Keep this guard on retired nodes too. Keyboard and AT clicks have detail 0.
  grid.addEventListener('click', (e) => {
    if (life.signal.aborted || ((e.detail || e.pointerType) && tap !== e.target)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    pause();
  }, true);
  return {
    pause,
    destroy() {
      pause();
      life.abort();
    },
  };
}
