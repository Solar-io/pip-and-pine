// Before the match: tap who you are and go. The chosen pieces stand ready on the ribbon.
import type { Piece, Space, State } from '../types';
import { el, figure } from './draw';
import { COAT, PIECES } from './pieces';
import { lay } from './ways';
import { paint } from './world';

export interface Choice {
  pieces: Piece[]; // everyone at the table, in turn order
  rivals: number;
}
const ORDER = ['1st', '2nd', '3rd', '4th'];
const title = (id: Piece) => id[0].toUpperCase() + id.slice(1);

export function setup(root: HTMLElement, state: State, spaces: readonly Space[], choice: Choice, begin: (choice: Choice) => void) {
  const solo = state.mode === 'solo';
  const page = el('section', 'rw rw-setup');
  page.dataset.board = 'ribbon';

  /** Rivals take the pieces you left, in a fixed order. */
  const table = () => (solo ? [choice.pieces[0], ...PIECES.filter((p) => p !== choice.pieces[0])].slice(0, choice.rivals + 1) : choice.pieces);

  // The real start of the path, with the players on it.
  const scene = el('div', 'rw-scene');
  scene.setAttribute('aria-hidden', 'true');
  const canvas = el('canvas');
  const CROP = { x: 0, y: 2056, w: 640, h: 300 };
  canvas.width = CROP.w * 2;
  canvas.height = CROP.h * 2;
  const c = canvas.getContext('2d');
  if (c) {
    c.scale(2, 2);
    c.translate(-CROP.x, -CROP.y);
    paint(c, { way: lay('tall', spaces.length), spaces }, 0);
  }
  const line = el('div', 'rw-line');
  scene.append(canvas, line);

  const head = el('h2', '', solo ? 'Who are you?' : 'Who is playing?');
  const lead = el('p', 'rw-lead', solo ? 'First to the Lantern Tree wins.' : 'Tap 2 to 4 characters, in turn order.');
  const grid = el('div', 'rw-grid');
  const picks = PIECES.map((id) => {
    const b = el('button', 'rw-choice');
    b.type = 'button';
    b.style.setProperty('--coat', COAT[id]);
    const turn = el('small');
    b.append(figure(id), el('span', '', title(id)), turn);
    b.onclick = () => {
      if (solo) choice.pieces = [id];
      else if (choice.pieces.includes(id)) choice.pieces = choice.pieces.filter((p) => p !== id);
      else if (choice.pieces.length < 4) choice.pieces = [...choice.pieces, id];
      draw();
    };
    grid.append(b);
    return { id, b, turn };
  });

  const against = el('div', 'rw-against');
  against.append(el('h3', '', 'Racing against'));
  const many = el('div', 'rw-pick');
  many.setAttribute('role', 'group');
  many.setAttribute('aria-label', 'Rivals');
  const counts = [1, 2, 3].map((n) => {
    const b = el('button', '', String(n));
    b.type = 'button';
    b.setAttribute('aria-label', `${n} ${n === 1 ? 'rival' : 'rivals'}`);
    b.onclick = () => {
      choice.rivals = n;
      draw();
    };
    many.append(b);
    return b;
  });
  against.append(many);

  const start = el('button', 'rw-btn rw-go');
  start.type = 'button';
  start.onclick = () => begin({ ...choice, pieces: table() });

  function draw() {
    const pieces = table();
    for (const { id, b, turn } of picks) {
      const at = choice.pieces.indexOf(id);
      b.setAttribute('aria-pressed', String(at >= 0));
      b.disabled = !solo && at < 0 && choice.pieces.length === 4;
      turn.textContent = solo ? (at >= 0 ? 'You' : '') : (ORDER[at] ?? '');
    }
    counts.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === choice.rivals)));
    line.replaceChildren(
      ...pieces.map((id) => {
        const node = el('div', 'rw-ready-piece');
        node.append(figure(id));
        return node;
      }),
    );
    start.disabled = pieces.length < 2;
    start.textContent = pieces.length < 2 ? 'Pick at least two' : 'Play';
  }
  draw();
  const parts: HTMLElement[] = [scene, head, lead, grid];
  if (solo) parts.push(against);
  parts.push(start);
  const { games, wins } = state.record;
  if (solo && games) parts.push(el('p', 'rw-record', `${wins} won of ${games} played`));
  page.append(...parts);
  root.replaceChildren(page);
}
