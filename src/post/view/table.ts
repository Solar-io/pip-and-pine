// The table: the mountain, the couriers, the depot, the panel and the log. It draws whatever board
// it is given and moves what it is told to; index.ts decides what happens next.
import { el } from '../../journeys/table';
import { portrait } from '../../journeys/captains';
import { tableSound } from '../../sound';
import type { CardKind, Engine, Seat, Shown, Spot, State, Step } from '../types';
import type { Clock } from '../../harbor/view/clock';
import { arrowBack, cardBack, cardFace, letter } from './cards';
import { head, pawn as pawnArt } from './couriers';
import { along, anchor, curve, foot, type Point, SUMMIT } from './ground';
import { hourFor, SUNRISE } from './light';
import { paintScene } from './scene';
import { capital, keep, plural, standing, whose } from './words';

export interface Line {
  who: Seat;
  say: string;
  note?: string;
}
/** One legal thing to do: a button in the panel, and squares on the board. */
export interface Pick {
  label: string;
  small?: string;
  aloud?: string;
  seat?: Seat; // whose head to show
  steps?: Step[]; // drawn on the board while this is considered
  hits?: { seat: Seat; pawn: number }[]; // rivals it touches
  pawn?: { seat: Seat; pawn: number }; // the courier that stands for it on the board
  run(): void;
}

const HOP = 190;
const PAWN = 0.94; // of a square, with the shadow
const FOOT = 0.915; // how far down the picture the feet are
const TIGHT = 215; // a bay this narrow has the name above and the couriers below

/** How long a lone choice stays up, at Normal speed. */
const LONE = 1000;

