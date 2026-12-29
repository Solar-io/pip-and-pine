import type { Game } from '../../contract';
import { art } from './art';
import { mountPearlRush } from './session';
import { carriedOf, initial, valid, type RushState } from './state';

export const rush: Game<RushState> = {
  id: 'rush',
  name: 'Pearl Rush',
  modes: ['solo'],
  blurb: 'Build speed, roll the hills and loop the loop.',
  minutes: '1–3 min an act',
  pitch: 'Pim, a young otter, races down the river country to win back the pearls from a greedy pike and its wind-up machines. Five places, two acts each: hills, loops and water, clams, lily pads, rising winds, stampers and moonlight, with a machine to break at the end of every place.',
  rules: [
    'Five places, two acts each. Reach the finish marker of each act; the second act of a place ends at one of the pike’s machines. Acts open in order and are saved one by one. Speed is everything: run downhill, roll to go faster, and carry it into climbs and loops. A loop throws you back if you are too slow.',
    'Charge dash: stand still, hold down until the ring fills, then let go. Jump taps while holding down fill it faster. It is the sure way up a tall climb.',
    'Touch: hold anywhere on the left half and slide to run; pull down to roll, or to wind up when standing. Anywhere on the right half jumps: hold for height. Turning the phone pauses the game; tap Resume to carry on.',
    'Keyboard: arrows or A and D run, down or S rolls and charges, Space, Z or up jumps, Escape or P pauses.',
    'Pearls protect you. Hit while carrying any, they scatter, and you can grab some back; hit with none and you fall. A bubble shield takes one hit. Rolling or jumping breaks wind-up machines, but never thorns or a bristling puffer.',
    'Under water tap to paddle, and catch bubbles before your breath runs out. A fall sends you to the last post with the clock still running. Each act keeps your best time, most pearls and which of its five big pearls you have found.',
    'Each second act has something new. Clams bounce you, higher if you hold jump. Lily pads sink a moment after you land. Rising wind carries you over wide gaps. Stampers rattle before they fall: wait, then run under. In moonlight one jump goes a very long way.',
    'Keep trying and help turns up: springs in a basin, planks over a pit, a bubble after several falls, and a loop that carries you round. Only pushing right earns none of it. After Shell Lagoon’s first act the basin springs want the thumb pulled down once, and a run that used help still records its best time and pearls.',
    'Every machine warns, attacks, then rests open. Snapper: jump over it as it scuttles, then jump or roll into it. Croaker: leave its shadow, hop the ripples, jump on its head. Grinder: stand clear of the marked spots, jump the rolling wheel, then roll into it.',
    'Winch and the pike open two ways. When one hangs high, jump into it. When it squats behind a crest of thorns, wind up and dash into its side. Each hit changes which comes next.',
    'Keep falling at a machine and it slows down, rests longer and then takes one hit fewer. If a machine has rested twice unanswered, simply touching it counts. The Winch and the pike then stop attacking and come down where you are for the rest of that fight.',
  ],
  records: true,
  renew: 'Your run in progress is dropped. Cleared acts, times and pearls stay.',
  restart: (old) => ({ ...initial(), records: structuredClone(old.records), carried: carriedOf(old) }),
  noUndo: true,
  initial,
  valid: (state) => valid(state),
  turn: () => 0,
  move: (state) => state,
  result: () => null,
  render() {
    throw Error('Mount Pearl Rush through its session.');
  },
  mountSession: (root, state, save) => mountPearlRush(root, state, save, art),
};
