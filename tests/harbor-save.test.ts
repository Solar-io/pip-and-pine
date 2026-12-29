import { expect, test } from 'bun:test';
import { current, retired, valid } from '../src/harbor/save';
import type { State } from '../src/harbor/types';
import { engine, game, own, roll } from './harbor-kit';

test('old Harbor saves of every version are accepted and marked retired', () => {
  for (const old of [{ mode: 'solo', stage: 'sail' }, { version: 2 }, { version: 3, stage: 'done' }]) {
    expect([retired(old), valid(old, 'solo'), current(old, 'solo')]).toEqual([true, true, false]);
  }
  expect(valid({ version: 2, log: 'x'.repeat(100_000) }, 'solo')).toBe(false);
  for (const junk of [null, 7, 'x', [], { version: 4 }, { version: 5 }]) expect(valid(junk, 'solo')).toBe(false);
});

test('new saves survive a round trip through JSON', () => {
  for (const s of [engine.create('solo'), game(4), roll(game(), 2, 4).state]) {
    expect(current(JSON.parse(JSON.stringify(s)), 'solo')).toBe(true);
    expect(current(s, 'together')).toBe(false);
  }
});

test('damaged or edited saves are refused', () => {
  const base = own(game(), 0, 1, 3);
  expect(current(base, 'solo')).toBe(true);
  const damage: [string, (s: any) => void][] = [
    ['stage', (s) => (s.stage = 'sail')],
    ['auction without one', (s) => (s.stage = 'auction')],
    ['reply without an offer', (s) => (s.stage = 'reply')],
    ['debt without a debt', (s) => (s.stage = 'debt')],
    ['39 lots', (s) => s.lots.pop()],
    ['seat', (s) => (s.seat = 2)],
    ['negative cash', (s) => (s.players[0].cash = -1)],
    ['part dollars', (s) => (s.players[0].cash = 1.5)],
    ['owner', (s) => (s.lots[1].owner = 3)],
    ['owned tax', (s) => (s.lots[4].owner = 0)],
    ['six houses', (s) => (s.lots[1].houses = 6)],
    ['uneven', (s) => (s.lots[1].houses = 2)],
    ['built and pledged', (s) => Object.assign(s.lots[1], { houses: 1, mortgaged: true })],
    ['short deck', (s) => s.decks.fund.pop()],
    ['repeated card', (s) => (s.decks.bottle[0] = s.decks.bottle[1])],
    ['pass held twice', (s) => (s.players[0].passes = ['fund'])],
    ['huge log', (s) => (s.log = Array(41).fill('a'))],
    ['long line', (s) => (s.log = ['a'.repeat(201)])],
    ['markup object', (s) => (s.log = [{ html: '<b>' }])],
    ['same piece', (s) => (s.players[1].piece = s.players[0].piece)],
    ['round', (s) => (s.round = 71)],
    ['winners mid-match', (s) => (s.winners = [0])],
    ['jailed elsewhere', (s) => (s.players[0].jail = 1)],
    ['no players', (s) => (s.players = null)],
  ];
  expect(
    damage
      .filter(([, hurt]) => {
        const s: State = structuredClone(base);
        hurt(s);
        return current(s, 'solo');
      })
      .map(([label]) => label),
  ).toEqual([]);
});
