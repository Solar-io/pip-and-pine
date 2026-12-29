import { expect, test } from 'bun:test';
import type { Cabinet, Keys } from '../src/contract';
import { pinewatch as pine } from '../src/pinewatch';
import { lanes } from '../src/lanes';
import { quarry, routes } from '../src/quarry';
const frame = <S>(game: Cabinet<S>, s: S, k: Keys = {}) => game.tick(s, { pressed: k, held: k }, 1 / 60);
const copy = <S>(s: S): S => JSON.parse(JSON.stringify(s));

test('Live pre-power saves validate, paint without migration, then resume with both inputs', () => {
  const blank: CanvasRenderingContext2D = new Proxy({} as CanvasRenderingContext2D, {
    get: () => () => blank,
  });
  // Bun has no canvas; simulate only the paths the landscape plate needs.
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
    for (const game of [pine, lanes, quarry] as Cabinet[]) {
      const s = game.initial();
      if (game === pine) frame(game, s, { a: true });
      frame(game, s, { b: true });
      for (let i = 0; i < 50; i++) frame(game, s);
      for (const key of ['prints', 'charges', 'signals', 'petals', 'chain']) delete s[key];
      for (const m of s.moths ?? s.mobs ?? []) {
        delete m.role;
        delete m.royal;
      }
      const before = copy(s);
      expect(game.valid(s)).toBe(true);
      game.paint(blank, s);
      expect(s).toEqual(before);
      frame(game, s);
      expect(game.valid(copy(s))).toBe(true);
      expect(game.valid({ ...s, prints: [{ x: 1, y: 1, ink: 8, age: 0 }] })).toBe(false);
    }
  } finally {
    for (const key of ['document', 'Path2D'] as const) {
      if (old[key] === undefined) Reflect.deleteProperty(globalThis, key);
      else Object.defineProperty(globalThis, key, { value: old[key], configurable: true });
    }
  }
});

test('Pinewatch spends only in reach, marks the largest shell, and consumes the last signal once', () => {
  const s = pine.initial();
  s.selected = 0;
  frame(pine, s, { a: true });
  frame(pine, s, { b: true });
  const foe = s.enemies[0];
  foe.d = 560;
  pine.tap!(s, 450, 600);
  expect(s.signals).toBe(1);
  foe.d = 100;
  foe.hp = foe.max = 500;
  s.enemies.push({ ...foe, d: 110, hp: 100, max: 100 });
  pine.tap!(s, 450, 600);
  expect(s.signals).toBe(0);
  expect(foe.marked).toBe(6);
  expect(s.enemies[1].marked).toBeUndefined();
  const checkpoint = copy(s);
  expect(pine.valid(checkpoint)).toBe(true);
  pine.tap!(s, 450, 600);
  expect(s).toEqual(checkpoint);
  expect(pine.valid({ ...s, signals: 2 })).toBe(false);
  expect(pine.valid({ ...s, call: { site: 6, age: 0 } })).toBe(false);
  expect(pine.valid({ ...s, enemies: [{ ...foe, ice: 5 }] })).toBe(false);
});

test('Frost holds a pack in place for a chilled Ember combo; powers persist across pause', () => {
  const s = pine.initial();
  s.wave = 3;
  s.gold = 155;
  s.selected = 0;
  s.choice = 1;
  frame(pine, s, { a: true });
  s.selected = 1;
  s.choice = 2;
  frame(pine, s, { a: true });
  frame(pine, s, { b: true });
  const foe = s.enemies[0];
  foe.d = 160;
  foe.hp = foe.max = 500;
  s.enemies.push({ ...foe, d: 150 });
  s.towers[0]!.cd = 1;
  s.towers[1]!.cd = 1;
  frame(pine, s, { left: true, b: true });
  expect(s.enemies.every((e) => e.ice)).toBe(true);
  expect(foe.d).toBe(160);
  const resumed = copy(s);
  expect(pine.valid(resumed)).toBe(true);
  frame(pine, resumed, { right: true, b: true });
  expect(resumed.signals).toBe(0);
  expect(resumed.enemies.map((e) => e.hp)).toEqual([404, 404]);
});

