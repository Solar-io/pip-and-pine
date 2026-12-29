// Switchback Post as the app sees it: a saved match, its result, and the table that plays it.
import type { Game, Mode, Session } from '../contract';
import { engine } from './engine';
import { current, retired, valid } from './save';
import type { Action, State } from './types';
import { mountPost, preferences, showPost } from './view';
import { PIECES, setup } from './view/setup';

// Old libraries and backups still hold the game this replaced. Those matches are kept, never played.
const RETIRED = 'Switchback Post has new rules';

function card(root: HTMLElement) {
  const note = document.createElement('section');
  note.className = 'sp sp-retired';
  note.dataset.board = 'post';
  const text = document.createElement('p');
  text.textContent = 'This match was saved with the earlier game, so it cannot be finished. Choose Play again to start a new one.';
  note.append(text);
  root.replaceChildren(note);
}

function result(s: State): string | null {
  if (retired(s)) return RETIRED;
  return s.stage === 'done' ? engine.say({ type: 'over', winner: s.winner! }, s) : null;
}

/** The board as it stands, with nothing moving. */
function settled(root: HTMLElement, s: State, dispatch: (a: Action) => void): Session {
  if (s.stage !== 'setup') return showPost(root, s, engine);
  const solo = s.mode === 'solo';
  const choice = { pieces: solo ? [PIECES[0]] : [], level: s.level, rivals: solo ? 2 : 0 };
  const leave = setup(root, s, choice, ({ pieces, level }) => dispatch({ type: 'begin', pieces, level }));
  return { pause() {}, destroy: leave };
}

export const switchbackPost: Game<State, Action> = {
  id: 'post',
  name: 'Switchback Post',
  modes: ['solo', 'together'],
  minutes: '10–20 min',
  blurb: 'Race your animals up the mountain.',
  pitch:
    'Draw a card and climb sixty-four switchback squares with three animal couriers. Take ladders, dodge chutes and send rivals back to the depot on the way to the Summit Post Office.',
  noUndo: true,
  rules: [
    'Get all three couriers to the Summit on square 64. Draw a card and make a move; if you can move, you must. A lone choice is taken for you.',
    'A 1 or 2 sends a courier out (a 2 draws again). A 4 goes back. A 7 can split. A 10 can go back 1. An 11 can swap. Return to Sender takes a rival’s square and sends them home, or moves 4.',
    'End on a ladder to climb, on a chute to slide, or on a rival to send them home. No landing on your own courier.',
    'Nobody is bumped from square 59 up. Change turn speed in Settings; tap Skip to jump ahead.',
  ],
  initial: (mode: Mode) => engine.create(mode),
  // Records from the earlier game measured something else, so they start over.
  restart: (previous, mode) => engine.create(mode, current(previous, mode) ? previous.record : undefined),
  valid,
  turn: (s) => (retired(s) || s.seat === 0 ? 0 : 1),
  result,
  move: (s, action) => (retired(s) ? s : engine.act(s, action).state),
  cpu: (s) => engine.choose(s),
  preferences,
  mountSession(root, s, save) {
    if (!retired(s)) return mountPost(root, s, save, engine);
    card(root);
    return { pause() {}, destroy: () => root.replaceChildren() };
  },
  render(root, s, ctx) {
    if (retired(s)) return card(root);
    return settled(root, s, ctx.dispatch);
  },
};
