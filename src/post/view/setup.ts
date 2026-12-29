// Before the match: which courier, how many rivals and how hard they play. Everyone who will climb
// is already standing at the foot of the mountain.
import { el } from '../../journeys/table';
import { portrait } from '../../journeys/captains';
import { grain, oval, poly } from '../../runner/ink';
import type { Level, Piece, State } from '../types';
import { cardFace, updown } from './cards';
import { head, pawn } from './couriers';
import { fir } from './land';
import { lightAt, shading } from './light';
import { paintSky } from './sky';
import { capital, plural } from './words';

export const PIECES: readonly Piece[] = ['fox', 'hare', 'badger', 'goat', 'owl', 'marmot'];
const RIVALS = ['Marlowe', 'Piper', 'Finch'];
const TURNS = ['Goes first', 'Second', 'Third', 'Fourth'];
const LEVELS: [Level, string, string][] = [
  ['relaxed', 'Easy', 'Rivals get on with the climb and seldom send you home on purpose.'],
  ['sharp', 'Tough', 'Rivals send you home when they can and keep clear of chutes.'],
];

export interface Choice {
  pieces: Piece[]; // everyone at the table, in turn order
  level: Level;
  rivals: number;
}

function foothill(host: HTMLElement) {
  const canvas = el('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const paint = () => {
    const [w, h] = [host.clientWidth, host.clientHeight];
    if (!w || !h) return;
    const dense = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = w * dense;
    canvas.height = h * dense;
    const c = canvas.getContext('2d')!;
    // The same sky as the match, at dawn, with the trail's 800 across the middle.
    const k = (h * dense) / 250;
    const side = (canvas.width / k - 800) / 2;
    c.setTransform(k, 0, 0, k, side * k, 122 * k);
    const light = lightAt(0.55);
    const l = shading(light);
    paintSky(c, { left: -side, right: side, top: -122 }, light, 0.55, 40);
    const [x0, x1] = [-side - 10, 810 + side];
    for (let x = x0; x < x1; x += 27) fir(c, l, x + 14 * grain(x), 92 + 10 * grain(x + 5), 48 + 34 * grain(x + 2), '#2b6a58', '#4c9068');
    c.fillStyle = l('#a6c558');
    c.beginPath();
    c.moveTo(x0, 200);
    for (let x = x0; x < x1 + 30; x += 30) c.lineTo(x, 74 + 7 * Math.sin(x / 120));
    c.lineTo(x1 + 30, 200);
    c.fill();
    poly(c, l('#e8c78f'), 380, 72, 420, 72, 720, 140, 80, 140);
    poly(c, l('#d6b077'), 380, 72, 392, 72, 176, 140, 80, 140);
    for (let i = 0; i < 26; i++) {
      const x = x0 + (x1 - x0) * grain(i * 3);
      oval(c, l(i % 3 ? '#fffdf0' : '#ee6a4d'), x, 92 + 30 * grain(i + 7), 2.8);
    }
  };
  const watcher = new ResizeObserver(paint);
  watcher.observe(host);
  return () => watcher.disconnect();
}

