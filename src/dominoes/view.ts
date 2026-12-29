// The dominoes table: rivals along the shore, the line on the walnut, your tiles in their
// rack. Everything is redrawn from the saved state; `seen` only remembers the last picture
// so that tiles can travel from where they were.
import { bigTable, glide, keyed, medal, seat, sweep } from '../big-table';
import { element } from '../cards/art';
import type { Context, Mode } from '../contract';
import { chairName } from '../seats';
import { layChain, type Laying, type Spot } from './chain';
import { back, face, nameOf, pictures, tileFace } from './pieces';
import { dominoRules as rules, pips } from './rules';
import { coveScene } from './scene';
import { TILES, type DominoAction, type Dominoes, type End, type Move, type Tile, type Variant } from './types';

interface Seen {
  match: string; viewer: number; line: number; stock: number;
  spots: Map<Tile, DOMRect>; // the line and the hand, wherever each tile lay
  flat: Map<Tile, boolean>;
  from?: DOMRect; // where the last tile was let go
  keys?: boolean; // the keyboard played it
}
const seen = new WeakMap<HTMLElement, Seen>();
const named = (chair: number, viewer: number, mode: Mode) => mode === 'solo' && chair === viewer ? 'You' : chairName(chair, mode);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const sides: Record<End, string> = { left: 'left', right: 'right', up: 'upper', down: 'lower' };
const either = (list: number[]) => list.length < 2 ? String(list[0]) : `${list.slice(0, -1).join(', ')} or ${list.at(-1)}`;

function button(label: string, click?: () => void) {
  const b = element('button', 'tb-button', label);
  b.type = 'button';
  b.disabled = !click;
  if (click) b.onclick = click;
  return b;
}
const names: Record<Variant, string> = { draw: 'Draw', block: 'Block', fives: 'All Fives' };

