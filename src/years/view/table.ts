// Everything on the page around the road: players, the season strip, the sentence, the wheel, choices
// and papers. It shows what it is told and hands every press back to the match.
import type { Clock } from '../../harbor/view/clock';
import { el } from '../../journeys/table';
import type { Engine, Event, Seat, Shown, State } from '../types';
import { DRIVERS, drawWagon, EDGE, headshot, picture } from './folk';
import { ICONS } from './icons';
import { clamp, mix, oval, wash } from './ink';
import { KINDS } from './road';
import { lightAt, SEASONS } from './seasons';
import { raise } from './stage';
import { wheelAngle, wheelArt } from './wheel';
import { count, digest, PACE, pay, PLACES, usd } from './words';

export interface Act {
  label: string;
  small?: string;
  go?: boolean; // the main one
  seat?: Seat; // a player to choose
  near?(on: boolean): void; // looked at before choosing
  run(): void;
}
export interface Choice {
  art: HTMLElement;
  name: string;
  sum: string;
  lines: string[];
  tag?: string;
  run?(): void; // missing when a rival is choosing
}
export interface Line {
  who: Seat;
  say: string;
  note?: string;
  aloud?: string; // read out in place of the note
}
/** What a person can do besides choosing. */
export interface Hands {
  spin(): void;
  space(id: number): void;
  walk(way: 'on' | 'back' | 'over'): void;
  player(seat: Seat): void;
  map(): void;
  leave(): void;
}
const SEASON_INKS = ['#f18aa4', '#5fae45', '#ef8130', '#5f8fd0'];
const SEASON_IDS = ['spring', 'summer', 'autumn', 'winter'];
/** Where the season names stand on the whole road: on a wide screen beside the land, on a phone upon it. */
const NAMES = { wide: [[-13.4, 2], [-13.4, 9], [-13.4, 18], [-13.4, 28]], small: [[-0.8, 1.95], [0, 9], [-1, 19.2], [1.4, 25.7]] };

