// Saves written by the one-map build, before the far shore. Never regenerate these.
import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { decode } from '../src/library';
import old from './tansy-old-saves.json';

const game = games.find((g) => g.id === 'tansy')!;

for (const [name, saved] of Object.entries(old.saves))
  test(`a ${name} save from the one-map build still loads`, () => {
    expect(game.valid(structuredClone(saved), 'solo')).toBe(true);
  });

test('a finished backup from the one-map build keeps its seals and its medal', () => {
  const slot = decode(JSON.stringify(old.backup), games).slots['solo:tansy']!;
  expect(slot.state).toEqual(old.backup.slots['solo:tansy'].state as never);
  expect(slot.record).toEqual({ best: 27, gold: true });
});
