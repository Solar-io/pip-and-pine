// Saves written by the five-act build, before every place had two acts. Never regenerate these.
import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { decode } from '../src/library';
import old from './pearl-old-saves.json';

const game = games.find((g) => g.id === 'rush')!;

for (const [name, saved] of Object.entries(old.saves))
  test(`a ${name} save from the five-act build still loads`, () => {
    expect(game.valid(structuredClone(saved), 'solo')).toBe(true);
  });

test('a backup from the five-act build keeps its bests and its medal', () => {
  const lib = decode(JSON.stringify(old.backup), games);
  expect(lib.slots['solo:rush']!.state).toEqual(old.backup.slots['solo:rush'].state as never);
  expect(lib.slots['solo:rush']!.record).toEqual({ best: 5, gold: true });
});
