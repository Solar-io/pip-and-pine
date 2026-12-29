import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { checkpoint, create, decode, empty } from '../src/library';
import { bestLabel } from '../src/records';
import { carryOn, complete, initial, lose, route, unlocked, valid, type TansyState } from '../src/side/hop/state';

const tansy = games.find((g) => g.id === 'tansy')!;
const clear = (s: TansyState, level: string, more = {}) => complete(s, { level, power: 'small', seals: 0, secret: false, ...more });

test('the map opens road by road, and the hidden exit opens a way round', () => {
  const s = initial();
  expect([unlocked(s, 'meadow'), unlocked(s, 'hollow'), unlocked(s, 'moon')]).toEqual([true, false, false]);
  clear(s, 'meadow');
  expect([unlocked(s, 'hollow'), unlocked(s, 'house'), unlocked(s, 'canopy')]).toEqual([true, true, false]);
  clear(s, 'hollow', { secret: true, seals: 5 });
  expect(unlocked(s, 'moon')).toBeTrue();
  expect(route(s, 'meadow', 'moon')).toEqual(['hollow', 'moon']);
  clear(s, 'moon');
  expect(unlocked(s, 'marsh')).toBeTrue();
  expect(route(s, 'meadow', 'keep')).toEqual([]);
  expect(valid(s)).toBeTrue();
});

test('lives run out, and Continue keeps the map and seals', () => {
  const s = initial();
  clear(s, 'meadow', { seals: 3 });
  s.run = { level: 'hollow', checkpoint: true };
  for (let i = 0; i < 5; i++) lose(s);
  expect([s.lives, s.run] as unknown[]).toEqual([0, { level: 'hollow', checkpoint: true }]);
  // Without a mailbox reached, the run is over.
  const short = { ...s, lives: 1, run: { level: 'hollow', checkpoint: false } };
  lose(short);
  expect(short.run).toBeNull();
  expect(valid(s)).toBeTrue();
  carryOn(s);
  expect([s.lives, s.done, s.seals] as unknown[]).toEqual([5, ['meadow'], { meadow: 3 }]);
});

test('untrusted saves are refused unless every field is possible', () => {
  const good = initial();
  expect(valid(good)).toBeTrue();
  const bad: Record<string, unknown>[] = [
    { kind: 'other' },
    { at: 'keep' },
    { at: '<img>' },
    { done: ['keep'] },
    { done: ['meadow', 'meadow'] },
    { done: 'meadow' },
    { secret: true },
    { seals: { meadow: 8 } },
    { seals: { nowhere: 1 } },
    { seals: [] },
    { lives: -1 },
    { lives: 100 },
    { acorns: 1.5 },
    { power: 'star' },
    { stocked: 1 },
    { run: { level: 'keep', checkpoint: false } },
    { run: { level: 'meadow', checkpoint: false, extra: 1 } },
    { run: 'meadow' },
    { extra: true },
  ];
  for (const change of bad) expect([change, valid({ ...good, ...change })]).toEqual([change, false]);
  for (const value of [null, 0, 'x', [], {}]) expect(valid(value)).toBeFalse();
});

test('progress survives a backup, and the seal count is the shelf record through a new game', () => {
  const state = initial();
  clear(state, 'meadow', { seals: 7 });
  state.run = { level: 'hollow', checkpoint: true };
  const book = empty();
  book.slots['solo:tansy'] = checkpoint(tansy, create(tansy, 'solo'), state);
  const loaded = decode(JSON.stringify(book), games).slots['solo:tansy'];
  expect(loaded.state).toEqual(state);
  expect(bestLabel('tansy', loaded.record!)).toBe('Best 3 seals');
  const fresh = create(tansy, 'solo', loaded);
  // Cleared levels and seals are unlocks: New game keeps them and drops the run.
  expect([fresh.state, fresh.record]).toEqual([{ ...initial(), done: state.done, seals: state.seals }, { best: 3, gold: false }]);
  book.slots['solo:tansy'] = { ...loaded, state: { ...state, lives: 500 } };
  expect(() => decode(JSON.stringify(book), games)).toThrow();
});
