// The balance of Overcrest, proved by drivers who only see what is on the screen.
import { describe, expect, test } from 'bun:test';
import type { CarId, PlaceId } from '../src/overcrest/contract';
import { EVENTS, eventById, stock, type Levels } from '../src/overcrest/events';
import { createRace, step } from '../src/overcrest/sim';
import { TRACKS, PLACES } from '../src/overcrest/tracks';
import { casual, driver, holdLeft, holdRight, idle, mash, run } from './overcrest-bots';

const tuned = (n: number): Levels => ({ speed: n, accel: n, grip: n, nitro: n });
// What a player could reasonably be driving on arrival at each place.
const garage: Record<PlaceId, [CarId, Levels]> = {
  harbor: ['redtail', stock()],
  mesa: ['badger', tuned(1)],
  lantern: ['kestrel', tuned(1)],
  glacier: ['lynx', tuned(2)],
  ember: ['comet', tuned(2)],
};
const seeds = [1, 2, 3, 4, 5, 6];

test('the same seed and thumbs give the same race; another seed does not', () => {
  const race = (seed: number) => {
    const sim = createRace(EVENTS[0], 'redtail', stock(), seed), bot = driver();
    for (let i = 0; i < 60 * 30; i++) step(sim, bot(sim));
    return JSON.stringify(sim);
  };
  expect(race(5)).toBe(race(5));
  expect(race(5)).not.toBe(race(6));
});

describe.each(EVENTS)('$id $name', (event) => {
  const [car, levels] = garage[event.place];
  test('doing nothing or leaning one way never earns a star', () => {
    for (const bot of [idle, holdLeft, holdRight]) for (const seed of seeds.slice(0, 2)) expect(run(event, bot, car, levels, seed).stars).toBe(0);
  });
  // The opening events are there to be won: rivals cruise below your top speed, and there are few bends to lose it in.
  test.skipIf(['harbor-1', 'harbor-2', 'mesa-1'].includes(event.id))('a driver who never drifts or boosts does not win', () => {
    const got = seeds.map((seed) => run(event, driver({ drift: false, nitro: false }), car, levels, seed).stars);
    // Hitting rivals wrecks them without nitro, so a brawl can be scraped that way, never swept.
    if (event.kind === 'takedown') expect(got.filter((n) => n === 3).length).toBeLessThanOrEqual(1);
    // Traffic can gift one.
    else expect(got.filter(Boolean).length).toBeLessThanOrEqual(1);
  });
  test('a skilled driver in a fitting car wins', () => {
    const results = seeds.map((seed) => run(event, driver(), car, levels, seed));
    expect(results.filter((r) => r.stars).length).toBeGreaterThanOrEqual(4);
    // Rivals came within reach. One wrecked early is left behind, so not on every road.
    if (event.kind === 'race') expect(results.filter((r) => r.contact > 20).length).toBeGreaterThanOrEqual(4);
  });
});

test('a first-time player with slow thumbs can win the opening event', () => {
  const wins = seeds.filter((seed) => run(EVENTS[0], driver({ lag: 12 }), 'redtail', stock(), seed).stars).length;
  expect(wins).toBeGreaterThanOrEqual(3);
});

test('a skilled driver can still win the last places in the car everyone starts with', () => {
  for (const id of ['glacier-1', 'ember-1', 'ember-3'])
    expect(seeds.filter((seed) => run(eventById(id)!, driver(), 'redtail', stock(), seed).stars).length).toBeGreaterThanOrEqual(4);
});

test.each(PLACES)('drifting is clearly quicker than grip on %s', (place) => {
  const [car, levels] = garage[place];
  const event = EVENTS.find((e) => e.place === place && e.kind === 'race')!;
  // Alone on an empty road, so that only the driving differs. Both use whatever nitro they earn.
  const alone = (drift: boolean) => {
    const sim = createRace(event, car, levels, 1), bot = driver({ drift });
    sim.racers.length = 1;
    sim.rivals = [];
    sim.traffic = [];
    for (let i = 0; i < 60 * 240 && !sim.racers[0].finished; i++) step(sim, bot(sim));
    return sim.racers[0].finished;
  };
  expect(alone(true)).toBeLessThan(alone(false) * 0.95);
});

test('a side road entered from its shoulder gets there sooner', () => {
  const cut = TRACKS.harbor.shortcuts[0];
  const reach = (x: number) => {
    const sim = createRace(EVENTS[0], 'redtail', stock(), 1);
    sim.time = 0;
    sim.traffic = [];
    sim.racers.length = 1;
    sim.rivals = [];
    Object.assign(sim.racers[0], { s: cut.from - 5, x, speed: 40 });
    let taken = false;
    while (sim.racers[0].s < cut.to) {
      step(sim, { steer: 0, drift: false, nitro: false });
      taken ||= sim.racers[0].shortcut === 0;
    }
    return { taken, time: sim.time };
  };
  const side = reach(cut.side * 6), road = reach(0);
  expect([side.taken, road.taken]).toEqual([true, false]);
  expect(side.time).toBeLessThan(road.time * 0.95);
});

