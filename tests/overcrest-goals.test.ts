// What the goal sign says during a race, for every kind of event.
import { expect, test } from 'bun:test';
import { EVENTS, eventById, stock } from '../src/overcrest/events';
import { aim, cheer, shortGoal } from '../src/overcrest/goals';
import { createRace, met, stars, type Sim } from '../src/overcrest/sim';

const race = (id: string, now: Partial<Sim> = {}) => Object.assign(createRace(eventById(id)!, 'sparrow', stock(), 1), now);
// The player with exactly `ahead` rivals in front.
const placed = (ahead: number) => {
  const sim = race('harbor-1');
  sim.racers.forEach((r, i) => (r.s = i === 0 ? 500 : i <= ahead ? 600 : 400));
  return sim;
};

test('a race counts the cars still to pass, then asks for more, then to hold on', () => {
  expect([5, 3, 2, 1, 0].map((ahead) => {
    const { stars, text, count, unit } = aim(placed(ahead));
    return [stars, text, count, unit];
  })).toEqual([
    [0, 'Finish in the top 3', '3', 'to pass'],
    [0, 'Finish in the top 3', '1', 'to pass'],
    [1, 'Finish in the top 2', '1', 'to pass'],
    [2, 'Finish 1st', '1', 'to pass'],
    [3, 'Stay in 1st place', '1st', 'right now'],
  ]);
  expect(cheer(placed(2), 1)).toMatchObject({ text: 'Finish in the top 3', count: '3rd', unit: 'place' });
});

test('a brawl counts wrecks towards the next goal', () => {
  expect([0, 1, 2, 3].map((takedowns) => aim(race('mesa-3', { takedowns })))).toEqual([
    { stars: 0, text: 'Wreck 2 rivals', count: '0/2', unit: 'wrecked', share: 0 },
    { stars: 0, text: 'Wreck 2 rivals', count: '1/2', unit: 'wrecked', share: 0.5 },
    { stars: 1, text: 'Wreck 3 rivals', count: '2/3', unit: 'wrecked', share: 2 / 3 },
    { stars: 2, text: 'Wreck 5, don’t get wrecked', count: '3/5', unit: 'wrecked', share: 0.6 },
  ]);
  expect(cheer(race('mesa-3', { takedowns: 2 }), 1)).toMatchObject({ text: 'Wreck 2 rivals', count: '2/2', share: 1 });
});

test('once wrecked, the sign stops asking for a third star that cannot be won', () => {
  expect(aim(race('mesa-3', { takedowns: 1, crashes: 1 })).text).toBe('Wreck 2 rivals');
  expect(aim(race('mesa-3', { takedowns: 3, crashes: 1 }))).toMatchObject({ stars: 2, text: '2 goals done!', count: '3' });
  // All five in hand is still not safe: a wreck before the line would lose the star.
  expect(aim(race('mesa-3', { takedowns: 5 }))).toMatchObject({ stars: 3, text: 'Now don’t get wrecked!', count: '5/5' });
  expect(aim(race('mesa-3', { takedowns: 5, crashes: 1 })).stars).toBe(2);
});

test('a stunt show counts points', () => {
  expect(aim(race('harbor-3', { score: 1000 }))).toEqual({ stars: 0, text: 'Score 2,500 from air tricks', count: '1,000', unit: 'points', share: 0.4 });
  expect(aim(race('harbor-3', { score: 6000 }))).toEqual({ stars: 3, text: 'All 3 goals done!', count: '6,000', unit: 'points', share: 1 });
});

test('goals met on the road are only stars at the line', () => {
  const sim = race('mesa-3', { takedowns: 3 });
  expect([met(sim), stars(sim)]).toEqual([2, 0]);
  sim.racers[0].finished = 90;
  expect(stars(sim)).toBe(2);
});

test('every goal is short enough to stay on one line of a narrow phone', () => {
  for (const event of EVENTS) for (const n of [1, 2, 3]) expect(shortGoal(event, n).length).toBeLessThanOrEqual(27);
});
