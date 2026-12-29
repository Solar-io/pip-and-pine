// The table itself: 40 spaces, the pieces, the players, the panel and everything that moves on it.
// It draws whatever board it is given; index.ts decides what happens next.
import { el } from '../../journeys/table';
import { portrait } from '../../journeys/captains';
import { tableSound } from '../../sound';
import { FERRIES, JAIL, SETS, UTILITIES } from '../board';
import type { Engine, Seat, Shown, State } from '../types';
import { bars, bill, cross, deckPile, homes, icon, mark, scene, spaceIcon, standee } from './art';
import type { Clock } from './clock';
import { chip, dicePair, face, swatch } from './papers';
import { ownable, rentWords, shortName, spaceLabel, sums, usd } from './words';

export interface Act {
  label: string;
  small?: string;
  go?: boolean; // the expected next step
  off?: boolean;
  run(): void;
}
export interface Line {
  who: Seat;
  say: string;
  note?: string;
  aloud?: string;
}
export interface Panel {
  title: string;
  note?: string;
  body: HTMLElement[];
  foot?: HTMLElement; // stays in view above the buttons
  acts?: Act[];
  close?(): void; // absent when the player must decide here
}

const SPACES = 40;
const LEG = SPACES / 4;
type Edge = 'b' | 'l' | 't' | 'r';
// Start sits at the bottom right and play runs clockwise.
function cell(i: number): [row: number, column: number, edge: Edge] {
  const k = i % LEG;
  const end = LEG + 1;
  const legs: [number, number, Edge][] = [
    [end, end - k, 'b'],
    [end - k, 1, 'l'],
    [1, 1 + k, 't'],
    [1 + k, end, 'r'],
  ];
  return legs[Math.floor(i / LEG)];
}

const HOP = 170;

