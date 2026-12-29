// Harbor Houses as the app sees it: a saved match, its result, and the table that plays it.
import type { Game, Mode, Session } from '../contract';
import { PIECES } from './board';
import { engine } from './engine';
import { current, retired, valid } from './save';
import type { Action, State } from './types';
import { mountHarbor } from './view';
import { clockwork } from './view/clock';
import { setup } from './view/setup';
import { preferences } from './view/speed';
import { layTable } from './view/table';
import { departures } from './view/words';

// Old libraries and backups still hold the game this replaced. Those matches are kept, never played.
const RETIRED = 'Harbor Houses has new rules';

function card(root: HTMLElement) {
  const note = document.createElement('section');
  note.className = 'hh-retired';
  note.dataset.board = 'harbor';
  const text = document.createElement('p');
  text.textContent = 'This match was saved with the earlier game, so it cannot be finished. Choose Play again to start a new one.';
  note.append(text);
  root.replaceChildren(note);
}

function result(s: State): string | null {
  if (retired(s)) return RETIRED;
  return s.stage === 'done' ? engine.say({ type: 'over', winners: s.winners, why: 'last' }, s) : null;
}

/** The board as it stands, with nothing moving. */
function settled(root: HTMLElement, s: State, dispatch: (a: Action) => void): Session | void {
  if (s.stage === 'setup') {
    const solo = s.mode === 'solo';
    const choice = { pieces: solo ? [PIECES[0]] : [], level: s.level, rivals: solo ? 3 : 0 };
    return setup(root, s, choice, ({ pieces, level }) => dispatch({ type: 'begin', pieces, level }));
  }
  const clock = clockwork(root);
  const table = layTable(root, engine, clock, s, { inspect() {}, dismiss() {}, player() {} });
  table.sync(engine.shown(s), s);
  table.turn(s.actor);
  table.log(s.log);
  return {
    pause: clock.pause,
    destroy() {
      clock.destroy();
      table.destroy();
    },
  };
}

export const harborHouses: Game<State, Action> = {
  id: 'harbor',
  name: 'Harbor Houses',
  modes: ['solo', 'together'],
  minutes: '15–30 min',
  blurb: 'Buy streets, collect rent, build hotels.',
  pitch:
    'Go round a harbor town of forty spaces. Buy streets, collect rent, trade to complete a color and build houses until your rivals run out of money.',
  noUndo: true,
  rules: [
    'Roll two dice and go round the board. You collect $200 each time you pass Start. A double rolls again; three doubles in one turn send you to jail.',
    'Land on an unowned property and buy it, or send it to auction. Land on someone else’s and you pay rent.',
    'Own every street of a color to double its rent and build houses, then a hotel. Build and sell evenly. Buildings sell for half.',
    'On your turn you may trade properties, cash and jail passes. A mortgage pays half the price and costs half plus 10% to lift.',
    'To leave jail, pay $50, use a pass or roll a double. After a third miss you pay and move.',
    'If you owe more than you have, sell buildings and mortgage properties. If that is not enough, you are bankrupt. The last player left wins.',
    'Tap any space to read its deed.',
    'Turns play at Slow speed until you pick Normal or Fast in Settings, at the top of the screen. Tap Skip to jump to your next choice.',
    ...departures().map((line) => line.text),
  ],
  initial: (mode: Mode) => engine.create(mode),
  // Records from the earlier game measured something else, so they start over.
  restart: (previous, mode) =>
    engine.create(mode, current(previous, mode) ? previous.record : undefined),
  valid,
  turn: (s) => (retired(s) || s.seat === 0 ? 0 : 1),
  result,
  move: (s, action) => (retired(s) ? s : engine.act(s, action).state),
  cpu: (s) => engine.choose(s),
  preferences,
  mountSession(root, s, save) {
    if (!retired(s)) return mountHarbor(root, s, save, engine);
    card(root);
    return { pause() {}, destroy: () => root.replaceChildren() };
  },
  render(root, s, ctx) {
    if (retired(s)) return card(root);
    return settled(root, s, ctx.dispatch);
  },
};
