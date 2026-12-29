import { expect, test } from 'bun:test';
import { brook, brookPlace } from '../src/action/brook';
import { orders, run, start, straight } from '../scripts/brook-balance';

// The rules below this line were settled for routes of the three crossings; saves keep them.
const turns = () => start(false);

function idle(s: ReturnType<typeof brook.initial>, frames: number) {
  for (let i = 0; i < frames; i++) brook.tick(s, { pressed: {}, held: {} }, 1 / 60);
}

test('Brook: new course persists, unknown courses and malformed tags never fall back to classic', () => {
  expect(brook.initial().course).toBe(3);
  const s = JSON.parse(JSON.stringify(turns()));
  expect(s.course).toBe(2);
  expect(brook.valid(s)).toBeTrue();
  for (const course of [null, undefined, 0, 1, 3, 4, '2', true, {}]) expect(brook.valid({ ...s, course })).toBeFalse();
  expect(brook.rulesFor!(s)).not.toBe(brook.rules);
  expect(brook.rulesFor!(s).join(' ')).toContain('diving rafts');
  expect(brook.rulesFor!(brook.initial())).toBe(brook.rules);
  for (const bad of [
    { level: 0 }, { level: 1.5 }, { level: Infinity }, { level: '1' }, { lives: 4 },
    { remaining: 0 }, { remaining: 1.5 }, { remaining: 1201 }, { remaining: null },
    { remaining: 1200, mail: 1 }, { remaining: 1, lives: 0 }, { mail: 7 }, { camp: 130 },
  ]) expect(brook.valid({ ...s, ...bad })).toBeFalse();
  delete s.camp;
  expect(brook.valid(s)).toBeFalse();
  delete s.course;
  expect(brook.valid(s)).toBeFalse();
  delete s.remaining;
  delete s.level;
  expect(brook.valid(s)).toBeTrue();
  idle(s, 1);
  expect(Object.hasOwn(s, 'course')).toBeFalse();
  expect(brook.rulesFor!(s).join(' ')).toContain('five lives');
});

test('Brook: straight-through openings no longer peak on Lantern Run', () => {
  expect([0, 1, 5].map(mail => straight(mail, true).length)).toEqual([13, 8, 45]);
  const [first, second, last] = [0, 1, 5].map(mail => straight(mail).length);
  expect(first).toBeLessThan(30);
  expect(second).toBeLessThan(8);
  expect(last).toBeLessThan(8);
});

test('Brook: all delivery orders have forgiving openings at varied phases, without losing lives', () => {
  for (const order of orders) for (const phase of [0, 27, 97, 243, 422, 563, 773]) {
    const r = run(order, phase);
    expect([order, phase, r.level, r.mail, r.lives]).toEqual([order, phase, 2, 0, 3]);
  }
});

test('Brook: home, both return camps and dry banks are safe at every stage', () => {
  for (const level of [1, 5, 9]) for (let mail = 0; mail < 7; mail++) {
    for (const [row, x] of [[11, 220], [7, 60], [7, 420], [4, 220]]) {
      const s = { ...turns(), row, x, mail, level, remaining: 600 };
      idle(s, 300);
      expect([s.row, s.x, s.lives]).toEqual([row, x, 3]);
    }
  }
});

test('Brook: three timed lives, respawns freeze the clock, the terminal frame stays put', () => {
  const s = turns();
  expect(s.lives).toBe(3);
  const budget = s.remaining!;
  expect(budget).toBeGreaterThan(600);
  idle(s, budget - 1);
  expect([s.lives, s.remaining]).toEqual([3, 1]);
  idle(s, 1);
  expect([s.lives, s.remaining, s.row]).toEqual([2, budget, 11]);
  idle(s, 19);
  expect(s.remaining).toBe(budget);
  idle(s, budget * 2 + 19);
  expect(s.lives).toBe(0);
  expect(brook.result(s)).toBeTruthy();
  const terminal = structuredClone(s);
  idle(s, 90);
  expect(s).toEqual(terminal);
  expect(turns().lives).toBe(3);
  expect(brook.valid(s)).toBeTrue();
  expect(brook.status(s)).toContain('0s');
  expect(brook.result(s)).toContain('Level 1');
  const fresh = turns();
  expect([fresh.level, fresh.remaining, fresh.mail, fresh.lives, fresh.time]).toEqual([1, 1200, 0, 3, 0]);
});

