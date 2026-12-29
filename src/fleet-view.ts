import type { Context, Seat } from './contract';
import { afloatArt, chartArt, fireArt, hoist, plan, ships, sightArt, splashArt, wreckArt, type Side } from './fleet-art';
import {
  afloat, berth, cells, clear, isDown, isSunk, label, nudgeShip, sendShip, turnShip,
  type Berth, type Fleet, type FleetAction,
} from './fleet-chart';

type Ctx = Context<FleetAction>;
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name = '', text = '') => {
  const node = document.createElement(tag);
  node.className = name;
  if (text) node.textContent = text;
  return node;
};
/** Static artwork only. Nothing from a save is ever turned into markup. */
const drawn = (name: string, art: string) => {
  const node = make('span', name);
  node.innerHTML = art;
  node.setAttribute('aria-hidden', 'true');
  return node;
};
/** Lay something over the squares it covers. */
function cover(node: HTMLElement, squares: number[]) {
  const down = squares.length > 1 && isDown(squares);
  node.style.left = `${(squares[0] % 8) * 12.5}%`;
  node.style.top = `${(squares[0] >> 3) * 12.5}%`;
  node.style.width = `${down ? 12.5 : squares.length * 12.5}%`;
  node.style.height = `${down ? squares.length * 12.5 : 12.5}%`;
  return node;
}
const span = (squares: number[]) => `${label(squares[0])} to ${label(squares.at(-1)!)}`;

/** A sheet of chart paper: letters and numbers in the margin, a scale bar, and water inside. */
function paper(water: HTMLElement) {
  const sheet = make('div', 'pf-sheet'), across = make('div', 'pf-letters'), down = make('div', 'pf-numbers'), frame = make('div', 'pf-frame');
  for (const edge of [across, down]) edge.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 8; i++) {
    across.append(make('span', '', 'ABCDEFGH'[i]));
    down.append(make('span', '', String(i + 1)));
  }
  frame.append(water);
  sheet.append(across, down, frame);
  return sheet;
}
function side(name: string, title: string, left: number, water: HTMLElement) {
  const box = make('div', name), heading = make('h2', 'pf-title', title);
  heading.append(make('span', 'pf-count', `${left} afloat`));
  box.append(heading, paper(water));
  return box;
}

/** The home sea: every ship drawn, with damage on top of the hull. Only its owner may see this. */
function homeSea(s: Fleet, seat: number, fresh: boolean) {
  const sea = make('div', 'pf-sea pf-water'), fired = s.shots[1 - seat], last = fired.at(-1);
  sea.setAttribute('role', 'group');
  sea.setAttribute('aria-label', 'Home fleet');
  s.fleets[seat].forEach((squares, n) => {
    const hits = squares.filter((v) => fired.includes(v)), sunk = isSunk(squares, fired);
    const ship = cover(make('div', sunk ? 'pf-hull pf-wreck' : 'pf-hull'), squares);
    ship.innerHTML = sunk ? wreckArt(n, isDown(squares), 'ours', `pf-home-${n}`) : afloatArt(n, isDown(squares), 'ours');
    if (fresh && sunk && squares.includes(last!)) ship.classList.add('pf-new');
    ship.setAttribute('role', 'img');
    ship.setAttribute('aria-label', `${ships[n].name}, ${span(squares)}${sunk ? ', sunk' : hits.length ? `, hit at ${hits.map(label).join(' and ')}` : ''}`);
    sea.append(ship);
  });
  for (const v of fired) {
    const ship = s.fleets[seat].find((squares) => squares.includes(v));
    if (ship && isSunk(ship, fired)) continue;
    const mark = cover(drawn(ship ? 'pf-mark pf-fire' : 'pf-mark pf-splash', ship ? fireArt() : splashArt()), [v]);
    if (fresh && v === last) mark.classList.add('pf-new');
    sea.append(mark);
  }
  if (last !== undefined) sea.append(cover(drawn('pf-mark pf-sight', sightArt()), [last]));
  return sea;
}

/**
 * The chart of a rival bay. It is drawn from the shots and what they revealed: a miss, a fire, or the
 * whole wreck once a ship is sunk. A ship still afloat must leave no trace here, in the picture or the page.
 */