export function layTable(
  root: HTMLElement,
  engine: Engine,
  clock: Clock,
  start: State,
  on: { inspect(space: number): void; dismiss(): void; player(seat: Seat): void },
) {
  const { spaces } = engine;
  let state = start;
  let board: Shown = engine.shown(start);
  let actor: Seat = start.actor;
  let keyed = false;

  const table = el('div', 'hh hh-table');
  table.dataset.board = 'harbor';
  const players = el('section', 'hh-players');
  players.setAttribute('aria-label', 'Players');
  const wrap = el('div', 'hh-wrap');
  const ring = el('section', 'hh-board');
  ring.setAttribute('aria-label', 'Board. Arrow keys walk around it.');
  const well = el('div', 'hh-well');
  const focus = el('div', 'hh-focus');
  const base = el('div', 'hh-layer');
  const peeked = el('div', 'hh-layer');
  peeked.hidden = true;
  focus.append(base, peeked);
  const piles = (['bottle', 'fund'] as const).map((deck) => {
    const pile = el('div', `hh-pile hh-${deck}`);
    pile.append(deckPile(deck));
    return pile;
  });
  well.append(scene(), ...piles, focus);
  const pieces = el('div', 'hh-pieces');
  const dock = el('section', 'hh-dock');
  dock.setAttribute('aria-label', 'This turn');
  dock.tabIndex = -1;
  const line = el('div', 'hh-say');
  const extra = el('div', 'hh-extra');
  const acts = el('div', 'hh-acts');
  dock.append(line, extra, acts);
  const log = el('section', 'hh-log');
  const logHead = el('header');
  const rounds = el('span', 'hh-round');
  logHead.append(el('h2', '', 'What happened'), rounds);
  const logList = el('ul');
  logList.tabIndex = 0;
  logList.setAttribute('aria-label', 'What happened, newest first');
  const logFoot = el('footer');
  log.append(logHead, logList, logFoot);
  const live = el('p', 'hh-live');
  live.setAttribute('aria-live', 'polite');
  const flights = el('div', 'hh-flights');
  flights.setAttribute('aria-hidden', 'true');

  // ---------- spaces ----------
  const tiles = spaces.map((space, i) => {
    const [row, column, edge] = cell(i);
    const tile = el('button', `hh-tile hh-${edge} hh-${space.kind}`);
    tile.type = 'button';
    tile.dataset.space = String(i);
    tile.style.gridArea = `${row}/${column}`;
    tile.tabIndex = -1;
    tile.onclick = () => on.inspect(i);
    if (ownable(space)) {
      tile.style.setProperty('--set', swatch(engine, i));
      const name = el('span', 'hh-name');
      if (space.kind === 'property') tile.append(el('span', 'hh-band'));
      else {
        tile.classList.add('hh-works');
        name.append(icon(spaceIcon(space)));
      }
      name.append(el('span', '', space.name));
      tile.append(name, el('span', 'hh-foot'));
    } else if (space.kind === 'jail') {
      const cage = el('span', 'hh-cage');
      cage.append(bars(), el('span', 'hh-big', 'Jail'));
      tile.classList.add('hh-corner');
      tile.append(cage, el('span', 'hh-visit', 'Just visiting'));
    } else if (i % LEG === 0) {
      tile.classList.add('hh-corner');
      tile.append(icon(spaceIcon(space)), el('span', 'hh-big', space.name));
      if (space.kind === 'start') tile.append(el('span', '', 'Collect $200'));
    } else {
      tile.classList.add('hh-spot');
      if (space.deck) tile.classList.add(`hh-${space.deck}`);
      tile.append(icon(spaceIcon(space)), el('span', 'hh-name', shortName(space)));
      if (space.price) {
        const foot = el('span', 'hh-foot');
        foot.append(el('small', '', 'Pay '), usd(space.price));
        tile.append(foot);
      }
    }
    return tile;
  });
  const drawnLots = tiles.map(() => '');
  function dress(i: number) {
    tiles[i].setAttribute('aria-label', spaceLabel(engine, state, board, i));
    if (!ownable(spaces[i])) return;
    const lot = board.lots[i];
    const rent = lot.owner === null || lot.mortgaged ? '' : rentWords(engine, state, board.lots, i);
    const key = [lot.owner, lot.houses, lot.mortgaged, rent].join();
    if (drawnLots[i] === key) return;
    drawnLots[i] = key;
    const tile = tiles[i];
    tile.querySelector('.hh-band')?.replaceChildren(...homes(lot.houses));
    const foot = tile.querySelector<HTMLElement>('.hh-foot')!;
    foot.className = 'hh-foot';
    if (lot.owner === null) return foot.replaceChildren(usd(spaces[i].price!));
    foot.classList.add('hh-owned', `hh-own-${lot.owner}`);
    if (rent.includes(',')) foot.classList.add('hh-long');
    if (lot.mortgaged) foot.classList.add('hh-mortgaged');
    // The word goes when space is short. The sum always stays.
    const words = el('span', 'hh-rent');
    if (lot.mortgaged) words.append(el('small', '', 'No rent'), el('b', 'hh-zero', '$0'));
    else if (spaces[i].kind === 'utility') words.append(el('b', '', rent.split(' ')[0] + '×'), el('small', '', 'dice'));
    else {
      const sum = el('b', '', rent);
      const [thousands, rest] = rent.slice(1).split(',');
      // A phone's space holds four figures only without the sign, the smallest not even the comma.
      if (rest) sum.replaceChildren(el('span', 'hh-sign', '$'), thousands, el('span', 'hh-comma', ','), rest);
      words.append(el('small', '', 'Rent'), sum);
    }
    foot.replaceChildren(mark(state.players[lot.owner].piece), words);
  }

  // ---------- players ----------
  const groups = [...SETS, FERRIES, UTILITIES];
  interface SeatView {
    card: HTMLButtonElement;
    cash: HTMLElement;
    tag: HTMLElement;
    pass: HTMLElement;
    racks: HTMLElement[];
    count: number; // the latest count, so an older one stops writing
    counting: boolean;
  }
  let seats: SeatView[] = [];
  let standees: HTMLElement[] = [];
  function sitDown() {
    seats = state.players.map((p, i) => {
      const seat = i as Seat;
      const card = el('button', `hh-seat hh-own-${i}`);
      card.type = 'button';
      card.onclick = () => on.player(seat);
      const token = el('span', 'hh-token');
      token.append(mark(p.piece));
      const who = el('span', 'hh-who');
      if (state.mode === 'solo' && i) portrait(who, i);
      who.append(el('span', '', engine.name(state, seat)));
      const tag = el('span', 'hh-tag');
      const pass = el('span', 'hh-tag hh-pass', 'Jail pass');
      who.append(tag, pass);
      const cash = el('span', 'hh-cash');
      const rack = el('span', 'hh-rack');
      const racks = groups.map((group) => {
        const set = el('span', 'hh-rackset');
        set.style.setProperty('--set', swatch(engine, group[0]));
        set.append(...group.map(() => el('i')));
        rack.append(set);
        return set;
      });
      card.append(token, who, cash, rack);
      return { card, cash, tag, pass, racks, count: 0, counting: false };
    });
    players.replaceChildren(...seats.map((s) => s.card));
    players.dataset.count = String(seats.length);
    standees = state.players.map((p, i) => {
      const piece = el('div', `hh-piece hh-own-${i}`);
      const jump = el('div');
      jump.append(standee(p.piece));
      piece.append(jump);
      return piece;
    });
    pieces.replaceChildren(...standees);
  }
  function drawSeats() {
    seats.forEach((view, i) => {
      const { card, cash, tag, pass, racks, counting } = view;
      const out = board.out[i];
      const active = i === actor && !out && state.stage !== 'done';
      card.classList.toggle('hh-active', active);
      card.classList.toggle('hh-out', out);
      const label = out ? 'Bankrupt' : board.jailed[i] ? 'In jail' : active ? 'Playing' : '';
      tag.textContent = label;
      tag.hidden = !label;
      tag.classList.toggle('hh-now', label === 'Playing');
      pass.hidden = !board.passes[i];
      if (!counting) cash.textContent = usd(board.cash[i] ?? 0);
      racks.forEach((rack, g) => {
        const has = groups[g].map((space) => board.lots[space].owner === i);
        rack.classList.toggle('hh-full', has.every(Boolean));
        [...rack.children].forEach((slot, k) => slot.classList.toggle('hh-has', has[k]));
      });
      card.setAttribute(
        'aria-label',
        `${engine.name(state, i as Seat)}, ${usd(board.cash[i] ?? 0)}${label ? `, ${label.toLowerCase()}` : ''}. See properties`,
      );
    });
  }

  // ---------- pieces ----------
  // A piece stands on the inner edge of its space, over the color band and out into the middle,
  // so it never covers a name, a price or a rent. Measured from the real spaces at any size.
  // The point returned is the middle of the piece's foot.
  function where(seat: number, at = board.at[seat], alone = false) {
    const tile = tiles[at];
    const w = tile.offsetWidth;
    const h = tile.offsetHeight;
    const unit = tiles[1].offsetWidth;
    const corner = at % LEG === 0;
    const mates = alone
      ? [seat]
      : board.at.flatMap((q, i) => (q === at && !board.out[i] && board.jailed[i] === board.jailed[seat] ? [i] : []));
    const small = corner || mates.length > 1;
    const wide = standees[seat].offsetWidth * (small ? 0.74 : 1);
    const tall = wide * 1.16;
    const turn = mates.indexOf(seat) - (mates.length - 1) / 2;
    const [, , edge] = cell(at);
    let x = tile.offsetLeft + w / 2;
    let y = tile.offsetTop + h / 2;
    if (at === JAIL && board.jailed[seat]) {
      x = tile.offsetLeft + w * 0.65 + turn * unit * 0.3;
      y = tile.offsetTop + h * 0.5;
    } else if (at === JAIL) {
      // Visitors wait along the outside wall.
      x = tile.offsetLeft + w * 0.15;
      y = tile.offsetTop + h * 0.62 + turn * unit * 0.32;
    } else if (corner) {
      x += turn * unit * 0.3;
      y = tile.offsetTop + h * 0.58;
    } else if (edge === 'b') {
      y = tile.offsetTop + unit * 0.3;
      x += turn * unit * 0.5;
    } else if (edge === 't') {
      y = tile.offsetTop + h - unit * 0.3 + tall;
      x += turn * unit * 0.5;
    } else {
      const over = unit * (spaces[at].kind === 'property' ? 0.27 : 0.08);
      x = edge === 'l' ? tile.offsetLeft + w - over + wide / 2 : tile.offsetLeft + over - wide / 2;
      y += tall / 2 + turn * unit * 0.36;
    }
    return { x, y, small };
  }
  const spot = (p: { x: number; y: number }) => `translate(${p.x}px,${p.y}px)`;
  function place() {
    standees.forEach((piece, i) => {
      piece.hidden = !!board.out[i];
      if (piece.hidden) return;
      const p = where(i);
      piece.classList.toggle('hh-small', p.small);
      piece.classList.toggle('hh-active', i === actor && state.stage !== 'done');
      piece.style.transform = spot(p);
      piece.style.zIndex = String(i === actor ? 9 : 1 + Math.round(p.y / 200));
    });
  }
  function measure() {
    const over = getComputedStyle(dock).position === 'absolute';
    const room = well.getBoundingClientRect().bottom - dock.getBoundingClientRect().top + 4;
    well.style.setProperty('--dock', over ? `${Math.round(room)}px` : '0px');
    fit();
  }
  // Where a deed is taller than the space above the panel, drop its least needed rows.
  function fit() {
    for (const layer of [base, peeked]) {
      const paper = layer.firstElementChild as HTMLElement | null;
      if (!paper || layer.hidden) continue;
      paper.classList.remove('hh-tight', 'hh-tighter');
      for (const cut of ['hh-tight', 'hh-tighter'])
        if (paper.offsetHeight > focus.clientHeight) paper.classList.add(cut);
    }
  }
  const watcher = new ResizeObserver(() => {
    measure();
    place();
  });

  // ---------- the panel ----------
  function button(act: Act) {
    const b = el('button', act.go ? 'hh-btn hh-go' : 'hh-btn');
    b.type = 'button';
    b.append(act.label);
    if (act.small) b.append(el('small', '', act.small));
    b.disabled = !!act.off;
    b.onclick = () => act.run();
    return b;
  }
  // Someone playing by keyboard keeps their place when the buttons change under them.
  function refocus(target: HTMLElement | null | undefined) {
    const at = document.activeElement;
    if (keyed && target && (!at || at === document.body || dock.contains(at))) target.focus({ preventScroll: true });
  }
  let skipping = '';

  // ---------- sheets ----------
  let sheet: HTMLElement | undefined;
  let shut: (() => void) | undefined;
  function closeSheet() {
    if (!sheet) return;
    sheet.remove();
    sheet = shut = undefined;
    for (const part of [players, wrap, log]) part.inert = false;
    refocus(acts.querySelector<HTMLElement>('button:not(:disabled)'));
  }

  // ---------- keyboard ----------
  function keys(e: KeyboardEvent) {
    keyed = true;
    if (e.key === 'Escape') {
      if (sheet) shut?.();
      else on.dismiss();
      return;
    }
    const tile = (e.target as Element).closest<HTMLElement>('.hh-tile');
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!tile || !step) return;
    e.preventDefault();
    const i = Number(tile.dataset.space);
    // Along the bottom and left, moving right or down means going backwards round the loop.
    const next = (i + (i < 2 * LEG ? -step : step) + SPACES) % SPACES;
    rove(next);
    tiles[next].focus();
  }
  const pointed = () => (keyed = false);
  function rove(i: number) {
    for (const tile of tiles) tile.tabIndex = -1;
    tiles[i].tabIndex = 0;
  }

  ring.append(...tiles, well, pieces);
  wrap.append(ring, dock);
  table.append(players, wrap, log, live, flights);
  root.replaceChildren(table);
  table.addEventListener('keydown', keys);
  table.addEventListener('pointerdown', pointed);
  watcher.observe(ring);
  watcher.observe(dock);

  function tally(seat: Seat, to: number) {
    const view = seats[seat];
    const from = board.cash[seat];
    board.cash[seat] = to;
    const mine = ++view.count;
    view.counting = true;
    void clock.tween(400, (part) => {
      if (mine !== view.count) return;
      view.cash.textContent = usd(Math.round(from + (to - from) * part));
      if (part === 1) view.counting = false;
    });
  }
  function delta(seat: Seat, amount: number) {
    const { card } = seats[seat];
    card.querySelector('.hh-delta')?.remove();
    const note = el('span', 'hh-delta' + (amount < 0 ? ' hh-minus' : ''), (amount < 0 ? '−' : '+') + usd(Math.abs(amount)));
    note.setAttribute('aria-hidden', 'true');
    card.append(note);
    void clock.sleep(1500).then(() => note.remove());
  }
  async function fly(from: Seat | null, to: Seat | null) {
    const centre = (seat: Seat | null) => {
      const r = (seat === null ? well : seats[seat].cash).getBoundingClientRect();
      return [r.left + r.width / 2 - 28, r.top + r.height / 2 - 16];
    };
    const [x, y] = centre(from);
    const [x2, y2] = centre(to);
    const lift = Math.min(90, Math.hypot(x2 - x, y2 - y) * 0.25);
    await Promise.all(
      [0, 1, 2].map(async (i) => {
        const note = el('div', 'hh-bill');
        note.append(bill());
        flights.append(note);
        await clock.animate(
          note,
          [
            { transform: `translate(${x}px,${y}px) rotate(${i * 8 - 8}deg)`, opacity: 1 },
            { transform: `translate(${(x + x2) / 2}px,${(y + y2) / 2 - lift}px) rotate(${6 - i * 9}deg)`, opacity: 1 },
            { transform: `translate(${x2}px,${y2}px)`, opacity: 1 },
          ],
          560,
          'ease-in-out',
          i * 70,
        );
        note.remove();
      }),
    );
  }

  const view = {
    get board() {
      return board;
    },
    /** Draw this board as it stands. Pieces, plates, houses, cash and tags. */
    sync(next: Shown, now: State) {
      const seated = seats.length === now.players.length;
      state = now;
      // Motion moves pieces and cash ahead of the next sync, so keep our own copy.
      board = {
        ...next,
        cash: [...next.cash],
        at: [...next.at],
        jailed: [...next.jailed],
      };
      if (!seated) sitDown();
      tiles.forEach((_, i) => dress(i));
      drawSeats();
      place();
    },
    turn(seat: Seat) {
      actor = seat;
      drawSeats();
      place();
      view.trace();
      rove(board.at[seat] ?? 0);
    },
    round(text: string) {
      rounds.textContent = text;
    },
    say(next: Line, dice?: readonly number[] | null) {
      const text = el('div');
      text.append(el('h2', '', sums(next.say)));
      if (next.note) text.append(el('p', '', next.note));
      line.replaceChildren(face(state, next.who), text);
      if (dice) line.append(dicePair(dice));
      live.textContent = [next.say, next.note, next.aloud].filter(Boolean).join('. ').replace(/\.\./g, '.');
    },
    extra(node?: HTMLElement) {
      extra.replaceChildren(...(node ? [node] : []));
    },
    choices(list: Act[], more: Act[] = []) {
      skipping = '';
      const row = el('div', 'hh-row');
      row.append(...list.map(button));
      acts.replaceChildren(row);
      if (more.length) {
        const second = el('div', 'hh-row hh-more');
        second.append(...more.map(button));
        acts.append(second);
      }
      refocus(acts.querySelector<HTMLElement>('.hh-go:not(:disabled)') ?? acts.querySelector<HTMLElement>('button:not(:disabled)'));
    },
    /** While something plays out, skipping is the only choice. */
    playing(skip: string) {
      if (skipping === skip) return;
      skipping = skip;
      // On the right, so a second tap on Roll or End turn does not skip what it started.
      const row = el('div', 'hh-row hh-skip');
      row.append(button({ label: skip, run: () => clock.skip() }));
      acts.replaceChildren(row);
      refocus(dock);
    },
    lay(node?: HTMLElement) {
      base.replaceChildren(...(node ? [node] : []));
      fit();
    },
    peek(node?: HTMLElement) {
      peeked.replaceChildren(...(node ? [node] : []));
      peeked.hidden = !node;
      base.hidden = !!node;
      fit();
    },
    log(lines: readonly string[], leave?: Act) {
      const names = state.players.map((_, i) => engine.name(state, i as Seat));
      logList.replaceChildren(
        ...lines.map((raw) => {
          const item = el('li');
          const text = sums(raw);
          const seat = names.findIndex((n) => text.startsWith(n + ' '));
          item.append(seat < 0 ? el('span', 'hh-chip hh-blank') : chip(engine, state, seat as Seat), el('span', '', text));
          return item;
        }),
      );
      logFoot.replaceChildren(...(leave ? [button(leave)] : []));
    },
    sheet(panel: Panel) {
      const keep = sheet?.querySelector('.hh-sheet')?.scrollTop ?? 0;
      // Remember which control was used, so rebuilding the sheet does not lose the reader's place.
      const used = (sheet?.contains(document.activeElement) && (document.activeElement as HTMLElement).dataset.key) || '';
      sheet?.remove();
      sheet = el('div', 'hh-cover');
      const box = el('section', 'hh-sheet');
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', panel.title);
      box.tabIndex = -1; // a click on plain text keeps the focus, and so Escape, inside
      const title = el('h2', '', panel.title);
      title.tabIndex = -1;
      box.append(title);
      if (panel.note) box.append(el('p', '', panel.note));
      box.append(...panel.body);
      if (panel.acts?.length) {
        const foot = el('div', 'hh-foot-acts');
        const row = el('div', 'hh-row');
        row.append(...panel.acts.map(button));
        foot.append(...(panel.foot ? [panel.foot] : []), row);
        box.append(foot);
      }
      shut = panel.close;
      if (panel.close) {
        const x = el('button', 'hh-x');
        x.type = 'button';
        x.setAttribute('aria-label', 'Close');
        const disc = el('span');
        disc.append(cross());
        x.append(disc);
        x.onclick = panel.close;
        box.append(x);
        const cover = sheet;
        cover.onclick = (e) => {
          if (e.target === cover) panel.close!();
        };
      }
      sheet.append(box);
      table.append(sheet);
      for (const part of [players, wrap, log]) part.inert = true;
      box.scrollTop = keep;
      const back = used ? box.querySelector<HTMLElement>(`[data-key="${used}"]:not(:disabled)`) : null;
      // The control just used can be gone, as Add house is once its street is ahead of the others.
      (back ?? title).focus({ preventScroll: true });
    },
    closeSheet,
    get sheeted() {
      return !!sheet;
    },
    focusSpace(i: number) {
      rove(i);
      if (keyed) tiles[i].focus({ preventScroll: true });
    },

    // ---------- motion ----------
    trace(target?: number, set?: readonly number[]) {
      for (const tile of tiles) tile.classList.remove('hh-target', 'hh-stepped');
      for (const i of set ?? (target === undefined ? [] : [target])) tiles[i].classList.add('hh-target');
    },
    async roll(dice: readonly [number, number]) {
      view.trace();
      tableSound('pig', 'roll');
      let shown = -1;
      await clock.tween(500, (part) => {
        const step = Math.floor(part * 5.5);
        if (step === shown || part === 1) return;
        shown = step;
        // Faces for show only. The real roll is already saved.
        view.lay(dicePair([1 + ((dice[0] + step * 2) % 6), 1 + ((dice[1] + step * 5 + 1) % 6)], true));
      });
      view.lay(dicePair(dice));
      await clock.sleep(250);
    },
    async walk(seat: Seat, path: readonly number[], target: number) {
      const piece = standees[seat];
      const jump = piece.firstElementChild!;
      const height = tiles[1].offsetWidth * 0.6;
      const pace = path.length > 12 ? Math.max(70, (12 * HOP) / path.length) : HOP;
      piece.classList.remove('hh-small');
      for (const tile of tiles) tile.classList.remove('hh-target');
      tiles[target].classList.add('hh-target');
      for (const at of path) {
        const a = where(seat, board.at[seat], true);
        board.at[seat] = at;
        const b = where(seat, at, true);
        piece.style.transform = spot(b);
        await Promise.all([
          clock.animate(piece, [{ transform: spot(a) }, { transform: spot(b) }], pace),
          clock.animate(
            jump,
            [
              { transform: 'none', easing: 'ease-out' },
              { transform: `translateY(${-height}px)`, easing: 'ease-in' },
              { transform: 'none' },
            ],
            pace,
          ),
        ]);
        if (at !== target) {
          tiles[at].classList.add('hh-stepped');
          tiles[at].style.setProperty('--trail', `var(--hh-seat-${seat})`);
        }
      }
      place();
      if (!clock.fast) tableSound('harbor', 'land');
      await clock.sleep(180);
    },
    /** One straight slide, not hops. */
    async sentToJail(seat: Seat) {
      const piece = standees[seat];
      const a = where(seat, board.at[seat], true);
      board.at[seat] = JAIL;
      board.jailed[seat] = true;
      const b = where(seat, JAIL, true);
      view.trace(JAIL);
      piece.style.transform = spot(b);
      await clock.animate(piece, [{ transform: spot(a) }, { transform: spot(b) }], 600, 'ease-in-out');
      if (!clock.fast) tableSound('harbor', 'land');
      place();
    },
    /** `wait` is false for small changes in a row: no bills in the air. */
    async pay(from: Seat | null, to: Seat | null, amount: number, wait = true) {
      if (from !== null) {
        delta(from, -amount);
        tally(from, board.cash[from] - amount);
      }
      if (wait) {
        if (!clock.fast) tableSound('post', 'pay');
        await fly(from, to);
      }
      if (to !== null) {
        delta(to, amount);
        tally(to, board.cash[to] + amount);
      }
    },
    stamp(i: number) {
      tiles[i].classList.remove('hh-stamp');
      void tiles[i].offsetWidth; // restart the animation
      tiles[i].classList.add('hh-stamp');
      if (!clock.fast) tableSound('harbor', 'stamp');
    },
    destroy() {
      watcher.disconnect();
      table.removeEventListener('keydown', keys);
      table.removeEventListener('pointerdown', pointed);
      root.replaceChildren();
    },
  };
  return view;
}
export type Table = ReturnType<typeof layTable>;
