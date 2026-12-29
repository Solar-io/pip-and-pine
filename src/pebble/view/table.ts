// The table: the pond, the pieces, the dome, the panel and everything that moves between them.
// It draws whatever board it is given; index.ts decides what happens next.
import type { Clock } from '../../harbor/view/clock';
import { el } from '../../journeys/table';
import { tableSound } from '../../sound';
import type { Progress, Seat, Shown, State } from '../types';
import { critter, draw } from './critters';
import { dieFace, popper } from './dome';
import { lightAt } from './hours';
import { CAMPS, HEIGHT, HUB, NEST, nested, PIECES, type Spot, spot, WIDTH } from './map';
import { pond } from './pond';
import { many, type Option, where } from './words';

export interface Line {
  who: Seat;
  say: string;
  note?: string;
  die?: number | null;
}
const HOP = 250; // one stone, at normal speed
const SPLASH =
  '<ellipse cx="60" cy="74" rx="50" ry="15" fill="none" stroke="var(--glint)" stroke-width="6"/><ellipse cx="60" cy="74" rx="30" ry="9" fill="var(--glint)" opacity=".8"/>' +
  '<path d="M32 72Q20 44 6 38Q28 36 42 60Q38 26 28 8Q52 24 56 56Q60 20 72 2Q80 28 68 58Q82 34 104 26Q92 46 88 72Z" fill="var(--glint)" stroke="var(--deep)" stroke-width="3" stroke-linejoin="round"/>';
const CROWN = '<path d="M6 40L2 10L18 24L30 3L42 24L58 10L54 40Z" fill="#ffd257" stroke="#33212b" stroke-width="4.500" stroke-linejoin="round"/><circle cx="30" cy="30" r="4.500" fill="#ee5232"/><circle cx="15" cy="32" r="3" fill="#fff8e6"/><circle cx="45" cy="32" r="3" fill="#fff8e6"/>';
const put = (p: Spot) => `translate(${(p.x / 10).toFixed(2)}cqw,${(p.y / 10).toFixed(2)}cqw)`;

