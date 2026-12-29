import type { Game } from '../../contract';
import { art } from './art';
import { mountRustwood } from './session';
import { initial, valid, type RustwoodState } from './state';

export const rustwood: Game<RustwoodState> = {
  id: 'rustwood',
  name: 'Rustwood',
  modes: ['solo'],
  blurb: 'Run, aim eight ways and take the wood back.',
  minutes: '3–5 min a stage',
  pitch: 'Juniper, a forest ranger, against salvage machines gone wrong. Five stages of run-and-gun and an ore-cart ride, five weapons to find and a great machine at the end of every one. Bring a second ranger.',
  rules: [
    'Fight to the end of each stage and break the great machine there. Only its glowing spot takes harm, and only while it is open. Watch it: every attack shows itself first. Clearing a stage opens the next.',
    'Touch, left thumb: slide to run, push up to jump and hold for height, pull down to duck, pull far down to drop through a ledge. Right thumb: hold to fire and drag to aim in eight directions. The round button also jumps, and with the left stick held down it drops through a ledge.',
    'Two players: choose 2 players on the stage card before you set out. By touch it takes a tablet: Juniper has the left half of the screen and Rowan the right, each with a stick, a trigger and a jump button. A phone has no room for both.',
    'Two on one keyboard: Juniper moves and aims with WASD, fires with F, jumps with G or Space and stands fast with H. Rowan uses the arrows, fires with comma or Enter, jumps with full stop or right Shift and stands fast with slash.',
    'With two, a fallen ranger floats in a bubble for three seconds and comes back beside the other. That quick return happens once each between checkpoints; after that the wait is twelve seconds, or until the next checkpoint, while the other carries on. Against a great machine there is no second return: they sleep until it is over. A life is lost only when both are down. The great machines take twice as much breaking.',
    'Rattler Line, the sixth stage, is a ride. The cart rolls by itself: push forward to hurry it or back to hold it, jump the gaps and the rubble, duck the low beams and shoot the handcar that creeps up behind. Signs show what is coming. Its finish is the Ore Hog.',
    'Keyboard alone: arrows or WASD run and aim, J or X fire, K, Z or Space jump, down with jump drops through a ledge, hold L, C or Shift to stand fast and aim, Escape or P pauses. A mouse can aim and fire too.',
    'Shoot a carried crate for a new gun: Fan spreads five ways, Lance pierces, Seeker chases, Blaze burns what is close. Losing a life loses the gun.',
    'Juniper takes three hits to a life and has three lives. A pit or deep water costs one at once. A checkpoint restores her, and Continue starts again from the last one.',
  ],
  records: true,
  renew: 'Your run in progress is dropped. Cleared stages stay.',
  restart: (old) => ({ ...initial(), cleared: [...old.cleared], clean: [...old.clean] }),
  noUndo: true,
  initial,
  valid: (state) => valid(state),
  turn: () => 0,
  move: (state) => state,
  result: () => null,
  render() {
    throw Error('Mount Rustwood through its session.');
  },
  mountSession: (root, state, save) => mountRustwood(root, state, save, art),
};
