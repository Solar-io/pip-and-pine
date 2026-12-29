import { expect, test } from 'bun:test';
import { pinewatch as game } from '../src/pinewatch';
import type { Keys } from '../src/contract';

type State = ReturnType<typeof game.initial>;
const frame = (s: State, keys: Keys = {}) => game.tick(s, { pressed: keys, held: keys }, 1 / 60);
function send(s: State, kind: (site: number) => number) {
  for (const site of [2, 6, 4, 1, 3, 7, 5, 0]) {
    s.selected = site;
    s.choice = kind(site);
    for (let j = 0; j < 3; j++) frame(s, { a: true });
  }
  frame(s, { b: true });
  expect(s.live).toBe(true);
}
function lastSpawn(s: State) {
  for (let i = 0; i < 1800 && s.left; i++) frame(s);
  expect(s.left).toBe(0);
  return s.enemies.at(-1)!;
}
function finish(s: State) {
  for (let i = 0; i < 6000 && s.live && !game.result(s); i++) frame(s);
  expect(game.valid(s)).toBe(true);
  expect(s.live && !game.result(s)).toBe(false);
}

test('A Frost line that used to reach ten untouched gets a one-heart warning, not a weaker king', () => {
  let s = game.initial();
  const frost = () => 1;
  for (let n = 1; n <= 5; n++) {
    send(s, frost);
    finish(s);
  }
  expect(s.lives).toBe(8);
  send(s, frost);
  expect(s.left).toBe(16); // Replace the last scout, do not add a spawn or a bounty.
  lastSpawn(s);
  const oldSave = structuredClone(s);
  s = JSON.parse(JSON.stringify(s));
  expect(game.valid(s)).toBe(true);
  const prince = s.enemies.at(-1)!;
  expect(prince.kind).toBe(3);
  expect(prince.max).toBeGreaterThan(500);
  expect(prince.max).toBeLessThan(2050);
  finish(s);
  expect(s.lives).toBe(7);
  expect(game.result(s)).toBeNull();

  // Old wave-six saves may already have spawned their ordinary final scout.
  Object.assign(oldSave.enemies.at(-1)!, { kind: 0, hp: 111, max: 111, speed: 66 });
  expect(game.valid(oldSave)).toBe(true);
  finish(oldSave);
  expect(oldSave.lives).toBe(8);
  expect(oldSave.gold).toBe(s.gold + 4);

  for (let n = 7; n <= 9; n++) {
    send(s, frost);
    finish(s);
  }
  expect(s.lives).toBe(7);
  send(s, frost);
  expect(lastSpawn(s)).toMatchObject({ kind: 3, max: 2050, speed: prince.speed });
  finish(s);
  expect(s.lives).toBe(0);
  expect(game.result(s)).toContain('fell');
});

test('Frost at clearing 7 with Archers can stop both crowns without spending a signal', () => {
  const s = game.initial();
  for (let n = 1; n <= 10; n++) {
    send(s, (site) => (site === 6 ? 1 : 0));
    finish(s);
    expect(s.lives).toBe(8);
  }
  expect(game.result(s)).toContain('defended');
});

test('The prince resists arrows and Ember until chilled or marked, just like the king', () => {
  const s = game.initial();
  s.wave = 5;
  s.selected = 0;
  frame(s, { a: true, b: true });
  const prince = lastSpawn(s);
  expect(prince.kind).toBe(3);
  for (const kind of [0, 2]) {
    const hit = (slow: number, marked = 0) => {
      const target = { ...prince, d: 107, slow, marked };
      const trial = { ...s, enemies: [target], towers: [{ ...s.towers[0]!, kind, cd: 0 }, ...s.towers.slice(1)] };
      frame(trial);
      return prince.hp - target.hp;
    };
    expect(hit(0)).toBeLessThan(hit(1));
    expect(hit(0, 1)).toBeCloseTo(hit(1) * 2);
  }
});
