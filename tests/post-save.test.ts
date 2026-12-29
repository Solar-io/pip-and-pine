import { expect, test } from 'bun:test';
import { current, retired, valid } from '../src/post/save';
import { game, holding, move, placed } from './post-kit';
import { engine } from '../src/post/engine';

test('old Switchback Post saves of every version are accepted and marked retired', () => {
  for (const old of [{ deck: [0], log: [] }, { version: 2 }, { version: 3, teams: [] }]) {
    expect([retired(old), valid(old, 'solo'), current(old, 'solo')]).toEqual([true, true, false]);
  }
  expect(valid({ version: 2, log: 'x'.repeat(100_000) }, 'solo')).toBe(false);
  for (const junk of [null, 7, 'x', [], { version: 4 }, { version: 5 }]) expect(valid(junk, 'solo')).toBe(false);
});

test('new saves survive a round trip through JSON at every stage', () => {
  const chosen = holding([[10, 0, 0], [30, 0, 0]], '7');
  const done = move(holding([[64, 64, 60], [30, 0, 0]], '5'), 'w2:5').state;
  for (const s of [engine.create('solo'), game(4), chosen, done, holding([[1, 0, 0], [1, 0, 0]], '3')]) {
    expect(current(JSON.parse(JSON.stringify(s)), 'solo')).toBe(true);
    expect(current(s, 'together')).toBe(false);
  }
});

test('damaged or edited saves are refused', () => {
  const base = placed([[10, 0, 0], [30, 0, 0]]);
  expect(current(base, 'solo')).toBe(true);
  const damage: [string, (s: any) => void][] = [
    ['stage', (s) => (s.stage = 'sail')],
    ['level', (s) => (s.level = 'expert')],
    ['wins above games', (s) => (s.record = { games: 0, wins: 1 })],
    ['seat', (s) => (s.seat = 2)],
    ['one player', (s) => s.players.pop()],
    ['same animal', (s) => (s.players[1].piece = s.players[0].piece)],
    ['unknown animal', (s) => (s.players[0].piece = 'cat')],
    ['two couriers only', (s) => s.players[0].pawns.pop()],
    ['off the board', (s) => (s.players[0].pawns[0] = 65)],
    ['part square', (s) => (s.players[0].pawns[0] = 1.5)],
    ['friends stacked', (s) => (s.players[0].pawns = [10, 10, 0])],
    ['friends stacked at the start', (s) => (s.players[0].pawns = [1, 1, 0])],
    ['rivals stacked', (s) => (s.players[1].pawns[0] = 10)],
    ['missing card', (s) => s.deck.pop()],
    ['extra card', (s) => s.deck.push('12')],
    ['unknown card', (s) => (s.deck[0] = '6')],
    ['card without a choice', (s) => (s.card = s.deck.shift())],
    ['choice without a card', (s) => (s.stage = 'choose')],
    ['early winner', (s) => (s.winner = 0)],
    ['done without a winner', (s) => (s.stage = 'done')],
    ['unfinished winner', (s) => Object.assign(s, { stage: 'done', winner: 0 })],
    ['finished but playing', (s) => (s.players[0].pawns = [64, 64, 64])],
    ['negative turns', (s) => (s.turns = -1)],
    ['huge log', (s) => (s.log = Array(41).fill('a'))],
    ['markup object', (s) => (s.log = [{ html: '<b>' }])],
    ['no players', (s) => (s.players = null)],
  ];
  const accepted = damage.filter(([, spoil]) => {
    const copy = structuredClone(base);
    spoil(copy);
    return current(copy, 'solo');
  });
  expect(accepted.map(([what]) => what)).toEqual([]);
});

test('a waiting choice with no legal move is refused', () => {
  const s = placed([[1, 0, 0], [30, 0, 0]], '4');
  s.card = s.deck.shift()!;
  s.stage = 'choose';
  expect(current(s, 'solo')).toBe(false);
});
