// The full-screen place behind a table: land and sky along the top, a rail, then the surface
// the game stands on. The shell mounts it beside the game, never inside it, so views and rules
// know nothing about it and it is not redrawn with every move. Layout is in scenery.css.
import { drawing } from '../big-table';
import type { Id } from '../contract';
import { boards } from './boards';
import { cards } from './cards';
import { diceWords } from './dice-words';
import { felt, type Scene, type Scenes } from './kit';
import { puzzles } from './puzzles';

const groups = [cards, boards, puzzles, diceWords];
export const scenes: Scenes = Object.assign({}, ...groups);
export const sceneOf = (id: Id): Scene | undefined => scenes[id];
/** Whether stage.css sizes a table to the screen: always in a place of its own, otherwise for a finger. */
export const onStage = (id: Id, touch: boolean) => touch || !!scenes[id];

/** What the browser keeps for itself takes the two outer colours: see tint.ts. */
export const edges = (scene: Scene) => [scene.sky, scene.cloth] as const;

/** Dress a room for its place. The view hangs between the result and the table. */
export function furnish(room: HTMLElement, scene: Scene) {
  room.classList.add('pp-scenic');
  if (scene.perch) room.classList.add('sc-perch');
  const paint = {
    '--sky': scene.sky, '--cloth': scene.cloth, '--cloth-lit': scene.lit, '--rim': scene.rim, '--plate': scene.plate,
    '--weave': scene.weave ?? felt,
  };
  for (const [name, value] of Object.entries(paint)) room.style.setProperty(name, value);
  const view = document.createElement('div');
  view.className = 'sc-view';
  view.setAttribute('aria-hidden', 'true');
  const line = document.createElement('div');
  line.className = 'sc-line';
  const top = document.createElement('div');
  top.className = 'sc-top';
  if (scene.mark) top.append(drawing('sc-mark', `<svg viewBox="-100 -100 200 200" fill="currentColor">${scene.mark}</svg>`));
  line.append(drawing('sc-land', `<svg viewBox="0 0 1600 500" preserveAspectRatio="xMidYMax slice" fill="none">${scene.land}</svg>`), top);
  view.append(line);
  room.querySelector('#table')!.before(view);
}
