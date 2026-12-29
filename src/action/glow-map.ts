// What stands over a resting maze: a card that says where you are and what is new, and the
// maze map, a full page with a picture of every grove and a button for every maze. Text is
// set, never parsed.
import { postcard } from './glow-art/around';
import { hunter, moth } from './glow-art/folk';
import { sketch } from './glow-art/print';
import { depart, groups, hunters, load, maze, MAZES, PER_GROUP, TILE, tx, ty, type Grove, type Maze } from './glow-model';

type Hunter = (typeof hunters)[number];
function make<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}
function button(className: string, text = '') {
  const b = make('button', className, text);
  b.type = 'button';
  return b;
}
/** A small still picture, `w` by `h` units, at two pixels a unit or more. */
function picture(className: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, density = 3) {
  const el = make('canvas', className);
  el.width = Math.round(w * density);
  el.height = Math.round(h * density);
  el.setAttribute('aria-hidden', 'true');
  const c = el.getContext('2d')!;
  c.scale(density, density);
  draw(c);
  return el;
}
const portrait = (h: Hunter) =>
  picture('glow-face', 56, 52, (c) => {
    c.translate(28, 30);
    hunter(c, h.id, 'hunt', 0, 0, 0);
  });
/** Whoever hunts in this maze and not in the one before. */
const newcomers = (m: Maze) => hunters.slice(m.index ? maze[m.index - 1].crew : 0, m.crew);

function meet(list: readonly Hunter[]) {
  return list.map((h) => {
    const row = make('p', 'glow-meet'),
      words = make('span');
    words.append(make('b', '', h.name), ` ${h.habit}`);
    row.append(portrait(h), words);
    return row;
  });
}
function gang(m: Maze) {
  const row = make('div', 'glow-gang');
  for (const h of hunters.slice(0, m.crew)) {
    const one = make('span');
    one.append(portrait(h), h.name);
    row.append(one);
  }
  return row;
}
function card(s: Grove) {
  const el = make('section', 'glow-card'),
    m = maze[s.level];
  el.dataset.stage = s.stage;
  const say = (kicker: string, title: string, text = '') => {
    el.append(make('small', '', kicker), make('h2', '', title));
    if (text) el.append(make('p', '', text));
  };
  if (s.stage === 'clear') {
    const n = maze[s.level + 1],
      fresh = newcomers(n);
    // A new grove is a new page: it takes the title.
    if (n.group !== m.group) say(`${m.name} is aglow!`, `On to ${groups[n.group].name}`, `${groups[n.group].brings}.`);
    else say(`${s.score.toLocaleString('en-US')} points`, `${m.name} is aglow!`, `Next: ${n.name}.`);
    if (fresh.length === 1) el.append(...meet(fresh));
  } else if (s.stage === 'lost') {
    const slower = s.tries < 5 ? ' The hunters will be a little slower.' : '';
    say(m.name, 'Lost in the mist', (s.tries < 2 ? 'Try again with a spare heart.' : 'Try this maze again.') + slower);
    el.append(...meet([hunters[s.tries % m.crew]]));
  } else if (s.stage === 'done') {
    say(`${s.score.toLocaleString('en-US')} points`, `All ${MAZES} mazes are aglow`, 'Visit any of them again from the map.');
  } else {
    const fresh = newcomers(m);
    say(`${groups[m.group].name} · ${(m.index % PER_GROUP) + 1} of ${PER_GROUP}`, m.name, !m.index || m.index % PER_GROUP ? '' : `${groups[m.group].brings}.`);
    el.append(...(fresh.length === 1 ? meet(fresh) : [gang(m)]));
  }
  return el;
}

// --- The map -----------------------------------------------------------------------------
const thumb = (m: Maze, state: string, here: boolean) =>
  picture('glow-thumb', m.n * TILE, m.n * TILE, (c) => {
    sketch(c, m, state === 'done');
    if (!here) return;
    c.translate(tx(m, m.start), ty(m, m.start));
    c.scale(3, 3);
    moth(c, 0, 0);
  }, 200 / (m.n * TILE));

export function glowMap(panel: HTMLElement, s: Grove, changed: () => void) {
  const done = Math.min(s.cleared, MAZES);
  const opener = button('glow-open');
  opener.append(make('b', '', 'Maze map'));
  if (done) opener.append(' ', make('small', '', `${done} of ${MAZES} aglow`));
  const dialog = make('dialog', 'glow-map');
  dialog.setAttribute('aria-label', 'Maze map');
  opener.onclick = () => {
    if (!dialog.firstChild) page(dialog, s, done, choose);
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[aria-current]')?.scrollIntoView({ block: 'center' });
  };
  function choose(index: number) {
    dialog.close();
    // The maze in hand carries on where it was; any other starts afresh.
    if (index === s.level && s.stage === 'lost') depart(s);
    else if (index !== s.level || s.stage !== 'play') load(s, index);
    changed();
    // After the last maze the whole cabinet is set out again, so look for Start where it is now.
    document.querySelector<HTMLButtonElement>(".arc[data-game='glow'] .arc-cover:not([hidden])")?.click();
  }
  panel.replaceChildren(card(s), opener, dialog);
}
function page(dialog: HTMLDialogElement, s: Grove, done: number, choose: (index: number) => void) {
  const head = make('header'),
    title = make('div'),
    close = button('glow-close', 'Close');
  close.onclick = () => dialog.close();
  title.append(make('h2', '', 'Maze map'), make('p', '', done === MAZES ? 'Every maze is aglow.' : `${done} of ${MAZES} mazes aglow.`));
  head.append(title, close);
  const body = make('div', 'glow-groves');
  groups.forEach((group, g) => {
    const first = g * PER_GROUP,
      count = Math.max(0, Math.min(PER_GROUP, done - first)),
      locked = first > done;
    const section = make('section', 'glow-grove');
    section.dataset.state = locked ? 'locked' : count === PER_GROUP ? 'done' : 'open';
    const banner = make('div', 'glow-banner'),
      tag = make('span', 'glow-tag', locked ? 'Locked' : `${count} of ${PER_GROUP}`);
    banner.append(picture('glow-land', 560, 150, (c) => postcard(c, g, 560, 150), 1.6), make('h3', '', group.name), tag);
    const grid = make('div', 'glow-grid');
    for (const m of maze.slice(first, first + PER_GROUP)) {
      const state = m.index > done ? 'locked' : m.index < done ? 'done' : 'open';
      const pick = button('glow-pick');
      pick.disabled = state === 'locked';
      pick.dataset.maze = String(m.index);
      pick.dataset.state = state;
      const here = m.index === s.level;
      if (here) pick.setAttribute('aria-current', 'true');
      pick.setAttribute('aria-label', `Maze ${m.index + 1}, ${m.name}: ${state === 'locked' ? 'locked' : state === 'done' ? 'aglow' : 'play'}`);
      const frame = make('span', 'glow-frame');
      frame.append(thumb(m, state, here), make('i', '', state === 'done' ? '✓' : String(m.index + 1)));
      pick.append(frame, make('span', 'glow-name', m.name));
      pick.onclick = () => choose(m.index);
      grid.append(pick);
    }
    section.append(banner, make('p', '', `${group.brings}.`), grid);
    body.append(section);
  });
  const guide = make('section', 'glow-hunters');
  guide.append(make('h3', '', 'The four hunters'), ...meet(hunters));
  body.append(guide);
  dialog.append(head, body);
}
