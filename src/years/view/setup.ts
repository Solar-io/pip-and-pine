// Before the match: a wagon for everyone, how fast turns play, and the few places this game differs
// from the one people already know.
import type { Session } from '../../contract';
import { setSpeed, speed, SPEEDS } from '../../harbor/view/speed';
import { el } from '../../journeys/table';
import type { Engine, Piece, State } from '../types';
import { DRIVER_IDS, DRIVERS, drawWagon, headshot, picture } from './folk';
import { along, LEGS } from './road';
import { paintScene } from './scene';
import { landOf } from './stage';
import { count, departures, usd } from './words';

const TURNS = ['Goes first', 'Second', 'Third', 'Fourth'];
export interface Choice {
  pieces: Piece[]; // the people at the table, in turn order
  rivals: number; // solo only
}

export function setup(root: HTMLElement, engine: Engine, state: State, choice: Choice, begin: (pieces: Piece[]) => void): Session {
  const solo = state.mode === 'solo';
  const page = el('section', 'oy oy-setup');
  page.dataset.board = 'years';
  const hero = el('div', 'oy-hero');
  hero.setAttribute('aria-hidden', 'true');
  const view = el('canvas');
  hero.append(view);
  const watch = new ResizeObserver(() => title(view, engine));
  watch.observe(hero);
  view.addEventListener('contextrestored', () => title(view, engine));

  /** Rivals take the wagons you left, in a fixed order. */
  const everyone = () => (solo ? [choice.pieces[0], ...DRIVER_IDS.filter((p) => p !== choice.pieces[0])].slice(0, choice.rivals + 1) : choice.pieces);

  const heading = el('h2', '', solo ? 'Choose your wagon' : 'Who is playing?');
  const lead = el('p', 'oy-lead', solo
    ? 'Spin, roll down the road and collect your pay. Whoever retires with the most money wins.'
    : 'Tap a wagon for each player, in turn order. Two to four can play on one screen.');
  const grid = el('div', 'oy-grid');
  const wagons = DRIVER_IDS.map((id) => {
    const b = el('button');
    b.type = 'button';
    b.append(picture(170, 128, (c) => {
      c.translate(78, 122);
      const k = id === 'frog' ? 0.88 : 0.98;
      c.scale(k, k);
      drawWagon(c, id);
    }), el('span', '', DRIVERS[id].name));
    const turn = el('small');
    if (!solo) b.append(turn);
    b.onclick = () => {
      const { pieces } = choice;
      if (solo) choice.pieces = [id];
      else choice.pieces = pieces.includes(id) ? pieces.filter((p) => p !== id) : [...pieces, id];
      draw();
    };
    grid.append(b);
    return { id, b, turn };
  });

  /** A row of buttons of which one is pressed. */
  function group(name: string, items: readonly (readonly [string, number])[], now: () => number, pick: (value: number) => void) {
    const box = el('div', 'oy-option');
    const row = el('div', 'oy-pace');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', name);
    const made = items.map(([text, value]) => {
      const b = el('button', '', text);
      b.type = 'button';
      b.onclick = () => {
        pick(value);
        draw();
      };
      row.append(b);
      return { b, value };
    });
    box.append(el('h3', '', name), row);
    paints.push(() => made.forEach(({ b, value }) => b.setAttribute('aria-pressed', String(value === now()))));
    return box;
  }
  const paints: (() => void)[] = [];
  const options = el('div', 'oy-options');
  const faces = el('ul', 'oy-faces');
  if (solo) {
    const rivals = group('Rivals', [['1', 1], ['2', 2], ['3', 3]], () => choice.rivals, (n) => { choice.rivals = n; });
    rivals.append(faces);
    options.append(rivals);
  }
  options.append(group('Turn speed', SPEEDS.map(([name, rate]) => [name, rate] as const), speed, setSpeed));
  const start = el('button', 'oy-btn oy-go');
  start.type = 'button';
  start.onclick = () => begin(everyone());
  options.append(start);

  const notes = el('div', 'oy-notes');
  const list = el('ul');
  list.append(...departures.map((text) => el('li', '', text)));
  notes.append(el('h3', '', 'What is different here'), list);

  function draw() {
    const pieces = everyone();
    for (const { id, b, turn } of wagons) {
      const at = choice.pieces.indexOf(id);
      b.setAttribute('aria-pressed', String(at >= 0));
      b.disabled = !solo && at < 0 && choice.pieces.length === 4;
      turn.textContent = at >= 0 ? TURNS[at] : '\u00a0';
    }
    for (const paint of paints) paint();
    if (solo)
      faces.replaceChildren(...pieces.slice(1).map((piece, i) => {
        const item = el('li');
        item.append(headshot(piece, 28, '', true), RIVALS[i]);
        return item;
      }));
    start.disabled = pieces.length < 2;
    start.textContent = pieces.length < 2 ? 'Pick at least two wagons' : 'Start the journey';
  }
  // The rules name the rivals; ask them once instead of keeping a second list.
  const RIVALS = [1, 2, 3].map((seat) => engine.name({ ...state, mode: 'solo' }, seat as 1));
  draw();
  page.append(hero, heading, lead, grid, options, notes);
  const { games, wins, best } = state.record;
  if (solo && games) page.append(el('p', 'oy-record', `${count(games, 'match', 'matches')} played, ${wins} won. Most you finished with: ${usd(best)}.`));
  root.replaceChildren(page);
  title(view, engine);
  return { pause() {}, destroy: () => watch.disconnect() };
}

/** Full wagons setting off on a spring morning, under the name of the game. */
function title(view: HTMLCanvasElement, engine: Engine) {
  const [W, H] = [view.clientWidth, view.clientHeight];
  if (!W || !H) return;
  const small = W < 600;
  view.width = W * 2;
  view.height = H * 2;
  const c = view.getContext('2d')!;
  c.scale(2, 2);
  const wagons = DRIVER_IDS.slice(0, small ? 3 : 6).map((kind, i) => {
    const { x, z } = along(LEGS.college.path, (small ? 10.7 : 12.7) - i * 1.72);
    return { kind, x, z, spouse: i !== 4, kids: [2, 1, 3, 4, 1, 2][i] };
  });
  paintScene(c, W, H, { x: small ? 0.1 : -1, z: 3.7, pitch: 0.37, far: 4.6, unit: small ? 62 : 76, foot: 0.93, air: 1, map: 0, mid: 0.5, after: 3, plain: true }, landOf(engine), wagons, { t: 3 });
  const size = Math.min(76, W * 0.125);
  const y = size * (small ? 1.15 : 1.08);
  c.textAlign = 'center';
  c.lineJoin = 'round';
  c.font = `700 ${size}px Georgia, serif`;
  if ('letterSpacing' in c) c.letterSpacing = '-0.03em';
  c.lineWidth = size * 0.17;
  c.strokeStyle = '#fffaec';
  c.strokeText('Orchard Years', W / 2, y);
  c.fillStyle = '#153e35';
  c.fillText('Orchard Years', W / 2, y);
}
