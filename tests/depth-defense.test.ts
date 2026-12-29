import { test, expect } from 'bun:test';
import type { Cabinet, Keys } from '../src/contract';
import { pinewatch as pine } from '../src/pinewatch';
import { lanes } from '../src/lanes';
import { quarry, routes } from '../src/quarry';

const frame = <S>(g: Cabinet<S>, s: S, pressed: Keys = {}) => g.tick(s, { pressed, held: pressed }, 1 / 60);
function reload<S>(g: Cabinet<S>, s: S): S {
  const next = JSON.parse(JSON.stringify(s));
  expect(g.valid(next)).toBe(true);
  return next;
}

test('Level two opens tower orders: hunt a chilled crown or split a volley between runners', () => {
  const s = pine.initial();
  s.selected = 0;
  frame(pine, s, { a: true });
  frame(pine, s, { down: true });
  expect(s.towers[0]?.order).toBeUndefined();
  frame(pine, s, { a: true });
  frame(pine, s, { down: true });
  expect(s.towers[0]?.order).toBe(1);
  frame(pine, s, { b: true });
  s.towers[0]!.cd = 0;
  const foe = s.enemies[0];
  Object.assign(foe, { hp: 400, max: 400, d: 120, kind: 3, slow: 2 });
  s.enemies.push({ ...foe, kind: 1, max: 100, hp: 100, d: 180 });
  const hunt = reload(pine, s);
  frame(pine, hunt);
  expect(hunt.enemies[0].hp).toBeLessThan(376);
  expect(hunt.enemies[1].hp).toBe(100);
  pine.tap!(s, 511, 541);
  expect(s.towers[0]?.order).toBe(2);
  frame(pine, s);
  expect(s.enemies.every((e) => e.hp < e.max)).toBe(true);
  expect(pine.valid({ ...s, towers: [{ ...s.towers[0], order: 3 }, ...s.towers.slice(1)] })).toBe(false);
  expect(pine.valid({ ...s, towers: [{ ...s.towers[0], level: 1 }, ...s.towers.slice(1)] })).toBe(false);
});

test('Bridge rush breaks on Mark or ice; ordinary Frost also counters', () => {
  const s = pine.initial();
  s.wave = 5;
  frame(pine, s, { a: true, b: true });
  const e = s.enemies[0];
  s.left = 0;
  Object.assign(e, { kind: 3, max: 1350, hp: 1350, speed: 43, d: 818, slow: 0 });
  const saved = reload(pine, s);
  frame(pine, s);
  expect(e.rush).toBeGreaterThan(0);
  expect(e.slow).toBeLessThanOrEqual(0);
  for (const key of ['ice', 'marked', 'slow'] as const) {
    const copy = reload(pine, saved);
    copy.enemies[0][key] = 2;
    frame(pine, copy);
    expect(copy.enemies[0].rush).toBeUndefined();
  }
  expect(pine.valid({ ...s, enemies: [{ ...e, rush: 10 }] })).toBe(false);
});

test('Lantern fork: weave a net in the landing lane or let the swift switch', () => {
  const s = lanes.initial();
  s.night = 1;
  frame(lanes, s, { b: true });
  s.queue = 8;
  s.next = 0;
  frame(lanes, s);
  const m = s.moths[0];
  expect(m.turn).toBeDefined();
  s.queue = 0;
  m.x = 412;
  s.lamps.forEach((l) => (l.cd = 3));
  const late = reload(lanes, s);
  late.row = m.row;
  frame(lanes, late);
  expect(late.moths[0].row).toBe(m.turn!);
  m.x = 500;
  m.hp = m.max = 100;
  lanes.tap!(s, 231, 120 + 101 * m.turn!);
  for (let i = 0; i < 70; i++) frame(lanes, s);
  expect(m.daze).toBeGreaterThan(0);
  expect(m.turn).toBeUndefined();
  expect(m.hp).toBeLessThan(m.max);
  expect(lanes.valid({ ...s, moths: [{ ...m, turn: m.row }] })).toBe(false);
});

test('Quarry: a seam cuts along rock axes, blocked by a wall; restore while armed', () => {
  const s = quarry.initial();
  s.wave = 2;
  // Seal the south face: the fault cannot travel through a wall.
  s.selected = 25;
  frame(quarry, s, { a: true });
  frame(quarry, s, { b: true });
  s.queue = 0;
  const road = routes(s.grid);
  const blocked = reload(quarry, s);
  blocked.mobs = [{ from: 36, to: road[36], f: 0, max: 100, health: 100, role: 2 }];
  blocked.selected = 14;
  frame(quarry, blocked, { a: true });
  for (let i = 0; i < 45; i++) frame(quarry, blocked);
  expect(blocked.mobs[0].health).toBe(100);
  s.grid[25] = 0;
  s.mobs = [35, 36, 37].map((from) => ({ from, to: road[from], f: 0, max: 100, health: 100, role: 2 }));
  s.selected = 14;
  frame(quarry, s, { a: true });
  const saved = reload(quarry, s);
  const [left, center, right] = [35, 36, 37].map((i) => saved.mobs.find((m) => m.from === i)!);

  for (let i = 0; i < 45; i++) frame(quarry, saved);
  // After the fuse, the miner who started at 35 has advanced onto 36.
  expect(left.stun).toBeGreaterThan(0);
  expect(center.stun).toBeUndefined();
  expect(right.stun).toBeUndefined();
  expect(saved.charges).toBe(1);
});