export function rivalSea(
  s: Fleet, seat: number,
  { title = 'Enemy waters', colors = 'theirs', busy = false, fresh = false, fire }: {
    title?: string; colors?: Side; busy?: boolean; fresh?: boolean; fire?: (at: number, byKey: boolean) => void;
  } = {},
) {
  const sea = make('div', 'pf-sea pf-chartwater'), fired = s.shots[1 - seat], last = fired.at(-1);
  const wrecks = s.fleets[seat].map((squares, n) => ({ squares, n })).filter(({ squares }) => isSunk(squares, fired));
  const buttons: HTMLButtonElement[] = [];
  sea.append(drawn('pf-plate', chartArt()));
  const grid = make('div', 'pf-grid');
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', fire ? `${title}. Arrow keys move the aim.` : title);
  for (const v of cells) {
    const b = make('button'), marked = fired.includes(v);
    const sunk = wrecks.find(({ squares }) => squares.includes(v));
    const hit = marked && s.fleets[seat].some((squares) => squares.includes(v));
    b.type = 'button';
    b.className = sunk ? 'sunk' : hit ? 'hit' : marked ? 'miss' : 'open';
    b.dataset.square = String(v);
    b.disabled = busy || marked || !fire;
    b.tabIndex = -1;
    b.setAttribute('aria-label', `${label(v)} ${sunk ? `sunk ${ships[sunk.n].name.toLowerCase()}` : hit ? 'hit' : marked ? 'miss' : 'fire'}`);
    if (marked && !sunk) b.append(drawn(hit ? 'pf-fire' : 'pf-splash', hit ? fireArt() : splashArt()));
    if (!marked) b.append(make('span', 'pf-spot', label(v)));
    if (fresh && v === last) b.classList.add('pf-new');
    if (fire) b.onclick = (e) => fire(v, e.detail === 0);
    buttons.push(b);
    grid.append(b);
  }
  const first = buttons.find((b) => !b.disabled);
  if (first) first.tabIndex = 0; // one stop for Tab, then arrows
  grid.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key], from = Number((e.target as HTMLElement).dataset.square);
    if (!step || !cells.includes(from)) return;
    e.preventDefault();
    for (let to = from + step; to >= 0 && to < 64 && (Math.abs(step) === 8 || to >> 3 === from >> 3); to += step)
      if (!buttons[to].disabled) {
        buttons[from].tabIndex = -1;
        buttons[to].tabIndex = 0;
        buttons[to].focus({ preventScroll: true });
        return;
      }
  });
  sea.append(grid);
  for (const { squares, n } of wrecks) {
    const wreck = cover(drawn('pf-hull pf-wreck', wreckArt(n, isDown(squares), colors, `pf-foe-${seat}-${n}`)), squares);
    wreck.dataset.ship = String(n);
    if (fresh && squares.includes(last!)) wreck.classList.add('pf-new');
    sea.append(wreck);
  }
  if (last !== undefined) sea.append(cover(drawn('pf-mark pf-sight', sightArt()), [last]));
  return { sea, buttons };
}

/** What is left to find. A sunk ship is already public, so its class is too. */
function roster(s: Fleet, seat: number, title: string) {
  const box = make('div', 'pf-roster'), list = make('ul');
  box.append(make('h2', 'pf-title', title));
  s.fleets[seat].forEach((squares, n) => {
    const sunk = isSunk(squares, s.shots[1 - seat]), row = make('li', sunk ? 'pf-gone' : '');
    row.append(drawn('pf-plan', plan(n, 'theirs')), make('span', 'pf-name', ships[n].name));
    row.append(sunk ? make('b', 'pf-tag', 'Sunk') : make('span', 'pf-size', String(ships[n].size)));
    if (!sunk) row.setAttribute('aria-label', `${ships[n].name}, ${ships[n].size} squares`);
    list.append(row);
  });
  box.append(list);
  return box;
}

/** One sentence on the newest shot by `by`, told to `viewer` (or to both players once it is over). */
export function report(s: Fleet, by: Seat, solo: boolean, viewer: number | null): string {
  const v = s.shots[by].at(-1);
  if (v === undefined) return '';
  const n = s.fleets[1 - by].findIndex((squares) => squares.includes(v));
  const who = viewer === by ? 'You' : solo ? 'The computer' : `Player ${by + 1}`;
  if (n < 0) return `${who} fired at ${label(v)} and missed.`;
  const ship = ships[n].name.toLowerCase();
  const whose = viewer === by ? (solo ? 'the enemy' : 'their') : viewer === null ? `Player ${2 - by}’s` : 'your';
  if (isSunk(s.fleets[1 - by][n], s.shots[by])) return `${who} sank ${whose} ${ship} at ${label(v)}.`;
  return viewer === by ? `You hit a ship at ${label(v)}.` : `${who} hit ${whose} ${ship} at ${label(v)}.`;
}

