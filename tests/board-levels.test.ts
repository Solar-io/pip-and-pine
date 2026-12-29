import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty, step, undo } from '../src/library';

// Opening replies captured on the untagged boards before adding strengths.
const openings: [string, number | string, number | string][] = [
  ['four', 3, 3], ['reversi', 19, 34], ['checkers', 2787, 1178], ['morris', 0, 9],
  ['gomoku', 84, 71], ['dots', 0, 1], ['chess', 'e2e4', 'g8f6'],
];
const game = (id: string) => games.find(g => g.id === id)!;
const choose = (level: unknown) => ({ type: 'strength', level });

for (const [id, opening, original] of openings) {
  const g = game(id);
  test(`${id}: choose before play, restore pending CPU and undo to the selected level`, () => {
    const start = create(g, 'solo');
    expect(start.state).toMatchObject({ level: 'easy' });
    for (const level of ['easy', 'normal', 'hard']) {
      const ready = step(g, start, 'solo', choose(level));
      expect(ready.state).toMatchObject({ level });
      const pending = step(g, ready, 'solo', opening);
      const book = empty(), key = `solo:${id}`;
      book.slots[key] = pending;
      const loaded = decode(JSON.stringify(book), games).slots[key];
      expect(loaded).toEqual(pending);
      expect(g.move(loaded.state, choose('normal'))).toBe(loaded.state);
      const a = g.cpu!(loaded.state);
      expect(a).toBe(g.cpu!(pending.state));
      if (level === 'hard') expect(a).toBe(original);
      const reply = step(g, loaded, 'solo', a);
      expect(reply).not.toBe(loaded);
      expect(reply.state).toMatchObject({ level });
      expect(g.valid(reply.state, 'solo')).toBe(true);
      expect(g.move(reply.state, choose(level === 'easy' ? 'hard' : 'easy'))).toBe(reply.state);
      expect(undo(reply).state).toEqual(ready.state);
    }
  });
  test(`${id}: Together and legacy v1 stay untagged, original reply preserved`, () => {
    const old = g.initial('together');
    expect(old).not.toHaveProperty('level');
    expect(g.move(old, choose('easy'))).toBe(old);
    const pending = g.move(old, opening);
    expect(g.valid(pending, 'solo')).toBe(true);
    expect(g.cpu!(pending)).toBe(original);
    const reply = g.move(pending, original);
    expect(reply).not.toHaveProperty('level');
    expect(g.valid(reply, 'together')).toBe(true);
    expect(g.valid(reply, 'solo')).toBe(true);
    const fresh = g.initial('solo');
    expect(g.valid(fresh, 'together')).toBe(false);
    expect(g.move(fresh, choose('easy'))).toBe(fresh);
    for (const value of ['Easy', '', 'medium', null, true, 1, [], {}, undefined]) {
      expect(g.move(fresh, choose(value))).toBe(fresh);
      expect(g.valid({ ...fresh, level: value }, 'solo')).toBe(false);
    }
    for (const seed of [null, '3', -1, 2 ** 32, 4.5, NaN, undefined])
      expect(g.valid({ ...fresh, seed }, 'solo')).toBe(false);
    for (const bad of [{ ...old, level: 'easy' }, { ...old, seed: 3 }, { ...fresh, extra: true },
      { ...fresh, cells: pending.cells }, { ...fresh, history: pending.history }])
      expect(g.valid(bad, 'solo')).toBe(false);
  });
}

test('a bad opening preference in Undo invalidates the backup, not the replay rules', () => {
  const book = empty(), g = game('four');
  const round = step(g, create(g, 'solo'), 'solo', 3);
  book.slots['solo:four'] = round;
  expect(decode(JSON.stringify(book), games)).toEqual(book);
  round.past[0] = { ...(round.past[0] as object), level: 'expert' };
  expect(() => decode(JSON.stringify(book), games)).toThrow();
});

test('same-seat continuations survive JSON and keep the level until the human decision', () => {
  for (const [id, moves] of [
    ['reversi', [19,18,17,9,1,0,26,2,10,11,3,4,8,16,37,12,5,6]],
    ['dots', [0,20,4,21]],
    ['morris', [0,8,1,9,4,3,6,10]],
  ] as const) {
    const g = game(id);
    for (const level of ['easy', 'normal', 'hard']) {
      let round = step(g, create(g, 'solo'), 'solo', choose(level));
      for (const a of moves) round = step(g, round, 'solo', a);
      const book = empty(), key = `solo:${id}`;
      book.slots[key] = round;
      const saved = decode(JSON.stringify(book), games).slots[key];
      expect(saved.state).toMatchObject({ turn: 1, level });
      const next = step(g, saved, 'solo', g.cpu!(saved.state));
      expect(next).not.toBe(saved);
      expect(next.past).toEqual(saved.past);
      expect(next.state).toMatchObject({ level });
      expect(g.valid(next.state, 'solo')).toBe(true);
    }
  }
});
