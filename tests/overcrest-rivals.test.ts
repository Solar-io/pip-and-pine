// Rivals are other cars to look at, always a little slower than yours.
import { expect, test } from 'bun:test';
import { CAR_IDS } from '../src/overcrest/cars';
import { EVENTS, MAX_LEVEL, stock } from '../src/overcrest/events';
import { createRace, handling, step } from '../src/overcrest/sim';

const tuned = { speed: MAX_LEVEL, accel: MAX_LEVEL, grip: MAX_LEVEL, nitro: MAX_LEVEL };

test('no rival out in front ever cruises as fast as your car will go', () => {
  for (const event of EVENTS)
    for (const [car, levels] of [['redtail', stock()], ['redtail', tuned], ['dragonfly', stock()]] as const) {
      const sim = createRace(event, car, levels, 3), top = handling(car, levels).top;
      let quickest = 0;
      // You are held on the line, so nobody is chasing: this is each rival's own pace.
      for (let i = 0; i < 60 * 20; i++) {
        Object.assign(sim.racers[0], { s: 0, x: 0, speed: 0 });
        sim.traffic = [];
        sim.calls = [];
        step(sim, { steer: 0, drift: false, nitro: false });
        quickest = Math.max(quickest, ...sim.racers.slice(1).map((r) => r.speed));
      }
      expect([event.id, car, quickest < top, quickest > top * 0.85]).toEqual([event.id, car, true, true]);
    }
});

test('every field is five other cars, and between them the events show all eighteen', () => {
  for (const car of CAR_IDS)
    for (const event of EVENTS) {
      const field = createRace(event, car, stock(), 1).racers.slice(1).map((r) => r.car);
      expect([field.length, new Set(field).size, field.includes(car)]).toEqual([5, 5, false]);
    }
  expect(new Set(EVENTS.flatMap((e) => e.rivals)).size).toBe(18);
});
