// The table: the painted wood, the pieces on it, the deck and everything that moves. It shows
// whatever it is told; index.ts decides what happens next.
import { tableSound } from '../../sound';
import type { Clock } from '../../harbor/view/clock';
import type { Card, Engine, Seat, State } from '../types';
import { HAND, badge, cardBack, cardFace, cardWords, el, figure, svg } from './draw';
import type { Hour } from './ink';
import { enliven } from './life';
import { RIBBON_SET } from './marks';
import { COAT, type Mood } from './pieces';
import { SLANT, type Shape, lay } from './ways';
import { daylight, paint } from './world';

/** Side by side with the deck, the whole wood is in view. Stacked, the view climbs with the piece. */
const ROOMY = '(min-width: 1101px), (min-width: 860px) and (pointer: fine), (orientation: landscape) and (min-width: 620px)';
const HOP = 185;
const LIFT = 34;
interface Pose {
  x: number;
  y: number;
  size: number;
}
/** Where pieces stand when they share a space, back ones first. */
const HUDDLE: [number, number][][] = [
  [],
  [[0, 0]],
  [[-21, -9], [19, 7]],
  [[-32, -9], [32, -9], [0, 11]],
  [[-43, -7], [43, -7], [-16, 0], [15, 13]],
];

export function layTable(root: HTMLElement, engine: Engine, clock: Clock, start: State, on: { draw(): void }) {
  const { spaces } = engine;
  const last = spaces.length - 1;
  const roomy = window.matchMedia(ROOMY);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let state = start;
  let at: number[] = state.players.map((p) => p.at);
  let stuck: boolean[] = state.players.map((p) => p.stuck);
  let actor: Seat = state.seat;
  let party: Seat | null = null;
  let keyed = false;
  let gone = false;

  const table = el('div', 'rw rw-table');
  table.dataset.board = 'ribbon';
  const race = el('section', 'rw-race');
  race.setAttribute('aria-label', 'The race');
  const lane = el('div', 'rw-lane');
  race.append(lane);
  const stage = el('section', 'rw-stage');
  const view = el('div', 'rw-view');
  view.setAttribute('role', 'region');
  const world = el('div', 'rw-world');
  const show = el('div', 'rw-show');
  show.setAttribute('aria-hidden', 'true');
  view.append(world);
  stage.append(view, show);
  const dock = el('section', 'rw-dock');
  dock.setAttribute('aria-label', 'This turn');
  dock.tabIndex = -1;
  const who = el('div', 'rw-who');
  const words = el('div', 'rw-words');
  const line = el('h2');
  const note = el('p');
  words.append(line, note);
  const deck = el('button', 'rw-deck');
  deck.type = 'button';
  deck.append(cardBack(), cardBack(), cardBack());
  const hand = svg('0 0 48 54', HAND, 'rw-hand');
  deck.append(hand);
  const pile = el('div', 'rw-pile');
  const cards = el('div', 'rw-cards');
  cards.append(pile, deck);
  const skip = el('button', 'rw-btn rw-skip', 'Skip');
  skip.type = 'button';
  dock.append(who, words, cards, skip);
  const log = el('section', 'rw-log');
  const list = el('ul');
  log.append(el('h2', '', 'What happened'), list);
  const live = el('p', 'rw-live');
  live.setAttribute('aria-live', 'polite');
  table.append(race, stage, dock, log, live);
  root.replaceChildren(table);

  // ---------- the wood ----------
  let way = lay('wide', spaces.length);
  let scale = 1;
  let layers: HTMLCanvasElement[] = [];
  let life = el('div');
  const rings = [el('i', 'rw-ring rw-first'), el('i', 'rw-ring')];
  const pieces = el('div', 'rw-pieces');
  let painted = '';
  let hour = 0; // 0 day to 2 night, never turned back within a visit
  let queue = 0;

  function build(shape: Shape) {
    way = lay(shape, spaces.length);
    layers = [0, 1, 2].map((h) => el('canvas', `rw-hour rw-hour-${h}`));
    life = enliven(way, spaces);
    life.append(...rings, pieces);
    world.replaceChildren(...layers, life);
    table.dataset.shape = shape;
    painted = '';
  }
  /** The light now showing is painted at once, the others when there is time. */
  function brush() {
    const sharp = Math.min(window.devicePixelRatio || 1, 2.4, Math.sqrt(5_000_000 / (way.width * way.height)) / scale);
    const k = Math.max(0.5, scale * sharp);
    const key = `${way.shape} ${k.toFixed(2)}`;
    if (key === painted) return;
    painted = key;
    window.clearTimeout(queue);
    const now = Math.round(hour);
    const order = [now, now + 1, now - 1, now + 2, now - 2].filter((h) => h >= 0 && h <= 2);
    const next = () => {
      const h = order.shift();
      if (h === undefined || gone || key !== painted) return;
      const canvas = layers[h];
      canvas.width = Math.round(way.width * k);
      canvas.height = Math.round(way.height * k);
      const c = canvas.getContext('2d');
      if (c) {
        c.scale(k, k);
        paint(c, { way, spaces }, h as Hour);
      }
      queue = window.setTimeout(next, 120);
    };
    next();
  }
  function light() {
    if (party !== null) hour = 2;
    else hour = Math.max(hour, daylight(Math.max(0, ...at) / last));
    table.style.setProperty('--dusk', String(Math.min(1, hour)));
    table.style.setProperty('--night', String(Math.max(0, hour - 1)));
    table.classList.toggle('rw-late', hour > 0.6);
    table.classList.toggle('rw-dark', hour > 1.4);
  }
  function fit() {
    const shape: Shape = roomy.matches ? 'wide' : 'tall';
    if (shape !== way.shape || !layers.length) build(shape);
    table.style.setProperty('--top', `${Math.max(0, Math.round(table.getBoundingClientRect().top + window.scrollY))}px`);
    const w = view.clientWidth;
    const h = view.clientHeight;
    if (!w || !h) return;
    scale = shape === 'wide' ? Math.max(w / way.width, 0.5) : w / way.width;
    world.style.width = `${way.width * scale}px`;
    world.style.height = `${way.height * scale}px`;
    table.style.setProperty('--scale', String(scale));
    // Only a wood larger than its window needs scrolling, by touch or by arrow keys.
    if (way.height * scale > h + 4) view.tabIndex = 0;
    else view.removeAttribute('tabindex');
    brush();
    place();
    ride();
    look(poses[actor], true);
  }

  // ---------- pieces ----------
  let stands: { node: HTMLElement; art: HTMLElement; mood: Mood }[] = [];
  let poses: Pose[] = [];
  function seat() {
    stands = state.players.map((p) => {
      const node = el('div', 'rw-piece');
      node.style.setProperty('--coat', COAT[p.piece]);
      const art = el('div', 'rw-jump');
      art.append(figure(p.piece));
      node.append(el('i', 'rw-shadow'), el('i', 'rw-halo'), art, el('i', 'rw-mudded'), svg('0 0 30 26', '<path d="M4 4H26L15 22Z" fill="#ffd034" stroke="#43263a" stroke-width="3.4" stroke-linejoin="round"/>', 'rw-arrow'));
      return { node, art, mood: 'calm' };
    });
    pieces.replaceChildren(...stands.map((s) => s.node));
    poses = state.players.map((_, i) => pose(i as Seat));
  }
  function feel(i: Seat, mood: Mood) {
    const s = stands[i];
    if (s.mood === mood) return;
    s.mood = mood;
    s.art.replaceChildren(figure(state.players[i].piece, mood));
  }
  function pose(i: Seat, space = at[i], alone = false): Pose {
    const s = way.at(space);
    const mates = alone ? [i] : at.flatMap((q, k) => (q === space || k === i ? [k] : []));
    // Whoever is playing stands in front.
    mates.sort((a, b) => Number(a === actor) - Number(b === actor) || a - b);
    const wide = space === 0 || space === last ? 1.6 : 1;
    const [dx, dy] = HUDDLE[mates.length][mates.indexOf(i)] ?? [0, 0];
    return { x: s.x + dx * wide + (space ? 0 : 8), y: s.y + 6 + dy * wide * SLANT, size: mates.length > 2 && wide === 1 ? 0.84 : mates.length > 1 ? 0.92 : 1 };
  }
  function put(i: Seat, p: Pose, lift = 0, squash = 0) {
    poses[i] = p;
    const { node, art } = stands[i];
    node.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.size})`;
    node.style.zIndex = String(Math.round(p.y) + (i === actor ? 3 : 0));
    node.style.setProperty('--up', String(Math.min(1, lift / 60)));
    art.style.transform = lift || squash ? `translateY(${-lift}px) scale(${1 + squash * 0.5},${1 - squash})` : '';
  }
  function place() {
    state.players.forEach((_, i) => {
      const s = i as Seat;
      const { node } = stands[i];
      put(s, pose(s));
      node.classList.toggle('rw-active', i === actor && party === null);
      node.classList.toggle('rw-stuck', !!stuck[i]);
      node.classList.toggle('rw-won', i === party);
      feel(s, i === party ? 'glad' : stuck[i] ? 'glum' : 'calm');
    });
  }

  // ---------- the camera ----------
  const middle = (p: Pose) => ({ left: p.x * scale - view.clientWidth / 2, top: p.y * scale - view.clientHeight * (party === null ? 0.58 : 0.8) });
  let drift = 0;
  /** Follow a piece smoothly, or go straight to it. */
  function look(p: Pose | undefined, now = false) {
    if (!p) return;
    const want = middle(p);
    const t = performance.now();
    const k = now ? 1 : 1 - Math.exp(-Math.min(60, t - drift) / 190);
    drift = t;
    view.scrollLeft += (want.left - view.scrollLeft) * k;
    view.scrollTop += (want.top - view.scrollTop) * k;
  }
  async function glide(p: Pose) {
    const want = middle(p);
    const from = { left: view.scrollLeft, top: view.scrollTop };
    const reach = (v: number, max: number) => Math.max(0, Math.min(max, v));
    const to = { left: reach(want.left, view.scrollWidth - view.clientWidth), top: reach(want.top, view.scrollHeight - view.clientHeight) };
    const far = Math.hypot(to.left - from.left, to.top - from.top);
    if (far < 24) return;
    if (calm.matches) return look(p, true);
    await clock.tween(Math.min(620, 220 + far * 0.5), (part) => {
      const e = part < 0.5 ? 2 * part * part : 1 - (2 - 2 * part) ** 2 / 2;
      view.scrollLeft = from.left + (to.left - from.left) * e;
      view.scrollTop = from.top + (to.top - from.top) * e;
    });
  }

  // ---------- the race at a glance ----------
  let heads: HTMLButtonElement[] = [];
  function line_up() {
    heads = state.players.map((p, i) => {
      const b = el('button', 'rw-head');
      b.type = 'button';
      b.append(badge(p.piece));
      if (state.mode === 'solo' && i === 0) b.append(el('b', '', 'You'));
      b.onclick = () => void glide(poses[i]);
      return b;
    });
    lane.replaceChildren(el('i', 'rw-road'), svg('-24 -24 48 48', START, 'rw-from'), svg('-24 -26 48 50', TREE, 'rw-to'), ...heads);
  }
  /** Heads keep their true order and never cover each other. */
  function ride() {
    const gap = 41 / Math.max(120, lane.clientWidth - 40);
    const order = at.map((space, i) => ({ i, x: space / last })).sort((a, b) => a.x - b.x || a.i - b.i);
    const x = order.map((o) => o.x);
    for (let k = 1; k < x.length; k++) x[k] = Math.max(x[k], x[k - 1] + gap);
    let roof = 1;
    for (let k = x.length - 1; k >= 0; k--) {
      x[k] = Math.min(x[k], roof);
      roof = x[k] - gap;
    }
    order.forEach((o, k) => {
      const b = heads[o.i];
      b.style.setProperty('--x', String(Math.max(0, x[k])));
      const on = o.i === actor && party === null;
      b.classList.toggle('rw-active', on);
      b.classList.toggle('rw-won', o.i === party);
      b.classList.toggle('rw-stuck', !!stuck[o.i]);
      b.setAttribute('aria-label', `${engine.name(state, o.i as Seat)}: ${at[o.i] === last ? 'at the Lantern Tree' : at[o.i] ? `space ${at[o.i]} of ${last}` : 'at the start'}${stuck[o.i] ? ', stuck in the mud' : ''}${on ? ', playing now' : ''}. Find on the board`);
    });
    view.setAttribute('aria-label', `Board. ${state.players.map((_, i) => `${engine.name(state, i as Seat)} on ${at[i] ? `space ${at[i]}` : 'the start'}`).join(', ')}.`);
  }

  // ---------- cards ----------
  const front = (card: Card) => {
    const node = el('div', 'rw-card');
    const turn = el('div', 'rw-turn');
    turn.append(cardBack(), cardFace(card));
    node.append(turn);
    return node;
  };
  function lay_down(card: Card | null) {
    pile.replaceChildren(...(card ? [cardFace(card)] : []));
    if (card) {
      pile.setAttribute('role', 'img');
      pile.setAttribute('aria-label', cardWords(card) || 'Picture card');
    } else {
      pile.removeAttribute('role');
      pile.removeAttribute('aria-label');
    }
  }
  function count(left: number) {
    deck.style.setProperty('--left', String(Math.min(3, Math.ceil(left / 6))));
    deck.classList.toggle('rw-out', left === 0);
  }

  function refocus(target: HTMLElement) {
    const now = document.activeElement;
    if (keyed && (!now || now === document.body || dock.contains(now))) target.focus({ preventScroll: true });
  }
  const keys = () => (keyed = true);
  const pointed = () => (keyed = false);
  table.addEventListener('keydown', keys);
  table.addEventListener('pointerdown', pointed);
  let ready = false;
  let shown = 0; // when this turn began: a double tap must not skip it too
  deck.onclick = () => ready && on.draw();
  skip.onclick = () => performance.now() - shown > 350 && clock.skip();

  const watcher = new ResizeObserver(() => fit());
  seat();
  line_up();
  light();
  fit();
  watcher.observe(stage);
  roomy.addEventListener('change', fit);
  lay_down(state.used.length ? engine.cards[state.used[0]] : null);
  count(state.deck.length);

  function speak(text: string, more = '', aloud = '') {
    line.textContent = text;
    note.textContent = more;
    live.textContent = [text, aloud || more].filter(Boolean).join(' ');
  }
  function face(i: Seat, mood: Mood = 'calm') {
    who.replaceChildren(badge(state.players[i].piece, mood));
  }
  function burst(i: Seat, ink: string, mark: string) {
    if (calm.matches || clock.fast) return;
    const p = poses[i];
    for (let k = 0; k < 9; k++) {
      const bit = el('i', 'rw-bit');
      bit.append(svg('-14 -15 28 30', `<path d="${mark}" fill="${ink}" stroke="#43263a" stroke-width="2.4" stroke-linejoin="round"/>`));
      life.append(bit);
      const a = (k / 9) * Math.PI * 2;
      const far = 44 + (k % 3) * 16;
      void clock
        .animate(
          bit,
          [
            { transform: `translate(${p.x}px,${p.y - 40}px) scale(.3)`, opacity: 1 },
            { transform: `translate(${p.x + Math.cos(a) * far}px,${p.y - 50 + Math.sin(a) * far * 0.8 - 14}px) scale(1.1) rotate(${k * 30}deg)`, opacity: 1, offset: 0.6 },
            { transform: `translate(${p.x + Math.cos(a) * far * 1.15}px,${p.y - 26 + Math.sin(a) * far * 0.8}px) scale(.7) rotate(${k * 40}deg)`, opacity: 0 },
          ],
          620,
          'ease-out',
        )
        .then(() => bit.remove());
    }
  }

  const api = {
    /** Draw the board as it stands. */
    sync(next: State, places: readonly number[], mired: readonly boolean[]) {
      state = next;
      at = [...places];
      stuck = [...mired];
      place();
      ride();
      light();
    },
    turn(i: Seat) {
      actor = i;
      face(i, stuck[i] ? 'glum' : 'calm');
      place();
      ride();
    },
    find: (i: Seat) => glide(poses[i]),
    say: speak,
    log(lines: readonly string[]) {
      log.classList.toggle('rw-quiet', !lines.length);
      list.replaceChildren(...lines.slice(0, 12).map((text) => el('li', '', text)));
    },
    left: count,
    pile: lay_down,
    /** The deck waits for a tap. */
    ask() {
      ready = true;
      deck.classList.add('rw-ready');
      deck.removeAttribute('aria-disabled');
      deck.setAttribute('aria-label', 'Draw a card');
      skip.hidden = true;
      refocus(deck);
    },
    playing(more: boolean) {
      ready = false;
      deck.classList.remove('rw-ready');
      deck.setAttribute('aria-disabled', 'true');
      deck.setAttribute('aria-label', 'Deck');
      if (more) shown = performance.now();
      skip.hidden = !more;
      if (more) refocus(skip);
    },
    /** Off the deck, turned over in the middle of the board, then down beside the deck. */
    async draw(card: Card, left: number) {
      const node = front(card);
      show.replaceChildren(node);
      show.classList.add('rw-on');
      const rect = (e: Element) => e.getBoundingClientRect();
      const big = rect(node);
      const from = (e: Element) => {
        const r = rect(e);
        return `translate(${r.left + r.width / 2 - big.left - big.width / 2}px,${r.top + r.height / 2 - big.top - big.height / 2}px) scale(${r.width / big.width})`;
      };
      count(left);
      tableSound('klondike', 'draw');
      const turn = node.firstElementChild!;
      const sit = from(deck);
      await Promise.all([
        clock.animate(node, [{ transform: sit }, { transform: 'translateY(-14px) scale(1.04)', offset: 0.8 }, { transform: 'none' }], 460, 'cubic-bezier(.3,.7,.3,1)'),
        clock.animate(turn, [{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(-180deg)', offset: 0.24 }, { transform: 'rotateY(0deg)' }], 460, 'ease-in-out'),
      ]);
      if (card.kind === 'place' && !clock.fast) tableSound('lights', 'draw');
      await clock.sleep(card.kind === 'place' ? 760 : 620);
      show.classList.remove('rw-on');
      // The piece may set off while the card is on its way down.
      void clock.animate(node, [{ transform: 'none' }, { transform: from(pile) }], 260, 'ease-in').then(() => {
        node.remove();
        lay_down(card);
      });
    },
    /** Rings on the spaces a card points at: a small one for the first of two. */
    aim(targets: readonly number[]) {
      rings.forEach((ring, k) => {
        const i = targets[targets.length - 2 + k];
        ring.classList.toggle('rw-on', i !== undefined);
        if (i === undefined) return;
        const s = way.at(i);
        const { colour, kind } = spaces[i];
        ring.style.transform = `translate(${s.x}px,${s.y}px)`;
        ring.style.setProperty('--size', kind === 'finish' ? '150px' : kind === 'place' ? '100px' : '84px');
        ring.style.setProperty('--ink', colour === undefined ? '#ffcf5c' : RIBBON_SET[colour].ink);
      });
    },
    /** One hop per space, with the view following. */
    async hop(i: Seat, path: readonly number[]) {
      const stops = [poses[i], ...path.map((space) => pose(i, space, true))];
      const pace = path.length > 9 ? Math.max(105, (9 * HOP) / path.length) : HOP;
      let done = 0;
      stands[i].node.classList.add('rw-moving');
      const step = (part: number) => {
        const f = Math.min(path.length - 1e-6, part * path.length);
        const k = Math.floor(f);
        const t = f - k;
        const a = stops[k];
        const b = stops[k + 1];
        if (part === 1) put(i, b);
        else if (calm.matches) put(i, b);
        else {
          const e = Math.min(1, t / 0.86);
          const up = Math.sin(e * Math.PI) * LIFT;
          put(i, { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, size: 1 }, up, t > 0.86 ? Math.sin(((t - 0.86) / 0.14) * Math.PI) * 0.14 : 0);
        }
        look({ ...poses[i] }, calm.matches);
        if (k > done && !clock.fast) {
          done = k;
          tableSound('kalah', 'hop');
        }
      };
      await clock.tween(pace * path.length, step);
      stands[i].node.classList.remove('rw-moving');
      if (!clock.fast) tableSound('harbor', 'land');
      at[i] = path[path.length - 1];
      place();
      ride();
      light();
      const { colour } = spaces[at[i]];
      if (colour !== undefined) burst(i, RIBBON_SET[colour].ink, RIBBON_SET[colour].mark);
    },
    /** Carried by a dandelion clock to a picture place, near or far. */
    async fly(i: Seat, to: number) {
      const a = poses[i];
      const b = pose(i, to, true);
      const { node, art } = stands[i];
      const puff = svg('-60 -112 120 136', PUFF, 'rw-puff');
      art.append(puff);
      node.classList.add('rw-moving', 'rw-flying');
      const far = Math.hypot(b.x - a.x, b.y - a.y);
      await clock.tween(Math.min(2000, 900 + far * 1.1), (part) => {
        const e = part < 0.5 ? 2 * part * part : 1 - (2 - 2 * part) ** 2 / 2;
        if (part === 1 || calm.matches) put(i, b);
        else {
          const sway = Math.sin(part * Math.PI * 5) * 12 * Math.sin(part * Math.PI);
          put(i, { x: a.x + (b.x - a.x) * e + sway, y: a.y + (b.y - a.y) * e, size: 1 }, Math.sin(part * Math.PI) * 74);
          node.style.zIndex = '4000';
        }
        look({ ...poses[i], y: poses[i].y - 40 * Math.sin(part * Math.PI) }, calm.matches);
      });
      puff.remove();
      node.classList.remove('rw-moving', 'rw-flying');
      if (!clock.fast) tableSound('harbor', 'land');
      at[i] = to;
      place();
      ride();
      light();
      burst(i, '#ffd034', RIBBON_SET[2].mark);
    },
    /** Across the planks. */
    async cross(i: Seat, to: number) {
      const a = poses[i];
      const b = pose(i, to, true);
      if (!clock.fast) tableSound('lights', 'shortcut');
      stands[i].node.classList.add('rw-moving');
      await clock.tween(1000, (part) => {
        if (part === 1 || calm.matches) put(i, b);
        else put(i, { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part - Math.sin(part * Math.PI) * 13, size: 1 }, Math.abs(Math.sin(part * Math.PI * 5)) * 13);
        look({ ...poses[i] }, calm.matches);
      });
      stands[i].node.classList.remove('rw-moving');
      if (!clock.fast) tableSound('harbor', 'land');
      at[i] = to;
      place();
      ride();
      light();
    },
    async mire(i: Seat, on: boolean) {
      stuck[i] = on;
      face(i, on ? 'glum' : 'glad');
      const { node, art } = stands[i];
      if (!on) feel(i, 'glad');
      if (!clock.fast) tableSound('harbor', 'mud');
      // Down into the mud, or a wriggle and a jump out of it.
      await clock.animate(
        art,
        on
          ? [{ transform: 'none' }, { transform: 'translateY(-16px)', offset: 0.3 }, { transform: 'translateY(9px) scale(1.1,.86)', offset: 0.6 }, { transform: 'translateY(6px)' }]
          : [{ transform: 'translateY(6px)' }, { transform: 'translateY(6px) rotate(-7deg)', offset: 0.2 }, { transform: 'translateY(6px) rotate(7deg)', offset: 0.4 }, { transform: 'translateY(-26px)', offset: 0.72 }, { transform: 'none' }],
        560,
        'ease-in-out',
      );
      node.classList.toggle('rw-stuck', on);
      place();
      ride();
    },
    celebrate(i: Seat, now = false) {
      party = actor = i;
      light();
      place();
      ride();
      face(i, 'glad');
      table.classList.add('rw-party');
      table.classList.toggle('rw-done', now);
      if (!stage.querySelector('.rw-confetti')) {
        const rain = el('div', 'rw-confetti');
        rain.setAttribute('aria-hidden', 'true');
        for (let k = 0; k < 42; k++) {
          const { ink, mark } = RIBBON_SET[(k % 6) as 0];
          const bit = el('i');
          bit.style.cssText = `left:${(k * 37) % 100}%;--lag:${-((k * 1.37) % 6)}s;--size:${12 + (k % 4) * 4}px;--sway:${((k % 5) - 2) * 16}px`;
          bit.append(svg('-14 -15 28 30', `<path d="${mark}" fill="${ink}"/>`));
          rain.append(bit);
        }
        stage.append(rain);
      }
      if (now) look(poses[i], true);
      else if (!clock.fast) {
        tableSound('lights', 'win');
        burst(i, '#ffd034', RIBBON_SET[2].mark);
      }
    },
    destroy() {
      gone = true;
      window.clearTimeout(queue);
      watcher.disconnect();
      roomy.removeEventListener('change', fit);
      table.removeEventListener('keydown', keys);
      table.removeEventListener('pointerdown', pointed);
      root.replaceChildren();
    },
  };
  api.turn(actor);
  return api;
}
export type Table = ReturnType<typeof layTable>;

const START = '<g stroke="#43263a" stroke-width="2.6" stroke-linejoin="round"><path fill="#e5473c" d="M-11-10H11V12H-11Z"/><path fill="none" stroke="#ff8a72" stroke-width="2" d="M-9-3H9M-9 4H9"/><path fill="#d9955a" d="M-16-18H16V-9H-16ZM-16 11H16V20H-16Z"/></g>';
const TREE = `<g stroke="#43263a" stroke-width="2.6" stroke-linejoin="round"><path fill="#8a5436" d="M-6 21L-4 4H4L6 21Z"/><path fill="#3f9a70" d="M-14 8C-24 4-22-8-14-9-14-20 12-22 14-9 23-8 23 5 14 8Z"/></g><g fill="#ffd034"><circle cx="-10" cy="1" r="2.8"/><circle cx="0" cy="-5" r="2.8" fill="#ff8a72"/><circle cx="10" cy="1" r="2.8" fill="#83cdf6"/></g><path fill="#ffd034" stroke="#43263a" stroke-width="2" stroke-linejoin="round" d="M0-25L2.4-20.5 7-20 3.6-16.6 4.5-12 0-14.2-4.5-12-3.6-16.6-7-20-2.4-20.5Z"/>`;
/** A dandelion clock, big enough to carry a piece: two rounds of seeds on a stalk. */
const PUFF = `<path d="M0 22Q5-14 0-56" fill="none" stroke="#43263a" stroke-width="7.5" stroke-linecap="round"/><path d="M0 22Q5-14 0-56" fill="none" stroke="#7fb84e" stroke-width="3.6" stroke-linecap="round"/><circle cy="-60" r="43" fill="#ffffff" opacity=".45"/>${[
  [16, 42, 6.2],
  [11, 25, 5],
]
  .flatMap(([n, far, r]) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i + (n === 11 ? 0.5 : 0)) / n) * Math.PI * 2;
      const x = (Math.cos(a) * far).toFixed(1);
      const y = (-60 + Math.sin(a) * far).toFixed(1);
      return `<path d="M0-60L${x} ${y}" stroke="#8a7a5c" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" stroke="#6f7fa0" stroke-width="1.6"/>`;
    }),
  )
  .join('')}<circle cy="-60" r="7" fill="#c99a4c" stroke="#43263a" stroke-width="2.4"/>`;
