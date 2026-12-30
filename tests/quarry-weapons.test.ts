import { expect, test } from 'bun:test';
import { quarry as q, quarryOrders, routes } from '../src/quarry';

type State = ReturnType<typeof q.initial>;
function press(s: State, n: number) {
  const choice = quarryOrders(s).actions[n];
  expect(choice.disabled).not.toBe(true);
  q.tap!(s, choice.x, choice.y);
}
function frame(s: State) {
  q.tick(s, { pressed: {}, held: {} }, 1 / 60);
}
function arm(n: number) {
  const s = q.initial();
  s.selected = 24;
  press(s, 0);
  press(s, n);
  return s;
}

test('Quarry wall offers four priced weapons and can still sell or launch', () => {
  const s = q.initial();
  press(s, 0);
  expect(quarryOrders(s).actions.map((a) => a.label.split(' ')[0])).toEqual([
    'Cannon',
    'Mortar',
    'Frost',
    'Bolts',
    'Sell',
    'Start',
  ]);
  s.ore = 24;
  for (const a of quarryOrders(s).actions.slice(0, 4)) {
    expect(a.disabled).toBe(true);
    q.tap!(s, a.x, a.y);
    expect(s.grid[s.selected]).toBe(1);
    expect(s.ore).toBe(24);
  }
  press(s, 4);
  expect(s.ore).toBe(32);
  press(s, 0);
  press(s, 5);
  expect(s.live).toBe(true);
  expect(quarryOrders(s).actions).toHaveLength(3);
});

test('Quarry weapon survives an upgrade and reload, clears on sale; malformed saves fail closed', () => {
  for (let n = 0; n < 4; n++) {
    const s = arm(n);
    expect(s.ore).toBe(85);
    press(s, 0);
    const saved: State = JSON.parse(JSON.stringify(s));
    expect(q.valid(saved)).toBe(true);
    expect(saved.weapons?.[24] ?? 0).toBe(n);
    expect(q.valid({ ...saved, weapons: [n] })).toBe(false);
    for (const [i, v] of [
      [24, 4],
      [24, -1],
      [24, 1.5],
      [33, 2],
      [14, 1],
    ]) {
      const weapons = Array(88).fill(0);
      weapons[i] = v;
      expect(q.valid({ ...saved, weapons })).toBe(false);
    }
    press(saved, 1);
    expect(saved.ore).toBe(103);
    expect(saved.weapons?.[24] ?? 0).toBe(0);
    expect(q.valid(saved)).toBe(true);
  }
});

// Same 35 ore and road, same scout positions. The gun sits one tile above cell 35.
function volley(n: number, cells: number[], roles: number[] = []) {
  const s = arm(n);
  const road = routes(s.grid);
  s.live = true;
  s.wave = 7;
  s.mobs = cells.map((from, i) => ({
    from,
    to: road[from],
    f: 0,
    role: roles[i] ?? 0,
    max: 300,
    health: 300,
  }));
  frame(s);
  expect(q.valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  return s;
}

test('Mortar splashes a pack, respects individual shields and cannot hit under its barrel', () => {
  const group = volley(1, [34, 33], [0, 3]);
  expect(group.mobs[0].health).toBeLessThan(group.mobs[1].health);
  expect(group.mobs[1].health).toBeLessThan(300);
  expect(volley(1, [35]).mobs[0].health).toBe(300);
  expect(volley(0, [35]).mobs[0].health).toBe(280);
  expect(volley(0, [34, 33]).mobs[1].health).toBe(300);
});

test('Frost buys time rather than damage, including through a mid-wave save', () => {
  const ice = volley(2, [35]),
    gun = volley(0, [35]);
  expect(ice.mobs[0].health).toBeGreaterThan(gun.mobs[0].health);
  const copy: State = JSON.parse(JSON.stringify(ice));
  for (let i = 0; i < 20; i++) {
    frame(ice);
    frame(copy);
    frame(gun);
  }
  expect(ice).toEqual(copy);
  expect(ice.mobs[0].f).toBeLessThan(gun.mobs[0].f * 0.7);
  for (const chill of [-1, 10, 'x'])
    expect(q.valid({ ...ice, mobs: [{ ...ice.mobs[0], chill }] })).toBe(false);
});

test('Bolts hunt runners behind scouts but cannot replace a cannon at range', () => {
  const s = volley(3, [35, 34], [0, 1]);
  expect(s.mobs[0].health).toBe(300);
  expect(s.mobs[1].health).toBeLessThan(300);
  expect(volley(3, [36, 35], [0, 0]).mobs[0].health).toBeLessThan(300);
  const gun = arm(0);
  delete gun.weapons;
  expect(q.valid(gun)).toBe(true);
  expect(quarryOrders(gun).title).toContain('Cannon');
  const short = arm(3);
  for (const t of [gun, short]) {
    t.live = true;
    t.wave = 3;
    t.mobs = [{ from: 33, to: 34, f: 0.35, max: 200, health: 200, role: 0 }];
    frame(t);
  }
  expect(short.mobs[0].health).toBe(200);
  expect(gun.mobs[0].health).toBe(180);
});

// No powers or traps. Auto-buy in a fixed order so the only change is the weapon mix.
function campaign(cells: number[], loadout: number[]) {
  let s = q.initial();
  const budget: number[] = [];
  while (!q.result(s) && s.wave < 9) {
    for (const [j, cell] of cells.entries()) {
      s.selected = cell;
      const buy = (button: number) => {
        const a = quarryOrders(s).actions[button];
        if (!a.disabled) q.tap!(s, a.x, a.y);
      };
      if (!s.grid[cell]) buy(0);
      if (s.grid[cell] === 1) buy(loadout[j % loadout.length]);
      if (s.grid[cell] === 2) buy(0);
    }
    budget.push(s.ore);
    q.tick(s, { held: {}, pressed: { b: true } }, 1 / 60);
    for (let f = 0; f < 6000 && s.live && !q.result(s); f++) {
      frame(s);
      if (f === 120) {
        s = JSON.parse(JSON.stringify(s));
        expect(q.valid(s)).toBe(true);
      }
    }
    expect(!s.live || !s.lives).toBe(true);
  }
  return { s, budget };
}

test('Short road gun stacks cannot farm a perfect score before guards arrive', () => {
  const road = [22, 23, 24, 25, 45, 46, 27, 28, 29, 30];
  for (const load of [[0], [1], [2], [3], [0, 1, 2, 3]]) {
    const { s } = campaign(road, load);
    expect(s.lives).toBe(0);
    expect(s.wave).toBeLessThan(9);
  }
});
