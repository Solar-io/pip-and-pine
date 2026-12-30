import { afterEach, beforeEach, expect, test } from 'bun:test';
import { autoWaves, WaveClock } from '../src/waves';

const page = globalThis as { window?: unknown };
const before = page.window;
let kept: Map<string, string>;
beforeEach(() => {
  kept = new Map();
  page.window = {
    localStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
    },
  };
});
afterEach(() => {
  // Leave no choice behind for the other suites in this process.
  const clock = new WaveClock();
  if (!clock.auto) clock.toggle();
  if (before === undefined) delete page.window;
  else page.window = before;
});
/** A table where the player has pressed Start and the first wave is over. */
function played(wait?: number) {
  const clock = new WaveClock(wait);
  clock.advance(0, true, false);
  return clock;
}

test('Auto is on by default, but nothing starts at a table until its player has', () => {
  const clock = new WaveClock();
  expect(clock.auto).toBe(true);
  // A new game, or a save reopened between waves, however long it is left alone.
  expect(clock.advance(0, false, true)).toBe(false);
  expect(clock.advance(600000, false, true)).toBe(false);
  expect(clock.seconds).toBe(0);
  expect(clock.rolling).toBe(false);
  // The player presses Start. The next wave follows five real seconds after this one.
  expect(clock.advance(600001, true, false)).toBe(false);
  expect(clock.advance(700000, false, true)).toBe(false);
  expect(clock.rolling).toBe(true);
  expect(clock.seconds).toBe(5);
  expect(clock.advance(704999, false, true)).toBe(false);
  expect(clock.seconds).toBe(1);
  expect(clock.advance(705000, false, true)).toBe(true);
  expect(clock.advance(705001, true, false)).toBe(false);
  expect(clock.seconds).toBe(0);
});

test('Turning Auto off stops the countdown and is remembered; turning it on is too', () => {
  const clock = played();
  clock.advance(1000, false, true);
  expect(clock.seconds).toBe(5);
  clock.toggle();
  expect(clock.advance(900000, false, true)).toBe(false);
  expect(clock.seconds).toBe(0);
  expect(autoWaves()).toBe(false);
  expect(new WaveClock().auto).toBe(false);
  expect([...kept]).toEqual([['pip-and-pine:auto-waves', 'off']]);
  const next = played();
  expect(next.advance(1000, false, true)).toBe(false);
  expect(next.advance(900000, false, true)).toBe(false);
  next.toggle();
  expect(new WaveClock().auto).toBe(true);
  expect(next.advance(900001, false, true)).toBe(false);
  expect(next.advance(905001, false, true)).toBe(true);
});

test('A browser that blocks storage keeps the choice for the visit', () => {
  const blocked = () => { throw Error('blocked'); };
  page.window = { localStorage: { getItem: blocked, setItem: blocked } };
  const clock = new WaveClock();
  expect(clock.auto).toBe(true);
  clock.toggle();
  expect(new WaveClock().auto).toBe(false);
  clock.toggle();
  expect(new WaveClock().auto).toBe(true);
});

test('A menu, an unavailable start or an order gives back the whole wait', () => {
  const clock = played();
  clock.advance(100000, false, true);
  clock.advance(104900, false, true);
  expect(clock.seconds).toBe(1);
  clock.advance(104950, false, false); // a build menu opens
  expect(clock.advance(200000, false, true)).toBe(false);
  expect(clock.seconds).toBe(5);
  clock.advance(204000, false, true);
  clock.reset(); // a tower is sold
  expect(clock.advance(205000, false, true)).toBe(false);
  expect(clock.seconds).toBe(5);
});

test('Quarry Keep can leave longer, because it only builds between waves', () => {
  const clock = played(10000);
  clock.advance(0, false, true);
  expect(clock.seconds).toBe(10);
  expect(clock.advance(9999, false, true)).toBe(false);
  expect(clock.advance(10000, false, true)).toBe(true);
});

test('Paused time is never deducted', () => {
  const clock = played();
  clock.advance(100, false, true);
  clock.pause(1900);
  expect(clock.advance(51000, false, true)).toBe(false);
  expect(clock.seconds).toBe(4);
  expect(clock.advance(54199, false, true)).toBe(false);
  expect(clock.advance(54200, false, true)).toBe(true);
});