test('Bloom stays on its fired row, pierces once per moth, and refills by focus relay', () => {
  const s = lanes.initial();
  lanes.tap!(s, 408, 501);
  lanes.tap!(s, 408, 501);
  expect(s.petals).toBe(0);
  s.lamps.forEach((l) => (l.cd = 2));
  for (const x of [98, 128]) s.moths.push({ x, row: 1, swift: false, hp: 100, max: 100 });
  frame(lanes, s, { up: true });
  for (let f = 0; f < 9; f++) frame(lanes, s);
  expect(s.moths.map((m) => m.hp)).toEqual([67, 67]);
  expect(s.sweep?.row).toBe(1);
  expect(s.sweep?.hits).toBe(2);
  expect(lanes.valid(copy(s))).toBe(true);
  expect(lanes.valid({ ...s, sweep: { ...s.sweep, row: 4 } })).toBe(false);
  expect(lanes.valid({ ...s, petals: -1 })).toBe(false);
  for (const row of [0, 2]) {
    s.row = row;
    s.lamps[row].cd = 0;
    s.moths.push({ x: 300, row, swift: false, hp: 1, max: 1 });
    frame(lanes, s);
  }
  expect(s.petals).toBe(3);
  frame(lanes, s, { b: true });
  expect(s.sweep?.row).toBe(1);
});

test('Quarry blast uses a delayed area, never edits the route and shares charges with rapid fire', () => {
  const s = quarry.initial();
  frame(quarry, s, { a: true });
  frame(quarry, s, { a: true });
  frame(quarry, s, { b: true });
  const road = routes(s.grid);
  frame(quarry, s, { a: true });
  expect(s.crank?.cell).toBe(36);
  expect(s.charges).toBe(1);
  frame(quarry, s, { a: true });
  expect(s.charges).toBe(1);
  frame(quarry, s, { b: true });
  expect(s.selected).toBe(road[33]);
  quarry.tap!(s, 100, 552);
  expect(s.fuse?.cell).toBe(s.selected);
  expect(s.charges).toBe(0);
  expect(quarry.valid(copy(s))).toBe(true);
  expect(quarry.valid({ ...s, fuse: { cell: 88, time: 0.5 } })).toBe(false);
  expect(quarry.valid({ ...s, crank: { cell: 33, time: 1 } })).toBe(false);
  expect(quarry.valid({ ...s, charges: 3 })).toBe(false);
  for (let i = 0; i < 40; i++) frame(quarry, s);
  expect(s.mobs.length).toBe(1);
  for (let i = 0; i < 4; i++) frame(quarry, s);
  expect(s.fuse).toBeUndefined();
  expect(s.mobs.length).toBe(0);
  expect(routes(s.grid)).toEqual(road);
});

