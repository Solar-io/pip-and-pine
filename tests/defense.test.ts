import { test, expect } from 'bun:test';
import { pinewatch as watch } from '../src/pinewatch';
import { lanes } from '../src/lanes';
import { quarry, routes } from '../src/quarry';
import { plans, play } from '../scripts/quarry-balance';
import { climb } from '../src/climb';
import type { Cabinet, Keys } from '../src/contract';
const tick = <S>(game: Cabinet<S>, s: S, k: Keys = {}) => game.tick(s, { held: k, pressed: k }, 1 / 60);
for (const game of [watch, lanes, quarry, climb] as Cabinet[])
  test(`${game.name} loads a stable starting session and refuses malformed saves`, () => {
    const s = game.initial();
    expect(game.valid(s)).toBe(true);
    expect(game.result(s)).toBeNull();
    for (const bad of [null, 123, {}, [], { ...s, hp: -1, lives: -1 }]) expect(game.valid(bad)).toBe(false);
  });

test('Pinewatch survives ten waves using three kinds of towers and restores the live boss wave', () => {
  let s = watch.initial();
  let most = 0,
    boss = false;
  tick(watch, s, { b: true });
  expect(s.wave).toBe(0);
  for (let n = 1; n <= 10; n++) {
    for (const i of [2, 6, 4, 1, 3, 7, 5, 0]) {
      s.selected = i;
      s.choice = [0, 2, 0, 1, 2, 1, 0, 1][i];
      for (let j = 0; j < 3; j++) tick(watch, s, { a: true });
    }
    tick(watch, s, { b: true });
    expect(s.wave).toBe(n);
    for (let i = 0; i < 6000 && s.live && !watch.result(s); i++) {
      tick(watch, s);
      most = Math.max(most, s.enemies.length);
      if (!boss && s.enemies.some((m) => m.kind === 3)) {
        boss = true;
        s = JSON.parse(JSON.stringify(s));
        expect(watch.valid(s)).toBe(true);
      }
    }
    expect(watch.valid(s)).toBe(true);
    expect(s.live).toBe(false);
  }
  expect(boss).toBe(true);
  expect(most).toBeGreaterThanOrEqual(20);
  expect(watch.result(s)).toContain('defended');
});
test('Lantern Lines shifts resources and focused play beats all eight nights', () => {
  const s = lanes.initial();
  tick(lanes, s, { a: true });
  expect(s.oil).toBe(50);
  tick(lanes, s, { left: true });
  expect(s.oil).toBe(70);
  for (let n = 1; n <= 8; n++) {
    for (let row = 0; row < 4; row++) {
      lanes.tap!(s, 60, 118 + 101 * row);
      lanes.tap!(s, 45, 533);
    }
    lanes.tap!(s, 382, 531);
    for (let f = 0; f < 6000 && s.live && !lanes.result(s); f++) {
      if (f % 24 === 0) s.row = s.moths.reduce((a, m) => (!a || m.x < a.x ? m : a), s.moths[0])?.row ?? 0;
      tick(lanes, s);
    }
    expect(lanes.valid(s)).toBe(true);
  }
  expect(lanes.result(s)).toBe('Festival saved!');
});
test('Quarry Keep rejects walls that close the last path, reroutes after a sale and locks during a wave', () => {
  const s = quarry.initial();
  const old = routes(s.grid)[33];
  expect(old).toBe(34);
  for (const i of [34, 22, 44]) {
    s.selected = i;
    tick(quarry, s, { a: true });
  }
  expect(s.note).toBe(2);
  expect(s.grid[44]).toBe(0);
  expect(s.ore).toBe(100);
  expect(routes(s.grid)[33]).toBe(44);
  s.selected = 34;
  quarry.tap!(s, 575, 532); // Sell on the wall’s weapon strip
  expect(routes(s.grid)[33]).toBe(34);
  expect(s.ore).toBe(108);
  tick(quarry, s, { b: true });
  tick(quarry, s, { a: true });
  expect(s.grid[34]).toBe(0);
});
test('Quarry Keep can win with a connected route and lose without towers', () => {
  const defended = play(plans.sensible);
  expect(routes(defended.grid)[33]).toBeGreaterThanOrEqual(0);
  expect(quarry.result(defended)).toContain('stands');
  const open = play({ maze: [], guns: 0 });
  expect(quarry.result(open)).toContain('overrun');
});
test('Legacy Timber Climb jumps, reaches the first ladder and finishes on the third peak', () => {
  const s = climb.initial();
  delete s.traverse;
  tick(climb, s, { a: true });
  expect(s.jump).toBeGreaterThan(0);
  for (let n = 0; n < 112; n++) tick(climb, s, { right: true });
  for (let n = 0; n < 32; n++) tick(climb, s, { up: true });
  expect(s.row).toBe(1);
  Object.assign(s, { row: 4, level: 3, x: 427, steps: 0 });
  // Aurora's beacon opens once the goat has been seen off.
  s.goat = { hp: 0, x: 455, mode: 'beaten', t: 0 };
  tick(climb, s, { right: true });
  expect(climb.result(s)).toContain('Beacon');
});
