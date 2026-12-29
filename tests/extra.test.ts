import { test, expect } from 'bun:test';
import { fleet } from '../src/fleet';
import { farkle, farklePoints } from '../src/farkle';
import { peaks, peakScore } from '../src/yacht';

test('Peak Dice scoring distinguishes full house, straights and five of a kind; upper bonus counts', () => {
  expect(peakScore([2, 3, 4, 5, 5], 9)).toBe(30);
  expect(peakScore([5, 4, 3, 2, 6], 10)).toBe(40);
  expect(peakScore([4, 4, 4, 6, 6], 8)).toBe(25);
  expect(peakScore([6, 6, 6, 6, 6], 8)).toBe(0);
  expect(peakScore([6, 6, 6, 6, 6], 11)).toBe(50);
  let s = peaks.initial('solo');
  s.sheets[0] = [3, 6, 9, 12, 15, 18, 0, 0, 0, 0, 0, 0, 0];
  s.sheets[1] = [3, 6, 9, 12, 15, 17, 0, 0, 0, 0, 0, 0, 0];
  expect(peaks.result(s, 'solo')).toContain('98–62');
  s = peaks.initial('solo');
  for (let n = 0; n < 300 && !peaks.result(s, 'solo'); n++) {
    const a = peaks.cpu!({ ...s, sheets: [s.sheets[1 - s.turn], s.sheets[s.turn]] });
    const next = peaks.move(s, a);
    expect(next).not.toBe(s);
    s = next;
    expect(peaks.valid(s, 'solo')).toBe(true);
  }
  expect(peaks.result(s, 'solo')).toBeTruthy();
});
test('Farkle: special rolls, exact scoring subsets, no duplicate selections and hot dice', () => {
  expect(farklePoints([2, 2, 6, 6, 1, 1])).toBe(1500);
  expect(farklePoints([1, 2, 3, 4, 5, 6])).toBe(1500);
  expect(farklePoints([1, 1, 1, 1, 5])).toBe(2050);
  expect(farklePoints([2, 5])).toBe(0);
  const s = { ...farkle.initial('solo'), dice: [1, 1, 1, 5, 5, 5] };
  expect(farkle.move(s, [3, 3])).toBe(s);
  expect(farkle.move(s, 'roll')).toBe(s);
  const hot = farkle.move(s, [0, 1, 2, 3, 4, 5]);
  expect(hot.bank).toBe(1500);
  expect(hot.remaining).toBe(6);
  const end = farkle.move({ ...hot, bank: 5100 }, 'bank');
  expect(farkle.result(end, 'solo')).toContain('win');
  expect(farkle.move(end, 'roll')).toBe(end);
});
test('Fleet Hunt CPU uses only revealed hits and misses and terminates on legal moves', () => {
  let s = fleet.move(fleet.initial('solo'), 'ready');
  expect(fleet.valid(s, 'solo')).toBe(true);
  for (let n = 0; n < 128 && !fleet.result(s, 'solo'); n++) {
    const target = s.seat ? fleet.cpu!(s) : Math.floor(n / 2);
    const next = fleet.move(s, target);
    expect(next).not.toBe(s);
    expect(fleet.valid(next, 'solo')).toBe(true);
    expect(fleet.move({ ...next, seat: s.seat }, target).shots).toEqual(next.shots);
    s = next;
  }
  expect(fleet.result(s, 'solo')).toBeTruthy();
  expect(fleet.move(s, 0)).toBe(s);
  expect(fleet.valid({ ...s, fleets: [[[0]], []] }, 'solo')).toBe(false);
});

test('Fleet Hunt randomizes privately before battle, locks both players before the first shot', () => {
  const initial = fleet.initial('together');
  expect(fleet.move(initial, 0)).toBe(initial);
  const first = fleet.move(initial, 'randomize');
  expect(first.fleets[0]).not.toEqual(initial.fleets[0]);
  expect(first.fleets[1]).toEqual(initial.fleets[1]);
  const passed = fleet.move(first, 'ready');
  expect(passed.seat).toBe(1);
  expect(fleet.valid(passed, 'together')).toBe(true);
  expect(fleet.move(passed, 1)).toBe(passed);
  const second = fleet.move(passed, 'randomize');
  expect(second.fleets[0]).toEqual(first.fleets[0]);
  expect(second.fleets[1]).not.toEqual(first.fleets[1]);
  const ready = fleet.move(second, 'ready');
  expect(ready.seat).toBe(0);
  expect(fleet.valid(ready, 'together')).toBe(true);
  expect(fleet.move(ready, 'randomize')).toBe(ready);
  const shot = fleet.move(ready, 13);
  expect(shot.shots[0]).toEqual([13]);
  expect(fleet.move(shot, 'randomize')).toBe(shot);
  expect(fleet.valid({ ...shot, setup: 'together' }, 'together')).toBe(false);
});
test('Fleet Hunt prior saves stay deployed with identical ship positions', () => {
  const { fleets, shots, seat } = fleet.initial('solo');
  const old = { fleets, shots, seat };
  expect(fleet.valid(old, 'solo')).toBe(true);
  expect(fleet.move(old, 'randomize')).toBe(old);
  expect(fleet.move(old, 22).shots[0]).toEqual([22]);
});
