import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create } from '../src/library';

const game = (id: string) => games.find((g) => g.id === id)!;
/** New game on a saved run: what was being played goes, what was earned stays. */
const again = (id: string, state: unknown) => {
  const g = game(id);
  expect(g.valid(state, 'solo')).toBe(true);
  const next = create(g, 'solo', { state, past: [], at: 0 }).state;
  expect(g.valid(next, 'solo')).toBe(true);
  return next;
};

test('New game drops the run in a side-scroller and keeps what was opened and found', () => {
  expect(again('tansy', { kind: 'tansy-1', at: 'meadow', done: ['meadow'], secret: false, seals: { meadow: 3 }, lives: 2, acorns: 7, power: 'small', stocked: false, run: { level: 'meadow', checkpoint: true } }))
    .toEqual({ kind: 'tansy-1', at: 'meadow', done: ['meadow'], secret: false, seals: { meadow: 3 }, lives: 5, acorns: 0, power: 'small', stocked: true, run: null, bag: [], shield: false, clears: 0, visits: 0, visitor: null, falls: null, taken: [] });
  expect(again('rustwood', { kind: 'rustwood-1', cleared: ['sawmill'], clean: ['sawmill'], run: { stage: 'sawmill', post: 0, lives: 1, weapon: 'fan', continued: true } }))
    .toEqual({ kind: 'rustwood-1', cleared: ['sawmill'], clean: ['sawmill'], run: null });
  const records = { lagoon: { time: 4000, pearls: 20, big: 3 } };
  expect(again('rush', { kind: 'rush-1', records, run: { act: 'lagoon', post: 0, time: 47, big: 0, helped: false } })).toEqual({ kind: 'rush-1', records, run: null, carried: 1 });
});
test('New game drops a climb in Thunderbell and keeps the best one', () => {
  const run = { fighter: 'marlow', order: ['yew', 'bo', 'rook', 'nils', 'pepper', 'tika'], rung: 2, rounds: [1, 0], continued: false, lost: false };
  expect(again('thunderbell', { kind: 'thunderbell-1', mode: 'solo', best: 7, clean: true, run, versus: null }))
    .toEqual({ kind: 'thunderbell-1', mode: 'solo', best: 7, clean: true, run: null, versus: null });
});