test('One free seam can be relocated before launch and trips once on the road', () => {
  const s = quarry.initial();
  // The third rock sits above road tile 51, the first above 36.
  quarry.tap!(s, 433, 251);
  quarry.tap!(s, 90, 550);
  expect(s.trap).toBe(40);
  quarry.tap!(s, 205, 137);
  frame(quarry, s, { a: true });
  expect(s.trap).toBe(14);
  expect(s.ore).toBe(120);
  expect(quarry.valid({ ...s, trap: 36 })).toBe(false);
  frame(quarry, s, { b: true });
  const live = reload(quarry, s);
  for (let i = 0; i < 180 && !live.cave; i++) frame(quarry, live);
  expect(live.cave?.cell).toBe(14);
  expect(live.trap).toBeUndefined();
  expect(live.charges).toBe(2);
  expect(live.ore).toBe(122);
  expect(quarry.valid({ ...live, cave: { cell: 35, age: 0 } })).toBe(false);
});

test('Foreman at the first stripe: jam a nearby gun, crank through it or interrupt the drill', () => {
  const s = quarry.initial();
  s.wave = 8;
  s.selected = 25;
  for (let j = 0; j < 2; j++) frame(quarry, s, { a: true });
  frame(quarry, s, { b: true });
  s.queue = 1;
  s.mobs = [];
  s.rest = 0;
  s.cool[25] = 5;
  for (let i = 0; i < 150 && !s.mobs[0]?.drill; i++) frame(quarry, s);
  const boss = s.mobs[0];
  expect(boss.drill).toBeGreaterThan(1);
  const plan = reload(quarry, s);
  expect(quarry.valid({ ...s, mobs: [{ ...boss, role: 0 }] })).toBe(false);
  expect(quarry.valid({ ...s, mobs: [{ ...boss, drill: -1 }] })).toBe(false);
  for (let i = 0; i < 110; i++) frame(quarry, s);
  expect(s.jam?.cell).toBe(boss.from);
  expect(quarry.valid({ ...s, jam: { cell: 88, time: 2 } })).toBe(false);
  s.cool[25] = 0;
  delete s.warden; // back at the keep, out of reach
  const worn = boss.health;
  frame(quarry, s);
  expect(boss.health).toBe(worn);
  frame(quarry, s, { a: true });
  expect(boss.health).toBeLessThan(worn);
  plan.selected = plan.mobs[0].from;
  frame(quarry, plan, { a: true });
  for (let i = 0; i < 110; i++) frame(quarry, plan);
  expect(plan.jam).toBeUndefined();
  expect(plan.mobs[0].drill).toBeUndefined();
  expect(plan.mobs[0].stun).toBeGreaterThan(0);
  for (let i = 0; i < 900 && !plan.mobs[0]?.drill; i++) frame(quarry, plan);
  expect(plan.mobs[0].drill).toBeGreaterThan(0);
  expect(reload(quarry, plan).mobs[0].from).toBe(52);
});

test('Bloom commits first, then accepts one timed bend with its original wick and remaining travel', () => {
  const s = lanes.initial();
  frame(lanes, s, { a: true });
  frame(lanes, s, { b: true });
  frame(lanes, s, { b: true });
  frame(lanes, s, { up: true, b: true });
  expect(s.sweep?.row).toBe(1);
  for (let i = 0; i < 20; i++) frame(lanes, s);
  const x = s.sweep!.x;
  lanes.tap!(s, 411, 530);
  expect(s.sweep).toMatchObject({ x, power: 2, row: 0, bent: true });
  expect(lanes.valid({ ...s, sweep: { ...s.sweep, x: 81 } })).toBe(false);
  const copy = reload(lanes, s);
  frame(lanes, copy, { down: true, b: true });
  expect(copy.sweep?.row).toBe(0);
  expect(copy.sweep!.x).toBeGreaterThan(x);
  expect(copy.petals).toBe(0);
});