export function setup(root: HTMLElement, state: State, choice: Choice, begin: (choice: Choice) => void): () => void {
  const solo = state.mode === 'solo';
  const page = el('section', 'sp sp-setup');
  page.dataset.board = 'post';
  const hill = el('div', 'sp-hill');
  const crowd = el('ul', 'sp-crowd');
  hill.append(crowd);
  const form = el('div', 'sp-form');
  page.append(hill, form);

  /** Rivals take the animals you left, in a fixed order. */
  const table = () =>
    solo ? [choice.pieces[0], ...PIECES.filter((p) => p !== choice.pieces[0])].slice(0, choice.rivals + 1) : choice.pieces;

  function option(name: string, key: string, on: boolean, run: () => void) {
    const b = el('button', '', name);
    b.type = 'button';
    b.dataset.key = key;
    b.setAttribute('aria-pressed', String(on));
    b.onclick = () => {
      run();
      draw();
    };
    return b;
  }
  function row(title: string, buttons: HTMLElement[], note: string) {
    const box = el('div', 'sp-options');
    const group = el('div', 'sp-pace');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', title);
    group.append(...buttons);
    box.append(el('h3', '', title), group, el('p', '', note));
    return box;
  }

  function draw() {
    const kept = page.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined;
    const pieces = table();
    crowd.replaceChildren(
      ...pieces.map((piece, i) => {
        const item = el('li', `sp-own-${i}`);
        const name = el('span', 'sp-label');
        if (solo && i) portrait(name, i);
        name.append(solo ? (i ? RIVALS[i - 1] : 'You') : capital(piece));
        item.append(pawn(piece), name);
        return item;
      }),
    );
    hill.classList.toggle('sp-empty', !pieces.length);

    const parts: HTMLElement[] = [
      el('h2', '', solo ? 'Pick your courier' : 'Who is playing?'),
      el('p', 'sp-lead', solo ? 'Be first to get all three of your couriers up to the Summit Post Office.' : 'Tap an animal for each player, in turn order. Two to four can share this screen.'),
    ];
    const grid = el('div', 'sp-animals');
    for (const id of PIECES) {
      const at = choice.pieces.indexOf(id);
      const b = el('button', at >= 0 ? `sp-own-${at}` : 'sp-idle');
      b.type = 'button';
      b.dataset.key = id;
      b.setAttribute('aria-pressed', String(at >= 0));
      b.append(head(id), el('span', '', capital(id)));
      if (!solo) b.append(el('small', '', at >= 0 ? TURNS[at] : ' '));
      b.disabled = !solo && at < 0 && choice.pieces.length === 4;
      b.onclick = () => {
        if (solo) choice.pieces = [id];
        else choice.pieces = at >= 0 ? choice.pieces.filter((p) => p !== id) : [...choice.pieces, id];
        draw();
      };
      grid.append(b);
    }
    parts.push(grid);
    if (solo) {
      const against = RIVALS.slice(0, choice.rivals).map((name, i) => `${name}’s ${plural(pieces[i + 1])}`);
      parts.push(
        row('Rivals', [1, 2, 3].map((n) => option(String(n), `rivals${n}`, n === choice.rivals, () => (choice.rivals = n))), `Against ${against.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`),
        row('Level', LEVELS.map(([id, name]) => option(name, id, id === choice.level, () => (choice.level = id))), LEVELS.find(([id]) => id === choice.level)![2]),
      );
    }
    const ready = pieces.length >= 2;
    const go = el('button', 'sp-btn sp-go', ready ? 'Start the climb' : 'Pick at least two animals');
    go.type = 'button';
    go.dataset.key = 'start';
    go.disabled = !ready;
    go.onclick = () => begin({ ...choice, pieces });
    parts.push(go);
    const { games, wins } = state.record;
    if (solo && games) parts.push(el('p', 'sp-record', `${games} ${games === 1 ? 'match' : 'matches'} played, ${wins} won.`));

    const how = el('ul', 'sp-how');
    const tip = (art: SVGElement, title: string, text: string) => {
      const item = el('li');
      const box = el('span');
      box.append(art);
      const words = el('div');
      words.append(el('b', '', title), el('span', '', text));
      item.append(box, words);
      how.append(item);
    };
    tip(cardFace('7'), 'Draw a card, move a courier', 'A 1 or 2 brings another one out of the depot.');
    const bumped = head(pieces[1] ?? 'hare');
    tip(bumped, 'Land on a rival to send them home', 'They start again from the depot. The gold squares near the top are safe.');
    tip(updown(), 'Ladders up, chutes down', 'They count when you stop on one, not when you pass it.');
    how.children[1].classList.add('sp-own-1');
    parts.push(how);
    form.replaceChildren(...parts);
    if (kept) page.querySelector<HTMLElement>(`[data-key="${kept}"]`)?.focus({ preventScroll: true });
  }
  draw();
  root.replaceChildren(page);
  return foothill(hill);
}
