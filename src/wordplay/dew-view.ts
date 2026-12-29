import type { Context, Session } from '../contract';
import { adjacent, dewScore, drop, points, solutions, spell, trailError, type Dew, type DewAction } from './dew';
import { button, coord, gridKeys, node } from './ui';

export function renderDew(root: HTMLElement, s: Dew, ctx: Context<DewAction>): Session {
  const panel = node('section', 'wp wp-dew');
  panel.dataset.board = 'dewdrop';
  root.replaceChildren(panel);
  const active = !ctx.busy && (s.phase === 'practice' || (s.phase === 'running' && !ctx.restored));
  const timed = active && s.phase === 'running';
  // Mount the board and lazy dictionary before starting the player's clock.
  let end = 0;
  const left = () => timed ? Math.max(0, Math.ceil(end - performance.now())) : s.left;
  let interval: number | undefined, closed = false;
  function destroy() {
    closed = true;
    window.clearInterval(interval);
  }
  function checkpoint() {
    if (!timed || closed) return;
    const ms = left();
    destroy();
    ctx.dispatch({ type: ms ? 'pause' : 'expire', left: ms });
  }
  const session = { pause: checkpoint, destroy };
  const head = node('div', 'wp-head');
  const time = node('strong', 'wd-time', s.phase === 'practice' ? 'Practice' : '2:00');
  time.setAttribute('role', 'timer');
  head.append(time, node('span', '', `${s.finds.length} found`), node('strong', '', `${dewScore(s)} pts`));
  panel.append(head);
  const found = new Set(s.finds.map(p => spell(s.board, p)));
  const list = node('div', 'wd-list');
  s.finds.forEach((p, i) => list.prepend(node('span', '', `${spell(s.board, p)} +${points(p, i)}`)));
  if (s.phase === 'over') {
    const all = solutions(s.board);
    const missed = [...all.keys()].filter(w => !found.has(w)).sort((a, b) => b.length - a.length);
    panel.append(node('h2', '', 'Your harvest'), list);
    if (!found.size) list.textContent = 'No words collected this time.';
    const more = node('details', 'wd-more');
    more.append(node('summary', '', `Missed words · ${missed.length}`), node('p', '', missed.join(' · ')));
    panel.append(more);
    return session;
  }
  if (!active) {
    const ready = s.phase === 'ready';
    const cover = node('div', 'wd-cover');
    cover.append(node('h2', '', ready ? 'Morning rush' : 'Clock paused'),
      node('p', '', 'Trace 3–9 letters. Catch the blue drop for +3.'),
      button('wp-primary wd-start', ready ? 'Start 2 minutes' : 'Resume', () =>
        ctx.dispatch({ type: s.phase === 'running' ? 'resume' : 'start' })));
    if (ready) cover.append(button('wp-soft wd-practice', 'Untimed practice', () => ctx.dispatch({ type: 'practice' })));
    panel.append(cover);
  }
  function tick() {
    const seconds = Math.ceil(left() / 1000);
    time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    time.classList.toggle('wd-low', seconds <= 15);
    if (timed && !seconds) checkpoint();
  }
  if (!active) {
    tick();
    return session;
  }

  let path: number[] = [];
  const dew = drop(found.size);
  const grid = node('div', 'wd-grid');
  gridKeys(grid, 4);
  const trail = node('strong', 'wd-trail');
  const note = node('div', 'wp-note');
  note.setAttribute('role', 'status');
  const undo = button('wp-soft wd-undo', 'Undo', () => { path.pop(); paint(); });
  const clear = button('wp-soft wd-clear', 'Clear', () => { path = []; paint(); });
  const gather = button('wp-primary wd-gather', 'Gather', collect);
  function paint(message = '') {
    tiles.forEach((tile, i) => {
      const order = path.indexOf(i);
      tile.setAttribute('aria-pressed', String(order >= 0));
      tile.dataset.order = order >= 0 ? String(order + 1) : '';
      tile.classList.toggle('wd-tip', i === path.at(-1));
    });
    trail.textContent = spell(s.board, path) || 'Trace a word';
    undo.disabled = clear.disabled = !path.length;
    gather.disabled = path.length < 3;
    note.textContent = message || (path.length >= 3 ? `Worth ${points(path, found.size)} if accepted` : 'Drag or tap · blue drop +3');
  }
  function collect() {
    if (closed) return;
    const ms = left();
    if (!ms) return checkpoint();
    const error = trailError(s.board, path, found);
    if (error) return paint(error);
    const keyboard = document.activeElement?.matches(':focus-visible');
    ctx.dispatch({ type: 'word', path, left: ms });
    if (keyboard) root.querySelector<HTMLButtonElement>('.wd-tile')?.focus({ preventScroll: true });
  }
  function extend(i: number, drag: boolean) {
    const last = path.at(-1);
    if (drag && last === i) return;
    if ((!drag && last === i) || path.at(-2) === i) path.pop();
    else if (path.includes(i)) return paint('Use each tile once');
    else if (last !== undefined && !adjacent(i, last)) return paint('Choose a touching letter');
    else if (path.length >= 9) return paint('Nine letters maximum');
    else path.push(i);
    paint();
  }
  const tiles = [...s.board].map((letter, i) => {
    const tile = button('wd-tile', letter, () => extend(i, false));
    tile.tabIndex = i ? -1 : 0;
    tile.dataset.spot = String(i);
    tile.setAttribute('aria-label', `${coord(i, 4)} ${letter}${i === dew ? ', dew bonus' : ''}`);
    if (i === dew) tile.classList.add('wd-drop');
    grid.append(tile);
    return tile;
  });
  // Capture on the grid, not a letter. A motionless press is a tap; only a
  // genuine traverse auto-submits. Sampling fills skipped tiles on fast drags.
  let pointer: number | undefined, before: number[] = [], dragged = false, x = 0, y = 0;
  function trace(e: PointerEvent) {
    if (e.pointerId !== pointer) return;
    const box = grid.getBoundingClientRect();
    const steps = Math.ceil(Math.hypot(e.clientX - x, e.clientY - y) / Math.max(1, box.width / 12));
    for (let k = 1; k <= steps; k++) {
      const px = (x + (e.clientX - x) * k / steps - box.left) * 4 / box.width;
      const py = (y + (e.clientY - y) * k / steps - box.top) * 4 / box.height;
      if (px < 0 || py < 0 || px >= 4 || py >= 4 || Math.hypot(px % 1 - .5, py % 1 - .5) > .46) continue;
      const i = Math.floor(px) + 4 * Math.floor(py);
      if (i !== path.at(-1)) { dragged = true; extend(i, true); }
    }
    x = e.clientX;
    y = e.clientY;
  }
  grid.onpointerdown = e => {
    if (pointer !== undefined || e.button !== 0 || !e.isPrimary) return;
    const i = tiles.indexOf(e.target as HTMLButtonElement);
    if (i < 0) return;
    pointer = e.pointerId;
    grid.setPointerCapture(pointer);
    before = path.slice();
    dragged = false;
    x = e.clientX;
    y = e.clientY;
    extend(i, false);
  };
  grid.onpointermove = trace;
  grid.onpointerup = e => {
    if (e.pointerId !== pointer) return;
    trace(e);
    pointer = undefined;
    if (dragged && path.length >= 3) collect();
  };
  grid.onlostpointercapture = grid.onpointercancel = e => {
    if (e.pointerId !== pointer) return;
    pointer = undefined;
    path = before;
    paint();
  };
  // Pointer taps were handled on down; retain native keyboard/AT activation.
  grid.addEventListener('click', e => { if (e.detail) e.stopPropagation(); }, true);
  panel.onkeydown = e => {
    if (e.key === 'Backspace' || e.key === 'Escape') {
      e.preventDefault();
      if (e.key === 'Escape') path = [];
      else path.pop();
      paint();
    }
  };
  const actions = node('div', 'wp-actions');
  actions.append(undo, clear, gather);
  const footer = node('div', 'wp-actions');
  if (timed) footer.append(button('wp-soft wd-pause', 'Pause', checkpoint));
  let confirm = false;
  const finish = button('wp-soft wd-finish', 'Finish', () => {
    if (confirm) return left() ? ctx.dispatch({ type: 'finish' }) : checkpoint();
    confirm = true;
    finish.textContent = 'Finish now';
    const cancel = button('wp-soft', 'Keep going', () => {
      confirm = false;
      cancel.remove();
      finish.textContent = 'Finish';
    });
    footer.append(cancel);
  });
  footer.append(finish);
  panel.append(grid, trail, note, actions, footer, list);
  paint();
  if (timed) {
    end = performance.now() + s.left;
    interval = window.setInterval(tick, 100);
    tick();
  }
  return session;
}
