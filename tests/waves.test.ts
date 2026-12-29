import { expect, test } from 'bun:test';
import { WaveClock } from '../src/waves';

test('manual is the default; auto waits five real seconds and fires once', () => {
  const clock = new WaveClock();
  expect(clock.advance(100000, true)).toBe(false);
  expect(clock.seconds).toBe(0);
  clock.toggle();
  expect(clock.advance(101000, true)).toBe(false);
  expect(clock.seconds).toBe(5);
  expect(clock.advance(105999, true)).toBe(false);
  expect(clock.seconds).toBe(1);
  expect(clock.advance(106000, true)).toBe(true);
  expect(clock.advance(106001, false)).toBe(false);
  expect(clock.seconds).toBe(0);
});

test('auto respects unavailable starts, early launch, new waves and cancellation', () => {
  const clock = new WaveClock();
  clock.toggle();
  expect(clock.advance(0, false)).toBe(false);
  expect(clock.advance(99999, false)).toBe(false);
  expect(clock.seconds).toBe(0);
  clock.advance(100000, true);
  clock.advance(104000, false);
  expect(clock.advance(200000, true)).toBe(false);
  expect(clock.seconds).toBe(5);
  clock.toggle();
  expect(clock.advance(300000, true)).toBe(false);
  expect(clock.seconds).toBe(0);
});

test('paused time is never deducted and there is no hidden auto setting on a new run', () => {
  const clock = new WaveClock();
  clock.toggle();
  clock.advance(100, true);
  clock.pause(1900);
  expect(clock.advance(51000, true)).toBe(false);
  expect(clock.seconds).toBe(4);
  expect(clock.advance(54199, true)).toBe(false);
  expect(clock.advance(54200, true)).toBe(true);
  expect(new WaveClock().auto).toBe(false);
});
