import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty } from '../src/library';
import { pinewatch } from '../src/pinewatch';

const game = games.find((g) => g.id === 'pinewatch')!;
const key = 'solo:pinewatch';
function roundTrip(state: unknown) {
  const library = empty();
  library.slots[key] = { state, past: [], at: 100 };
  library.slots['solo:lanes'] = create(
    games.find((g) => g.id === 'lanes')!,
    'solo',
  );
  expect(decode(JSON.stringify(library), games)).toEqual(library);
}

test('Pinewatch opens on the Five Passes atlas in the original solo slot', () => {
  const { state } = create(game, 'solo');
  expect(state).toMatchObject({ version: 2, screen: 'atlas', map: 0, difficulty: 'Normal', battle: null });
  expect(game.result(state, 'solo')).toBeNull();
  roundTrip(state);
});

test('a live ten-wave save is playable, not silently restarted or mistaken for a campaign', () => {
  const old = pinewatch.initial();
  for (const pressed of [{ a: true }, { b: true }, {}]) pinewatch.tick(old, { pressed, held: {} }, 1 / 60);
  expect(old.live).toBe(true);
  expect(game.valid(old, 'solo')).toBe(true);
  expect(game.result(old, 'solo')).toBeNull();
  roundTrip(old);
  for (const version of [null, 1, 2, 3, '2']) expect(game.valid({ ...old, version }, 'solo')).toBe(false);
  const reset = create(game, 'solo', { state: old, at: 0, past: [] });
  expect(reset.state).toEqual(create(game, 'solo').state);
  expect(old.live).toBe(true);
});
