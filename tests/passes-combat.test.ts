import { expect, test } from 'bun:test';
import { apply, canLaunch, forecast, newBattle, tick, validBattle } from '../src/passes/combat';
import { locate, maps, project } from '../src/passes/maps';

import { waves } from '../src/passes/formations';
import { plans, simulate } from '../scripts/passes-balance';
import { foes, type Battle, type Command } from '../src/passes/model';

const step = 1 / 60;
test('Pinefold: the forecast survives launch and the first bend can hold the scouts', () => {
  const b = newBattle(0, 'Normal');
  expect(validBattle(b)).toBe(true);
  expect(canLaunch(b)).toBe(false);
  expect(apply(b, { type: 'launch' })).toBe(false);
  const warning = forecast(b);
  expect(warning).toContain('Scout');
  expect(apply(b, { type: 'build', site: 0, kind: 'Archer' })).toBe(true);
  expect(apply(b, { type: 'move', at: maps[0].routes[0][3] })).toBe(true);
  expect(apply(b, { type: 'launch' })).toBe(true);
  expect(canLaunch(b)).toBe(false);
  expect(forecast(b)).toBe(warning);
  for (let i = 0; i < 3600 && b.live; i++) tick(b, step);
  expect(b.live).toBe(false);
  expect(b.kills).toBeGreaterThan(0);
  expect(b.lives).toBe(b.maxLives);
  expect(validBattle(JSON.parse(JSON.stringify(b)))).toBe(true);
  expect(canLaunch(b)).toBe(true);
});

function reject(b: Battle, order: Command) {
  const before = JSON.stringify(b);
  expect(apply(b, order)).toBe(false);
  expect(JSON.stringify(b)).toBe(before);
}

test('Mutually exclusive branches and the last affordable sale cannot strand the player', () => {
  const b = newBattle(0, 'Normal');
  apply(b, { type: 'build', site: 0, kind: 'Archer' });
  apply(b, { type: 'upgrade', site: 0, branch: 1 });
  expect(b.gold).toBe(15);
  reject(b, { type: 'upgrade', site: 0, branch: 0 });
  reject(b, { type: 'build', site: 1, kind: 'Frost' });
  reject(b, { type: 'build', site: -1, kind: 'Archer' });
  reject(b, { type: 'move', at: [Infinity, 0] });
  reject(b, { type: 'cast', power: 'Flare', at: [0, 0] });
  apply(b, { type: 'sell', site: 0 });
  expect(b.gold).toBe(109);
  for (let i = 0; i < 4; i++) {
    expect(apply(b, { type: 'build', site: 0, kind: 'Archer' })).toBe(true);
    expect(apply(b, { type: 'sell', site: 0 })).toBe(i < 3);
  }
  expect(canLaunch(b)).toBe(true);
  expect(validBattle(b)).toBe(true);
});

test('Every dispatch has a legal route; the live forecast names elites, split fronts and final boss', () => {
  const patterns = new Set<string>();
  for (const [map, book] of waves.entries()) {
    expect(book.length).toBe(12);
    const b = newBattle(map, 'Normal');
    for (const [index, wave] of book.entries()) {
      patterns.add(JSON.stringify(wave));
      b.wave = index;
      const text = forecast(b);
      for (const o of wave) {
        expect(foes).toContain(o.kind);
        expect(maps[map].routes[o.route]).toBeDefined();
        expect(text).toContain(o.kind);
      }
      if (wave.some((o) => o.kind === 'Warden')) expect(text).toContain('elite');
      if (wave.some((o) => o.route === 1) && wave.some((o) => o.route === 0)) expect(text).toContain('/ ');
    }
    expect(forecast(b)).toContain('Defeat the Crown');
  }
  expect(patterns.size).toBe(60);
});

function opening(map = 0) {
  const b = newBattle(map, 'Normal');
  apply(b, { type: 'build', site: 12, kind: 'Archer' });
  apply(b, { type: 'launch' });
  tick(b, step);
  return b;
}
test('Hero interception costs health and time; the wall breaks and hero returns', () => {
  const b = opening();
  const lead = b.enemies[0];
  lead.hp = lead.maxHp = 10000; // isolate movement under sustained contact
  b.hero.at = b.hero.to = [218, 361]; // further down the road than the wall
  expect(apply(b, { type: 'block', at: [72, 125] })).toBe(true);
  expect(b.blocks[0].at).toEqual([72, 107]);
  reject(b, { type: 'block', at: [72, 107] });
  for (let i = 0; i < 120; i++) tick(b, step);
  expect(lead.distance).toBeLessThan(100);
  expect(b.blocks[0].hp).toBeLessThan(120);
  for (let i = 0; i < 900 && !b.hero.revive; i++) tick(b, step);
  expect(b.blocks).toHaveLength(0);
  expect(b.hero.revive).toBeGreaterThan(0);
  reject(b, { type: 'move', at: [80, 107] });
  for (let i = 0; i < 480; i++) tick(b, step);
  expect(b.hero.hp).toBeGreaterThan(0);
  expect(lead.distance).toBeGreaterThan(200);
});

