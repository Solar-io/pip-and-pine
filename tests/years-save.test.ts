import { expect, test } from 'bun:test';
import { current, retired, valid } from '../src/years/save';
import type { State } from '../src/years/types';
import { engine, game, on, play, seeded, spins } from './years-kit';

test('old Orchard saves are accepted and marked retired', () => {
  for (const old of [{ mode: 'solo', stage: 'travel' }, { version: 2 }]) {
    expect([retired(old), valid(old, 'solo'), current(old, 'solo')]).toEqual([true, true, false]);
  }
  expect(valid({ version: 2, log: 'x'.repeat(100_000) }, 'solo')).toBe(false);
  for (const junk of [null, 7, 'x', [], { version: 3 }, { version: 4 }, { version: 5 }])
    expect(valid(junk, 'solo')).toBe(false);
});

function house() {
  return play(on(40, 3), { type: 'spin' }, seeded(3)).state;
}

test('damaged or edited saves are refused', () => {
  const offered = play(game(), { type: 'road', to: 12 }).state;
  const picking = on(23, 3);
  picking.deck = [20, ...picking.deck.filter((c) => c !== 20)];
  const pick = play(picking, { type: 'spin' }, spins(1)).state;
  const bases = { spin: on(40, 3), house: house(), career: offered, pick };
  for (const s of Object.values(bases)) expect(current(structuredClone(s), 'solo')).toBe(true);
  expect(Object.entries(bases).map(([, s]) => s.stage)).toEqual(['spin', 'house', 'career', 'pick']);

  const damage: [keyof typeof bases, string, (s: any) => void][] = [
    ['spin', 'stage', (s) => (s.stage = 'sail')],
    ['spin', 'seat', (s) => (s.seat = 3)],
    ['spin', 'negative cash', (s) => (s.players[0].cash = -1)],
    ['spin', 'part dollars', (s) => (s.players[0].cash = 1.5)],
    ['spin', 'off the road', (s) => (s.players[0].at = 110)],
    ['spin', 'way away from a fork', (s) => (s.players[0].way = 41)],
    ['spin', 'career twice', (s) => (s.players[1].career = s.players[0].career)],
    ['spin', 'no career late on', (s) => (s.players[0].career = null)],
    ['spin', 'house twice', (s) => (s.players[0].house = s.players[1].house = 2)],
    ['spin', 'five children', (s) => (s.players[0].children = 5)],
    ['spin', 'place without arriving', (s) => (s.players[1].place = 1)],
    ['spin', 'shared place', (s) => s.players.slice(1).forEach((p: any) => Object.assign(p, { at: 109, place: 1 }))],
    ['spin', 'bad keepsake', (s) => (s.players[0].keepsakes = [200])],
    ['spin', 'too many keepsakes', (s) => (s.players[0].keepsakes = Array(101).fill(2))],
    ['spin', 'short deck', (s) => s.deck.pop()],
    ['spin', 'repeated card', (s) => (s.deck[0] = s.deck[1])],
    ['spin', 'offer while spinning', (s) => (s.offer = [1])],
    ['spin', 'card while spinning', (s) => (s.card = 20)],
    ['spin', 'long log', (s) => (s.log = Array(41).fill('a'))],
    ['spin', 'markup object', (s) => (s.log = [{ html: '<b>' }])],
    ['spin', 'same driver', (s) => (s.players[1].piece = s.players[0].piece)],
    ['spin', 'winners mid-match', (s) => (s.winners = [0])],
    ['spin', 'road away from a fork', (s) => (s.stage = 'road')],
    ['spin', 'done too soon', (s) => (s.stage = 'done')],
    ['spin', 'no players', (s) => (s.players = null)],
    ['house', 'taken house', (s) => (s.players[1].house = s.offer[0])],
    ['house', 'two houses', (s) => s.offer.pop()],
    ['career', 'degree career at the market', (s) => (s.offer[0] = 11)],
    ['career', 'no offer', (s) => (s.offer = [])],
    ['pick', 'wrong card', (s) => (s.card = 0)],
  ];
  expect(
    damage
      .filter(([base, , hurt]) => {
        const s: State = structuredClone(bases[base]);
        hurt(s);
        return current(s, 'solo');
      })
      .map(([, label]) => label),
  ).toEqual([]);
});

test('a reload keeps the dealt choices and never spins again', () => {
  const s = house();
  const loaded = JSON.parse(JSON.stringify(s));
  expect(loaded).toEqual(s);
  const none = () => {
    throw Error('spun again');
  };
  expect(engine.options(loaded).houses).toEqual(s.offer);
  expect(engine.act(loaded, { type: 'house', house: null }, none).state.stage).toBe('spin');
});