export function renderFleet(root: HTMLElement, s: Fleet, c: Ctx) {
  const wrap = make('section', 'pf-chart');
  root.replaceChildren(wrap);
  if (s.setup) return renderSetup(root, wrap, s, c);
  delete root.dataset.ship;

  const solo = c.mode === 'solo', over = !afloat(s, 0) || !afloat(s, 1);
  const player = solo ? 0 : over ? (afloat(s, 0) ? 0 : 1) : s.seat, rival = 1 - player;
  const fresh = (seat: number) => !c.restored && s.seat === seat; // the shot that just landed
  const status = make('div', 'pf-status'), log = make('p', 'pf-log');
  status.setAttribute('role', 'status');
  log.id = 'pf-log';
  const viewer = !solo && over ? null : player;
  for (const by of over ? [1 - s.seat] : [player, rival]) {
    const line = report(s, by as Seat, solo, viewer);
    if (line) log.append(make('span', '', line));
  }
  if (!s.shots[0].length) log.append(make('span', '', 'Five ships are hidden in the bay. Every shot passes the turn.'));
  status.append(
    make('h2', 'pf-headline', over ? (solo && !afloat(s, 0) ? 'Your fleet is gone.' : solo ? 'The enemy fleet is gone.' : `Player ${rival + 1}’s fleet is gone.`)
      : c.busy ? 'The computer is taking aim…' : solo ? 'Your shot. Pick a square.' : `Player ${player + 1}, pick a square.`),
    log,
  );

  const both = !solo && over, waters = (seat: number) => (both ? `Player ${seat + 1}’s waters` : 'Enemy waters');
  const target = rivalSea(s, rival, {
    title: waters(rival), busy: c.busy, fresh: fresh(rival),
    fire: over ? undefined : (v, byKey) => {
      if (byKey) root.dataset.aim = String(v);
      else delete root.dataset.aim;
      c.dispatch(v);
    },
  });
  wrap.append(
    status,
    side('pf-target', waters(rival), afloat(s, rival), target.sea),
    // After a shared match both players see the screen, so the winner's surviving ships stay hidden too.
    side('pf-home', both ? waters(player) : 'Home fleet', afloat(s, player),
      both ? rivalSea(s, player, { title: waters(player), colors: 'ours' }).sea : homeSea(s, player, fresh(player))),
    roster(s, rival, both ? `Player ${rival + 1}’s ships` : 'Enemy ships'),
  );
  // A player firing from the keyboard keeps their place while the computer replies.
  if (solo && !c.busy && root.dataset.aim !== undefined) {
    const aim = Number(root.dataset.aim), far = (v: number) => Math.abs((v % 8) - (aim % 8)) + Math.abs((v >> 3) - (aim >> 3));
    const next = target.buttons.filter((b) => !b.disabled).sort((a, b) => far(Number(a.dataset.square)) - far(Number(b.dataset.square)))[0];
    if (next) {
      for (const b of target.buttons) b.tabIndex = b === next ? 0 : -1;
      next.setAttribute('aria-describedby', 'pf-log');
      next.focus({ preventScroll: true });
    }
  }
}

