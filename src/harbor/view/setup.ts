// Before the match: who plays, with which piece, and the few places this game differs from the
// one people already know.
import { el } from '../../journeys/table';
import { portrait } from '../../journeys/captains';
import { PIECES, RIVALS } from '../board';
import type { Level, Piece, State } from '../types';
import { mark, standee } from './art';
import { count, departures, usd } from './words';

const TURNS = ['Goes first', 'Second', 'Third', 'Fourth'];
const LEVELS: [Level, string, string][] = [
  ['relaxed', 'Easy', 'Rivals keep cash in hand, usually bid low and never start a trade.'],
  ['sharp', 'Tough', 'Rivals bid full value, block your colors and trade with everyone.'],
];

export interface Choice {
  pieces: Piece[]; // everyone at the table, in turn order
  level: Level;
  rivals: number;
}

export function setup(root: HTMLElement, state: State, choice: Choice, begin: (choice: Choice) => void) {
  const solo = state.mode === 'solo';
  const page = el('section', 'hh hh-setup');
  page.dataset.board = 'harbor';

  /** Rivals take the pieces you left, in a fixed order. */
  const table = () =>
    solo
      ? [choice.pieces[0], ...PIECES.filter((p) => p !== choice.pieces[0])].slice(0, choice.rivals + 1)
      : choice.pieces;

  function pressed(name: string, on: boolean, run: () => void) {
    const b = el('button', '', name);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(on));
    b.onclick = run;
    return b;
  }

  function draw() {
    const kept = page.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined;
    const pieces = table();
    const parts: HTMLElement[] = [];
    parts.push(el('h2', '', solo ? 'Choose your piece' : 'Who is playing?'));
    parts.push(
      el(
        'p',
        'hh-lead',
        solo
          ? 'Buy streets, collect rent and build houses. Be the last one with money.'
          : 'Tap a piece for each player, in turn order. Two to four can play on one screen.',
      ),
    );
    const grid = el('div', 'hh-grid');
    for (const id of PIECES) {
      const at = choice.pieces.indexOf(id);
      const b = el('button', at >= 0 ? `hh-own-${at}` : 'hh-idle');
      b.type = 'button';
      b.dataset.key = id;
      b.setAttribute('aria-pressed', String(at >= 0));
      b.append(standee(id), el('span', '', id.replace(/^./, (c) => c.toUpperCase())));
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
      const rivals = el('div', 'hh-options');
      rivals.append(el('h3', '', 'Rivals'));
      const many = el('div', 'hh-pace');
      many.setAttribute('role', 'group');
      many.setAttribute('aria-label', 'Rivals');
      for (const n of [1, 2, 3]) {
        const b = pressed(String(n), n === choice.rivals, () => {
          choice.rivals = n;
          draw();
        });
        b.dataset.key = `rivals${n}`;
        many.append(b);
      }
      const faces = el('ul');
      for (let i = 1; i <= choice.rivals; i++) {
        const item = el('li');
        portrait(item, i);
        const chip = el('span', `hh-chip hh-own-${i}`);
        chip.append(mark(pieces[i]));
        item.append(chip, RIVALS[i - 1]);
        faces.append(item);
      }
      rivals.append(many, faces);
      const level = el('div', 'hh-options');
      level.append(el('h3', '', 'Level'));
      const which = el('div', 'hh-pace');
      which.setAttribute('role', 'group');
      which.setAttribute('aria-label', 'Level');
      for (const [id, name] of LEVELS) {
        const b = pressed(name, id === choice.level, () => {
          choice.level = id;
          draw();
        });
        b.dataset.key = id;
        which.append(b);
      }
      level.append(which, el('p', '', LEVELS.find(([id]) => id === choice.level)![2]));
      parts.push(rivals, level);
    }

    const ready = pieces.length >= 2;
    const start = el('button', 'hh-btn hh-go', ready ? 'Start the match' : 'Pick at least two pieces');
    start.type = 'button';
    start.dataset.key = 'start';
    start.disabled = !ready;
    start.onclick = () => begin({ ...choice, pieces });
    parts.push(start);

    const notes = el('div', 'hh-notes');
    notes.append(el('h3', '', 'What is different here'));
    const list = el('ul');
    for (const line of departures(ready ? pieces.length : 0))
      if (solo || !line.solo) list.append(el('li', '', line.text));
    notes.append(list);
    parts.push(notes);
    const { games, wins, best } = state.record;
    if (solo && games)
      parts.push(el('p', 'hh-record', `${count(games, 'match', 'matches')} played, ${wins} won. Most you finished with: ${usd(best)}.`));
    page.replaceChildren(...parts);
    if (kept) page.querySelector<HTMLElement>(`[data-key="${kept}"]`)?.focus({ preventScroll: true });
  }
  draw();
  root.replaceChildren(page);
}
