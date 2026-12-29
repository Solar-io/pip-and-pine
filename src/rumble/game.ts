import type { Game } from '../contract';
import { mountRumble } from './session';
import { initial, valid, type RumbleState } from './state';

export const rumble: Game<RumbleState> = {
  id: 'rumble',
  name: 'Rumble Bowl',
  modes: ['solo'],
  blurb: 'Monster trucks, big jumps, big wrecks.',
  minutes: '2 min a race',
  pitch: 'Race a monster truck round big twisting stadium courses. Fly the jumps, take the shortcuts, dodge the fire and the wrecking ball, and beat each town’s boss to win their truck.',
  rules: [
    'Finish in the top three of both heats in a town to reach its final. Win the final to beat the boss, take home their truck and open the next town. If time runs out before you have done at least half the laps, there is no prize or crowd money, and you can race again.',
    'Touch: the gas is held for you. Drag anywhere on the left half to steer, and the truck helps a little to hold the road. On the right, hold low down to slide on the ground or flip in the air, and hold higher up for nitro. Turning the phone pauses the race.',
    'Keyboard: arrows or A and D steer, with a little help holding the road, Space slides or flips, Shift or up is nitro, Escape or P pauses.',
    'Turn into a bend and hold Slide. The longer you keep it going, the harder the push when you straighten up.',
    'In the air, hold Flip until you are the right way up again. A landed flip fills the nitro and pays crowd money; steer hard for a flat spin instead. Flip on the big jumps only: a bad landing rolls the truck.',
    'Gap jumps have a pit of junk cars under them, so hit them at speed. Flying through a fire hoop pays crowd money.',
    'Dodge the red barrels, the flame jets (they spark just before they light), the swinging wrecking ball and the rolling tyre. Any of them wipes you out, and so does a hard blow to the side or a fast crash into a wall. You are back on your wheels in under two seconds, and safe for a moment. Oil spins you round.',
    'Every course has a shortcut, marked by arrows and dashed on the map. It is narrower and has a surprise in it.',
    'The map shows every truck; yours has the white ring. Drive over the parked cars to flatten them for a little nitro. Red cans hold nitro and coins hold money. Mud and water drag you down unless you fly over them.',
    'Prize money and crowd money buy engine, tyre, shock and nitro upgrades in the garage. Your place on the tour is saved, even in the middle of a race.',
  ],
  records: true,
  noUndo: true,
  renew: 'Your money, trucks and upgrades go back to the start. Your best stays on the shelf.',
  initial,
  valid: (state) => valid(state),
  turn: () => 0,
  move: (state) => state,
  result: () => null,
  render() {
    throw Error('Mount Rumble Bowl through its session.');
  },
  mountSession: mountRumble,
};
