// The first race through the real keys and the real thumb, by somebody slow and inexact.
import { expect, test } from 'bun:test';
import { STEP } from '../src/trucks';
import { events, ME } from '../src/rumble/career';
import * as mapping from '../src/rumble/input'; // whole module, so the race tests also run against older tunings
import { startHeat, trackOf } from '../src/rumble/race';
import { drive, novice, rig, type Hand, type Rig } from './rumble-hands';

const first = events[0];
const runs = (hand: Hand) => Array.from({ length: 12 }, (_, i) => drive(first, novice(hand, i + 1)));

for (const [hand, ahead] of [['keys', 6], ['touch', 9]] as const)
  test(`a first-timer on ${hand} gets round the first race in time, and usually not last`, () => {
    const all = runs(hand);
    expect(all.filter((r) => r.finished).length).toBeGreaterThanOrEqual(11);
    expect(all.filter((r) => r.finished && r.place < 6).length).toBeGreaterThanOrEqual(ahead);
  }, 600_000);

const stuck: Record<string, (io: Rig) => void> = {
  nothing: () => {},
  'left key': (io) => io.key('ArrowLeft', true),
  'right key': (io) => io.key('ArrowRight', true),
  'thumb held left': (io) => io.thumb(-60),
  'thumb held right': (io) => io.thumb(60),
  'left, slide and nitro': (io) => (io.key('ArrowLeft', true), io.key('Space', true), io.key('ShiftLeft', true)),
};
test('doing nothing or holding something down still never finishes, at any event', () => {
  for (const event of events)
    for (const [name, hold] of Object.entries(stuck)) expect([event.id, name, drive(event, (_e, _h, io) => hold(io)).finished]).toEqual([event.id, name, false]);
}, 600_000);

/** A truck at speed on the start straight, nose a little off the road. */
function cruising(off = 0.6) {
  const truck = startHeat(first, { engine: 0, tyres: 0, shocks: 0, nitro: 0 }).race.trucks[ME];
  const heading = truck.heading + off;
  Object.assign(truck, { heading, vx: Math.cos(heading) * 26, vy: Math.sin(heading) * 26 });
  return { track: trackOf(first), truck };
}

test('help is only lent to somebody steering with both hands, and never against a clear turn', () => {
  const io = rig();
  try {
    const at = cruising();
    const read = (seconds: number) => {
      let out = io.pads.read(STEP, at);
      for (let t = STEP; t < seconds; t += STEP) out = io.pads.read(STEP, at);
      return out;
    };
    expect(read(2)).toMatchObject({ steer: 0, help: 0 }); // nobody there
    io.key('ArrowLeft', true); // the way back to the road
    expect(read(0.6).help).toBe(0); // one key is not enough
    io.key('ArrowLeft', false);
    io.key('ArrowRight', true);
    read(0.05);
    io.key('ArrowRight', false);
    io.key('ArrowLeft', true);
    read(0.3);
    io.key('ArrowLeft', false);
    const eased = read(0.3);
    expect(eased.help).toBeGreaterThan(0.3);
    expect(eased.steer).toBeLessThan(-0.1); // hands off, it eases back toward the road
    io.key('ArrowRight', true);
    expect(read(0.6).steer).toBeCloseTo(mapping.lock(26), 5); // a clear turn away is left alone
    io.key('ArrowRight', false);
    expect(read(5)).toMatchObject({ steer: 0, help: 0 }); // and it dozes off
  } finally {
    io.close();
  }
});

test('the wheel is calmer at speed, but Slide gets all of it', () => {
  const io = rig();
  try {
    const at = cruising(0);
    io.key('ArrowRight', true);
    let steer = 0;
    for (let n = 0; n < 60; n++) steer = io.pads.read(STEP, at).steer;
    expect(steer).toBeLessThan(0.6);
    io.key('Space', true);
    expect(io.pads.read(STEP, at).steer).toBe(1);
  } finally {
    io.close();
  }
});