test('Orders counter each terrain rule; thaw clears roots but cannot clear a solid wall', () => {
  for (let map = 0; map < 5; map++) {
    const b = opening(map),
      e = b.enemies[0],
      at = maps[map].hazard.center;
    e.distance = project(map, at).distance;
    const d = e.distance;
    b.hero.at = b.hero.to = [880, 0]; // keep the ranger out of this terrain check
    if (map === 4) e.kind = 'Warden';
    if (map === 1) e.hp = 10;
    if (map === 3) e.root = e.slow = 1;
    tick(b, step);
    if (map === 0 || map === 4) expect(e.distance - d).toBeGreaterThan(e.speed * step * 1.6);
    if (map === 1) expect(e.hp).toBeGreaterThan(10);
    if (map === 2) expect(e.armor).toBe(8);
    if (map === 3) expect(e.root + e.slow).toBe(0);
    expect(apply(b, { type: 'cast', power: 'Briar', at })).toBe(true);
    expect(e.root > 0).toBe(map !== 3);
    reject(b, { type: 'cast', power: 'Briar', at });
    expect(apply(b, { type: 'block', at })).toBe(true);
    const held = e.distance;
    tick(b, step);
    expect(e.distance).toBe(held);
    expect(apply(b, { type: 'cast', power: 'Squall', at: locate(map, e) })).toBe(true);
    expect(e.distance < held).toBe(map !== 3);
    expect(apply(b, { type: 'cast', power: 'Flare', at: locate(map, e) })).toBe(true);
    expect(e.armor).toBe(0);
    expect(e.hp).toBeLessThan(e.maxHp);
  }
});

test('Only valid checkpoints resume: IDs, stats, spawn clock, economy, cooldown and geometry', () => {
  const b = opening();
  const roundtrip = JSON.parse(JSON.stringify(b));
  expect(validBattle(roundtrip)).toBe(true);
  for (let i = 0; i < 120; i++) {
    tick(b, step);
    tick(roundtrip, step);
  }
  expect(b).toEqual(roundtrip);
  const tamper: ((x: Battle) => void)[] = [
    (x) => (x.gold = 50000),
    (x) => x.hero.level++,
    (x) => (x.lives = 0),
    (x) => x.spawn++,
    (x) => (x.wave = 12),
    (x) => (x.result = 'won'),
    (x) => (x.enemies[0].route = 1),
    (x) => (x.enemies[0].speed = 0),
    (x) => (x.enemies[0].hp = NaN),
    (x) => (x.enemies[0].id = 0),
    (x) => (x.cooldown.Flare = -2),
    (x) => (x.towers[12]!.branch = 1),
    (x) => (x.hero.at = [-1, 0]),
    (x) => (x.hero.hp = -1),
    (x) => (x.elapsed = 0),
  ];
  for (const change of tamper) {
    const bad = structuredClone(b);
    change(bad);
    expect(validBattle(bad)).toBe(false);
  }
  for (const x of [null, {}, 1, [], { ...b, hero: null }, { ...b, towers: [] }, { ...b, enemies: [null] }])
    expect(validBattle(x)).toBe(false);
});

test('Normal: two distinct active openings win all passes; passive spam and max single-type fail', () => {
  for (const map of maps.keys()) {
    for (const plan of plans) {
      // Levelling one tower with full orders, or stopping at tall towers, is not judged here.
      if (plan === 'one' || plan === 'tall') continue;
      const b = simulate(map, 'Normal', plan);
      const wins = ['needle', 'kiln', 'recover', 'summit', 'crest'].includes(plan);
      expect(`${map} ${plan} ${b.result}`).toBe(`${map} ${plan} ${wins ? 'won' : 'lost'}`);
      if (plan === 'recover') expect(b.lives).toBeLessThan(b.maxLives);
      reject(b, { type: 'launch' });
    }
  }
});

test('Normal Pinefold recovers after four leaks with three-second mouse orders; boss checkpoint resumes', () => {
  let copy: Battle | undefined;
  const b = simulate(
    0,
    'Normal',
    'recover',
    12,
    Infinity,
    (state, cmd) => {
      if (state.wave === 1 && !state.live) expect(state.lives).toBe(8);
      if (copy) {
        while (copy.live && copy.elapsed < state.elapsed) tick(copy, step);
        expect(apply(copy, cmd)).toBe(true);
      } else if (state.wave === 12 && state.elapsed > 6) {
        copy = JSON.parse(JSON.stringify(state));
        expect(validBattle(copy)).toBe(true);
      }
    },
    3,
  );
  expect(b.result).toBe('won');
  expect(b.lives).toBe(8);
  if (!copy) throw new Error('Missing boss checkpoint');
  while (copy.live) tick(copy, step);
  expect(copy).toEqual(b);
});