test('a jump spun to a full turn pays; a half turn costs speed', () => {
  const fly = (yaw: number) => {
    const sim = createRace(EVENTS[2], 'redtail', stock(), 1);
    sim.time = 0;
    Object.assign(sim.racers[0], { air: true, y: 0.01, vy: -1, yaw, speed: 40 });
    step(sim, { steer: 0, drift: false, nitro: false });
    return { score: sim.score, speed: sim.racers[0].speed };
  };
  expect(fly(2 * Math.PI)).toEqual({ score: 1500, speed: 40 });
  expect(fly(Math.PI).score).toBe(0);
  expect(fly(Math.PI).speed).toBeLessThan(25);
});

test('head-on traffic wrecks, and the car comes back', () => {
  const sim = createRace(EVENTS[0], 'redtail', stock(), 1);
  sim.time = 0;
  sim.traffic = [{ s: 60, x: 0, speed: -15, type: 'van', paint: '#fff', wrecked: 0 }];
  Object.assign(sim.racers[0], { s: 40, x: 0, speed: 40 });
  const coast = () => step(sim, { steer: 0, drift: false, nitro: false });
  for (let i = 0; i < 60 && !sim.racers[0].wrecked; i++) coast();
  expect(sim.racers[0].wrecked).toBeGreaterThan(0.9);
  for (let i = 0; i < 150; i++) coast();
  expect(sim.racers[0].wrecked).toBe(0);
  expect(sim.racers[0].speed).toBeGreaterThan(20);
});

// One car alone on an empty straight.
function alone(speed: number) {
  const sim = createRace(EVENTS[0], 'redtail', stock(), 1);
  sim.time = 0;
  sim.racers.length = 1;
  sim.rivals = [];
  sim.traffic = [];
  Object.assign(sim.racers[0], { s: 20, speed });
  return sim;
}

test('leaning on the wall costs speed, but the car is thrown clear and never crawls', () => {
  const sim = alone(43);
  for (let i = 0; i < 180; i++) step(sim, { steer: 1, drift: false, nitro: false });
  expect(sim.racers[0].speed).toBeLessThan(36);
  expect(sim.racers[0].speed).toBeGreaterThan(28);
  const kerb = TRACKS.harbor.sections[0].width ?? 16;
  for (let i = 0; i < 240 && !sim.cues.includes('scrape'); i++) step(sim, { steer: 1, drift: false, nitro: false });
  const touched = sim.racers[0].x;
  for (let i = 0; i < 30; i++) step(sim, { steer: 0, drift: false, nitro: false });
  expect(touched).toBeCloseTo(kerb / 2 - 1.1, 0);
  expect(sim.racers[0].x).toBeLessThan(touched - 0.8);
});

// The family on a phone: late, jerky thumbs.
const family = Array.from({ length: 12 }, (_, i) => i + 1);
test('a clumsy first-timer usually reaches the podium at the harbor', () => {
  const got = family.map((seed) => run(EVENTS[0], casual(seed), 'redtail', stock(), seed).stars);
  expect(got.filter((n) => n > 0).length).toBeGreaterThanOrEqual(8);
});
test.each(['harbor-2', 'harbor-3'])('the first-timer can earn something at %s, not usually all of it', (id) => {
  const got = family.map((seed) => run(eventById(id)!, casual(seed), 'redtail', stock(), seed).stars);
  expect(got.filter((n) => n > 0).length).toBeGreaterThanOrEqual(2);
  expect(got.filter((n) => n === 3).length).toBeLessThanOrEqual(6);
});
test.each(['harbor-1', 'harbor-2', 'harbor-3'])('holding the nitro button and nothing else wins nothing at %s', (id) => {
  for (const seed of family) expect(run(eventById(id)!, mash, 'redtail', stock(), seed).stars).toBe(0);
});
test.each(['harbor-1', 'harbor-2', 'harbor-3'])('a skilled driver can still take all three stars at %s', (id) => {
  expect(family.filter((seed) => run(eventById(id)!, driver(), 'redtail', stock(), seed).stars === 3).length).toBeGreaterThanOrEqual(3);
});

test('nitro makes the car faster and runs out', () => {
  const sim = alone(43);
  sim.racers[0].nitro = 1;
  const burn = (seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) step(sim, { steer: 0, drift: false, nitro: true });
    return sim.racers[0];
  };
  expect(burn(2).speed).toBeGreaterThan(50);
  expect(burn(2).nitro).toBe(0);
  expect(burn(1).boost).toBe(0);
});
