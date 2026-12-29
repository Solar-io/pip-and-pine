import { expect, test } from 'bun:test';
import { paintField } from '../src/passes/art';
import { maps, project } from '../src/passes/maps';
import { foes, kinds, spells, tools, type Battle, type Overlay } from '../src/passes/model';

function battle(map = 0): Battle {
  return {
    map,
    difficulty: 'Normal',
    wave: 1,
    live: true,
    result: null,
    elapsed: 2,
    gold: 100,
    lives: 10,
    maxLives: 10,
    kills: 0,
    towers: maps[map].sites.map(() => null),
    enemies: [],
    hero: { at: [218, 260], to: [218, 260], level: 1, xp: 0, hp: 30, maxHp: 40, cool: 0, revive: 0 },
    blocks: [],
    cooldown: { Flare: 0, Squall: 0, Briar: 0, Block: 0 },
    effects: [],
    spawn: 1,
    next: 1,
    serial: 0,
  };
}

// A recording context lets us verify canvas-space hit correspondence without a browser dependency.
function draw(b: Battle, o: Overlay, width = 880, height = 490) {
  const labels: string[] = [],
    circles: number[][] = [],
    paths: string[] = [],
    transforms: number[][] = [];
  let depth = 0;
  const stub = new Proxy(
    {
      canvas: { width, height },
      scale: (x: number, y: number) => {
        if (depth === 2) transforms.push([x, y]);
      },
      save: () => depth++,
      restore: () => depth--,
      fillText: (s: string) => labels.push(s),
      ellipse: (x: number, y: number, w: number, h: number) => circles.push([x, y, w, h]),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
    },
    { get: (target, k) => Reflect.get(target, k) ?? (() => {}) },
  );
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Path2D');
  Object.defineProperty(globalThis, 'Path2D', {
    configurable: true,
    value: class {
      constructor(d: string) {
        paths.push(d);
      }
    },
  });
  try {
    paintField(stub as unknown as CanvasRenderingContext2D, b, o);
  } finally {
    if (original) Object.defineProperty(globalThis, 'Path2D', original);
    else Reflect.deleteProperty(globalThis, 'Path2D');
  }
  expect(depth).toBe(0);
  return { labels, circles, paths, transforms };
}

test('Full-bleed landscapes preserve screen aspect of every pad, tower, invader and hero', () => {
  const b = battle();
  b.towers[0] = { kind: 'Archer', branch: 0, cool: 0, priority: 'Strong' };
  b.enemies = [
    {
      kind: 'Crown',
      id: 0,
      route: 0,
      distance: 72,
      hp: 15,
      maxHp: 30,
      speed: 30,
      armor: 2,
      root: 0,
      slow: 0,
      mark: 0,
    },
  ];
  for (const [w, h] of [
    [844, 390],
    [568, 320],
    [1440, 900],
    [1760, 980],
  ]) {
    const { transforms } = draw(b, {}, w, h);
    const units = transforms.slice(-15);
    expect(units).toHaveLength(15);
    for (const [x, y] of units) expect((x * w) / 880).toBeCloseTo((y * h) / 490, 6);
  }
});

test('Pinefold: thirteen numbered clearings, true hazard and spell radius, no state writes', () => {
  const b = battle(),
    copy = structuredClone(b);
  const { labels, circles } = draw(b, { aim: 'Squall', cursor: [288, 212] });
  expect(labels.filter((s) => !s.startsWith('Lv'))).toEqual(maps[0].sites.map((_, i) => String(i + 1)));
  const h = maps[0].hazard;
  expect(circles).toContainEqual([...h.center, h.radius, h.radius]);
  expect(circles).toContainEqual([288, 212, spells.Squall.radius, spells.Squall.radius]);
  expect(b).toEqual(copy);
});

test('Block reticle snaps to the road, not the pointer or a clearing', () => {
  const b = battle(),
    cursor = [163, 210] as const;
  const { at } = project(b.map, cursor);
  const { circles } = draw(b, { aim: 'Block', cursor });
  expect(circles).toContainEqual([...at, 25, 16]);
  expect(circles).not.toContainEqual([...cursor, 25, 16]);
});

test('Hero stays visible with a move order to either extreme corner', () => {
  for (const at of [
    [0, 0],
    [880, 490],
  ] as const) {
    const b = battle();
    b.hero.at = at;
    b.hero.to = at;
    const { circles } = draw(b, {});
    expect(circles).toContainEqual([...at, 4, 4]);
  }
});

test('Five hazard symbols, all on their actual effect boundaries', () => {
  const glyphs = maps.map(({ hazard }, map) => {
    const { circles, paths } = draw(battle(map), {});
    expect(circles).toContainEqual([...hazard.center, hazard.radius, hazard.radius]);
    return paths.join(' ');
  });
  expect(new Set(glyphs).size).toBe(5);
});

test('Built ranges match combat; upgrades and creatures have distinct silhouettes', () => {
  const b = battle();
  for (const kind of kinds) {
    const variants = [null, 0, 1].map((branch) => {
      b.towers[0] = { kind, branch: branch as 0 | 1 | null, cool: 0, priority: 'First' };
      const art = draw(b, { site: 0 });
      const range = tools[kind].range;
      expect(art.circles).toContainEqual([...maps[0].sites[0], range, range]);
      expect(art.labels).not.toContain('1');
      return art.paths.join(' ');
    });
    expect(new Set(variants).size).toBe(3);
  }
  const shapes = foes.map((kind) => {
    b.enemies = [
      {
        kind,
        id: 0,
        route: 0,
        distance: 72,
        hp: 15,
        maxHp: 30,
        speed: 30,
        armor: 2,
        root: 0,
        slow: 0,
        mark: 0,
      },
    ];
    return draw(b, {}).paths.join(' ');
  });
  expect(new Set(shapes).size).toBe(foes.length);
});
