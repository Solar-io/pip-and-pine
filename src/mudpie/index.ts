import type { Game } from '../contract';
import { type Mudpie, initial, restart, valid } from './model';
import { mountMudpie } from './session';

export const mudpie: Game<Mudpie> = {
  id: 'mudpie',
  name: 'Mudpie Derby',
  modes: ['solo'],
  blurb: 'Four little trucks, one muddy field, a pie to win.',
  minutes: '1–2 min a race',
  pitch: 'Race three rivals round six dirt circuits you can see from end to end, with short cuts, rocks, ice and plenty of ways to roll over. Slide through the bends, spend your winnings in the garage and take the Golden Pie.',
  rules: [
    'Four trucks race three laps round a field that is always in full view. Yours is the yellow one with the arrow over it. Points go 10, 7, 4 and 2, and the most points after six races wins the season and the Golden Pie. If the flag falls before you have done at least half the laps, that race gives you no points or prize money.',
    'Touch: push your left thumb the way you want to go and the truck turns to face it. The gas is automatic. The right half of the screen has two big zones, Drift and Nitro, and you can slide a thumb from one to the other. The pause card offers a steering wheel instead, and gas by hand. Turning the phone pauses the race.',
    'Keyboard: left and right arrows or A and D steer, Space slides, X or Shift is nitro, down brakes and backs up, up is gas when it is not automatic, Escape or P pauses.',
    'Sliding is how you win. Going into a bend, hold Drift and keep turning. The ring round your truck fills, and when it turns gold let go: you shoot out of the corner. Let go too soon and there is no boost; hold too long and you meet the barrier.',
    'Mud halves your speed and water takes your grip. Ramps throw you clear of both. Teal bottles top up nitro, coins are worth 5 each, and crates only slow you down. Painted arrows on the ground shove you forward. Shoving is allowed.',
    'You can be tipped over. Hit a rock or a log at speed and you roll; black ice and oil spin you round; so can a hard knock, a fast smack into the barrier or a crooked landing. It costs a couple of seconds and then you drive on. Go round, or slow down. Better parts take harder knocks.',
    'Every circuit has a short cut: look for the arrows at a fork and take the narrow lane across. The other three drive their own way. Marl is quick and wild, Juniper is tidy, and Biscuit wanders after every bottle.',
    'Prize money buys engine, tyres, shocks and nitro, four steps each, and you keep them for good. Win a season and the next one runs the circuits the other way round against quicker rivals. Lose one and you try again with the truck you have built.',
  ],
  records: true,
  noUndo: true,
  initial,
  valid: (state): state is Mudpie => valid(state),
  turn: () => 0,
  move: (state) => state,
  result: () => null,
  restart,
  renew: 'Your season, money and parts go back to the start. Your lap records stay.',
  render() {
    throw Error('Mount Mudpie Derby through its session.');
  },
  mountSession: mountMudpie,
};
