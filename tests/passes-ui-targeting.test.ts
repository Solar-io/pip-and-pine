import { expect, test } from 'bun:test';
import { apply, newBattle, tick } from '../src/passes/combat';
import { locate, maps, project, totals } from '../src/passes/maps';
import type { Enemy } from '../src/passes/model';
import { leadAim } from '../src/passes/targeting';

function scout(route: number, distance: number, hp = 10): Enemy {
  return {
    route,
    distance,
    hp,
    id: route,
    kind: 'Scout',
    maxHp: 10,
    armor: 0,
    speed: 86,
    slow: 0,
    root: 0,
    mark: 0,
  };
}

test('default aim uses the nearest exit, not spawn order or distance travelled', () => {
  const map = 2;
  const [a, b] = totals[map];
  const shorter = a < b ? 0 : 1;
  const leader = scout(shorter, totals[map][shorter] - 60);
  const trailing = scout(1 - shorter, totals[map][1 - shorter] - 70);
  expect(trailing.distance).toBeGreaterThan(leader.distance);
  const enemies = [trailing, leader];
  const aim = leadAim({ map, enemies });
  expect(aim).toEqual(locate(map, leader));
  const exit = locate(map, { route: shorter, distance: totals[map][shorter] });
  expect(leadAim({ map, enemies }, 2)).toEqual(exit);
  leader.distance += 10;
  expect(aim).not.toEqual(locate(map, leader));
  expect(leadAim({ map, enemies })).toEqual(locate(map, leader));
});

test('offscreen spawns and fallen enemies never attract the sight', () => {
  const map = 0;
  const hidden = scout(0, 0),
    fallen = scout(0, totals[map][0] - 10, 0);
  expect(leadAim({ map, enemies: [hidden, fallen] })).toEqual(maps[map].hazard.center);
  expect(leadAim({ map, enemies: [hidden, fallen] }, 2)).toEqual(maps[map].hazard.center);
  const visible = scout(0, 55);
  expect(leadAim({ map, enemies: [hidden, fallen, visible] })).toEqual(locate(map, visible));
});

for (const speed of [1, 2] as const) {
  test(`Block catches the opening scout after half a second to confirm at ${speed}×`, () => {
    const b = newBattle(0, 'Normal');
    apply(b, { type: 'build', site: 11, kind: 'Archer' });
    apply(b, { type: 'launch' });
    for (let i = 0; i < 75; i++) tick(b, 1 / 60);
    const leader = b.enemies[0];
    const at = leadAim(b, speed);
    expect(leadAim(b)).toEqual(locate(b.map, leader));
    for (let i = 0; i < 30 * speed; i++) tick(b, 1 / 60);
    expect(apply(b, { type: 'block', at })).toBe(true);
    for (let i = 0; i < 120; i++) tick(b, 1 / 60);
    const stopped = leader.distance;
    expect(b.blocks[0].hp).toBeLessThan(120);
    tick(b, 1 / 60);
    expect(leader.distance).toBe(stopped);
  });
}

test('Each Block snapshot follows road bends and stops at the exit without mutating prior positions', () => {
  for (const [map, field] of maps.entries()) {
    for (const [route, road] of field.routes.entries()) {
      const bend = Math.hypot(road[1][0] - road[0][0], road[1][1] - road[0][1]);
      const leader = scout(route, bend - 35);
      const b = { map, enemies: [leader] };
      const at = leadAim(b, 2);
      const roadAim = project(map, at);
      expect(roadAim.gap).toBeLessThan(1e-6);
      expect(at).toEqual(locate(map, { route, distance: leader.distance + leader.speed * 1.7 }));
      leader.distance = totals[map][route] - 8;
      expect(at).not.toEqual(leadAim(b, 2));
      expect(leadAim(b, 2)).toEqual(locate(map, { route, distance: totals[map][route] }));
      expect(leadAim(b)).toEqual(locate(map, leader));
    }
  }
});

test('Block accounts for the downhill sprint and Frost without moving the power sight', () => {
  const map = 0;
  const road = project(map, maps[map].hazard.center);
  const leader = scout(road.route, road.distance);
  const b = { map, enemies: [leader] };
  const ahead = () => project(map, leadAim(b, 1)).distance - leader.distance;
  expect(ahead()).toBeGreaterThan(leader.speed);
  leader.slow = 1.6;
  expect(ahead()).toBeLessThan(leader.speed);
  expect(leadAim(b)).toEqual(locate(map, leader));
});
