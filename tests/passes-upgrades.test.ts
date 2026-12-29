import { expect, test } from 'bun:test';
import { apply, newBattle, posts, tick, validBattle } from '../src/passes/combat';
import { project } from '../src/passes/maps';
import { gains } from '../src/passes/orders';
import {
  kinds,
  maxLevel,
  ranger,
  ranks,
  refund,
  towerLevel,
  towerRank,
  type Battle,
  type Branch,
  type Enemy,
} from '../src/passes/model';

const step = 1 / 60;

test('Every tower branch climbs to level 4: priced, stronger at each step, then closed', () => {
  for (const kind of kinds)
    for (const branch of [0, 1] as Branch[]) {
      const b = newBattle(0, 'Easy');
      b.gold = 1000;
      expect(apply(b, { type: 'build', site: 0, kind })).toBe(true);
      const tower = b.towers[0]!;
      let spent = ranks[kind].base.price;
      let before = towerRank(tower);
      for (let level = 2; level <= maxLevel; level++) {
        const gold = b.gold;
        expect(apply(b, { type: 'upgrade', site: 0, branch })).toBe(true);
        const now = towerRank(tower);
        expect(towerLevel(tower)).toBe(level);
        expect(gold - b.gold).toBe(now.price);
        expect(now.damage + now.range + (now.targets ?? 0) + (now.splash ?? 0)).toBeGreaterThan(
          before.damage + before.range + (before.targets ?? 0) + (before.splash ?? 0),
        );
        expect(gains(kind, before, now)).toContain('→');
        spent += now.price;
        before = now;
        // The other branch stays closed.
        expect(apply(b, { type: 'upgrade', site: 0, branch: (1 - branch) as Branch })).toBe(false);
      }
      expect(apply(b, { type: 'upgrade', site: 0, branch })).toBe(false);
      expect(refund(tower)).toBe(Math.floor(spent * 0.7));
      const held = b.gold;
      apply(b, { type: 'build', site: 1, kind: 'Archer' });
      expect(apply(b, { type: 'sell', site: 0 })).toBe(true);
      expect(b.gold).toBe(held - 50 + Math.floor(spent * 0.7));
    }
});

test('A level 4 checkpoint resumes; impossible levels are refused', () => {
  const b = newBattle(0, 'Normal');
  apply(b, { type: 'build', site: 1, kind: 'Archer' });
  apply(b, { type: 'upgrade', site: 1, branch: 0 });
  expect(validBattle(b)).toBe(true);
  for (const level of [1, 2, 5, 3.5]) {
    const bad = structuredClone(b);
    bad.towers[1]!.level = level as 3;
    expect(validBattle(bad)).toBe(false);
  }
  // Level 3 that was never paid for exceeds the budget.
  const unpaid = structuredClone(b);
  unpaid.towers[1]!.level = 3;
  expect(validBattle(unpaid)).toBe(false);
  unpaid.gold = 0;
  expect(validBattle(unpaid)).toBe(false);
});

// Written by the game before levels and the guarding ranger existed.
const oldSave =
  '{"map":0,"difficulty":"Normal","wave":2,"live":true,"result":null,"elapsed":6.9999999999999805,"gold":43,"lives":12,"maxLives":12,"kills":9,"towers":[null,{"kind":"Archer","branch":0,"priority":"First","cool":0.13000000000000006},null,null,{"kind":"Archer","branch":null,"priority":"First","cool":0.2966666666666667},null,null,null,null,null,null,null,null],"enemies":[{"kind":"Runner","route":0,"id":10,"distance":398.75000000000074,"hp":42,"maxHp":54,"armor":0,"speed":145,"slow":0,"mark":0,"root":0},{"kind":"Runner","route":0,"id":11,"distance":275.4999999999998,"hp":54,"maxHp":54,"armor":0,"speed":145,"slow":0,"mark":0,"root":0},{"kind":"Runner","route":0,"id":12,"distance":152.25,"hp":54,"maxHp":54,"armor":0,"speed":145,"slow":0,"mark":0,"root":0}],"blocks":[],"effects":[{"kind":"Archer","from":[317,321],"to":[218,271.3711750716438],"life":0.09666666666666673}],"hero":{"at":[80,295],"to":[80,295],"level":1,"xp":9,"hp":100,"maxHp":100,"cool":0,"revive":0},"cooldown":{"Block":0,"Flare":0,"Squall":0,"Briar":0},"spawn":7,"next":0,"serial":12}';

test('A battle saved before this change loads, plays on and can be upgraded', () => {
  const b = JSON.parse(oldSave) as Battle;
  expect(validBattle(b)).toBe(true);
  expect(towerLevel(b.towers[1]!)).toBe(2);
  expect(refund(b.towers[1]!)).toBe(94);
  tick(b, step);
  expect(b.hero.to).toEqual(posts[0]); // the untouched old post moves onto the road
  for (let i = 0; i < 1800 && b.live; i++) tick(b, step);
  expect(b.live).toBe(false);
  expect(validBattle(JSON.parse(JSON.stringify(b)))).toBe(true);
  b.towers[4] = null; // free enough gold for the next level
  b.gold = towerRank(b.towers[1]!, 3).price;
  expect(apply(b, { type: 'upgrade', site: 1, branch: 0 })).toBe(true);
  expect(towerLevel(b.towers[1]!)).toBe(3);
});

function raider(distance: number, id = 1): Enemy {
  return {
    kind: 'Scout',
    route: 0,
    id,
    distance,
    hp: 5000,
    maxHp: 5000,
    armor: 0,
    speed: 86,
    slow: 0,
    mark: 0,
    root: 0,
  };
}
function alone(...enemies: Enemy[]) {
  const b = newBattle(0, 'Normal');
  apply(b, { type: 'build', site: 12, kind: 'Archer' });
  apply(b, { type: 'launch' });
  b.spawn = 99;
  b.enemies = enemies;
  return b;
}

test('With no orders the ranger runs to a raider near its post, stops it, hurts it and walks back', () => {
  const post = project(0, posts[0]).distance;
  const e = raider(post - 90);
  const b = alone(e);
  for (let i = 0; i < 90; i++) tick(b, step);
  const stopped = e.distance;
  expect(b.hero.at).not.toEqual(b.hero.to);
  for (let i = 0; i < 60; i++) tick(b, step);
  expect(e.distance).toBe(stopped);
  expect(e.hp).toBeLessThan(5000);
  expect(b.hero.hp).toBeLessThan(b.hero.maxHp);
  b.enemies = [raider(0, 2)]; // nothing inside the guarded circle any more
  for (let i = 0; i < 120; i++) tick(b, step);
  expect(b.hero.at).toEqual(b.hero.to);
});

test('A raider outside the guarded circle is left alone', () => {
  const b = alone(raider(20));
  for (let i = 0; i < 30; i++) tick(b, step);
  expect(b.hero.at).toEqual(posts[0]);
});

test('Levels make the ranger hit harder, last longer, reach further and hold more', () => {
  const low = ranger(1),
    high = ranger(5);
  for (const stat of ['damage', 'health', 'range', 'holds'] as const)
    expect(high[stat]).toBeGreaterThan(low[stat]);
  const post = project(0, posts[0]).distance;
  const pack = Array.from({ length: 6 }, (_, i) => raider(post, i + 1));
  const b = alone(...pack);
  tick(b, step);
  const moved = pack.filter((e) => e.distance > post).length;
  expect(moved).toBe(pack.length - low.holds);
});