export type Table = ReturnType<typeof layTable>;
export function layTable(root: HTMLElement, engine: Engine, clock: Clock, s: State, hands: Hands, still = false) {
  const { players } = s;
  const seats = players.map((_, i) => i as Seat);
  const name = (seat: Seat) => engine.name(s, seat);
  const road = raise(root, engine, clock, s, still);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let mapped = false;
  let turning: Seat | null = null;

  const table = el('div', 'oy oy-table');
  table.dataset.board = 'years';
  const main = el('div', 'oy-main');
  const press = (cls: string, text: string, run: () => void) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.onclick = run;
    return b;
  };
  const region = (cls: string, label: string) => {
    const node = el('section', cls);
    node.setAttribute('aria-label', label);
    return node;
  };

  // ---------- players ----------
  const panel = region('oy-players', 'Players');
  const cash: number[] = players.map(() => 0); // as printed, while a sum counts up
  const cards = seats.map((seat) => {
    const { piece } = players[seat];
    const card = press('oy-seat', '', () => hands.player(seat));
    const art = el('span', 'oy-ride');
    const who = el('span', 'oy-who');
    const title = el('strong', '', name(seat));
    const tag = el('span', 'oy-tag', 'NOW');
    tag.hidden = true;
    art.append(tag);
    const sum = el('b');
    const delta = el('span', 'oy-delta');
    delta.setAttribute('aria-hidden', 'true');
    delta.hidden = true;
    card.append(art, headshot(piece, 34, 'oy-head', true), who, sum, delta);
    panel.append(card);
    return { card, art, who, title, tag, sum, delta, was: '' };
  });
  const icon = (id: 'chest' | 'bill') =>
    picture(20, 20, (c) => {
      c.translate(10, 10.5);
      c.scale(0.33, 0.33);
      ICONS[id](c);
    });
  function print(seat: Seat, amount: number) {
    cash[seat] = amount;
    cards[seat].sum.textContent = usd(amount);
    cards[seat].sum.className = amount >= 1_000_000 ? 'oy-million' : '';
  }
  function describe(board: Shown) {
    for (const seat of seats) {
      const card = cards[seat];
      const job = board.career[seat];
      const house = board.house[seat];
      const facts = [
        job === null ? (board.at[seat] ? 'No career yet' : 'Setting off') : `${engine.careers[job].name}, ${usd(pay(engine, board, seat))} pay`,
        house === null ? '' : engine.houses[house].name,
      ];
      if (board.place[seat]) facts[0] = `Retired ${PLACES[board.place[seat]]}`;
      const load = { spouse: board.spouse[seat], kids: board.children[seat] };
      const held = [
        [board.keepsakes[seat].length, 'keepsake', 'chest'],
        [board.loans[seat], 'loan', 'bill'],
      ] as const;
      const season = road.season(seat);
      const now = JSON.stringify([facts, load, held, season]);
      if (now === card.was) continue;
      card.was = now;
      card.art.replaceChildren(ride(players[seat].piece, load, season), card.tag);
      card.who.replaceChildren(card.title, ...facts.filter(Boolean).map((text) => el('small', '', text)));
      const row = el('span', 'oy-held');
      for (const [n, word, id] of held)
        if (n) {
          const item = el('span', id === 'bill' ? 'oy-owed' : '');
          item.append(icon(id), String(n), el('i', '', ` ${word}${n > 1 ? 's' : ''}`));
          row.append(item);
        }
      if (row.children.length) card.who.append(row);
    }
    for (const seat of seats) {
      const { card } = cards[seat];
      const { spouse, kids } = { spouse: board.spouse[seat], kids: board.children[seat] };
      const job = board.career[seat];
      card.setAttribute('aria-label', [
        `${name(seat)}${turning === seat ? ', playing now' : ''}`, usd(cash[seat]), job === null ? 'no career' : engine.careers[job].name,
        spouse ? 'married' : 'single', count(kids, 'child', 'children'), count(board.keepsakes[seat].length, 'keepsake'), count(board.loans[seat], 'loan'),
      ].join(', ') + '. Show the wagon');
    }
  }

  // ---------- the scene ----------
  const scene = region('oy-scene', 'The road');
  road.box.tabIndex = 0;
  road.box.setAttribute('role', 'group');
  road.box.setAttribute('aria-label', 'Road. Left and right arrow keys look along it, up and down change roads at a fork.');
  road.box.onclick = (e) => {
    const r = road.box.getBoundingClientRect();
    const id = road.hit(e.clientX - r.left, e.clientY - r.top);
    if (id === null) hands.leave();
    else hands.space(id);
  };
  road.box.onkeydown = (e) => {
    const way = ({ ArrowRight: 'on', ArrowLeft: 'back', ArrowUp: 'over', ArrowDown: 'over' } as const)[e.key as 'ArrowUp'];
    if (!way) return;
    e.preventDefault();
    hands.walk(way);
  };
  table.onkeydown = (e) => {
    if (e.key === 'Escape') hands.leave();
  };
  const live = el('p', 'oy-live');
  live.setAttribute('aria-live', 'polite');

  // Everyone's place in the year.
  const strip = el('div', 'oy-strip');
  const track = el('div', 'oy-track');
  track.setAttribute('role', 'img');
  const year = el('ol');
  SEASONS.forEach((season, i) => {
    const item = el('li', '', season.name);
    item.style.setProperty('--s', SEASON_INKS[i]);
    year.append(item);
  });
  const heads = players.map(({ piece }) => headshot(piece, 34, 'oy-pin'));
  track.append(year, ...heads);
  const mapButton = press('oy-tool', '', () => hands.map());
  strip.append(track, mapButton);
  const at: number[] = players.map(() => 0);
  const share = shares(engine);
  /** Heads keep their order, and never hide each other. */
  function line() {
    const width = track.clientWidth || 300;
    const small = width < 420;
    const room = width - 34;
    const gap = small ? 17 : 24;
    const order = seats.map((seat) => ({ seat, x: share[at[seat]] * room })).sort((a, b) => a.x - b.x);
    for (let pass = 0; pass < 12; pass++)
      for (let k = 1; k < order.length; k++) {
        const over = gap - (order[k].x - order[k - 1].x);
        if (over > 0) {
          order[k].x += over / 2;
          order[k - 1].x -= over / 2;
        }
      }
    const low = Math.min(0, order[0].x);
    const high = Math.max(0, order[order.length - 1].x - room);
    for (const { seat, x } of order) heads[seat].style.left = `${17 + x - low - high}px`;
    track.setAttribute('aria-label', `Everyone’s place in the year. ${seats.map((seat) => `${name(seat)}: ${engine.spaces[at[seat]].season}`).join(', ')}.`);
  }
  const names = SEASONS.map((season) => el('span', 'oy-label', `${season.name} ${season.hour}`));

  // A note about whatever is being looked at.
  const peek = el('div', 'oy-peek');
  peek.hidden = true;
  let origin: HTMLElement | null = null; // where focus returns
  let anchor: (() => { x: number; y: number }) | null = null;
  function follow() {
    const width = scene.clientWidth;
    const height = scene.clientHeight;
    if (mapped)
      (width < 600 ? NAMES.small : NAMES.wide).forEach(([x, z], i) => {
        const p = road.at(x, z);
        names[i].style.left = `${p.x}px`;
        names[i].style.top = `${p.y}px`;
      });
    if (!anchor || !width) return;
    const p = anchor();
    const half = peek.offsetWidth / 2 + 8;
    peek.style.left = `${clamp(p.x, half, width - half)}px`;
    peek.style.top = `${clamp(p.y - 8, peek.offsetHeight + 8, height - 8)}px`;
  }
  road.painted.add(follow);
  const sheet = el('div', 'oy-sheet'); // papers held up to the camera
  scene.append(road.box, strip, ...names, sheet, peek, live);

  // ---------- this turn ----------
  const wrap = region('oy-dock-wrap', 'This turn');
  const dock = el('div', 'oy-dock');
  const speech = el('div', 'oy-say');
  const face = el('span', 'oy-face');
  const title = el('h2');
  const note = el('p');
  const words = el('div');
  words.append(title, note);
  speech.append(face, words);
  const buttons = el('div', 'oy-acts');
  // The Spin button does the same, so this one is only for the pointer.
  const wheel = press('oy-wheel', '', () => hands.spin());
  wheel.tabIndex = -1;
  wheel.setAttribute('aria-hidden', 'true');
  wheel.innerHTML = wheelArt();
  const disc = wheel.querySelector<SVGElement>('.oy-turning');
  let angle = wheelAngle(1);
  const turnWheel = (deg: number) => {
    angle = deg;
    if (disc) disc.style.transform = `rotate(${deg}deg)`;
  };
  turnWheel(angle);
  dock.append(speech, buttons, wheel);
  const over = el('div', 'oy-over');
  wrap.append(dock, over);

  let faced: Seat | null = null;
  function say({ who, say: text, note: more = '', aloud }: Line) {
    if (faced !== who) {
      faced = who;
      const { piece } = players[who];
      face.style.setProperty('--own', DRIVERS[piece].own);
      face.replaceChildren(headshot(piece, 64));
    }
    title.textContent = text;
    title.className = text.length > 38 ? 'oy-long' : '';
    note.textContent = more;
    live.textContent = `${text}. ${aloud ?? more}`;
  }
  let printed = '';
  function acts(list: Act[]) {
    // The same buttons stay in place, so a finger already on its way to one still lands.
    const key = list.map((a) => a.label + (a.small ?? '')).join('|');
    if (key === printed && list.every((a) => !a.go)) return;
    printed = key;
    const held = wrap.contains(document.activeElement);
    // A question asked with cards starts on the first card; once one is taken, on the buttons.
    const card = over.contains(document.activeElement) ? null : over.querySelector<HTMLElement>('button.oy-pick:not(:disabled)');
    const made = list.map((a) => {
      const b = press(`oy-btn${a.go ? ' oy-go' : ''}${a.seat === undefined ? '' : ' oy-rival'}`, a.seat === undefined ? a.label : '', a.run);
      if (a.seat !== undefined) b.append(headshot(players[a.seat].piece, 34, '', true), el('span', '', a.label));
      if (a.small) (a.seat === undefined ? b : (b.children[1] as HTMLElement)).append(el('small', '', a.small.replace(/-/g, '\u2011')));
      if (a.near) {
        b.onfocus = b.onpointerenter = () => a.near!(true);
        b.onblur = b.onpointerleave = () => a.near!(false);
      }
      return b;
    });
    buttons.replaceChildren(...made);
    buttons.className = `oy-acts${list.some((a) => a.small && a.seat === undefined) ? ' oy-roads' : ''}`;
    if (held) (made.find((_, i) => list[i].go) ?? card ?? made[0])?.focus({ preventScroll: true });
  }

  // ---------- what happened, and what the spaces do ----------
  const log = region('oy-log', 'What happened');
  log.tabIndex = 0;
  const news = el('ul');
  log.append(el('h2', '', 'What happened'), news);
  const starts = seats.map((seat) => [name(seat), players[seat].piece] as const);
  function entry(text: string) {
    const item = el('li');
    const who = starts.find(([n]) => text.startsWith(`${n} `));
    const chip = el('span', 'oy-chip');
    if (who) {
      chip.style.setProperty('--own', DRIVERS[who[1]].own);
      chip.append(headshot(who[1], 26));
    }
    item.append(chip, el('span', '', text));
    return item;
  }
  let told: string[] = [];
  function history(log: readonly string[]) {
    const lines = digest(engine, log);
    // Newest first, so the two lists agree from the end. Only what differs is drawn.
    let same = 0;
    while (same < told.length && told[told.length - 1 - same] === lines[lines.length - 1 - same]) same++;
    if (!told.length) news.replaceChildren();
    for (let i = told.length - same; i > 0; i--) news.children[0].remove();
    news.prepend(...lines.slice(0, lines.length - same).map(entry));
    if (!lines.length) news.replaceChildren(el('li', '', 'Nothing yet. Everyone is at the gate.'));
    told = lines;
  }
  const legend = region('oy-key', 'What the spaces do');
  const kinds = el('ul');
  for (const { name: kind, ink, icon: id, does, key } of Object.values(KINDS)) {
    if (!key) continue;
    const tile = picture(25, 25, (c) => {
      c.scale(25 / 34, 25 / 34);
      c.fillStyle = EDGE;
      c.beginPath();
      c.roundRect(0, 0, 34, 34, 8);
      c.fill();
      c.fillStyle = ink;
      c.beginPath();
      c.roundRect(1.8, 1.8, 30.4, 30.4, 6.5);
      c.fill();
      c.translate(17, 17.5);
      c.scale(0.43, 0.43);
      ICONS[id](c);
    });
    const text = el('span');
    text.append(el('b', '', kind), ' ', el('small', '', does));
    const item = el('li');
    item.append(tile, text);
    kinds.append(item);
  }
  legend.append(el('h2', '', 'What the spaces do'), kinds);

  main.append(panel, scene, wrap, legend);
  table.append(main, log);
  root.replaceChildren(table);
  const relay = new ResizeObserver(line);
  relay.observe(track);

  /** Keep the wagon clear of whatever is held up. */
  const cover = () => road.show({ side: sheet.children.length ? 'letter' : over.children.length ? 'cards' : null });
  function map(on: boolean) {
    mapped = on;
    table.classList.toggle('oy-mapped', on);
    const wide = el('span', 'oy-wide', on ? 'Back to my wagon' : 'Whole road');
    const small = el('span', 'oy-narrow', on ? 'Back to my wagon' : 'Map');
    mapButton.replaceChildren(wide, small);
    road.show({ map: on });
  }
  map(false);

  /** Would something this high above the road, centered here, hide part of the paper? */
  function papered(x: number, y: number) {
    const paper = sheet.children[0]?.getBoundingClientRect();
    if (!paper) return false;
    const r = scene.getBoundingClientRect();
    return x + 70 > paper.left - r.left && x - 70 < paper.right - r.left && y < paper.bottom - r.top;
  }
  /** Money rises off the wagon. Out of sight, or behind a paper, it shows on the player's card instead. */
  /** `several` sums at once go on the players' cards: wagons parked together would stack them. */
  function float(seat: Seat, text: string, tone: string, several = false) {
    const p = road.above(seat);
    const small = scene.clientWidth < 600;
    const x = clamp(p.x, 62, scene.clientWidth - 62);
    const y = Math.max(small ? 66 : 82, p.y - 26);
    if (several || !p.seen || mapped || papered(x, y)) {
      const { delta } = cards[seat];
      delta.textContent = text;
      delta.className = `oy-delta ${tone}`;
      delta.hidden = false;
      void clock.sleep(PACE.toast).then(() => { delta.hidden = true; });
      return;
    }
    const toast = el('div', `oy-toast ${tone}`, text);
    toast.setAttribute('aria-hidden', 'true');
    toast.style.left = `${x}px`;
    toast.style.top = `${y}px`;
    scene.append(toast);
    const [away, there] = ['translate(-50%, 14px)', 'translate(-50%, 0)'];
    const done = calm.matches
      ? clock.sleep(PACE.toast)
      : clock.animate(toast, [
          { opacity: 0, transform: away }, { opacity: 1, transform: there, offset: 0.14 },
          { opacity: 1, transform: there, offset: 0.8 }, { opacity: 0, transform: 'translate(-50%, -8px)' },
        ], PACE.toast, 'ease-out');
    void done.then(() => toast.remove());
  }

  return {
    road,
    say,
    acts,
    log: history,
    /** The rest of the sentence changes, but is not read out again. */
    note(text: string) {
      note.textContent = text;
    },
    /** Everything as the board says, at once. */
    sync(board: Shown, move = true) {
      if (move) {
        road.sync(board);
        board.at.forEach((id, seat) => { at[seat] = id; });
        line();
      }
      for (const seat of seats) print(seat, board.cash[seat]);
      describe(board);
    },
    /** The heads on the season strip. */
    progress(seat: Seat, id: number) {
      at[seat] = id;
      line();
    },
    turn(seat: Seat | null) {
      turning = seat;
      cards.forEach(({ card, tag }, i) => {
        card.classList.toggle('oy-now', i === seat);
        tag.hidden = i !== seat;
      });
      heads.forEach((head, i) => head.classList.toggle('oy-now', i === seat));
      road.show({ now: seat, ...(seat === null ? {} : { seat }) });
    },
    /** Round it goes, and stops on the number. */
    async spin(value: number, ms = PACE.wheel) {
      const from = angle;
      const to = from + 1440 + ((((wheelAngle(value) - from) % 360) + 360) % 360);
      if (calm.matches) turnWheel(to);
      else await clock.tween(ms, (u) => turnWheel(mix(from, to, 1 - (1 - u) ** 3)));
      turnWheel(((to % 360) + 360) % 360);
    },
    /** The wheel is away while there are cards or roads to read. */
    wheel(shown: boolean, ready = false) {
      dock.classList.toggle('oy-has-wheel', shown);
      wrap.classList.toggle('oy-has-wheel', shown);
      wheel.hidden = !shown;
      wheel.disabled = !ready;
    },
    /** The totals count to their new value while the sums rise off the wagons. */
    async money(events: readonly Event[], board: Shown, ms: number) {
      const change = new Map<Seat, number>();
      const add = (seat: Seat | null, sum: number) => { if (seat !== null) change.set(seat, (change.get(seat) ?? 0) + sum); };
      for (const e of events) {
        if (e.type === 'cash') {
          add(e.to, e.amount);
          add(e.from, -e.amount);
        }
      }
      for (const [seat, sum] of change) float(seat, (sum > 0 ? '+' : '') + usd(sum), sum > 0 ? 'oy-gain' : 'oy-loss', change.size > 1);
      const from = [...cash];
      const moved = seats.filter((seat) => from[seat] !== board.cash[seat]);
      await clock.tween(ms, (u) => {
        for (const seat of moved) print(seat, u < 1 ? Math.round(mix(from[seat], board.cash[seat], u) / 1000) * 1000 : board.cash[seat]);
      });
    },
    /** Cards to choose from. A rival's are only to read. */
    choices(list: readonly Choice[] | null) {
      over.replaceChildren(
        ...(list ?? []).map(({ art, name: text, sum, lines, tag, run }) => {
          const card = run ? press('oy-pick', '', run) : el('div', 'oy-pick');
          const body = el('span', 'oy-body');
          const head = el('strong', '', text);
          if (tag) head.append(' ', el('span', 'oy-tag', tag));
          body.append(head, el('b', '', sum), ...lines.map((x) => el('small', '', x)));
          card.append(art, body);
          return card;
        }),
      );
      cover();
    },
    /** The card that was taken stays; the others step back. */
    chosen(index: number) {
      over.classList.toggle('oy-picked', index >= 0);
      [...over.children].forEach((card, i) => {
        card.classList.toggle('oy-chosen', i === index);
        if (card instanceof HTMLButtonElement) card.disabled = index >= 0;
      });
    },
    paper(node: HTMLElement | null) {
      sheet.replaceChildren(...(node ? [node] : []));
      table.classList.toggle('oy-carded', !!node);
      cover();
    },
    /** A note beside a space or over a wagon. */
    peek(text: { name: string; does: string } | null, where?: { space: number } | { seat: Seat }) {
      if (!text || !where) {
        const inside = peek.contains(document.activeElement);
        peek.hidden = true;
        anchor = null;
        if (inside) origin?.focus({ preventScroll: true });
        origin = null;
        return;
      }
      if (peek.hidden) origin = 'seat' in where ? cards[where.seat].card : road.box;
      const close = press('oy-close', '', () => hands.leave());
      close.setAttribute('aria-label', 'Close');
      close.append(picture(14, 14, (c) => {
        c.strokeStyle = EDGE;
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(2, 2);
        c.lineTo(12, 12);
        c.moveTo(12, 2);
        c.lineTo(2, 12);
        c.stroke();
      }));
      peek.replaceChildren(el('b', '', text.name), el('span', '', text.does), close);
      peek.hidden = false;
      anchor = () => ('seat' in where ? road.above(where.seat) : road.on(where.space));
      follow();
      live.textContent = `${text.name}. ${text.does}`;
    },
    map,
    destroy() {
      relay.disconnect();
      road.destroy();
    },
  };
}