test('Night eight closes with a double fork; the Queen can be intercepted twice', () => {
  const s = lanes.initial();
  s.night = 7;
  frame(lanes, s, { b: true });
  s.queue = 1;
  s.next = 0;
  frame(lanes, s);
  const m = s.moths[0];
  expect(m.moon).toBe(true);
  expect(m.max).toBeLessThan(500);
  expect(lanes.valid({ ...s, night: 7 })).toBe(false);
  expect(lanes.valid({ ...s, moths: [{ ...m, weave: 2 }] })).toBe(false);
  const wrong = reload(lanes, s);
  const blocked = reload(lanes, s);
  for (const state of [wrong, blocked]) {
    state.moths[0].x = 84;
    delete state.moths[0].turn;
    state.lamps.forEach((l) => (l.cd = 10));
  }
  blocked.lamps[m.row].guard = 1;
  for (let i = 0; i < 4; i++) {
    frame(lanes, wrong);
    frame(lanes, blocked);
  }
  expect(wrong.hp).toBe(4);
  expect(blocked.hp).toBe(6);
  expect(lanes.result(blocked)).toBe('Festival saved!');
  s.lamps.forEach((l) => (l.cd = 30));
  const before = m.hp;
  for (const x of [513, 313]) {
    m.x = x;
    expect(m.turn).toBeDefined();
    s.row = m.turn!;
    for (let i = 0; i < 54; i++) frame(lanes, s);
    expect(m.daze).toBeGreaterThan(0);
    expect(lanes.valid(JSON.parse(JSON.stringify(s)))).toBe(true);
    m.daze = 0;
  }
  expect(m.turn).toBeUndefined();
  expect(m.hp).toBe(before - 42);
});

test('Seam power depends on the first solid tile; a linked gun can fire through the quake', () => {
  const s = quarry.initial();
  s.wave = 2;
  // 14 is the origin. A gun on 25 blocks the road ray but receives the surge.
  s.selected = 25;
  frame(quarry, s, { a: true });
  frame(quarry, s, { a: true });
  s.selected = 14;
  frame(quarry, s, { b: true });
  frame(quarry, s, { a: true });
  for (let i = 0; i < 45; i++) frame(quarry, s);
  expect(s.pulse?.rock).toBe(14);
  expect(quarry.valid({ ...s, pulse: { rock: 13, time: 1 } })).toBe(false);
  expect(quarry.valid({ ...s, pulse: { rock: 14, time: 2 } })).toBe(false);
  const road = routes(s.grid);
  s.jam = { cell: 36, time: 2 };
  s.mobs = [{ from: 36, to: road[36], f: 0, role: 0, health: 100, max: 100 }];
  s.cool[25] = 0.03;
  const stalled = reload(quarry, s);
  delete stalled.pulse;
  frame(quarry, stalled);
  expect(stalled.mobs[0].health).toBe(100);
  frame(quarry, s);
  expect(s.mobs[0].health).toBe(80);
  expect(s.cool[25]).toBeGreaterThan(0.4);
});

test('Art is read-only through pause, save and restore, including the new live overlays', () => {
  const blank: CanvasRenderingContext2D = new Proxy({} as CanvasRenderingContext2D, {
    get: () => () => blank,
  });
  const old = { document: globalThis.document, Path2D: globalThis.Path2D };
  try {
    Object.assign(globalThis, {
      document: { createElement: () => ({ getContext: () => blank }) },
      Path2D: class {
        constructor() {
          return blank;
        }
      },
    });
    const p = pine.initial();
    p.wave = 5;
    p.selected = 0;
    frame(pine, p, { a: true });
    frame(pine, p, { a: true });
    frame(pine, p, { down: true });
    frame(pine, p, { b: true });
    Object.assign(p.enemies[0], { d: 820, rush: 1, kind: 3 });
    const l = lanes.initial();
    l.night = 7;
    frame(lanes, l, { b: true });
    l.queue = 1;
    l.next = 0;
    frame(lanes, l);
    frame(lanes, l, { b: true });
    for (let j = 0; j < 28; j++) frame(lanes, l);
    l.row = l.moths[0].turn!;
    const q = quarry.initial();
    q.wave = 8;
    q.selected = 14;
    frame(quarry, q, { a: true });
    frame(quarry, q, { b: true });
    q.queue = 1;
    q.rest = 0;
    for (let j = 0; j < 180 && !q.mobs.some((m) => m.drill); j++) frame(quarry, q);
    for (const [g, state] of [
      [pine, p],
      [lanes, l],
      [quarry, q],
    ] as const) {
      const cabinet: Cabinet = g;
      const paused = reload(cabinet, state);
      const before = JSON.stringify(paused);
      cabinet.paint(blank, paused);
      expect(JSON.stringify(paused)).toBe(before);
      const resumed = reload(cabinet, paused);
      for (let i = 0; i < 140; i++) {
        frame(cabinet, paused);
        frame(cabinet, resumed);
        expect(cabinet.valid(resumed)).toBe(true);
      }
      expect(resumed).toEqual(paused);
    }
  } finally {
    for (const key of ['document', 'Path2D'] as const) {
      if (old[key] === undefined) Reflect.deleteProperty(globalThis, key);
      else Object.defineProperty(globalThis, key, { value: old[key], configurable: true });
    }
  }
});
