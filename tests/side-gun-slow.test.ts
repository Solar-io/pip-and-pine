// The ride from its start to the Ore Hog's end, played badly, with the lives, checkpoints
// and Continue the game really gives. The first stage is the yardstick.
import { expect, test } from 'bun:test';
import { frame } from '../src/side/camera';
import { campaign, slow, slowest } from './side-gun-clumsy';

const screens = { one: frame(393, 852), two: frame(1032, 1290) };
const seeds = Array.from({ length: 20 }, (_, i) => i + 1);

for (const two of [false, true]) {
  const screen = two ? screens.two : screens.one;
  const who = two ? 'two slow players' : 'a slow player';
  test(`${who} can finish the whole ride, great machine and all, within three tries`, () => {
    for (const seed of seeds) {
      const out = campaign('rattler', seed, two, screen, slow);
      expect([seed, out.cleared, out.runs <= 3]).toEqual([seed, true, true]);
    }
  }, 120000);
  test(`${two ? 'two of the slowest' : 'the slowest player'} gets there in the end`, () => {
    for (const seed of seeds) expect([seed, campaign('rattler', seed, two, screen, slowest).cleared]).toEqual([seed, true]);
  }, 120000);
}
