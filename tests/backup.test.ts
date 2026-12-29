import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { BEFORE_UPDATE_KEY, REMIND_AFTER, beforeUpdate, dropBeforeUpdate, keepBeforeUpdate, noteBackup, reminderDue } from '../src/backup';
import { create, decode, empty, portable, slot, step } from '../src/library';

function memory(limit = Infinity) {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > limit) throw Error('quota');
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  };
}

test('every table survives export, wipe and import', () => {
  const book = empty();
  book.mode = 'together';
  for (const game of games) for (const mode of game.modes) book.slots[slot(game.id, mode)] = create(game, mode);
  const chess = games.find((g) => g.id === 'klondike')!;
  book.slots[slot('klondike', 'solo')] = step(chess, create(chess, 'solo'), 'solo', { type: 'draw' });
  const file = portable(book)!.backup;
  const expected = JSON.parse(file);
  const restored = decode(file, games);
  expect(Object.keys(restored.slots)).toHaveLength(Object.keys(book.slots).length);
  expect(restored).toEqual(expected);
  expect(restored.format).toBe('pip-and-pine/1');
});

test('the reminder waits two weeks, and a backup or Later restarts it', () => {
  const s = memory();
  expect(reminderDue(s, false, 1000)).toBe(false);
  expect(s.data.size).toBe(0);
  expect(reminderDue(s, true, 1000)).toBe(false);
  expect(reminderDue(s, true, 1000 + REMIND_AFTER - 1)).toBe(false);
  expect(reminderDue(s, true, 1000 + REMIND_AFTER)).toBe(true);
  noteBackup(s, 1000 + REMIND_AFTER);
  expect(reminderDue(s, true, 1000 + REMIND_AFTER + 1)).toBe(false);
});

test('a new version keeps the old library once, and only once', () => {
  const s = memory();
  keepBeforeUpdate(s, 'old games', '1.0.0');
  keepBeforeUpdate(s, 'newer games', '1.0.0');
  expect(beforeUpdate(s)).toBe('old games');
  keepBeforeUpdate(s, 'newer games', '1.1.0');
  expect(beforeUpdate(s)).toBe('newer games');
  dropBeforeUpdate(s);
  expect(s.data.has(BEFORE_UPDATE_KEY)).toBe(false);
});

test('a full browser never blocks play, and the copy is tried again', () => {
  const s = memory(10);
  keepBeforeUpdate(s, 'x'.repeat(20), '1.0.0');
  expect(s.data.size).toBe(0);
  expect(reminderDue(s, true, 1)).toBe(false);
});