test('Brook: final frame awards a stamp but cannot charge twice for a crash', () => {
  const finish = { ...turns(), mail: 3, x: 420, row: 0, dir: -13, leap: 0.01, remaining: 1, time: 21 };
  expect(brook.valid(finish)).toBeTrue();
  idle(finish, 1);
  expect([finish.level, finish.mail, finish.row, finish.lives, finish.time, finish.remaining]).toEqual([2, 0, 11, 3, 0, 960]);
  expect(brook.result(finish)).toBeNull();
  const crash = { ...turns(), row: 6, mail: 1, time: 1.2, remaining: 1, camp: 420 };
  idle(crash, 1);
  expect([crash.lives, crash.row, crash.x, crash.camp, crash.remaining]).toEqual([2, 7, 420, 0, 1140]);
  expect(brook.valid(crash)).toBeTrue();
});

test('Brook: a timeout during a queued hop consumes the camp and clears the queue', () => {
  const s = { ...turns(), camp: 60, remaining: 2 };
  for (const pressed of [{ up: true }, { right: true }]) brook.tick(s, { pressed, held: {} }, 1 / 60);
  expect([s.lives, s.row, s.x, s.camp, s.queue, s.leap]).toEqual([2, 7, 60, 0, [], 0]);
  idle(s, 19);
  expect(brook.valid(JSON.parse(JSON.stringify(s)))).toBeTrue();
});

test('Brook: replay every tick, restore in flight and continue past the star to the speed cap', () => {
  const order = [0, 1, 2];
  const replay = run(Array(6).fill(order).flat(), 0);
  expect(replay.stamps.length).toBe(18);
  const taps = new Map(replay.taps);
  let s = turns();
  for (let frame = 0; frame < replay.frame; frame++) {
    const key = taps.get(frame);
    brook.tick(s, { pressed: key ? { [key]: true } : {}, held: {} }, 1 / 60);
    if (frame % 29 === 5) s = JSON.parse(JSON.stringify(s));
    expect(brook.valid(s)).toBeTrue();
    expect(brook.result(s)).toBeNull();
    if (replay.stamps.includes(frame + 1)) {
      expect(s.row).toBe(11);
      expect(s.lives).toBe(3);
      expect(brook.status(s).includes('★')).toBe(s.level! >= 3);
    }
  }
  expect([s.level, s.mail, s.remaining]).toEqual([7, 0, 720]);
});

test('Brook: all six orders remain possible at the cap and the schedule stops tightening', () => {
  for (const order of orders) for (const phase of [0, 27, 97]) {
    for (const level of [5, 6, 7, 8, 9]) {
      const r = run(order, phase, level);
      expect([order, phase, level, r.level, r.lives]).toEqual([order, phase, level, level + 1, 3]);
    }
  }
  const normal = run(orders[0], 0, 5);
  expect(run(orders[0], 0, 6).taps).not.toEqual(normal.taps);
  expect(run(orders[0], 0, 125).taps).toEqual(normal.taps);
});

test('Brook: restart after a diving raft restores the same stamp, advances the schedule and leaves time to choose', () => {
  const s = { ...turns(), level: 5, row: 2, x: 60, time: 4.1 / 1.24, mail: 3, remaining: 120, camp: 60 };
  idle(s, 1);
  expect([s.row, s.x, s.lives, s.mail, s.remaining]).toEqual([7, 60, 2, 3, 600]);
  const time = s.time;
  idle(s, 19);
  expect(s.time).toBeGreaterThan(time);
  expect(s.remaining).toBe(600);
  expect(brook.valid(s)).toBeTrue();
});

test('Brook: a letter that runs out of time says so', () => {
  const s = { ...turns(), row: 6, remaining: 1, time: 1.2 };
  const words: string[] = [];
  const pen: any = new Proxy({}, { get: (_, key) => key === 'fillText' ? (text: string) => words.push(text) : key === 'createLinearGradient' || key === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true });
  brook.tick(s, { held: {}, pressed: {} }, 1 / 60);
  brook.paint(pen, s);
  expect([s.lives, words.includes('Out of time')]).toEqual([2, true]);
  expect(brook.valid(s)).toBeTrue();
  for (let i = 0; i < 150; i++) brook.tick(s, { held: {}, pressed: {} }, 1 / 60);
  expect(Object.hasOwn(s, 'late')).toBeFalse();
});

test('Brook: the clock waits while a new hazard card is up, until the first hop', () => {
  const s = brook.initial();
  s.level = 1;
  let level = 1;
  while (!brookPlace(s).news) s.level = ++level;
  s.remaining = 600;
  for (let i = 0; i < 300; i++) brook.tick(s, { held: {}, pressed: {} }, 1 / 60);
  expect(s.remaining).toBe(600);
  brook.tick(s, { held: {}, pressed: { left: true } }, 1 / 60);
  for (let i = 0; i < 30; i++) brook.tick(s, { held: {}, pressed: {} }, 1 / 60);
  expect(s.remaining).toBeLessThan(600);
});