function renderSetup(root: HTMLElement, wrap: HTMLElement, s: Fleet, c: Ctx) {
  const fleet = s.fleets[s.seat], sea = make('div', 'pf-sea pf-water pf-berths');
  let chosen = Number(root.dataset.ship ?? 0);
  wrap.classList.add('pf-setup');
  const status = make('div', 'pf-status');
  status.append(make('h2', 'pf-headline', c.mode === 'solo' ? 'Position your fleet' : `Player ${s.seat + 1}, position your fleet`));
  const note = make('p', 'pf-note', 'Drag a ship, or choose one and tap where it should go. Tap it again to turn it.');
  note.id = 'pf-note';
  const keys = make('p', 'pf-note pf-keys', 'Keyboard: arrow keys move, R turns.');
  const order = make('p', 'pf-order');
  order.setAttribute('role', 'status');
  const actions = make('div', 'pf-actions');
  const button = (id: string, text: string, run: () => void) => {
    const b = make('button', 'pp-button', text);
    b.type = 'button';
    b.id = id;
    b.onclick = run;
    actions.append(b);
    return b;
  };
  /** Move the ship and keep it in hand, or say why it stays put. */
  const go = (berthing: Berth | null, refusal: string, focus: string) => {
    if (!berthing) {
      order.textContent = refusal;
      order.classList.add('pf-refused');
      return;
    }
    root.dataset.ship = String(berthing.ship);
    c.dispatch(berthing);
    root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  const hold = (n: number) => `.pf-ship[data-ship="${n}"]`;
  const turn = (focus = hold(chosen)) => go(turnShip(fleet, chosen), `No room to turn the ${ships[chosen].name.toLowerCase()} there. Move it first.`, focus);
  button('turn', 'Turn', () => turn('#turn'));
  button('randomize', 'Randomize', () => {
    c.dispatch('randomize');
    root.querySelector<HTMLElement>('#randomize')?.focus({ preventScroll: true });
  });
  button('ready', 'Lock fleet', () => {
    delete root.dataset.ship;
    c.dispatch('ready');
  }).classList.add('pp-primary');

  const hulls = fleet.map((squares, n) => {
    const b = cover(make('button', 'pf-ship pf-hull'), squares) as HTMLButtonElement;
    b.type = 'button';
    b.innerHTML = afloatArt(n, isDown(squares), 'ours');
    b.dataset.ship = String(n);
    b.setAttribute('aria-label', `${ships[n].name}, ${ships[n].size} squares, ${span(squares)}`);
    b.setAttribute('aria-describedby', 'pf-note');
    return b;
  });
  const choose = (n: number) => {
    chosen = n;
    root.dataset.ship = String(n);
    hulls.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === n));
      b.classList.toggle('pf-chosen', i === n);
    });
    order.textContent = '';
    order.classList.remove('pf-refused');
    order.append(make('b', '', ships[n].name), ` · ${span(fleet[n])}`);
  };

  const ghost = make('div', 'pf-ghost');
  ghost.hidden = true;
  sea.append(ghost, ...hulls);
  hulls.forEach((b, n) => {
    let grip: { x: number; y: number; square: number; before: boolean; to: Berth | null; moved: boolean } | null = null;
    const release = () => {
      grip = null;
      ghost.hidden = true;
      b.classList.remove('pf-lifted');
      b.style.transform = '';
    };
    b.addEventListener('pointerdown', (e) => {
      if (e.button || grip) return;
      grip = { x: e.clientX, y: e.clientY, square: sea.getBoundingClientRect().width / 8, before: chosen === n, to: null, moved: false };
      b.setPointerCapture(e.pointerId);
      choose(n);
    });
    b.addEventListener('pointermove', (e) => {
      if (!grip) return;
      const dx = e.clientX - grip.x, dy = e.clientY - grip.y;
      if (!grip.moved && Math.hypot(dx, dy) < 7) return;
      grip.moved = true;
      b.classList.add('pf-lifted');
      b.style.transform = `translate(${dx}px, ${dy}px)`;
      const [from] = fleet[n], down = isDown(fleet[n]), slack = 8 - fleet[n].length;
      const snap = (start: number, by: number, limit: number) => Math.max(0, Math.min(limit, start + Math.round(by / grip!.square)));
      const at = snap(from >> 3, dy, down ? slack : 7) * 8 + snap(from % 8, dx, down ? 7 : slack);
      const squares = berth(fleet[n].length, at, down)!, free = clear(fleet, n, squares);
      grip.to = free ? { ship: n, at, down } : null;
      cover(ghost, squares).hidden = false;
      ghost.classList.toggle('pf-blocked', !free);
    });
    b.addEventListener('pointerup', () => {
      if (!grip) return;
      const { moved, before, to } = grip;
      release();
      if (!moved) {
        if (before) turn();
      } else if (to?.at === fleet[n][0]) choose(n);
      else go(to, 'Ships can’t share a square.', hold(n));
    });
    b.addEventListener('pointercancel', release);
    b.addEventListener('focus', () => { if (chosen !== n) choose(n); });
    // Pointers are handled above. This is Enter, Space or an assistive press.
    b.addEventListener('click', (e) => {
      if (e.detail) return;
      if (chosen === n) turn();
      else choose(n);
    });
    b.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (step) go(nudgeShip(fleet, n, step[0], step[1]), 'No open water that way.', hold(n));
      else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) turn();
      else return;
      e.preventDefault();
    });
  });
  // A touch that turned a ship still sends a click, which lands on this new sea: act only on a press that began here.
  let pressed = false;
  sea.addEventListener('pointerdown', (e) => { pressed = !(e.target as HTMLElement).closest('.pf-ship'); });
  sea.addEventListener('click', (e) => {
    if (!pressed) return;
    pressed = false;
    const box = sea.getBoundingClientRect(), spot = (v: number, size: number) => Math.max(0, Math.min(7, Math.floor((v / size) * 8)));
    const square = spot(e.clientY - box.top, box.height) * 8 + spot(e.clientX - box.left, box.width);
    go(sendShip(fleet, chosen, square), `No room for the ${ships[chosen].name.toLowerCase()} at ${label(square)}.`, hold(chosen));
  });
  choose(chosen);
  const box = make('div', 'pf-home');
  box.append(paper(sea));
  wrap.append(drawn('pf-hoist', hoist()), status, note, keys, box, order, actions);
}
