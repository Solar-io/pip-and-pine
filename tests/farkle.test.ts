import { expect, test } from 'bun:test';
import { pig } from '../src/dice';
import { farkle, rememberPine } from '../src/farkle';
import { create, decode, empty, step } from '../src/library';
import type { Game } from '../src/contract';

function rolling<T>(faces: number[], play: () => T) {
  const old = Math.random;
  let n = 0;
  Math.random = () => (faces[n++] - 0.5) / 6;
  try {
    return play();
  } finally {
    Math.random = old;
  }
}

function restore(game: Game, state: unknown) {
  const key = `solo:${game.id}`;
  const book = empty();
  book.slots[key] = { ...create(game, 'solo'), state };
  return decode(JSON.stringify(book), [game]).slots[key].state;
}

test('Farkle: keep the actual faces apart across rolls, clear hot dice on the next throw', () => {
  const first = { ...farkle.initial('solo'), dice: [5, 2, 4, 1, 2, 4] };
  const a = farkle.move(first, [0, 3]);
  expect(a.kept).toEqual([5, 1]);
  expect(a.rest).toEqual([2, 4, 2, 4]);
  expect(first.dice).toEqual([5, 2, 4, 1, 2, 4]);
  const b = rolling([3, 3, 3, 5], () => farkle.move(a, 'roll'));
  expect(b.kept).toEqual(a.kept);
  expect(b.rest).toBeUndefined();
  const hot = farkle.move(b, [0, 1, 2, 3]);
  expect(hot.kept).toEqual([5, 1, 3, 3, 3, 5]);
  expect(hot.bank).toBe(500);
  expect(hot.remaining).toBe(6);
  expect(restore(farkle, hot)).toEqual(hot);
  const again = rolling([1, 2, 2, 4, 6, 6], () => farkle.move(hot, 'roll'));
  expect(again.kept).toEqual([]);
  expect(again.bank).toBe(500);
});

test('Farkle: legacy saves lack faces; preserve a real miss without making it playable', () => {
  const old = { points: [50, 100], turn: 1, dice: [], bank: 350, remaining: 3, bust: false };
  expect(restore(farkle, old)).toEqual(old);
  const miss = rolling([2, 2, 6], () => step(farkle, { ...create(farkle, 'solo'), state: old }, 'solo', 'roll'));
  expect(miss.past).toEqual([]);
  expect(miss.state).toMatchObject({ miss: [2, 2, 6], dice: [], turn: 0, bank: 0, remaining: 6, bust: true });
  expect(restore(farkle, miss.state)).toEqual(miss.state);
  const passed = miss.state as ReturnType<typeof farkle.initial>;
  expect(farkle.move(passed, [0])).toBe(passed);
  for (const miss of [[1], [], [6, 6, 6], [3, 3, 2, 2, 4, 6, 4], ['2']])
    expect(farkle.valid({ ...farkle.initial('solo'), bust: true, miss }, 'solo')).toBe(false);
  for (const patch of [{ kept: [5, 1, 1, 1] }, { kept: [0] }, { rest: [1, 8, 2] }, { rest: [1] }, { miss: [2] }])
    expect(farkle.valid({ ...old, ...patch }, 'solo')).toBe(false);
});

test('Pig: a bounded roll trail survives resume, then resets on one or hold', () => {
  const old = { scores: [8, 5], seat: 0, round: 12, last: 6 };
  expect(restore(pig, old)).toEqual(old);
  let s = { ...pig.initial('solo'), round: 12, last: 6 };
  for (const n of [2, 3, 5, 4, 6, 2]) s = rolling([n], () => pig.move(s, 'roll'));
  expect(s.trail).toEqual([2, 3, 5, 4, 6, 2]);
  expect(restore(pig, s)).toEqual(s);
  for (const trail of [[2, 2, 2, 2, 2, 2, 2], [1, 2], [3], ['2'], [9, 2], null])
    expect(pig.valid({ ...s, trail }, 'together')).toBe(false);
  const bust = rolling([1], () => pig.move(s, 'roll'));
  expect(bust).toMatchObject({ seat: 1, round: 0, last: 1 });
  expect(bust.trail).toBeUndefined();
  expect(pig.move(s, 'hold').trail).toBeUndefined();
  expect(restore(pig, bust)).toEqual(bust);
});

test('Farkle: one bounded Pine recap survives human rolls and reload, but never passes to the opponent', () => {
  const pine = { ...farkle.initial('solo'), turn: 1 as const, remaining: 3, bank: 300 };
  const human = rememberPine(pine, farkle.move(pine, 'bank'));
  expect(human.lastPine).toEqual({ kind: 'bank', amount: 300 });
  const rolled = rolling([1, 2, 3, 4, 4, 6], () => rememberPine(human, farkle.move(human, 'roll')));
  const kept = rememberPine(rolled, farkle.move(rolled, [0]));
  expect(restore(farkle, kept)).toEqual(kept);
  expect(kept.lastPine).toEqual(human.lastPine);
  expect(rememberPine(kept, farkle.move(kept, 'bank')).lastPine).toBeUndefined();
  const failed = rolling([2, 3, 4], () => rememberPine(pine, farkle.move(pine, 'roll')));
  expect(failed.lastPine).toEqual({ kind: 'bust', amount: 300 });
  expect(restore(farkle, failed)).toEqual(failed);
  expect(farkle.valid(human, 'together')).toBeFalse();
  for (const lastPine of [null, 'Pine won', 2, {}, {kind:'bank', amount:0}, {kind:'bank', amount:350},
    {kind:'bust', amount:-50}, {kind:'bust', amount:51}, {kind:'bust', amount:Number.MAX_VALUE},
    {kind:'bank', amount:300, text:'unsafe'}, {kind:'win', amount:300}]) {
    expect(farkle.valid({ ...human, lastPine }, 'solo')).toBeFalse();
  }
  expect(farkle.valid({ ...pine, lastPine: human.lastPine }, 'solo')).toBeFalse();
});
