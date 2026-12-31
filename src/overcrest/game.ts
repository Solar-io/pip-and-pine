import type { Game } from '../contract';
import { mountOvercrest } from './session';
import { initial, valid, type OvercrestState } from './state';

export const overcrest: Game<OvercrestState> = {
  id: 'overcrest',
  name: 'Overcrest',
  modes: ['solo'],
  blurb: 'Drift, fly and shove your way over the hills.',
  minutes: '2 min a race',
  pitch: 'A stunt road race across five places, from a seaside town to a volcano island. Drift the bends to fill your nitro, roll off the kickers, spin off the jumps and wreck the rivals who crowd you. Win stars, buy quicker cars and tune them.',
  rules: [
    'The car accelerates by itself. You steer, drift and burn nitro. Events are races (finish in the top three), takedowns (wreck so many rivals) and stunt shows (score points from air tricks). Each pays up to three stars and some credits; the third star of a takedown also needs you never to be wrecked. The green sign at the top of the screen shows your next goal and how close you are.',
    'Bends push you outward. Grip alone cannot hold a sharp bend at speed: you scrape the wall and slow down. Hold Drift and steer into the bend to keep your speed, go a little faster and fill the nitro meter.',
    'The early places are kinder: the car helps you round bends, and nitro gathers as you steer. Nitro also fills from air time, barrel rolls, flat spins, near misses, bottles and takedowns. Tilted kickers at one side of the road roll the car by themselves. A flat ramp taken with nitro burning scores for big air. On a flat ramp, hold Drift and steer in the air to spin; let go so that you land near a full turn, or you lose speed.',
    'Wreck a rival by hitting them: steer into their side or run into their back. It takes two hits at the harbour, three in the middle places and four at the last two. With your nitro burning, or a hard swipe above your usual top speed, one is enough. Running head-on into traffic wrecks you for a moment. A side road entered from its shoulder is quicker than the main one.',
    'Touch: drag your left thumb left and right to steer; hold the lower button on the right for Drift and the upper one for Nitro. Keyboard: arrows or A and D steer; Shift, Z or Down drifts; Space, X or Up burns nitro; Escape or P pauses.',
    'Stars open new places. You start in the Redtail, and rivals always cruise a little slower than the car you bring. Credits buy seventeen more cars and three levels of tuning for each of speed, acceleration, grip and nitro. A race left half run starts again from the grid.',
  ],
  records: true,
  noUndo: true,
  initial: () => initial(),
  valid: (state, mode) => mode === 'solo' && valid(state),
  turn: () => 0,
  move: (state) => state,
  result: () => null,
  render() {
    throw Error('Mount Overcrest through its session.');
  },
  mountSession: (root, state, save) => mountOvercrest(root, state, save),
};
