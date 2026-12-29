import type { Context } from '../contract';
import { center, finished, goals, premium, preview, seat, size, step, tradesLeft, value,
  type Loom, type LoomAction, type Stitch } from './loom-rules';
import { button, coord, gridKeys, node } from './ui';

const label = (at: number) => coord(at, size);
const clamp = (x: number) => Math.max(0, Math.min(8, x));
const occupied = (c: string) => c === '.' ? '' : c;
const describe = (c: string) => `${c === '?' || c !== c.toUpperCase() ? 'Wild ' : ''}${c.toUpperCase()}, ${value(c)} points`;
const stamp = (i: number) => premium(i) || (i === center ? '✽' : '');

export function renderLoom(root: HTMLElement, s: Loom, ctx: Context<LoomAction>) {
  const panel = node('section', 'wp wp-loom');
  panel.dataset.board = 'loom';
  root.replaceChildren(panel);
  const player = seat(s), solo = ctx.mode === 'solo', blocked = ctx.busy || (solo && player === 1);
  const names = solo ? ['You', 'Computer'] : ['Player 1', 'Player 2'];
  const last = node('div', 'wl-last', `${s.moves.length ? `${names[1 - player]} · ` : ''}${s.last}`);
  const grid = node('div', 'wl-grid');
  const prev = s.moves.at(-1);
  const latest = new Set(prev?.type === 'play' ? prev.tiles.map(t => t.at) : []);
  function decorate(cell: HTMLButtonElement, i: number, loose = '') {
    const letter = loose || occupied(s.board[i]);
    const face = letter.toUpperCase() || stamp(i);
    if (cell.textContent !== face) cell.textContent = face;
    cell.dataset.spot = String(i);
    cell.dataset.stamp = letter ? '' : premium(i);
    cell.dataset.value = letter ? String(value(letter)) : '';
    cell.classList.toggle('wl-fixed', !!letter && !loose);
    cell.classList.toggle('wl-loose', !!loose);
    cell.classList.toggle('wl-wild', !!letter && letter !== letter.toUpperCase());
    cell.classList.toggle('wl-latest', latest.has(i));
    const mark = cell.dataset.stamp;
    const name = letter ? describe(letter) : i === center ? 'center flower' :
      mark === '2L' ? 'double letter' : mark === '3L' ? 'triple letter' : mark === '+6' ? 'spool, 6 bonus points' : 'empty';
    cell.setAttribute('aria-label', `${label(i)}, ${name}${loose ? ', lift' : latest.has(i) ? ', last play' : ''}`);
  }
  // No rack, private leave, selection handlers or jump buttons on the shared finish.
  if (finished(s)) {
    panel.classList.add('wl-done');
    for (let i = 0; i < s.board.length; i++) {
      const cell = node('button', 'wl-cell');
      cell.disabled = true;
      decorate(cell, i);
      grid.append(cell);
    }
    panel.append(grid, last);
    return;
  }
  const hand = s.hands[solo ? 0 : player];
  const head = node('div', 'wp-head');
  head.append(node('strong', '', `${names[0]} · ${s.score[0]}`),
    node('span', '', `Bag ${s.bag.length}`), node('strong', '', `${names[1]} · ${s.score[1]}`));
  head.children[player * 2].setAttribute('aria-current', 'true');
  const target = node('div', 'wl-goal');
  const motifs = goals(s).map(g => {
    const pattern = node('span', 'wl-motif');
    pattern.append(node('strong', '', `${g.name} +${g.bonus}`), node('span', '', g.hint));
    target.append(pattern);
    return pattern;
  });
  grid.setAttribute('aria-label', 'Cloth. Arrow to a square, type letters, Backspace to lift, Escape to clear.');
  grid.setAttribute('role', 'group');
  const rack = node('div', 'wl-rack');
  rack.setAttribute('role', 'group');
  rack.setAttribute('aria-label', 'Your rack');
  gridKeys(rack, 7);
  const note = node('div', 'wp-note');
  note.id = 'wl-check';
  note.setAttribute('role', 'status');
  const book = node('div', 'wl-cloth'), rail = node('div', 'wl-rail');
  const map = node('div', 'wl-map');
  const view = node('span', 'wl-location');
  view.setAttribute('aria-live', 'polite');
  const alphabet = node('div', 'wl-abc');
  alphabet.setAttribute('role', 'group');
  let cursor = -1, selected = -1, dir = 1, wildAt = -1;
  let detail = false, x = 4, y = 4;
  let draft: (Stitch & { slot: number })[] = [];
  let exchange = false, passing = false;
  const swaps = new Set<number>();
  const action = (a: LoomAction) => { if (!blocked) ctx.dispatch(a); };
  function reset() {
    cursor = selected = wildAt = -1;
    draft = [];
    swaps.clear();
    passing = exchange = false;
    paint();
  }
  function recenter(at: number) {
    if (at < 0) return;
    x = clamp(at % size - 3);
    y = clamp(Math.floor(at / size) - 3);
  }
  function visible(at: number) {
    return !detail || at % size >= x && at % size < x + 7 && Math.floor(at / size) >= y && Math.floor(at / size) < y + 7;
  }
  function reveal(i: number) {
    if (i >= 0 && !visible(i)) { recenter(i); layout(); }
  }
  function place(at: number, slot: number, letter = hand[slot]) {
    if (letter === '?') {
      selected = slot;
      wildAt = at;
      paint();
      (alphabet.children[0] as HTMLButtonElement).focus();
      return;
    }
    passing = false;
    draft.push({ at, letter, slot });
    selected = wildAt = -1;
    cursor = step(at, dir);
    while (cursor >= 0 && (s.board[cursor] !== '.' || draft.some(t => t.at === cursor))) cursor = step(cursor, dir);
    reveal(cursor);
    paint();
  }
  function square(at: number) {
    if (blocked || exchange) return;
    passing = false;
    wildAt = -1;
    if (draft.some(t => t.at === at)) {
      draft = draft.filter(t => t.at !== at);
      cursor = at;
      selected = -1;
    } else if (s.board[at] !== '.') return paint(`${label(at)} · ${describe(s.board[at])} · woven`);
    else if (selected >= 0) return place(at, selected);
    else cursor = cursor === at ? -1 : at;
    paint();
  }
  function choose(slot: number) {
    if (blocked) return;
    passing = false;
    wildAt = -1;
    if (exchange) {
      if (swaps.has(slot)) swaps.delete(slot);
      else if (swaps.size < s.bag.length) swaps.add(slot);
      else return paint('Not enough letters in the bag');
    } else if (draft.some(t => t.slot === slot)) {
      selected = -1;
      cursor = draft.find(t => t.slot === slot)!.at;
      draft = draft.filter(t => t.slot !== slot);
      reveal(cursor);
    } else if (cursor !== -1) return place(cursor, slot);
    else selected = selected === slot ? -1 : slot;
    paint();
  }
  const cells = [...s.board].map((_, i) => {
    const tile = button('wl-cell', '', () => square(i));
    if (i === center) tile.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowUp ArrowRight ArrowDown');
    tile.dataset.spot = String(i);
    return tile;
  });
  const slots = [...hand].map((letter, slot) => {
    const tile = button('wl-letter', letter, () => choose(slot));
    tile.tabIndex = slot ? -1 : 0;
    tile.dataset.slot = String(slot);
    tile.dataset.letter = letter;
    tile.dataset.value = String(value(letter));
    rack.append(tile);
    return tile;
  });
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const pick = button('wp-soft wl-pick', letter, () => {
      if (!blocked && wildAt >= 0) {
        const at = wildAt;
        place(at, selected, letter.toLowerCase());
        cells[cursor >= 0 ? cursor : at]?.focus({ preventScroll: true });
      }
    });
    pick.dataset.letter = letter;
    alphabet.append(pick);
  }

  // A second, large-target navigation layer. The map is nine patches, not
  // another set of tiny playable squares. No pointer geometry is required.
  const zoom = button('wp-soft wl-zoom', 'Detail', () => {
    detail = !detail;
    recenter(cursor >= 0 ? cursor : prev?.type === 'play' ? prev.tiles[0].at : center);
    layout();
    paint();
  });
  const nav = node('div', 'wl-nav');
  const arrows = [[-1, 0, '←', 'left'], [0, -1, '↑', 'up'], [0, 1, '↓', 'down'], [1, 0, '→', 'right']] as const;
  const pans = arrows.map(([dx, dy, icon, name]) => {
    const b = button(`wp-soft wl-pan wl-${name}`, icon, () => {
      x = clamp(x + dx * 4); y = clamp(y + dy * 4);
      layout(); paint();
    });
    b.setAttribute('aria-label', `Pan ${name}`);
    nav.append(b);
    return b;
  });
  const regions = Array.from({ length: 9 }, (_, i) => {
    const a = i % 3 * 4, b = Math.floor(i / 3) * 4;
    const patch = button('wl-patch', '', () => {
      x = a; y = b;
      layout(); paint();
    });
    patch.dataset.region = String(i);
    const start = label(b * size + a), end = label((b + 6) * size + a + 6);
    patch.setAttribute('aria-label', `Show ${start} through ${end}`);
    const dots = [];
    for (let k = 0; k < 25; k++) {
      const dot = node('span', '');
      const at = (i - i % 3) / 3 * 5 * size + i % 3 * 5 + Math.floor(k / 5) * size + k % 5;
      dots.push({ dot, at });
      patch.append(dot);
    }
    map.append(patch);
    return { patch, a, b, dots };
  });
  function layout() {
    panel.classList.toggle('wl-detail', detail);
    zoom.textContent = detail ? 'Whole' : 'Detail';
    zoom.setAttribute('aria-pressed', String(detail));
    view.textContent = detail ? `${label(y * size + x)}–${label((y + 6) * size + x + 6)}` : 'A1–O15';
    const entry = cursor >= 0 && visible(cursor) ? cursor : detail ? (y + 3) * size + x + 3 : center;
    cells.forEach((cell, i) => { cell.tabIndex = i === entry ? 0 : -1; });
    grid.replaceChildren(...cells.filter((_, i) => visible(i)));
    for (const [i, pan] of pans.entries()) {
      const [dx, dy] = arrows[i];
      pan.disabled = blocked || !detail || (x === clamp(x + dx) && y === clamp(y + dy));
    }
    nav.hidden = map.hidden = !detail;
    for (const region of regions) region.patch.disabled = blocked || !detail;
  }
  grid.addEventListener('focusin', e => {
    for (const cell of grid.children) (cell as HTMLElement).tabIndex = cell === e.target ? 0 : -1;
  });
  grid.onkeydown = e => {
    const i = cells.indexOf(e.target as HTMLButtonElement);
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size };
    if (i < 0 || !Object.hasOwn(delta, e.key)) return;
    e.preventDefault();
    const j = step(i, delta[e.key]);
    reveal(j);
    cells[j]?.focus({ preventScroll: true });
  };
  const orient = button('wp-soft wl-dir', 'Across →', () => {
    dir = dir === 1 ? size : 1;
    orient.textContent = dir === 1 ? 'Across →' : 'Down ↓';
    passing = false;
    paint();
  });
  const clear = button('wp-soft wl-clear', 'Clear', reset);
  const weave = button('wp-primary wl-weave', 'Weave', () => {
    if (exchange) action({ type: 'swap', letters: [...swaps].map(i => hand[i]).join('') });
    else action({ type: 'play', tiles: draft.map(({ at, letter }) => ({ at, letter })) });
  });
  weave.setAttribute('aria-describedby', 'wl-check');
  const swap = button('wp-soft wl-swap', 'Exchange', () => {
    const open = !exchange;
    reset();
    exchange = open;
    paint();
  });
  const pass = button('wp-soft wl-pass', 'Pass', () => {
    if (passing) return action({ type: 'pass' });
    passing = true;
    paint();
  });
  function paint(message = '') {
    const check = preview(s, draft);
    for (const cell of grid.children) {
      const tile = cell as HTMLButtonElement, i = Number(tile.dataset.spot);
      const loose = draft.find(t => t.at === i);
      decorate(tile, i, loose?.letter);
      tile.disabled = blocked || exchange;
      tile.setAttribute('aria-pressed', String(i === cursor));
    }
    if (detail) for (const { patch, a, b, dots } of regions) {
      patch.setAttribute('aria-pressed', String(x === a && y === b));
      for (const { at, dot } of dots) dot.className = draft.some(t => t.at === at) ? 'wl-new' : s.board[at] !== '.' ? 'wl-ink' : '';
    }
    slots.forEach((tile, i) => {
      const used = draft.some(t => t.slot === i);
      tile.disabled = blocked;
      tile.classList.toggle('wl-used', used);
      tile.setAttribute('aria-label', `Rack ${i + 1}, ${describe(hand[i])}${used ? ', recall' : ''}`);
      tile.setAttribute('aria-pressed', String(exchange ? swaps.has(i) : selected === i));
    });
    const empty = !draft.length && !swaps.size && wildAt < 0;
    clear.disabled = blocked || (empty && selected < 0 && cursor < 0 && !passing && !exchange);
    orient.disabled = blocked || exchange;
    swap.disabled = blocked || !!draft.length || !s.bag.length || !tradesLeft(s) || wildAt >= 0;
    pass.disabled = blocked || !empty || exchange;
    weave.disabled = blocked || wildAt >= 0 || (exchange ? !swaps.size : !!check.error);
    weave.textContent = exchange ? `Trade ${swaps.size}` : check.score ? `Weave +${check.score}` : 'Weave';
    pass.textContent = passing ? 'Confirm pass' : 'Pass';
    swap.textContent = exchange ? 'Cancel' : 'Exchange';
    zoom.disabled = blocked;
    if (wildAt >= 0) alphabet.setAttribute('aria-label', `Wild at ${label(wildAt)}, choose a letter`);
    alphabet.hidden = wildAt < 0;
    for (const pick of alphabet.children) (pick as HTMLButtonElement).disabled = blocked || wildAt < 0;
    motifs.forEach((pattern, i) => pattern.classList.toggle('wl-match', i === check.motif));
    const detailScore = check.words.map((w, i) => `${w} ${check.points[i]}`).join(' + ') +
      (check.spools ? ` · spool +${check.spools}` : '') + (check.sweep ? ` · full rack +${check.sweep}` : '') +
      (check.bonus ? ` · ${goals(s)[check.motif].name} +${check.bonus}` : '');
    note.textContent = blocked ? 'Computer is weaving…' : message || (passing ? `Pass ${s.idle + 1} of 4${s.idle === 3 ? ' ends play' : ''}? Clear to cancel.` :
      exchange ? `Select up to ${Math.min(s.bag.length, hand.length)} to trade · ${tradesLeft(s)} trades left` :
      wildAt >= 0 ? `Choose a letter for the wild at ${label(wildAt)}` :
      draft.length ? check.error || detailScore :
      cursor >= 0 ? `${label(cursor)} · choose a rack letter` : selected >= 0 ? `Place ${hand[selected]} on the cloth` :
      `${names[player]} · ${s.board[center] === '.' ? 'start on the flower' : 'connect a word'}${s.idle ? ` · ${s.idle}/4 passes` : ''}`);
    if (!blocked && !draft.length && !message && !passing && !exchange && wildAt < 0 && cursor < 0 && selected < 0 && !s.bag.length)
      note.textContent += ' · Bag empty: go out or avoid rack costs';
  }
  const actions = node('div', 'wp-actions');
  actions.append(orient, clear, weave);
  const options = node('div', 'wp-actions');
  options.append(zoom, swap, pass);
  panel.onkeydown = e => {
    if (blocked) return;
    if (e.key === 'Escape') reset();
    if (e.key === 'Backspace') {
      e.preventDefault();
      selected = wildAt = -1;
      const tile = draft.pop();
      if (tile) { cursor = tile.at; reveal(cursor); }
      paint();
    }
    if (e.target instanceof HTMLButtonElement && grid.contains(e.target) && /^[a-zA-Z]$/.test(e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const i = cells.indexOf(e.target), letter = e.key.toUpperCase();
      const free = (c: string) => [...hand].findIndex((l, j) => l === c && !draft.some(t => t.slot === j));
      const slot = selected >= 0 && hand[selected] === '?' ? selected : free(letter) >= 0 ? free(letter) : free('?');
      if (slot < 0 || exchange || s.board[i] !== '.' || draft.some(t => t.at === i)) return;
      e.preventDefault();
      place(i, slot, hand[slot] === '?' ? letter.toLowerCase() : letter);
      cells[cursor]?.focus({ preventScroll: true });
    }
  };
  const compass = node('div', 'wl-compass');
  compass.append(view, map, nav);
  book.append(grid, compass);
  rail.append(note, rack, alphabet, actions, options, last);
  panel.append(head, target, book, rail);
  layout();
  paint();
}
