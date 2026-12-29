import { expect, test } from 'bun:test';
import old from './fuse-old-saves.json';
import { fuse } from '../src/action/fuse';
import { games } from '../src/catalog';
import { decode } from '../src/library';

// Written by the build before the tournament. Never regenerate these.
for (const [name, saved] of Object.entries(old.saves))
  test(`a ${name} save from the one-yard build still loads and plays on`, () => {
    const s = structuredClone(saved) as any;
    expect(fuse.valid(s)).toBe(true);
    for (let i = 0; i < 60; i++) fuse.tick(s, { held: {}, pressed: {} }, 1 / 60);
    expect(fuse.valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  });

test('a backup from the one-yard build keeps its round and its best', () => {
  const lib = decode(JSON.stringify(old.backup), games);
  expect(lib.slots['solo:fuse']).toEqual(old.backup.slots['solo:fuse'] as never);
  expect(lib.slots['solo:fuse']!.record).toEqual({ best: 2, gold: true });
});
