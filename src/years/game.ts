// Orchard Years as the app sees it: a saved match, its result, and the road that plays it.
import type { Game, Mode } from '../contract';
import { engine } from './engine';
import { current, retired, valid } from './save';
import type { Action, State } from './types';
import { departures, mountYears, preferences, settled } from './view';

// Old libraries and backups still hold the game this replaced. Those matches are kept, never played.
const RETIRED = 'Orchard Years has new rules';
const [loans, keepsakes, retiring, missing] = departures;

function card(root: HTMLElement) {
  const note = document.createElement('section');
  note.className = 'oy-retired';
  note.dataset.board = 'years';
  const text = document.createElement('p');
  text.textContent = 'This match was saved with the earlier game, so it cannot be finished. Choose Play again to start a new one.';
  note.append(text);
  root.replaceChildren(note);
}

function result(s: State): string | null {
  if (retired(s)) return RETIRED;
  return s.stage === 'done' ? engine.lines([{ type: 'over', winners: s.winners }], s)[0] : null;
}

export const orchardYears: Game<State, Action> = {
  id: 'years',
  name: 'Orchard Years',
  modes: ['solo', 'together'],
  minutes: '10–20 min',
  blurb: 'Spin, drive one long road and retire rich.',
  pitch:
    'Spin the wheel and drive your wagon through the four seasons. Pick a career, marry, buy a house and raise a family. The most money at the end wins.',
  noUndo: true,
  // How to play: a heading and one short line each, to be skimmed.
  rules: [
    '<b>Goal</b> Have the most money when everyone has retired.',
    '<b>Your turn</b> Spin, drive, and do what the last space says.',
    '<b>Stop signs</b> Always stop: fork, graduation, wedding, house, retirement. Then spin again.',
    '<b>Payday</b> Collect your salary when you pass or land on one.',
    '<b>College or work</b> College costs money but leads to better pay. Market Road earns now.',
    `<b>Borrowing</b> ${loans}`,
    `<b>Surprises</b> ${keepsakes}`,
    `<b>Retiring</b> ${retiring}`,
    '<b>The end</b> Houses sell, children and keepsakes pay, loans are settled.',
    `<b>Left out</b> ${missing}`,
    '<b>Look around</b> Tap a space or a driver.',
    '<b>Speed</b> Change it in Settings. Skip jumps to your next choice.',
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
    if (!retired(s)) return mountYears(root, s, save, engine);
    card(root);
    return { pause() {}, destroy: () => root.replaceChildren() };
  },
  render(root, s, ctx) {
    if (retired(s)) return card(root);
    return settled(root, s, engine, ctx.dispatch);
  },
};