function towerRun(kind: number) {
  const s = pine.initial();
  for (let n = 1; n <= 10 && !pine.result(s); n++) {
    for (const i of [2, 6, 4, 1, 3, 7, 5, 0]) {
      s.selected = i;
      s.choice = kind;
      for (let j = 0; j < 3; j++) frame(pine, s, { a: true });
    }
    frame(pine, s, { b: true });
    for (let f = 0; f < 6000 && s.live && !pine.result(s); f++) frame(pine, s);
    expect(pine.valid(copy(s))).toBe(true);
  }
  return s;
}
test('Pinewatch: substituting only archers or only Ember for the winning mixed build loses', () => {
  for (const kind of [0, 2]) expect(towerRun(kind).lives).toBe(0);
});
// Three cannons on a short detour, with rapid fire on a timer if asked.
function shortcut(boost: boolean) {
  const s = quarry.initial();
  for (let n = 1; n <= 9 && !quarry.result(s); n++) {
    for (const i of [37, 39, 48]) {
      s.selected = i;
      // Buy wall, cannon, first upgrade and no further.
      for (let j = s.grid[i]; j < 3; j++) frame(quarry, s, { a: true });
    }
    frame(quarry, s, { b: true });
    for (let f = 0; f < 6000 && s.live && !quarry.result(s); f++) {
      if (boost && f > 200 && f % 120 === 0) {
        s.selected = 39;
        frame(quarry, s, { a: true });
      }
      frame(quarry, s);
    }
    expect(quarry.valid(copy(s))).toBe(true);
  }
  return s;
}
test('Quarry: the three-cannon shortcut loses even with timed rapid fire', () => {
  expect(shortcut(false).lives).toBe(0);
  expect(shortcut(true).lives).toBe(0);
});
test('Quarry: moving one wall one tile sends an equally long road the other side of the guns', () => {
  const road = (last: number) => {
    const grid = quarry.initial().grid;
    for (const i of [37, 39, 48, 58, last, 70]) grid[i] = 1;
    const next = routes(grid),
      out: number[] = [];
    for (let i = 33; i !== 54; i = next[i]) out.push(i);
    return out;
  };
  const north = road(1),
    south = road(2);
  expect([north.length, south.length]).toEqual([17, 17]);
  const rows = (path: number[]) => path.reduce((n, i) => n + Math.floor(i / 11), 0);
  expect(rows(south)).toBeGreaterThan(rows(north));
});
test('Quarry: a guard sheds its shield at step 12 or while stunned, even after reload', () => {
  const s = quarry.initial();
  s.wave = 6;
  frame(quarry, s, { b: true });
  for (let f = 0; f < 80; f++) frame(quarry, s);
  const guard = s.mobs.find((m) => m.role === 3)!;
  expect(guard).toBeDefined();
  s.mobs = [guard];
  s.queue = 0;
  for (const i of [37, 39, 48]) s.grid[i] = 1;
  s.grid[42] = 2;
  const next = routes(s.grid);
  let cell = 33;
  for (let i = 0; i < 11; i++) cell = next[cell];
  const damage = (from: number, stun = 0) => {
    const saved = copy(s);
    const m = saved.mobs[0];
    Object.assign(m, { from, to: next[from], f: 0, stun });
    expect(quarry.valid(saved)).toBe(true);
    frame(quarry, saved);
    return guard.health - m.health;
  };
  expect(damage(cell)).toBe(5);
  expect(damage(cell, 1)).toBe(20);
  expect(damage(next[cell])).toBe(20);
  expect(quarry.valid({ ...s, mobs: [{ ...guard, role: 4 }] })).toBe(false);
});
function festival(play: 'solo' | 'focus' | 'bloom') {
  const s = lanes.initial();
  for (let n = 1; n <= 8 && !lanes.result(s); n++) {
    for (let row = 0; row < 4; row++) {
      s.row = play === 'solo' ? 1 : row;
      frame(lanes, s, { a: true, right: play === 'solo' });
    }
    frame(lanes, s, { b: true });
    for (let f = 0; f < 6000 && s.live && !lanes.result(s); f++) {
      if (play !== 'solo' && f % 24 === 0) {
        const front = s.moths.reduce((a, m) => (!a || m.x < a.x ? m : a), s.moths[0]);
        s.row = front?.row ?? 0;
        if (play === 'bloom' && front?.x < 422) frame(lanes, s, { b: true });
      }
      frame(lanes, s);
    }
    expect(lanes.valid(copy(s))).toBe(true);
  }
  return s;
}
test('Lantern: one upgraded lane fails; timed flowers save more hearts than focus alone', () => {
  expect(festival('solo').hp).toBe(0);
  const focused = festival('focus');
  expect(focused.hp).toBeGreaterThan(0);
  expect(festival('bloom').hp).toBeGreaterThan(focused.hp);
});
