import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { decode, empty, create, slot } from '../src/library';
import { personalBest } from '../src/records';
import { EVENTS, eventById } from '../src/overcrest/events';
import { buy, initial, settle, upgrade, valid, welcome, type OvercrestState } from '../src/overcrest/state';
import { CARS, CAR_IDS } from '../src/overcrest/cars';
import { DRAFTS } from '../src/overcrest/render/drafts';
import { DRAFTS_TWO } from '../src/overcrest/render/drafts-two';

const game = games.find((g) => g.id === 'overcrest')!;
function career() {
  const s = initial();
  for (const id of ['harbor-1', 'harbor-2']) settle(s, eventById(id)!, 3, 1);
  expect(buy(s, 'badger')).toBe(true);
  expect(upgrade(s, 'grip')).toBe(true);
  s.event = 'mesa-1';
  return s;
}

test('a career in progress is accepted and survives a backup', () => {
  const s = career();
  expect(valid(initial())).toBe(true);
  expect(valid(s)).toBe(true);
  expect(game.valid(s, 'solo')).toBe(true);
  expect(game.valid(s, 'together')).toBe(false);
  const book = empty();
  book.slots[slot('overcrest', 'solo')] = { ...create(game, 'solo'), state: s };
  expect(decode(JSON.stringify(book), games)).toEqual(book);
  expect(personalBest(game, s)).toEqual({ best: 6, gold: false });
});

test('tampering is refused', () => {
  const bad: ((s: any) => void)[] = [
    (s) => (s.extra = 1),
    (s) => delete s.event,
    (s) => (s.kind = 'overcrest-2'),
    (s) => (s.credits = -1),
    (s) => (s.credits = 1e12),
    (s) => (s.credits = 1.5),
    (s) => (s.car = 'comet'), // not owned
    (s) => (s.owned = ['badger']), // the first car is never lost
    (s) => s.owned.push('badger'),
    (s) => s.owned.push('rocket'),
    (s) => (s.upgrades.comet = { speed: 1, accel: 0, grip: 0, nitro: 0 }),
    (s) => (s.upgrades.badger.grip = 4),
    (s) => (s.upgrades.badger.wings = 1),
    (s) => delete s.upgrades.badger.speed,
    (s) => (s.stars['harbor-1'] = 4),
    (s) => (s.stars['harbor-1'] = 0),
    (s) => (s.stars['moon-1'] = 3),
    (s) => (s.stars['ember-3'] = 3), // not yet open
    (s) => (s.event = 'ember-1'),
    (s) => (s.event = 'nowhere'),
    (s) => (s.stars = []),
  ];
  for (const spoil of bad) {
    const s = structuredClone(career()) as OvercrestState;
    spoil(s);
    expect([String(spoil), valid(s)]).toEqual([String(spoil), false]);
  }
});

test('buying and tuning cost credits, and a repeat win pays less than a first', () => {
  const s = initial();
  expect(buy(s, 'comet')).toBe(false);
  expect(upgrade(s, 'speed')).toBe(false);
  const first = settle(s, EVENTS[0], 3, 0);
  expect(settle(s, EVENTS[0], 3, 0)).toBeLessThan(first);
  settle(s, EVENTS[0], 1, 0);
  expect(s.stars['harbor-1']).toBe(3);
});

// As saved before the Redtail: the Sparrow was the car everyone had.
const before = (): OvercrestState => ({
  kind: 'overcrest-1', credits: 4100, car: 'badger', owned: ['sparrow', 'badger'],
  upgrades: { sparrow: { speed: 2, accel: 0, grip: 1, nitro: 0 }, badger: { speed: 0, accel: 0, grip: 1, nitro: 0 } },
  stars: { 'harbor-1': 3, 'harbor-2': 3 }, event: 'mesa-1',
});

test('a new player starts in the Redtail and can buy the Sparrow', () => {
  const s = initial();
  expect([s.car, s.owned, CARS.redtail.price]).toEqual(['redtail', ['redtail'], 0]);
  s.credits = CARS.sparrow.price;
  expect(buy(s, 'sparrow')).toBe(true);
  expect(valid(s)).toBe(true);
});

test('an older career loads, gains the Redtail and loses nothing', () => {
  const old = before();
  expect(valid(old)).toBe(true);
  const book = empty();
  book.slots[slot('overcrest', 'solo')] = { ...create(game, 'solo'), state: old };
  expect(decode(JSON.stringify(book), games)).toEqual(book);
  const now = welcome(structuredClone(old));
  expect(now).toEqual({ ...before(), owned: ['redtail', 'sparrow', 'badger'] });
  expect(valid(now)).toBe(true);
  expect(welcome(structuredClone(now))).toEqual(now);
});

test('the garage sells all eighteen, cheapest first, each drawn as it was drafted', () => {
  expect(CAR_IDS.length).toBe(18);
  const prices = CAR_IDS.map((id) => CARS[id].price);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
  const drafts = [...DRAFTS, ...DRAFTS_TWO];
  expect(CAR_IDS.filter((id) => CARS[id].draft).sort() as string[]).toEqual(drafts.map((d) => d.body).sort());
  for (const d of drafts) {
    const car = CARS[d.body as keyof typeof CARS];
    expect([car.name, car.paint, car.trim]).toEqual([d.name, d.paint, d.trim]);
  }
});
