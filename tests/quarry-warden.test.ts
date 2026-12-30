import { expect, test } from 'bun:test';
import {
  arsenal,
  costs,
  levels,
  refund,
  quarry as q,
  quarryOrders,
  quarrySite,
  routes,
  wardenLevel,
  wardenRanks,
} from '../src/quarry';
import { maze, plans, play } from '../scripts/quarry-balance';

type State = ReturnType<typeof q.initial>;
const frame = (s: State, pressed = {}) => q.tick(s, { pressed, held: {} }, 1 / 60);
const reload = (s: State): State => {
  const copy = JSON.parse(JSON.stringify(s));
  expect(q.valid(copy)).toBe(true);
  return copy;
};
const tile = (s: State, i: number) => q.tap!(s, 34 + (i % 11) * 57, 80 + Math.floor(i / 11) * 57);
const order = (s: State) => {
  const a = quarryOrders(s).actions[1];
  expect(a.shortcut).toBe('KeyH');
  q.tap!(s, a.x, a.y);
};
const miner = (s: State, from: number, health = 500) => ({
  from,
  to: routes(s.grid)[from],
  f: 0.5,
  health,
  max: health,
  role: 0,
});
// A live wave with chosen raiders and nothing left to spawn.
function live(mobs: number[], wave = 1) {
  const s = q.initial();
  s.wave = wave;
  s.live = true;
  s.mobs = mobs.map((i) => miner(s, i));
  return s;
}

test('every weapon sells four levels, names the next one and refunds 80% of the money spent', () => {
  expect(levels).toBe(4);
  for (let kind = 0; kind < arsenal.length; kind++) {
    const s = q.initial();
    s.ore = 1000;
    s.selected = 24;
    frame(s, { a: true });
    q.tap!(s, 64 + 128 * kind, 560);
    let spent = costs[0] + costs[1];
    for (let level = 2; level <= levels; level++) {
      const price = costs[level];
      const menu = quarrySite(s);
      expect(menu.choices[0]).toMatchObject({ name: 'Upgrade', price: `${price} ore` });
      expect(menu.choices[0].detail).toStartWith(`Lv ${level}: `);
      expect(menu.title).toContain(`Lv ${level - 1}/4`);
      expect(menu.title).toContain(`Lv ${level}: `);
      expect(arsenal[kind].damage[level - 1]).toBeGreaterThan(arsenal[kind].damage[level - 2]);
      expect(arsenal[kind].range[level - 1]).toBeGreaterThan(arsenal[kind].range[level - 2]);
      for (const [x, y] of menu.choices[0].taps) q.tap!(s, x, y);
      spent += price;
      expect(s.grid[24]).toBe(level + 1);
      expect(s.ore).toBe(1000 - spent);
      expect(refund[level + 1]).toBe(Math.round(spent * 0.8));
      reload(s);
    }
    const max = quarrySite(s);
    expect(max.title).toContain('Lv 4/4 · MAX');
    expect(max.choices[0]).toMatchObject({ name: 'Max', disabled: true });
    frame(s, { a: true });
    expect(s.grid[24]).toBe(5);
    const before = s.ore;
    for (const [x, y] of max.choices[1].taps) q.tap!(s, x, y);
    expect(s.ore).toBe(before + refund[5]);
    expect(s.grid[24]).toBe(0);
  }
});

test('higher levels fire harder, and level 3 frost chills a neighbour', () => {
  const hit = (tier: number, kind = 0) => {
    const s = live([34, 35], 1);
    s.grid[23] = tier;
    s.weapons = Array(88).fill(0);
    s.weapons[23] = kind;
    s.warden = { at: 54, to: 54, f: 0, cool: 1, face: 0, xp: 0 };
    frame(s);
    return s.mobs;
  };
  const dealt = [2, 3, 4, 5].map((tier) => hit(tier).reduce((n, m) => n + m.max - m.health, 0));
  expect(dealt).toEqual([...dealt].sort((a, b) => a - b));
  expect(new Set(dealt).size).toBe(4);
  expect(hit(3, 2).filter((m) => (m as { chill?: number }).chill).length).toBe(1);
  expect(hit(4, 2).filter((m) => (m as { chill?: number }).chill).length).toBe(2);
});

test('runners duck shells unless chilled, and plate blunts bolts', () => {
  // One shot from the same tile at a lone raider, warden held back.
  const shot = (kind: number, role: number, chill?: number) => {
    const s = live([34], 1);
    Object.assign(s.mobs[0], { role, ...(chill ? { chill } : {}) });
    // Bolts sit one row up; the others two, outside the mortar's blind ring.
    const gun = kind === 3 ? 23 : 13;
    s.grid[gun] = 3;
    s.weapons = Array(88).fill(0);
    s.weapons[gun] = kind;
    s.warden = { at: 54, to: 54, f: 0, cool: 1, face: 0, xp: 0 };
    frame(s);
    return 500 - s.mobs[0].health;
  };
  for (const shell of [0, 1]) {
    expect(shot(shell, 1)).toBeLessThan(shot(shell, 0));
    expect(shot(shell, 1, 1)).toBe(shot(shell, 0));
  }
  expect(shot(3, 2)).toBeLessThan(shot(3, 0));
  expect(shot(3, 1)).toBeGreaterThan(shot(3, 0));
});