export function render(root: HTMLElement, s: Dominoes, ctx: Context<DominoAction>) {
  const { mode } = ctx;
  const viewer = mode === 'together' ? s.turn : 0;
  const was = seen.get(root);
  const { board, table } = bigTable(root, 'dominoes', coveScene());
  board.dataset.phase = s.phase;
  if (s.phase === 'choose') {
    table.append(chooser(variant => ctx.dispatch({ type: 'variant', variant })));
    if (was?.keys) board.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    return;
  }
  const mine = !ctx.busy && s.turn === viewer && s.phase === 'play';
  const ended = s.phase !== 'play';
  const legal = mine ? rules.legal(s) : [];
  const ends = rules.ends(s);
  const grid = element('div', 'dm-grid');
  grid.dataset.chairs = String(s.chairs);
  table.append(grid);

  // The other chairs, their tiles standing face down.
  const rivals = element('div', 'dm-rivals');
  for (let at = 1; at < s.chairs; at++) rivals.append(chairAt(s, (viewer + at) % s.chairs, viewer, mode, ended));
  const field = element('div', 'dm-field');
  const dock = element('div', 'dm-dock');
  const message = element('p', 'tb-prompt');
  message.setAttribute('role', 'status');
  const talk = element('div', 'dm-talk');
  if (s.variant === 'fives') talk.append(tally(rules.count(s)));
  talk.append(message);
  dock.append(chairAt(s, viewer, viewer, mode, ended), talk);
  grid.append(rivals, field, dock);

  const stuck = mine && !legal.length;
  const canDraw = s.variant !== 'block' && s.stock.length > 0;
  const yard = (s.variant === 'block' || !s.stock.length) && !stuck ? null : boneyard(s, stuck ? () => send(canDraw ? { type: 'draw' } : { type: 'pass' }) : undefined, stuck && !canDraw);
  if (yard) dock.append(yard);

  function send(action: DominoAction, from?: DOMRect) {
    const now = seen.get(root);
    if (now) {
      now.from = from;
      now.keys = keyed(board);
    }
    ctx.dispatch(action);
  }

  /* ---------- the line ---------- */
  const hand = s.hands[viewer];
  let laying: Laying | undefined, chosen: Tile | null = null, unit = 34;
  const laid = new Map<Tile, HTMLElement>();
  const slots = new Map<End, HTMLButtonElement>();
  const spot = (el: HTMLElement, at: Spot, box: { width: number; height: number }) => {
    el.style.width = `${at.w * unit}px`;
    el.style.height = `${at.h * unit}px`;
    el.style.left = `${box.width / 2 + (at.x - at.w / 2) * unit}px`;
    el.style.top = `${box.height / 2 + (at.y - at.h / 2) * unit}px`;
  };
  let box = { width: 360, height: 320 };
  function lay() {
    const now = field.getBoundingClientRect?.();
    if (now?.width) box = { width: now.width, height: now.height };
    const biggest = Math.min(50, Math.max(24, Math.min(box.width, box.height * 1.35) / 11));
    unit = biggest;
    if (s.line.length) {
      laying = layChain(s.line, Object.keys(ends) as End[], s.spinner, box.width - 8, box.height - 8, biggest, `${s.seed} ${s.hand}`);
      unit = laying.unit;
    }
    for (const el of laid.values()) el.remove();
    laid.clear();
    for (const t of laying?.tiles ?? []) {
      const el = face(t.first, t.second, t.w > t.h);
      el.removeAttribute('aria-hidden');
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', nameOf(t.tile));
      if (s.event?.kind === 'play' && s.event.tile === t.tile) el.classList.add('dm-latest');
      laid.set(t.tile, el);
      field.append(el);
      spot(el, t, box);
    }
    for (const [end, el] of slots) spot(el, slotAt(end, chosen ?? 0), box);
  }
  function slotAt(end: End, tile: Tile): Spot {
    const double = TILES[tile][0] === TILES[tile][1], next = laying?.next[end];
    if (next) return double ? next.double : next.single;
    return { x: 0, y: 0, w: double ? 1 : 2, h: double ? 2 : 1, first: 0, second: 0 };
  }

  /* ---------- choosing an end ---------- */
  const buttons = new Map<Tile, HTMLButtonElement>();
  const list: HTMLButtonElement[] = [];
  const movesOf = (tile: Tile) => legal.filter(m => m.tile === tile);
  function offer(tile: Tile | null, focus = false) {
    for (const el of slots.values()) el.remove();
    slots.clear();
    chosen = tile;
    for (const [t, b] of buttons) {
      b.classList.toggle('dm-chosen', t === tile);
      if (movesOf(t).length > 1) b.setAttribute('aria-expanded', String(t === tile));
    }
    if (tile === null) return void say();
    const moves = movesOf(tile);
    for (const m of moves) {
      const el = element('button', 'dm-slot');
      el.type = 'button';
      el.dataset.end = m.end;
      el.setAttribute('aria-label', `${s.line.length ? `Place ${nameOf(tile)} on the ${sides[m.end]} end` : `Lead ${nameOf(tile)}`}${m.score ? ` for ${m.score} points` : ''}`);
      if (m.score) el.append(element('b', '', `+${m.score}`));
      el.onclick = e => {
        e.stopPropagation();
        play(m, buttons.get(tile)?.getBoundingClientRect());
      };
      slots.set(m.end, el);
      field.append(el);
      spot(el, slotAt(m.end, tile), box);
    }
    if (moves.length > 1) message.textContent = 'Which end?';
    if (focus) slots.values().next().value?.focus({ preventScroll: true });
  }
  const play = (m: Move, from?: DOMRect) => send({ type: 'play', tile: m.tile, end: m.end }, from);
  function pick(tile: Tile) {
    const moves = movesOf(tile);
    if (!moves.length) return refuse(tile);
    if (moves.length === 1) return play(moves[0], buttons.get(tile)!.getBoundingClientRect());
    offer(chosen === tile ? null : tile, chosen !== tile && keyed(board));
  }
  function refuse(tile: Tile) {
    offer(null);
    message.textContent = !s.line.length ? `The hand starts with ${nameOf(legal[0].tile)}.` : `${nameOf(tile)} doesn’t fit. Match ${either(open())}.`;
    const b = buttons.get(tile)!;
    b.classList.remove('dm-shake');
    void b.offsetWidth;
    b.classList.add('dm-shake');
  }
  const open = () => [...new Set(Object.values(ends))].sort((a, b) => a - b);
  function say() {
    const who = named(s.turn, viewer, mode);
    message.textContent = ended ? `Hand ${s.hand} is done.`
      : !mine ? `${who}’s turn…`
      : stuck ? canDraw ? 'Nothing fits. Draw a tile.' : 'Nothing fits. Pass.'
      : !s.line.length ? legal.length === 1 && hand.length > 1 ? `${TILES[legal[0].tile][0] === TILES[legal[0].tile][1] ? 'Highest double' : 'Heaviest tile'} starts: play ${nameOf(legal[0].tile)}.` : 'You lead. Play any tile.'
      : `Match ${either(open())}.`;
  }
  say();
  /** The offered end nearest a finger. */
  function nearest(x: number, y: number, reach: number) {
    let best: End | null = null;
    for (const [end, el] of slots) {
      const b = el.getBoundingClientRect(), away = Math.hypot(b.left + b.width / 2 - x, b.top + b.height / 2 - y);
      if (away < reach) { reach = away; best = end; }
    }
    return best;
  }
  field.onclick = e => {
    if (chosen === null) return;
    const end = nearest(e.clientX, e.clientY, 90), m = movesOf(chosen).find(m => m.end === end);
    if (m) play(m, buttons.get(m.tile)?.getBoundingClientRect());
    else offer(null);
  };
  board.onkeydown = e => {
    if (chosen === null) return;
    const at = [...slots.values()].indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      const b = buttons.get(chosen);
      offer(null);
      b?.focus({ preventScroll: true });
    } else if (at >= 0 && e.key.startsWith('Arrow')) {
      e.preventDefault();
      const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
      [...slots.values()][(at + step + slots.size) % slots.size].focus({ preventScroll: true });
    }
  };

  /* ---------- your tiles ---------- */
  if (!ended) {
    const drawn = s.event?.kind === 'draw' && s.event.chair === viewer && s.turn === viewer ? hand.at(-1) : undefined;
    const rack = element('div', 'dm-hand');
    rack.setAttribute('role', 'group');
    rack.setAttribute('aria-label', 'Your tiles');
    const n = hand.length, rows = n > 16 ? 3 : n > 7 ? 2 : 1, wide = Math.ceil(n / rows);
    rack.style.setProperty('--n', String(n));
    rack.style.setProperty('--wide', String(Math.max(rows > 1 ? wide : 7, wide)));
    rack.style.setProperty('--rows', String(rows));
    hand.forEach((tile, i) => {
      const b = element('button', 'dm-piece');
      b.type = 'button';
      b.dataset.tile = String(tile);
      b.style.setProperty('--i', String(i));
      const can = movesOf(tile).length > 0;
      b.setAttribute('aria-label', `${mine && !stuck ? 'Play' : 'Your tile:'} ${nameOf(tile)}${tile === drawn ? ', just drawn' : ''}`);
      if (!can) b.setAttribute('aria-disabled', 'true');
      if (mine) b.classList.add(can ? 'dm-can' : 'dm-cannot');
      if (tile === drawn) b.classList.add('dm-drawn');
      b.tabIndex = i ? -1 : 0;
      b.append(tileFace(tile));
      b.onclick = () => { if (mine && !stuck) pick(tile); };
      buttons.set(tile, b);
      list.push(b);
      rack.append(b);
    });
    rack.onkeydown = e => {
      const i = list.indexOf(document.activeElement as HTMLButtonElement);
      if (i < 0) return;
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -wide, ArrowDown: wide }[e.key];
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : step === undefined ? -1 : Math.min(n - 1, Math.max(0, i + step));
      if (to < 0) return;
      e.preventDefault();
      focusPiece(to);
    };
    if (mine && !stuck) carry(rack);
    grid.append(rack);
  }
  function focusPiece(i: number) {
    list.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; });
    list[i]?.focus({ preventScroll: true });
  }
  /** Drag a tile onto the line. Letting go anywhere on the table is enough when only one end fits. */
  function carry(rack: HTMLElement) {
    let down: { id: number; x: number; y: number; tile: Tile } | undefined, held: HTMLElement | undefined, quiet = false, target: End | null = null;
    const over = (e: PointerEvent) => e.clientY < rack.getBoundingClientRect().top;
    rack.addEventListener('pointerdown', e => {
      quiet = false;
      const el = (e.target as Element).closest<HTMLElement>('[data-tile]');
      if (el && e.isPrimary && !e.button && !down) down = { id: e.pointerId, x: e.clientX, y: e.clientY, tile: Number(el.dataset.tile) };
    });
    rack.addEventListener('pointermove', e => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!held) {
        if (Math.hypot(dx, dy) < 9) return;
        quiet = true;
        rack.setPointerCapture?.(down.id);
        held = buttons.get(down.tile)!;
        offer(movesOf(down.tile).length ? down.tile : null);
        held.classList.add('dm-carried');
      }
      held.style.translate = `${dx}px ${dy - (e.pointerType === 'touch' ? 34 : 0)}px`;
      target = !over(e) ? null : slots.size === 1 ? [...slots.keys()][0] : nearest(e.clientX, e.clientY - 20, 120);
      for (const [end, el] of slots) el.classList.toggle('dm-near', end === target);
    });
    const finish = (e: PointerEvent, drop: boolean) => {
      if (!down || e.pointerId !== down.id) return;
      const { tile } = down, el = held, end = target;
      down = held = undefined;
      target = null;
      if (!el) return;
      const from = el.getBoundingClientRect();
      el.style.translate = '';
      el.classList.remove('dm-carried');
      for (const slot of slots.values()) slot.classList.remove('dm-near');
      const m = movesOf(tile).find(m => m.end === end);
      if (drop && m) play(m, from);
      else if (drop && !movesOf(tile).length && e.clientY < rack.getBoundingClientRect().top) refuse(tile);
      else if (movesOf(tile).length === 1) offer(null);
    };
    rack.addEventListener('pointerup', e => finish(e, true));
    rack.addEventListener('pointercancel', e => finish(e, false));
    rack.addEventListener('click', e => {
      if (!quiet) return;
      quiet = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  if (ended) {
    board.classList.add('dm-ended');
    grid.append(element('div', 'dm-hand')); // empty, so that the line stays where it is
    grid.append(summary(s, viewer, mode, () => send({ type: 'deal' })));
  }
  lay(); // last, because the rack decides how much room the line has
  settle();

  function settle() {
    const match = `${s.seed} ${s.hand}`, same = !ctx.restored && was?.match === match;
    const place = (chair: number) => board.querySelector?.(`.tb-seat[data-chair="${chair}"] .tb-medal`)?.getBoundingClientRect();
    // Read before anything starts to move: a running animation would report the old place.
    const now: Seen = { match, viewer, line: s.line.length, stock: s.stock.length, spots: new Map(), flat: new Map(), keys: same ? was.keys : undefined };
    const note = () => {
      for (const [tile, el] of [...laid, ...buttons]) if (el.getBoundingClientRect) now.spots.set(tile, el.getBoundingClientRect());
      for (const [tile, el] of laid) now.flat.set(tile, el.classList.contains('dm-flat'));
    };
    note();
    seen.set(root, now);
    if (same) {
      const e = s.event;
      for (const [tile, el] of laid) {
        const isNew = tile === e?.tile && s.line.length > was.line;
        if (isNew) glide(el, e.chair === viewer && was.viewer === viewer ? was.from ?? was.spots.get(tile) : place(e.chair), 420, { lift: true });
        else if (was.flat.get(tile) === el.classList.contains('dm-flat')) glide(el, was.spots.get(tile), 360);
        else if (was.flat.has(tile)) el.classList.add('dm-turned');
      }
      const pile = yard?.getBoundingClientRect?.();
      if (was.viewer === viewer) {
        for (const [tile, el] of buttons) glide(el, was.spots.get(tile) ?? pile, was.spots.has(tile) ? 220 : 380, { lift: !was.spots.has(tile) });
      }
      if (e?.kind === 'draw' && e.chair !== viewer && s.stock.length < was.stock && yard) {
        const flying = back();
        flying.classList.add('dm-flying');
        yard.append(flying);
        sweep(flying, place(e.chair), 420);
      }
    } else if (!ctx.restored && !s.line.length) board.classList.add('dm-deal');
    if (now.keys) {
      if (ended || stuck) board.querySelector<HTMLElement>('.tb-button:enabled, .dm-yard:enabled')?.focus({ preventScroll: true });
      else if (mine) focusPiece(Math.max(0, list.findIndex(b => b.classList.contains('dm-can'))));
    }
    // Turning the phone, or a toolbar that changes height, lays the line again.
    if (typeof ResizeObserver !== 'undefined') {
      let first = true;
      const watch = new ResizeObserver(() => {
        if (!field.isConnected) return watch.disconnect();
        if (first) { first = false; return; }
        lay();
        now.spots.clear();
        note();
      });
      watch.observe(field);
    }
  }
}

function chairAt(s: Dominoes, chair: number, viewer: number, mode: Mode, ended: boolean) {
  const e = s.event?.chair === chair && !ended ? s.event : null;
  const bubble = !e ? undefined : e.kind === 'pass' ? 'Passes' : e.kind === 'draw' ? chair === viewer ? undefined : 'Draws' : e.scored ? `+${e.scored}` : undefined;
  const el = seat({
    chair, mode, at: chair === viewer ? 0 : 2, you: mode === 'solo' && chair === viewer, bubble,
    active: !ended && s.turn === chair, info: `${s.scores[chair]} of ${s.target}`, share: s.scores[chair] / s.target,
  });
  if (e?.scored) el.dataset.scored = 'true';
  if (chair !== viewer) {
    const n = s.hands[chair].length, stand = element('span', 'dm-stand');
    stand.setAttribute('role', 'img');
    stand.setAttribute('aria-label', plural(n, 'tile'));
    for (let i = 0; i < Math.min(n, 12); i++) stand.append(element('i', ''));
    stand.append(element('b', n === 1 && !ended ? 'dm-last' : '', String(n)));
    el.append(stand);
  }
  return el;
}
function tally(count: number) {
  const el = element('p', 'dm-tally');
  el.append('Open ends ', element('b', '', String(count)));
  if (count && count % 5 === 0) el.dataset.five = 'true';
  return el;
}
function boneyard(s: Dominoes, act: (() => void) | undefined, pass: boolean) {
  const b = element('button', 'dm-yard');
  b.type = 'button';
  b.disabled = !act;
  if (act) b.onclick = act;
  const left = s.variant === 'block' ? 0 : s.stock.length;
  if (!pass) {
    const pile = element('span', 'dm-pile');
    pile.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < Math.min(left, 5); i++) pile.append(back());
    b.append(pile);
  }
  b.append(element('strong', '', pass ? 'Pass' : act ? 'Draw' : `${left} left`));
  if (act && !pass) b.append(element('small', '', `${left} left`));
  b.setAttribute('aria-label', pass ? 'Pass' : act ? `Draw a tile, ${left} left` : `Boneyard, ${plural(left, 'tile')} left`);
  return b;
}

