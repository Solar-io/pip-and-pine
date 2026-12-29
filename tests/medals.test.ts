import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { trial, medalEarned } from '../src/medals';

test('each real-time game has a distinct optional challenge and none award on opening', () => {
  const titles = new Set<string>();
  for (const g of games) {
    const t = trial(g.id);
    expect(!!t).toBe(!!(g.cabinet || g.records));
    if (!t) continue;
    titles.add(t.title);
    expect(t.goal.length).toBeGreaterThan(12);
    expect(medalEarned(g.cabinet ?? g, g.initial('solo'))).toBe(false);
  }
  expect(titles.size).toBe(21);
});

test('Brook: gold for two full levels at game over; keep the classic rule for earlier saves', () => {
  const cart = games.find((g) => g.id === 'brook')!.cabinet!;
  const level = { ...cart.initial(), course: 2, level: 3, mail: 0, lives: 1 };
  expect(trial('brook')!.goal).toContain('level 3');
  expect(medalEarned(cart, level)).toBe(false);
  expect(medalEarned(cart, { ...level, lives: 0, level: 2 })).toBe(false);
  expect(medalEarned(cart, { ...level, lives: 0 })).toBe(true);
  const classic = { row: 11, x: 220, dir: 0, queue: [], leap: 0, wait: 0, time: 30, fx: [], lives: 4, mail: 7, camp: 0 };
  expect(trial('brook', classic)!.goal).toContain('4 lives');
  expect(medalEarned(cart, classic)).toBe(true);
  expect(medalEarned(cart, { ...classic, lives: 3 })).toBe(false);
});

test('fast finishes need first place; a slower win stays a win without gold', () => {
  const cart = games.find((g) => g.id === 'rally')!.cabinet!;
  const s = { ...cart.initial(), time: 62, distance: 2880, next: 36 };
  s.rivals[0].distance = 2882;
  expect(medalEarned(cart, s)).toBe(false);
  s.rivals[0].distance = 2879;
  expect(medalEarned(cart, s)).toBe(true);
  s.time = 65;
  expect(medalEarned(cart, s)).toBe(false);
  expect(cart.result(s)).toContain('1st');
});

test('a perfect defense is judged only after the last enemy leaves play', () => {
  for (const [id, waves] of [
    ['lanes', 8],
    ['pinewatch', 10],
    ['quarry', 9],
  ] as const) {
    const cart = games.find((g) => g.id === id)!.cabinet!;
    const waveKey = id === 'lanes' ? 'night' : 'wave',
      lifeKey = id === 'lanes' ? 'hp' : 'lives';
    const s = { ...cart.initial(), [waveKey]: waves, live: true };
    expect(medalEarned(cart, s)).toBe(false);
    s.live = false;
    expect(medalEarned(cart, s)).toBe(true);
    s[lifeKey]--;
    expect(medalEarned(cart, s)).toBe(false);
  }
});

test('Tall Water: gold needs Old Tom and the whole voyage', () => {
  const cart = games.find((g) => g.id === 'angler')!.cabinet!;
  const s = { ...cart.initial(), phase: 'won', stage: 6, tom: true };
  expect(medalEarned(cart, s)).toBe(true);
  expect(medalEarned(cart, { ...s, tom: false })).toBe(false);
  expect(medalEarned(cart, { ...s, phase: 'lost' })).toBe(false);
});
