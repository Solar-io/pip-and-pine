// Ordinary hits must count: with the nitro empty, rivals could be rammed all race and never wreck.
import { expect, test } from 'bun:test';
import { createRace, step } from '../src/overcrest/sim';
import { eventById, stock } from '../src/overcrest/events';
import type { Pad } from '../src/overcrest/contract';

function scene(id: string) {
  const sim = createRace(eventById(id)!, 'sparrow', stock(), 3);
  sim.traffic.length = 0;
  while (sim.time < 0) step(sim, { steer: 0, drift: false, nitro: false });
  return sim;
}
// Puts the first rival alongside, on the right, and leans on it for a moment.
function lean(sim: ReturnType<typeof scene>, pad: Pad) {
  const [p, r] = sim.racers;
  p.s = 600; p.x = 0; p.vx = 0; p.speed = 30; p.nitro = 0; p.boost = 0; sim.kick = 0;
  for (const other of sim.racers.slice(2)) other.s = 100;
  r.s = 600; r.x = 2.3; r.speed = 30;
  for (let i = 0; i < 12; i++) step(sim, pad);
  for (let i = 0; i < 60; i++) { r.s = p.s + 40; step(sim, { steer: 0, drift: false, nitro: false }); }
}
const into: Pad = { steer: 1, drift: false, nitro: false };

test('two shoves with no nitro wreck a rival at the harbour, three further on', () => {
  for (const [id, needed] of [['harbor-2', 2], ['mesa-3', 3]] as const) {
    const sim = scene(id);
    for (let n = 1; n < needed; n++) {
      lean(sim, into);
      expect(sim.takedowns).toBe(0);
      expect(sim.shout.text).toContain('Hit');
    }
    lean(sim, into);
    expect(sim.takedowns).toBe(1);
  }
});

test('being driven into, without steering back, wrecks nobody', () => {
  const sim = scene('harbor-2');
  for (let n = 0; n < 6; n++) lean(sim, { steer: 0, drift: false, nitro: false });
  expect(sim.takedowns).toBe(0);
});