export function layTable(
  root: HTMLElement,
  clock: Clock,
  start: State,
  name: (seat: Seat) => string,
  on: { pop(): void; choose(piece: number): void },
  keyed = false, // someone is playing by keyboard
) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const { players } = start;
  const kin = (seat: Seat) => `pb-${players[seat].critter}`;
  let state = start;
  let board: Shown = { pieces: start.pieces.map((p) => [...p]) };
  let actor: Seat = start.seat;
  let offers: Option[] = [];

  const table = el('div', 'pb pb-table');
  table.dataset.board = 'pebble';
  const stage = el('section', 'pb-stage');
  stage.setAttribute('aria-label', 'Board');
  const field = el('div', 'pb-board');
  const scene = pond(players);
  const trails = el('div', 'pb-trails');
  trails.setAttribute('aria-hidden', 'true');
  const dome = popper(clock, on.pop);
  dome.ready(false);
  const extras = el('div', 'pb-extras');
  extras.setAttribute('aria-hidden', 'true');
  field.append(scene.node, trails, dome.node);
  stage.append(field);

  const side = el('div', 'pb-side');
  const dock = el('section', 'pb-dock');
  dock.setAttribute('aria-label', 'This turn');
  dock.tabIndex = -1;
  const line = el('div', 'pb-say');
  const acts = el('div', 'pb-acts');
  dock.append(line, acts);
  const race = el('section', 'pb-race');
  race.setAttribute('aria-label', 'Players');
  const log = el('section', 'pb-log');
  const logList = el('ul');
  logList.tabIndex = 0;
  logList.className = 'pb-moves';
  logList.setAttribute('aria-label', 'What happened, newest first');
  log.append(el('h2', '', 'What happened'), logList);
  side.append(dock, race, log);
  const live = el('p', 'pb-live');
  live.setAttribute('aria-live', 'polite');

  // ---------- pieces ----------
  interface Pawn {
    node: HTMLButtonElement;
    jump: HTMLElement;
    body: HTMLElement;
  }
  const pawns: Pawn[][] = players.map((p, s) =>
    Array.from({ length: PIECES }, (_, i) => {
      const node = el('button', `pb-piece pb-${p.critter}`);
      node.type = 'button';
      node.disabled = true;
      const jump = el('span', 'pb-jump');
      const body = el('span', 'pb-body');
      body.append(critter(p.critter));
      jump.append(body);
      node.append(el('span', 'pb-foot'), jump);
      node.onclick = () => take(s, i);
      node.addEventListener('focus', () => point(i));
      node.addEventListener('pointerenter', () => point(i));
      node.addEventListener('pointerleave', () => point());
      field.append(node);
      return { node, jump, body };
    }),
  );
  const at = (seat: number, i: number, progress = board.pieces[seat][i]) => spot(players[seat].corner, i, progress);
  function place(seat: number, i: number) {
    const { node } = pawns[seat][i];
    const p = at(seat, i);
    node.style.transform = put(p);
    node.style.zIndex = String(Math.round(p.y) + (seat === actor ? 1 : 0)); // whoever just landed is in front
    node.classList.toggle('pb-incamp', board.pieces[seat][i] < 0);
  }
  function describe(seat: number, i: number) {
    const own = state.mode === 'solo' && !seat ? `Your ${players[seat].critter}` : state.mode === 'solo' ? `${name(seat as Seat)}’s ${players[seat].critter}` : name(seat as Seat);
    pawns[seat][i].node.setAttribute('aria-label', `${own}, ${where(board.pieces[seat][i])}`);
  }

  // ---------- whose is whose ----------
  const signs = players.map((p, i) => {
    const sign = el('div', `pb-sign pb-at${p.corner} ${kin(i as Seat)}`, name(i as Seat));
    field.append(sign);
    return sign;
  });
  const rows = players.map((p, i) => {
    const row = el('div', `pb-row ${kin(i as Seat)}`);
    const face = el('span', 'pb-tile');
    face.append(critter(p.critter));
    const home = el('span', 'pb-home');
    const road = el('span', 'pb-road');
    const beads = Array.from({ length: PIECES }, () => el('i'));
    road.append(...beads);
    row.append(face, el('b', '', name(i as Seat)), home, road);
    race.append(row);
    return { row, home, beads };
  });
  function standings() {
    rows.forEach(({ row, home, beads }, i) => {
      const count = nested(board, i as Seat);
      home.textContent = count ? `${count} of ${PIECES} home` : 'None home yet';
      row.classList.toggle('pb-active', i === actor && state.stage !== 'done');
      board.pieces[i].forEach((p, k) => (beads[k].style.left = `${((p + 1) / (NEST + PIECES)) * 100}%`));
    });
    signs.forEach((sign, i) => sign.classList.toggle('pb-active', i === actor && state.stage !== 'done'));
  }

  // ---------- choosing ----------
  const marks: { option: Option; node: HTMLElement }[] = [];
  /** A bead on every stone it would touch, and a ring where it would land. */
  function trail(seat: Seat, o: Option, press?: () => void) {
    const node = el('div', `pb-trail ${kin(seat)}`);
    const steps = o.path.map((step) => at(seat, o.piece, step));
    node.append(
      ...steps.slice(0, -1).map((p, i) => {
        const bead = el('i');
        bead.style.left = `${p.x / 10}cqw`;
        bead.style.top = `${p.y / 10}cqw`;
        bead.style.animationDelay = `${i * 0.13}s`;
        return bead;
      }),
    );
    trails.append(node);
    const goal = el('button', `pb-goal ${kin(seat)}${o.bumps ? ' pb-hit' : ''}`);
    goal.type = 'button';
    goal.tabIndex = -1; // the piece is the same choice, with a name
    goal.disabled = !press;
    goal.setAttribute('aria-hidden', 'true');
    goal.style.transform = put(steps[steps.length - 1]);
    goal.append(el('i'));
    goal.onclick = press ?? null;
    goal.addEventListener('pointerenter', () => point(o.piece));
    goal.addEventListener('pointerleave', () => point());
    field.append(goal);
    const mark = { option: o, node };
    marks.push(mark, { option: o, node: goal });
    return mark;
  }
  function point(which?: number) {
    for (const { option, node } of marks) {
      node.classList.toggle('pb-lit', option.piece === which && offers.length > 0);
      node.classList.toggle('pb-dim', which !== undefined && offers.length > 1 && option.piece !== which);
    }
  }
  function take(seat: number, i: number) {
    if (seat === actor && offers.some((o) => o.piece === i)) on.choose(i);
  }
  // Small stones and small fingers: a tap close to a choice counts as that choice.
  field.onclick = (e) => {
    if (!offers.length || (e.target as Element).closest('button')) return;
    const r = field.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * WIDTH;
    const y = ((e.clientY - r.top) / r.height) * HEIGHT;
    let best: Option | undefined;
    let reach = 82;
    for (const o of offers) {
      const spots = [at(actor, o.piece, o.to), at(actor, o.piece, o.from)];
      if (o.from < 0) board.pieces[actor].forEach((p, i) => p < 0 && spots.push(CAMPS[players[actor].corner][i]));
      for (const [i, p] of spots.entries()) {
        const away = Math.hypot(x - p.x, y - (p.y - (i ? 36 : 6)));
        if (away < reach) [best, reach] = [o, away];
      }
    }
    if (best) on.choose(best.piece);
  };

  // ---------- the panel ----------
  function button(label: string, run: () => void, cls = '') {
    const b = el('button', `pb-btn ${cls}`, label);
    b.type = 'button';
    b.onclick = run;
    return b;
  }
  // Someone playing by keyboard is taken to each choice as it opens.
  function refocus(target: HTMLElement | null | undefined) {
    const active = document.activeElement;
    if (keyed && target && (!active || active === document.body || table.contains(active))) target.focus({ preventScroll: true });
  }
  function keys(e: KeyboardEvent) {
    keyed = true;
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!step || offers.length < 2) return;
    const now = offers.findIndex((o) => pawns[actor][o.piece].node === document.activeElement);
    if (now < 0) return;
    e.preventDefault();
    pawns[actor][offers[(now + step + offers.length) % offers.length].piece].node.focus();
  }
  const pointed = () => (keyed = false);
  // Space pops the die even before anything on the table has the focus.
  function bar(e: KeyboardEvent) {
    if (e.key !== ' ' || dome.node.disabled || (document.activeElement && document.activeElement !== document.body)) return;
    e.preventDefault();
    keyed = true;
    on.pop();
  }
  let skipping = '';

  field.append(extras, scene.front);
  table.append(stage, side, live);
  root.replaceChildren(table);
  table.addEventListener('keydown', keys);
  table.addEventListener('pointerdown', pointed);
  document.addEventListener('keydown', bar);

  // ---------- small effects ----------
  function burst(cls: string, p: Spot, z: number, art?: Element) {
    const node = el('span', cls);
    node.style.left = `${p.x / 10}cqw`;
    node.style.top = `${p.y / 10}cqw`;
    node.style.zIndex = String(Math.round(z));
    if (art) node.append(art);
    field.append(node);
    return node;
  }
  async function ripple(p: Spot) {
    if (calm.matches || clock.fast) return;
    const node = burst('pb-ripple', p, p.y - 60);
    await clock.animate(node, [{ transform: 'scale(0.5)', opacity: 0.9 }, { transform: 'scale(1.35)', opacity: 0 }], 520, 'ease-out');
    node.remove();
  }
  async function splash(p: Spot, size: number) {
    const node = burst('pb-splash', p, p.y + 30, draw('0 0 120 92', SPLASH));
    await Promise.all([
      clock.animate(
        node,
        [
          { transform: `scale(${size * 0.4},${size * 0.2})`, opacity: 1 },
          { transform: `scale(${size},${size * 1.1})`, opacity: 1, offset: 0.4 },
          { transform: `scale(${size * 1.25},${size * 0.5})`, opacity: 0 },
        ],
        620,
        'ease-out',
      ),
      calm.matches ? clock.sleep(400) : null,
    ]);
    node.remove();
  }
  /** One arc through the air, landing with a squash. */
  function leap(seat: Seat, i: number, from: Spot, to: Spot, ms: number, high: number, spin = 0) {
    const { node, jump, body } = pawns[seat][i];
    node.style.transform = put(to);
    node.style.zIndex = '1400';
    if (Math.abs(to.x - from.x) > 12) node.classList.toggle('pb-left', to.x < from.x);
    const steps = spin ? 9 : 2;
    const frames = Array.from({ length: steps + 1 }, (_, k) => {
      const t = k / steps;
      const up = 4 * t * (1 - t);
      return { transform: `translateY(${(-high * up) / 10}cqw) rotate(${spin * t}deg) scale(${1 + (spin ? 0.3 * up : 0)})`, easing: spin ? 'linear' : t < 0.5 ? 'ease-out' : 'ease-in' };
    });
    return Promise.all([
      clock.animate(node, [{ transform: put(from) }, { transform: put(to) }], ms, spin ? 'linear' : 'ease-in-out'),
      clock.animate(jump, frames, ms),
      spin ? null : clock.animate(body, [{ scale: '1.12 0.84' }, { scale: '0.94 1.08', offset: 0.25 }, { scale: '1 1', offset: 0.8 }, { scale: '1.1 0.88', offset: 0.93 }, { scale: '1 1' }], ms),
      // With reduced motion the piece still goes one stone at a time, without the arc.
      calm.matches ? clock.sleep(ms) : null,
    ]);
  }

  const view = {
    /** Draw this board as it stands. */
    sync(next: Shown, now: State) {
      state = now;
      board = { pieces: next.pieces.map((p) => [...p]) };
      pawns.forEach((group, s) =>
        group.forEach((_, i) => {
          place(s, i);
          describe(s, i);
        }),
      );
      standings();
    },
    turn(seat: Seat) {
      actor = seat;
      for (const p of players) dome.node.classList.toggle(`pb-${p.critter}`, p === players[seat]);
      standings();
    },
    light(turns: number) {
      scene.light(lightAt(turns, players.length));
    },
    say(next: Line) {
      const text = el('div', 'pb-words');
      text.append(el('h2', '', next.say));
      if (next.note) text.append(el('p', '', next.note));
      const face = el('span', `pb-tile ${kin(next.who)}`);
      face.append(critter(players[next.who].critter));
      line.replaceChildren(face, text);
      if (next.die) line.append(dieFace(next.die, 'pb-face pb-mini'));
      live.textContent = [next.say, next.note].filter(Boolean).join('. ').replace(/([.!?])\. /g, '$1 ');
    },
    /** While something plays out, skipping is the only choice. */
    playing(skip = '') {
      view.clear();
      if (skip && skipping === skip) return;
      skipping = skip;
      acts.replaceChildren(...(skip ? [button(skip, () => clock.skip())] : []));
      refocus(dock);
    },
    /** Take the choices away. */
    clear() {
      offers = [];
      dome.ready(false);
      dome.label('The die');
      for (const { node } of marks.splice(0)) node.remove();
      for (const { node } of pawns.flat()) {
        node.disabled = true;
        node.classList.remove('pb-can');
      }
    },
    askRoll() {
      skipping = '';
      acts.replaceChildren();
      dome.ready(true);
      dome.label('Pop the die');
      refocus(dome.node);
    },
    askMove(list: Option[], label: (o: Option) => string) {
      skipping = '';
      acts.replaceChildren();
      offers = list;
      for (const o of list) {
        const { node } = pawns[actor][o.piece];
        node.disabled = false;
        node.classList.add('pb-can');
        node.setAttribute('aria-label', label(o));
        trail(actor, o, () => on.choose(o.piece));
      }
      if (list.length === 1) point(list[0].piece);
      refocus(pawns[actor][list[0].piece].node);
    },
    face(value: number) {
      dome.show(value);
    },
    log(lines: readonly string[]) {
      const names = players.map((_, i) => name(i as Seat));
      logList.replaceChildren(
        ...lines.map((text) => {
          const item = el('li');
          let seat = names.findIndex((n) => text.startsWith(`${n} `) || text.startsWith(`${n}’s `) || text.startsWith(`${n}'s `));
          if (seat < 0 && state.mode === 'solo' && text.startsWith('Your ')) seat = 0;
          const chip = el('span', `pb-chip${seat < 0 ? '' : ` ${kin(seat as Seat)}`}`);
          if (seat >= 0) chip.append(critter(players[seat].critter));
          item.append(chip, el('span', '', text));
          return item;
        }),
      );
    },

    // ---------- motion ----------
    pop: (value: number) => dome.pop(value),
    /** Show a rival's choice before it moves, so nobody misses it. */
    async aim(seat: Seat, o: Option) {
      trail(seat, o).node.classList.add('pb-lit');
      const { node, jump } = pawns[seat][o.piece];
      node.classList.add('pb-can');
      await Promise.all([
        clock.animate(jump, [{ transform: 'none' }, { transform: 'translateY(-1.6cqw)' }, { transform: 'none' }, { transform: 'translateY(-1cqw)' }, { transform: 'none' }], 620, 'ease-in-out'),
        clock.sleep(620),
      ]);
      node.classList.remove('pb-can');
    },
    async walk(seat: Seat, i: number, path: readonly Progress[]) {
      for (const to of path) {
        const from = at(seat, i);
        const out = board.pieces[seat][i] < 0;
        board.pieces[seat][i] = to;
        const land = at(seat, i);
        await leap(seat, i, from, land, out ? 560 : HOP, out ? 150 : 62);
        pawns[seat][i].node.classList.remove('pb-incamp');
        if (!clock.fast) tableSound('pebble', 'land');
        void ripple(land);
      }
      for (const { node } of marks.splice(0)) node.remove();
      place(seat, i);
    },
    /** Knocked off its stone, over the pond and back to its own blanket. */
    async bump(seat: Seat, i: number) {
      const from = at(seat, i);
      board.pieces[seat][i] = -1;
      const to = at(seat, i);
      if (!clock.fast) tableSound('jewels', 'splash');
      const far = Math.hypot(to.x - from.x, to.y - from.y);
      await Promise.all([splash({ x: from.x, y: from.y + 14 }, 1.15), leap(seat, i, from, to, 760 + far * 0.35, 260 + far * 0.14, to.x < from.x ? -720 : 720)]);
      if (!clock.fast) tableSound('pebble', 'land');
      place(seat, i);
      await splash(to, 0.7);
    },
    async nest(seat: Seat, i: number) {
      if (!clock.fast) tableSound('jewels', 'home');
      const p = at(seat, i);
      const node = burst(`pb-glow ${kin(seat)}`, p, p.y - 1);
      await Promise.all([
        clock.animate(node, [{ transform: 'scale(0.3)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0.9, offset: 0.5 }, { transform: 'scale(2.1)', opacity: 0 }], 800, 'ease-out'),
        clock.animate(pawns[seat][i].jump, [{ transform: 'none' }, { transform: 'translateY(-5cqw) rotate(-10deg)' }, { transform: 'none' }, { transform: 'translateY(-3cqw) rotate(8deg)' }, { transform: 'none' }], 800, 'ease-in-out'),
        calm.matches ? clock.sleep(600) : null,
      ]);
      node.remove();
    },
    /** The winner on top of the dome, with everyone's colors coming down. */
    party(winner: Seat, arriving = false) {
      view.clear();
      table.classList.add('pb-over');
      const box = el('div', `pb-party ${kin(winner)}${arriving ? ' pb-arrive' : ''}`);
      const rays = el('span', 'pb-rays');
      const star = el('span', 'pb-star');
      const crown = el('span', 'pb-crown');
      crown.append(draw('0 0 60 44', CROWN));
      star.append(critter(players[winner].critter), crown);
      const ribbon = el('span', 'pb-ribbon', state.mode === 'solo' && !winner ? 'You win!' : `${name(winner)} wins!`);
      box.append(rays, star, ribbon);
      box.style.left = `${HUB.x / 10}cqw`;
      box.style.top = `${HUB.y / 10}cqw`;
      const bits = Array.from({ length: 36 }, (_, i) => {
        const bit = el('i', `pb-bit ${kin((i % players.length) as Seat)} pb-b${i % 3}`);
        bit.style.left = `${(i * 37) % 100}%`;
        bit.style.animationDelay = `${-((i * 53) % 47) / 10}s`;
        return bit;
      });
      extras.replaceChildren(box, ...bits);
    },
    destroy() {
      table.removeEventListener('keydown', keys);
      table.removeEventListener('pointerdown', pointed);
      document.removeEventListener('keydown', bar);
      root.replaceChildren();
    },
  };
  for (const [i, { row }] of rows.entries()) row.setAttribute('aria-label', `${name(i as Seat)}, ${many(PIECES, players[i].critter)}`);
  dome.show(start.die ?? 6);
  return view;
}
export type Table = ReturnType<typeof layTable>;
