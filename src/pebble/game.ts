// Pebble Dash as the app sees it: a saved match, its result, and the table that plays it.
import type { Game, Mode } from '../contract';
import { preferences } from '../harbor/view/speed';
import { engine } from './engine';
import { current, retired, valid } from './save';
import type { Action, State } from './types';
import { mountPebble, settled } from './view';

// Old libraries and backups still hold the games this replaced. Those matches are kept, never played.
const RETIRED = 'Pebble Dash has new rules';

function card(root: HTMLElement) {
  const note = document.createElement('section');
  note.className = 'pd-retired';
  note.dataset.board = 'pebble';
  const text = document.createElement('p');
  text.textContent = `${RETIRED}. This match was saved with the earlier game, so it cannot be finished. Choose Play again to start a new one.`;
  note.append(text);
  root.replaceChildren(note);
}

function result(s: State): string | null {
  if (retired(s)) return RETIRED;
  return s.stage === 'done' ? engine.say({ type: 'over', winner: s.winner! }, s) : null;
}

export const pebbleDash: Game<State, Action> = {
  id: 'pebble',
  name: 'Pebble Dash',
  modes: ['solo', 'together'],
  minutes: '10–25 min',
  blurb: 'Pop the die, race your critters home.',
  pitch:
    'Pop the die under the dome and hop four critters round the pond. Land on a rival to send them back to camp. First to tuck all four into the nest wins.',
  noUndo: true,
  rules: [
    'Press the dome to pop the die, then move one piece that many stones. If you can move, you must.',
    'You need a six to leave camp. A six also gives you another turn.',
    'Go four turns in a row without moving a piece and one comes out of camp for you, with no extra turn.',
    'Land on a rival to send it back to camp, even one waiting on your launch stone. Passing is safe. You can’t land on your own piece.',
    'After a full loop your piece turns into your nest and cannot go past the end. First with all four in the nest wins.',
    'Turns play at Slow speed until you pick Normal or Fast in Settings, at the top of the screen.',
  ],
  initial: (mode: Mode) => engine.create(mode),
  // Records from the earlier games measured something else, so they start over.
  restart: (previous, mode) => engine.create(mode, current(previous, mode) ? previous.record : undefined),
  valid,
  turn: (s) => (retired(s) || s.seat === 0 ? 0 : 1),
  result,
  move: (s, action) => (retired(s) ? s : engine.act(s, action).state),
  cpu: (s) => engine.choose(s),
  preferences,
  mountSession(root, s, save) {
    if (!retired(s)) return mountPebble(root, s, save, engine);
    card(root);
    return { pause() {}, destroy: () => root.replaceChildren() };
  },
  render(root, s, ctx) {
    if (retired(s)) return card(root);
    return settled(root, s, ctx.dispatch);
  },
};