test('the warden walks out on his own, strikes, knocks back and earns ranks, then goes home', () => {
  const s = live([37]);
  frame(s);
  expect(s.warden).toBeDefined();
  let struck = false;
  for (let f = 0; f < 600 && !struck; f++) {
    const before = s.mobs[0].f + s.mobs[0].from;
    frame(s);
    struck = s.mobs[0].health < s.mobs[0].max;
    if (struck) expect(s.mobs[0].f + s.mobs[0].from).toBeLessThan(before);
  }
  expect(struck).toBe(true);
  expect(s.warden!.xp).toBe(1);
  expect(s.warden!.cool).toBeGreaterThan(0);
  expect(s.warden!.at).not.toBe(54);
  reload(s);
  expect(wardenRanks.map((r) => wardenLevel(r.xp))).toEqual([1, 2, 3, 4]);
  s.mobs[0].health = 1;
  for (let f = 0; f < 900 && s.live; f++) frame(s);
  expect(s.live).toBe(false);
  expect(s.warden).toMatchObject({ at: 54, to: 54, xp: 2 });
  reload(s);
});

test('tap or H sends the warden to an open tile and recalls him; walls refuse', () => {
  const s = live([33]);
  s.grid[24] = 1;
  tile(s, 24);
  expect(quarryOrders(s).actions[1].disabled).toBe(true);
  expect(quarrySite(s).choices).toHaveLength(1);
  tile(s, 52);
  expect(quarrySite(s).choices.map((c) => c.name)).toEqual(['Blast here', 'Warden']);
  order(s);
  expect(s.warden!.post).toBe(52);
  expect(quarrySite(s).choices[1].price).toBe('Recall');
  for (let f = 0; f < 90; f++) frame(s);
  expect(s.warden!.at).toBe(52);
  reload(s);
  order(s);
  expect(s.warden!.post).toBeUndefined();
});

test('a drill stops only for a warden posted on it', () => {
  const run = (post: boolean) => {
    const s = live([36], 3);
    s.mobs[0] = { ...s.mobs[0], f: 0, role: 2, drill: 1.5 } as State['mobs'][number];
    s.warden = { at: 36, to: 36, f: 0, cool: 0, face: 0, xp: 0, ...(post ? { post: 36 } : {}) };
    frame(s);
    expect(s.mobs[0].health).toBeLessThan(500);
    return reload(s).mobs[0] as { drill?: number };
  };
  expect(run(false).drill).toBeGreaterThan(0);
  expect(run(true).drill).toBeUndefined();
});

test('a mid-run save from before levels and the warden loads and plays', () => {
  // Literal shape written by 0.16.1: tiers 0-3, sparse weapons, no warden.
  const grid = Array(88).fill(0);
  for (const i of [14, 26, 40, 47, 61, 73]) grid[i] = -1;
  grid[36] = 3;
  grid[50] = 2;
  grid[2] = 1;
  const weapons = Array(88).fill(0);
  weapons[36] = 1;
  const old = JSON.parse(
    JSON.stringify({
      grid,
      weapons,
      cool: Array(88).fill(0),
      aim: Array(88).fill(0),
      mobs: [{ from: 33, to: 34, f: 0.25, health: 40, max: 52, role: 0 }],
      wave: 4,
      lives: 4,
      ore: 61,
      selected: 36,
      note: 0,
      rest: 0.4,
      queue: 3,
      live: true,
      charges: 1,
    }),
  );
  expect(q.valid(old)).toBe(true);
  expect(old.warden).toBeUndefined();
  for (let f = 0; f < 3000 && old.live; f++) frame(old);
  expect(old.live).toBe(false);
  expect(old.warden).toMatchObject({ at: 54 });
  reload(old);
  // The old "max" tier now has two more levels to buy.
  expect(quarrySite(old).choices[0]).toMatchObject({ name: 'Upgrade', price: '75 ore' });
});

test('damaged warden or tier data fails closed', () => {
  const s = live([36]);
  frame(s);
  const w = s.warden!;
  s.grid[24] = 1;
  expect(q.valid(s)).toBe(true);
  for (const bad of [null, { ...w, at: 88 }, { ...w, at: 24, to: 24 }, { ...w, to: 0 }, { ...w, f: 1 }, { ...w, cool: 9 }, { ...w, xp: -1 }, { ...w, post: 24 }])
    expect(q.valid({ ...s, warden: bad })).toBe(false);
  const grid = s.grid.slice();
  grid[24] = 6;
  expect(q.valid({ ...s, grid })).toBe(false);
});

test('over nine waves sensible plans and weapon mixes hold; every lazy plan is overrun', () => {
  for (const [name, plan] of Object.entries(plans)) {
    const s = play(plan);
    const fair = name.startsWith('sensible') || name.includes('+') || name.startsWith('no frost');
    expect([name, s.lives ? 'stands' : 'overrun']).toEqual([name, fair ? 'stands' : 'overrun']);
    if (name.startsWith('sensible')) expect(s.lives).toBeGreaterThanOrEqual(4);
  }
  // The other three-weapon mixes, and every mix again on a shorter maze.
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]],
    triples = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];
  for (const kinds of [...pairs, ...triples])
    for (const length of [9, 12]) {
      const s = play({ maze: maze.slice(0, length), kinds, blast: true, warden: true });
      expect([kinds.join(), length, s.lives > 0]).toEqual([kinds.join(), length, true]);
    }
}, 120000);