/** How far through the year each space is, 0 to 1. Both ways round a fork take the same share. */
function shares({ spaces }: Engine): number[] {
  const back = spaces.map(() => 0);
  const on = spaces.map(() => 0);
  spaces.forEach(({ next, season }, id) => {
    for (const n of next) if (spaces[n].season === season) back[n] = Math.max(back[n], back[id] + 1);
  });
  for (let id = spaces.length - 1; id >= 0; id--)
    for (const n of spaces[id].next) if (spaces[n].season === spaces[id].season) on[id] = Math.max(on[id], on[n] + 1);
  return spaces.map(({ season }, id) => (SEASON_IDS.indexOf(season) + back[id] / (back[id] + on[id] + 1)) / 4);
}

/** A wagon with everyone in it, on the road in its season. */
function ride(kind: keyof typeof DRIVERS, load: { spouse: boolean; kids: number }, season: number) {
  return picture(96, 58, (c, w, h) => {
    const L = lightAt(season);
    c.fillStyle = wash(c, 0, 40, L.sky[1], L.sky[2]);
    c.fillRect(0, 0, w, h);
    oval(c, L.pale, 30, 62, 80, 20);
    c.fillStyle = L.ground;
    c.fillRect(0, 47, w, 12);
    c.fillStyle = L.road;
    c.fillRect(0, 50, w, 4);
    const k = { frog: 0.38, badger: 0.47, rabbit: 0.49, owl: 0.5, fox: 0.54, hedgehog: 0.55 }[kind];
    c.translate(46, 53);
    c.scale(k, k);
    drawWagon(c, kind, { ...load, season, lamp: L.lamp });
  });
}
