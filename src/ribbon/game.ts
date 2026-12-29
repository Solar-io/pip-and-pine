// Ribbon Woods as the app sees it: a saved match, its result, and the table that plays it.
import type { Game, Mode } from '../contract';
import { PIECES } from './board';
import { engine } from './engine';
import { current, retired, valid } from './save';
import type { Action, State } from './types';
import { mountRibbon, preferences, settled } from './view';

// Old libraries and backups still hold the game this replaced. Those matches are kept, never played.
const RETIRED = 'Ribbon Woods has new rules';

function card(root: HTMLElement) {
  const note = document.createElement('section');
  note.className = 'rw-retired';
  note.dataset.board = 'ribbon';
  const text = document.createElement('p');
  text.textContent = 'This match was saved with the earlier game, so it cannot be finished. Choose Play again to start a new one.';
  note.append(text);
  root.replaceChildren(note);
}

function result(s: State): string | null {
  if (retired(s)) return RETIRED;
  return s.stage === 'done' && s.winner !== null ? engine.say({ type: 'over', winner: s.winner }, s) : null;
}

export const ribbonWoods: Game<State, Action> = {
  id: 'ribbon',
  name: 'Ribbon Woods',
  modes: ['solo', 'together'],
  minutes: '3–5 min',
  blurb: 'Follow the ribbons to the Lantern Tree.',
  pitch:
    'Draw a ribbon card and hop along a winding woodland path. Fly to picture places, take shortcuts and dodge the mud. First to the Lantern Tree wins. No reading needed.',
  noUndo: true,
  rules: [
    'Pick a character. Play against 1–3 rivals, or 2–4 people on one screen.',
    'On your turn, tap the deck. One ribbon: go to the next space of that color and symbol. Two ribbons: the second one. A picture: go to that place, even backward.',
    'A ribbon landing can take a shortcut. Land in the mud and you miss a turn.',
    'First to the Lantern Tree wins. No matching space ahead? Go straight there.',
    'Change the speed in Settings, or tap Skip.',
  ],
  initial: (mode: Mode) => engine.create(mode),
  // Records from the earlier game were never kept, so a new one starts from nothing.
  restart: (previous, mode) => engine.create(mode, current(previous, mode) ? previous.record : undefined),
  valid,
  turn: (s) => (retired(s) || s.seat === 0 ? 0 : 1),
  result,
  move: (s, action) => (retired(s) ? s : engine.act(s, action).state),
  // Rivals only draw. Setup gets an answer too, for callers that play a whole table from the start.
  cpu: (s) => (s.stage === 'setup' ? { type: 'begin', pieces: PIECES.slice(0, 2) } : { type: 'draw' }),
  preferences,
  mountSession(root, s, save) {
    if (!retired(s)) return mountRibbon(root, s, save, engine);
    card(root);
    return { pause() {}, destroy: () => root.replaceChildren() };
  },
  render(root, s, ctx) {
    if (retired(s)) return card(root);
    return settled(root, s, ctx.dispatch);
  },
};