const choices: readonly [Variant, string, string, string][] = [
  ['draw', 'The classic', 'Nothing fits? Draw from the boneyard until something does.', 'First to 100'],
  ['block', 'Quick and sharp', 'No drawing. Nothing fits? You pass, and try to shut the others out.', 'First to 100'],
  ['fives', 'Score as you go', 'Make the open ends add up to 5, 10, 15 or 20 and score it on the spot.', 'First to 150'],
];
function chooser(choose: (v: Variant) => void) {
  const panel = element('div', 'dm-choose');
  panel.append(element('h2', '', 'Which dominoes today?'));
  const row = element('div', 'dm-choices');
  for (const [id, tag, line, goal] of choices) {
    const b = element('button', 'tb-paper dm-choice');
    b.type = 'button';
    b.dataset.variant = id;
    const art = element('span', 'dm-picture');
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = pictures[id];
    const words = element('span', 'dm-words');
    words.append(element('em', '', tag), element('strong', '', names[id]), element('span', '', line), element('small', '', goal));
    b.append(art, words);
    b.onclick = () => choose(id);
    row.append(b);
  }
  panel.append(row);
  return panel;
}

function summary(s: Dominoes, viewer: number, mode: Mode, next: () => void) {
  const panel = element('div', 'tb-paper dm-summary');
  const { winner, points, blocked } = s.last!;
  const you = mode === 'solo' && winner === viewer, who = winner === null ? '' : named(winner, viewer, mode);
  const over = s.phase === 'over';
  panel.append(element('h2', '', over ? 'Final scores'
    : winner === null ? 'Blocked, with no winner' : blocked ? `Blocked. ${who} ${you ? 'take' : 'takes'} it` : `${who} went out`));
  if (!over) panel.append(element('p', '', winner === null ? 'No points this hand.' : `${blocked ? 'Fewest pips. ' : ''}${you ? 'You score' : `${who} scores`} ${points} from the other tiles.`));
  const list = element('ol', 'dm-ranks');
  const order = s.scores.map((_, c) => c).sort((a, b) => s.scores[b] - s.scores[a] || a - b);
  for (const c of order) {
    const li = element('li', mode === 'solo' && c === viewer ? 'dm-me' : '');
    const held = element('span', 'dm-held');
    // A finished match may be shown to anyone, so it never lists tiles.
    if (!over) for (const t of s.hands[c]) held.append(tileFace(t));
    const left = s.hands[c].reduce((sum, t) => sum + pips(t), 0);
    held.setAttribute('role', 'img');
    held.setAttribute('aria-label', over ? '' : s.hands[c].length ? `Left with ${s.hands[c].map(nameOf).join(', ')}` : 'No tiles left');
    li.append(medal(c), element('strong', '', named(c, viewer, mode)), held,
      element('span', 'dm-gain', c === winner && points && !over ? `+${points}` : over ? '' : plural(left, 'pip')), element('b', '', String(s.scores[c])));
    list.append(li);
  }
  panel.append(list);
  if (!over) panel.append(element('p', 'dm-foot', `First to ${s.target} wins.`), button('Next hand', next));
  return panel;
}

/** What everyone may see while the screen is passed: the scene and the last play. */
export function cover(root: HTMLElement, s: Dominoes) {
  root.append(coveScene());
  const e = s.phase === 'play' ? s.event : null, open = element('div', 'tb-public tb-board dm-public');
  if (!e) open.append(back(), back());
  else {
    const who = chairName(e.chair, 'together'), played = e.kind === 'play' && e.tile !== undefined ? e.tile : null;
    if (played !== null) open.append(tileFace(played, true));
    open.append(element('p', 'tb-prompt', played !== null ? `${who} played ${nameOf(played)}${e.scored ? ` for ${e.scored} points` : ''}.` : e.kind === 'draw' ? `${who} drew a tile.` : `${who} passed.`));
  }
  root.prepend(open);
}