export function layTable(root: HTMLElement, engine: Engine, clock: Clock, start: State, onDraw: () => void, keyed = false) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let state = start;
  let board: Shown = { pawns: start.players.map(() => [0, 0, 0]) };
  let actor: Seat = start.seat;
  let climb = 0;
  let size = 0; // one square, in pixels

  const table = el('div', 'sp sp-table');
  table.dataset.board = 'post';
  const view = el('section', 'sp-scene');
  view.setAttribute('aria-label', 'Board');
  const scene = paintScene(view, engine, start.stage === 'done' ? SUNRISE : hourFor(leading(engine.shown(start))));
  const rings = el('div', 'sp-rings');
  const bays = el('div', 'sp-bays');
  const field = el('div', 'sp-pawns');
  const tags = el('div', 'sp-tags'); // the number of every square that has somebody on it
  tags.setAttribute('aria-hidden', 'true');
  view.append(bays, rings, field, tags);

  const side = el('div', 'sp-side');
  const dock = el('section', 'sp-dock');
  dock.setAttribute('aria-label', 'This turn');
  dock.tabIndex = -1;
  const top = el('div', 'sp-top');
  const deck = el('button', 'sp-deck');
  deck.type = 'button';
  deck.onclick = () => onDraw();
  const slot = el('span', 'sp-slot');
  deck.append(slot);
  const words = el('div', 'sp-words');
  const line = el('div', 'sp-say');
  const inline = el('div', 'sp-inline');
  words.append(line, inline);
  top.append(deck, words);
  const acts = el('div', 'sp-acts');
  dock.append(top, acts);
  const log = el('section', 'sp-log');
  const list = el('ul');
  list.tabIndex = 0;
  list.setAttribute('aria-label', 'What happened, newest first');
  log.append(el('h2', '', 'What happened'), list);
  side.append(dock, log);
  const live = el('p', 'sp-live');
  live.setAttribute('aria-live', 'polite');
  table.append(view, side, live);
  root.replaceChildren(table);

  function leading(b: Shown) {
    return Math.max(0, ...b.pawns.map((own) => own.reduce((sum, at) => sum + at, 0))) / (3 * SUMMIT);
  }
  const own = (seat: Seat) => `sp-own-${seat}`;
  const art = (seat: Seat) => state.players[seat].piece;

  // ---------- the depot: one bay for each player ----------
  interface Bay { node: HTMLElement; tag: HTMLElement; mail: HTMLElement[]; count: HTMLElement }
  let bay: Bay[] = [];
  let pawns: HTMLButtonElement[][] = [];
  function sitDown() {
    bay = state.players.map((p, i) => {
      const seat = i as Seat;
      const node = el('div', `sp-bay ${own(seat)}`);
      node.setAttribute('role', 'group');
      const plate = el('div', 'sp-plate');
      const name = el('span', 'sp-name', engine.name(state, seat));
      const face = el('span', 'sp-face');
      face.append(head(p.piece));
      const tag = el('span', 'sp-tag', 'Playing');
      const post = el('span', 'sp-mail');
      const mail = [0, 1, 2].map(() => {
        const slot = el('i');
        slot.append(letter());
        post.append(slot);
        return slot;
      });
      const count = el('small');
      post.append(count);
      plate.append(face, name, tag, post);
      node.append(plate);
      return { node, tag, mail, count };
    });
    bays.replaceChildren(...bay.map((b) => b.node));
    bays.dataset.count = String(bay.length);
    pawns = state.players.map((p, i) =>
      [0, 1, 2].map(() => {
        const b = el('button', `sp-pawn ${own(i as Seat)}`);
        b.type = 'button';
        b.disabled = true;
        const jump = el('span');
        jump.append(pawnArt(p.piece));
        b.append(jump);
        return b;
      }),
    );
    field.replaceChildren(...pawns.flat());
  }
  function dress() {
    bay.forEach((b, i) => {
      const seat = i as Seat;
      const mine = board.pawns[seat] ?? [];
      const home = mine.filter((at) => at === SUMMIT).length;
      const active = seat === actor && state.stage !== 'done';
      b.node.classList.toggle('sp-now', active);
      b.tag.hidden = !active;
      b.mail.forEach((m, k) => m.classList.toggle('sp-in', k < home));
      b.count.textContent = `${home} of 3`;
      b.node.setAttribute('aria-label', standing(engine, state, mine, seat));
      pawns[seat].forEach((p, k) => {
        const at = mine[k];
        const spot = at === 0 ? 'in the depot' : at === SUMMIT ? 'delivered' : `on square ${at}`;
        p.setAttribute('aria-label', `${capital(whose(engine, state, seat))} ${spot}`);
      });
    });
  }

  // ---------- where a courier stands ----------
  interface Stand extends Point { scale: number }
  function stand(seat: number, k: number, at = board.pawns[seat][k], alone = false): Stand {
    if (at === 0) {
      // Waiting on the deck, inside the player's own bay.
      const wide = view.clientWidth / board.pawns.length;
      const room = scene.deck;
      const waiting = (from: number, to?: number) => board.pawns[seat].slice(from, to).filter((p) => p === 0).length;
      const y = view.clientHeight - (wide > TIGHT ? 9 : 7);
      if (wide <= TIGHT) {
        // Under the name, with the mail to their right.
        const scale = (room - 28) / (size * PAWN * 1.19);
        const body = size * PAWN * scale;
        const step = Math.min(body * 0.8, (wide - 24 - body * 0.95) / Math.max(1, waiting(0) - 1));
        return { x: seat * wide + 6 + body * 0.46 + waiting(0, k) * step, y, scale };
      }
      const scale = Math.min(0.92, (room - 8) / (size * PAWN * 1.2));
      const body = size * PAWN * scale;
      // Closer together when all three are home, so they never stand in front of the name.
      const free = wide - (wide > 300 ? 200 : 146) - body * 0.84;
      const step = Math.min(body * (wide > 300 ? 0.62 : 0.5), free / Math.max(1, waiting(0) - 1));
      return { x: seat * wide + wide - 10 - body * 0.42 - waiting(k + 1) * step, y, scale };
    }
    if (at === SUMMIT) {
      // Delivered couriers line the ridge beside the post office and watch.
      const order = board.pawns.flatMap((own, s) => own.flatMap((p, i) => (p === SUMMIT ? [s * 3 + i] : [])));
      const turn = Math.max(0, order.indexOf(seat * 3 + k));
      return { ...scene.at({ x: 134 + turn * 47, y: 7 }), scale: 0.62 };
    }
    const here = scene.at(foot(at));
    const mates = alone ? [] : board.pawns.flatMap((own, s) => own.flatMap((p, i) => (p === at ? [s * 3 + i] : [])));
    if (mates.length < 2) return { ...here, scale: 1 };
    const turn = mates.indexOf(seat * 3 + k);
    const across = Math.ceil(Math.sqrt(mates.length));
    const rows = Math.ceil(mates.length / across);
    const row = Math.floor(turn / across);
    const inRow = row === rows - 1 ? mates.length - row * across : across;
    return {
      x: here.x + ((turn % across) - (inRow - 1) / 2) * size * (across > 2 ? 0.3 : 0.42),
      y: here.y + (row - (rows - 1)) * size * 0.3 + size * 0.07,
      scale: across > 2 ? 0.5 : mates.length === 2 ? 0.74 : 0.64,
    };
  }
  const pose = (p: Stand, turn = 0) => {
    const w = size * PAWN;
    return `translate(${(p.x - w / 2).toFixed(1)}px,${(p.y - w * 1.3 * FOOT).toFixed(1)}px) rotate(${turn}deg) scale(${p.scale.toFixed(3)})`;
  };
  function place() {
    if (!size) return;
    pawns.forEach((mine, seat) =>
      mine.forEach((p, k) => {
        const at = stand(seat, k);
        p.style.transform = pose(at);
        p.style.zIndex = String(10 + Math.round(at.y));
      }),
    );
    number();
  }
  function number(besides?: Spot) {
    const taken = [...new Set(board.pawns.flat())].filter((at) => at > 0 && at < SUMMIT && at !== besides);
    tags.replaceChildren(
      ...taken.map((at) => {
        const tag = el('b', '', String(at));
        const p = scene.at(foot(at));
        tag.style.left = `${p.x - size * 0.53}px`;
        tag.style.top = `${p.y + size * 0.085}px`;
        return tag;
      }),
    );
  }
  const watcher = new ResizeObserver(() => {
    size = scene.fit();
    view.style.setProperty('--s', `${size}px`);
    view.style.setProperty('--deck', `${scene.deck}px`);
    bays.classList.toggle('sp-tight', view.clientWidth / board.pawns.length <= TIGHT);
    place();
    for (const ring of rings.children) seatRing(ring as HTMLElement);
  });

  // ---------- squares being considered ----------
  function seatRing(ring: HTMLElement) {
    const spot = Number(ring.dataset.spot);
    const p = scene.at(foot(spot));
    ring.style.left = `${p.x - size * 0.57}px`;
    ring.style.top = `${p.y - size * 0.73}px`;
  }
  function ring(spot: Spot, kind: string, run?: () => void, name = '') {
    const node = el(run ? 'button' : 'span', `sp-ring ${kind}`);
    if (node instanceof HTMLButtonElement) {
      node.type = 'button';
      node.tabIndex = -1; // the same choice is a labelled button in the panel
      node.setAttribute('aria-label', name);
      node.onclick = run!;
    }
    node.dataset.spot = String(spot);
    if (kind === 'sp-goal' && spot < SUMMIT) node.append(el('b', '', String(spot)));
    seatRing(node);
    rings.append(node);
    return node;
  }
  function clear() {
    rings.replaceChildren();
    for (const p of pawns.flat()) p.classList.remove('sp-hit', 'sp-picked');
    scene.marks([], '');
  }
  const ink = (seat: Seat) => getComputedStyle(table).getPropertyValue(`--sp-${seat}`).trim();
  const between = (step: Step) =>
    step.how === 'walk' || step.how === 'back'
      ? Array.from({ length: Math.max(0, Math.abs(step.via - step.from) - 1) }, (_, i) => step.from + Math.sign(step.via - step.from) * (i + 1))
      : [];
  /** Shows where these choices lead. Only squares belonging to `live` picks can be tapped. */
  function consider(picks: Pick[], tappable: boolean) {
    clear();
    const dots: Spot[] = [];
    for (const pick of picks) {
      pick.steps?.forEach((step) => {
        pawns[step.seat][step.pawn].classList.add('sp-picked');
        dots.push(...between(step));
        const run = tappable ? pick.run : undefined;
        const name = pick.aloud ?? pick.label;
        if (step.via !== step.to) ring(step.via, 'sp-via', run, name);
        const goal = ring(step.to, 'sp-goal', run, name);
        if (step.to === SUMMIT || step.how === 'swap' || step.how === 'return') return;
        const ghost = el('span', `sp-ghost ${own(step.seat)}`);
        ghost.append(pawnArt(art(step.seat)));
        goal.prepend(ghost);
      });
      for (const hit of pick.hits ?? []) pawns[hit.seat][hit.pawn].classList.add('sp-hit');
    }
    if (picks[0]?.steps) scene.marks(dots, ink(picks[0].steps[0].seat));
  }

  // ---------- the panel ----------
  // A lone choice is shown for a moment and then taken. Any change to the panel calls it off.
  let asked = 0;
  function alone(run: () => void, wait = LONE) {
    const mine = asked;
    void clock.sleep(wait).then(() => {
      if (mine === asked) run();
    });
  }
  function button(label: string, run: () => void, cls = '', small?: string) {
    const b = el('button', `sp-btn ${cls}`);
    b.type = 'button';
    const text = el('span', '', keep(label));
    if (small) text.append(el('small', '', small));
    b.append(text);
    b.onclick = run;
    return b;
  }
  // Someone playing by keyboard keeps their place when the buttons change under them.
  function refocus(target: HTMLElement | null | undefined) {
    const at = document.activeElement;
    if (keyed && target && (!at || at === document.body || !at.isConnected || dock.contains(at) || field.contains(at) || at instanceof HTMLButtonElement && at.disabled))
      target.focus({ preventScroll: true });
  }
  const scroll = (top: number) => window.scrollBy({ top, behavior: calm.matches ? 'auto' : 'smooth' });
  /** On a short screen the buttons, or the foot of the mountain, can start below its edge. */
  function reveal() {
    const { top, bottom } = dock.getBoundingClientRect();
    const over = Math.min(Math.max(bottom, view.getBoundingClientRect().bottom) + 7 - window.innerHeight, top - 7);
    if (over > 0) scroll(over);
  }
  function free() {
    asked++;
    for (const p of pawns.flat()) {
      p.disabled = true;
      p.tabIndex = -1;
      p.classList.remove('sp-can', 'sp-picked');
      p.onclick = null;
    }
    deck.disabled = true;
    deck.classList.remove('sp-ready');
    clear();
  }
  let showing: CardKind | null | undefined;
  function card(kind: CardKind | null) {
    if (showing === kind) return;
    showing = kind;
    slot.replaceChildren(kind ? cardFace(kind) : cardBack());
    deck.setAttribute('aria-label', kind ? engine.cards[kind].title : 'Draw a card');
  }

  const keys = (e: KeyboardEvent) => {
    keyed = true;
    if (e.key === 'Escape') dock.querySelector<HTMLElement>('.sp-back')?.click();
  };
  const pointed = () => (keyed = false);
  table.addEventListener('keydown', keys);
  table.addEventListener('pointerdown', pointed);

  // ---------- motion ----------
  const sound = (id: 'post' | 'harbor' | 'jewels') => {
    if (!clock.fast) tableSound(id, 'move');
  };
  /** Along any path. With reduced motion the courier simply arrives. */
  async function glide(node: HTMLElement, ms: number, at: (part: number) => string) {
    if (calm.matches) node.style.transform = at(1);
    else await clock.tween(ms, (part) => (node.style.transform = at(part)));
  }
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  function lift(seat: number, k: number) {
    const p = pawns[seat][k];
    number(board.pawns[seat][k]);
    p.style.zIndex = '5000';
    return p;
  }
  /** A tall arc from one place to another. */
  function fly(node: HTMLElement, a: Stand, b: Stand, ms: number, spins: number, high = 1.5) {
    return glide(node, ms, (part) => {
      const t = ease(part);
      const y = a.y + (b.y - a.y) * t - Math.sin(Math.PI * part) * size * high;
      return pose({ x: a.x + (b.x - a.x) * t, y, scale: a.scale + (b.scale - a.scale) * t }, spins * 360 * part);
    });
  }

  const api = {
    /** The board as it stands. */
    sync(next: Shown, now: State) {
      const seated = pawns.length === now.players.length;
      state = now;
      board = { pawns: next.pawns.map((mine) => [...mine]) };
      if (!seated) sitDown();
      if (now.stage !== 'done') {
        climb = Math.max(climb, leading(board)); // a courier sent home does not turn back the clock
        scene.hour(hourFor(climb));
      }
      dress();
      place();
    },
    turn(seat: Seat) {
      actor = seat;
      clear();
      dress();
      place();
    },
    say(next: Line) {
      const face = el('span', `sp-who ${own(next.who)}`);
      if (state.mode === 'solo' && next.who) {
        portrait(face, next.who);
        const badge = el('span', 'sp-badge');
        badge.append(head(art(next.who)));
        face.append(badge);
      } else face.append(head(art(next.who)));
      const text = el('div');
      text.append(el('h2', '', next.say));
      if (next.note) text.append(el('p', '', keep(next.note)));
      line.replaceChildren(face, text);
      live.textContent = [next.say, next.note].filter(Boolean).join('. ').replace(/\.\./g, '.');
    },
    card,
    log(lines: readonly string[]) {
      const names = state.players.map((_, i) => engine.name(state, i as Seat));
      const solo = state.mode === 'solo';
      const teller = (text: string) => {
        const first = names.findIndex((n, i) => text.startsWith(n) || (solo && !i && text.startsWith('Your')));
        if (first >= 0) return first;
        return names.findIndex((n, i) => text.includes(solo && !i ? ' you' : n));
      };
      // One entry for each turn, told in order, with the latest turn first.
      const turns: { who: number; said: string[] }[] = [];
      for (const text of lines) {
        const who = teller(text);
        const now = turns[turns.length - 1];
        if (now && (who < 0 || who === now.who)) now.said.unshift(text);
        else turns.push({ who, said: [text] });
      }
      list.replaceChildren(
        ...turns.map(({ who, said }) => {
          const item = el('li');
          const chip = el('span', who < 0 ? 'sp-chip' : `sp-chip ${own(who as Seat)}`);
          if (who >= 0) chip.append(head(art(who as Seat)));
          item.append(chip, el('span', '', keep(said.join(' '))));
          return item;
        }),
      );
    },
    /** A turn that starts with the deck. */
    askDraw(label: string, wait?: number) {
      free();
      card(null);
      deck.disabled = false;
      deck.classList.add('sp-ready');
      const go = button(label, onDraw, 'sp-go');
      inline.replaceChildren(go);
      acts.replaceChildren();
      refocus(go);
      reveal();
      alone(onDraw, wait);
    },
    /** Every legal move as a button, and the couriers that make them lit up on the board. */
    ask(picks: Pick[], back?: () => void) {
      free();
      inline.replaceChildren();
      let held: Pick[] = []; // tapped on the board, waiting for the second tap
      const lone = picks.length === 1;
      const buttons = picks.map((pick) => {
        const b = button(pick.label, pick.run, lone ? 'sp-go' : '', pick.small);
        if (pick.seat !== undefined) {
          const face = el('span', `sp-pick ${own(pick.seat)}`);
          face.append(head(art(pick.seat)));
          b.prepend(face);
        }
        if (pick.aloud) b.setAttribute('aria-label', pick.aloud);
        const show = () => pick.steps && consider([pick], false);
        const rest = () => consider(held, true);
        b.onpointerenter = (e) => {
          if (e.pointerType === 'mouse') show();
        };
        b.onpointerleave = (e) => {
          if (e.pointerType === 'mouse') rest();
        };
        b.onfocus = () => {
          if (b.matches(':focus-visible')) show();
        };
        b.onblur = rest;
        return b;
      });
      const hold = (chosen: Pick[]) => {
        held = chosen;
        consider(held, true);
        buttons.forEach((b, i) => b.classList.toggle('sp-lit', chosen.includes(picks[i])));
      };
      const groups = new Map<HTMLButtonElement, Pick[]>();
      for (const pick of picks) {
        if (!pick.pawn) continue;
        const { seat, pawn } = pick.pawn;
        // Couriers in the depot are all alike: any of them stands for the one that goes.
        const alike = board.pawns[seat][pawn] === 0 ? board.pawns[seat].flatMap((at, k) => (at === 0 ? [k] : [])) : [pawn];
        for (const k of alike) {
          const p = pawns[seat][k];
          groups.set(p, [...(groups.get(p) ?? []), pick]);
        }
      }
      for (const [p, chosen] of groups) {
        p.disabled = false;
        p.classList.add('sp-can');
        p.onclick = () => {
          // Choices without squares of their own only name the courier, so one tap settles it.
          if (chosen.length === 1 && (!chosen[0].steps || held === chosen)) chosen[0].run();
          else hold(chosen);
        };
      }
      // A single choice sits beside the card, where Draw was, unless Back is there.
      const grid = el('div', 'sp-grid');
      const beside = lone && !back;
      (beside ? inline : grid).append(...buttons);
      acts.replaceChildren(...(beside ? [] : [grid]));
      if (back) {
        const b = button('Back', back, 'sp-back');
        b.prepend(arrowBack());
        inline.append(b);
      }
      if (lone && picks[0].steps) hold(picks);
      refocus(buttons[0]);
      reveal();
      if (beside) alone(picks[0].run);
    },
    /** While something plays out, skipping is the only choice. */
    playing(skip: string) {
      free();
      acts.replaceChildren();
      const now = inline.firstElementChild as HTMLElement | null;
      if (now?.classList.contains('sp-skip')) return;
      const b = button(skip, () => clock.skip(), 'sp-skip');
      inline.replaceChildren(b);
      refocus(dock);
      const top = view.getBoundingClientRect().top - 4;
      if (top < 0) scroll(top); // back up to watch
    },
    quiet() {
      free();
      inline.replaceChildren();
      acts.replaceChildren();
    },

    // ---------- motion, each before the board changes ----------
    async flip(kind: CardKind) {
      card(null);
      sound('post');
      const turn = (from: number, to: number): Keyframe[] => [
        { transform: `perspective(700px) rotateY(${from}deg) translateY(${from ? -6 : 0}px)` },
        { transform: `perspective(700px) rotateY(${to}deg) translateY(${to ? -6 : 0}px)` },
      ];
      await clock.animate(slot, turn(0, 90), 170, 'ease-in');
      card(kind);
      await clock.animate(slot, turn(-90, 0), 230, 'ease-out');
    },
    async walk(seat: Seat, k: number, path: readonly Spot[]) {
      clear();
      const p = lift(seat, k);
      const jump = p.firstElementChild!;
      ring(path[path.length - 1], 'sp-goal');
      const pace = Math.min(HOP, 1500 / path.length);
      const crossed: Spot[] = [];
      let from = stand(seat, k, board.pawns[seat][k]);
      for (const at of path) {
        board.pawns[seat][k] = at;
        const to = stand(seat, k, at, true);
        p.style.transform = pose(to);
        const [a, b] = [pose(from), pose(to)];
        await Promise.all([
          clock.animate(p, [{ transform: a }, { transform: b }], pace),
          clock.animate(
            jump,
            [
              { transform: 'scale(1.06,.92)', easing: 'ease-out' },
              { transform: `translateY(${-size * 0.36}px) scale(.96,1.05)`, easing: 'ease-in' },
              { transform: 'scale(1.06,.93)' },
            ],
            pace,
          ),
        ]);
        if (at !== path[path.length - 1]) crossed.push(at);
        scene.marks(crossed, ink(seat));
        from = to;
      }
      sound('harbor');
    },
    async out(seat: Seat, k: number) {
      clear();
      ring(1, 'sp-goal');
      const from = stand(seat, k);
      board.pawns[seat][k] = 1;
      await fly(lift(seat, k), from, stand(seat, k, 1), 620, 0, 0.8);
      sound('harbor');
    },
    async ride(seat: Seat, k: number, from: Spot, to: Spot) {
      const p = lift(seat, k);
      rings.replaceChildren();
      ring(to, 'sp-goal');
      const long = Math.hypot(anchor(to).x - anchor(from).x, anchor(to).y - anchor(from).y) / 100;
      const feet = (q: Point): Stand => ({ ...scene.at({ x: q.x, y: q.y + 20 }), scale: 1 });
      if (to > from) {
        // Rung by rung.
        const [a, b] = [anchor(from), anchor(to)];
        const rungs = Math.max(4, Math.round(long * 3));
        await glide(p, 420 + long * 260, (part) => {
          const n = part * rungs;
          const t = Math.min(1, (Math.floor(n) + ease(n % 1)) / rungs);
          const lean = part < 1 ? 7 * Math.sin(n * Math.PI) * (Math.floor(n) % 2 ? 1 : -1) : 0;
          return pose(feet({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }), lean);
        });
      } else {
        const run = curve(from, to);
        await glide(p, 480 + long * 190, (part) => {
          const q = along(run, part * part * (3 - 2 * part));
          return pose(feet(q), part < 1 ? -q.lean * 34 * Math.sin(Math.PI * Math.min(1, part * 1.15)) : 0);
        });
        if (!clock.fast) scene.dust(to);
      }
      board.pawns[seat][k] = to;
      sound(to > from ? 'jewels' : 'harbor');
    },
    /** One courier, or two trading places at the same moment. */
    async jump(moves: { seat: Seat; pawn: number; from: Spot; to: Spot }[]) {
      clear();
      const from = moves.map((m) => stand(m.seat, m.pawn));
      for (const m of moves) {
        board.pawns[m.seat][m.pawn] = m.to;
        ring(m.to, 'sp-goal');
      }
      sound('post');
      await Promise.all(moves.map((m, i) => fly(lift(m.seat, m.pawn), from[i], stand(m.seat, m.pawn, m.to, true), 950, 0, i ? 0.7 : 1.9)));
      sound('harbor');
    },
    async bump(seat: Seat, k: number) {
      const at = board.pawns[seat][k];
      const from = stand(seat, k, at, true);
      if (!clock.fast) scene.dust(at);
      sound('harbor');
      board.pawns[seat][k] = 0;
      place(); // whoever landed here takes the square
      const p = lift(seat, k);
      p.style.transform = pose(from);
      p.classList.add('sp-hit');
      await fly(p, from, stand(seat, k), 900, seat % 2 ? 2 : -2, 1.4);
      p.classList.remove('sp-hit');
      sound('harbor');
    },
    async arrive(seat: Seat, k: number) {
      const from: Stand = { ...scene.at(foot(SUMMIT)), scale: 1 };
      board.pawns[seat][k] = SUMMIT;
      if (!clock.fast) scene.letters(SUMMIT);
      sound('jewels');
      await clock.sleep(500);
      await fly(lift(seat, k), from, stand(seat, k), 620, 0, 0.9);
    },
    /** A new morning for the winner. */
    async sunrise() {
      free();
      scene.hour(SUNRISE);
      scene.letters(SUMMIT, 34);
      sound('jewels');
      await clock.sleep(1900);
    },
    rest: scene.rest,
    plural: (seat: Seat) => plural(art(seat)),
    destroy() {
      watcher.disconnect();
      scene.destroy();
      table.removeEventListener('keydown', keys);
      table.removeEventListener('pointerdown', pointed);
      table.remove();
    },
  };
  card(null);
  api.sync({ pawns: board.pawns }, start);
  watcher.observe(view);
  return api;
}
export type Table = ReturnType<typeof layTable>;
