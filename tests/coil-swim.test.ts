import { expect, test } from 'bun:test';
import { start, swim } from '../src/race/arena/swim';
import {
  bloom,
  bloomRadius,
  distance,
  girth,
  hazard,
  names,
  pack,
  point,
  rank,
  season,
  size,
  spacing,
  type Arena,
  type Level,
} from '../src/race/arena/world';

const idle = { held: {}, pressed: {} };
function steps(s: Arena, n: number, input: Parameters<typeof swim>[1] = idle) {
  for (let i = 0; i < n; i++) swim(s, input);
}
function alone() {
  const s = start();
  s.swimmers.length = 1;
  s.food = [];
  return s;
}

test('launch: three live fields with a safe opening harvest, varied ranks and moving rivals', () => {
  for (const level of [0, 1, 2] as const) {
    const s = start(level, undefined, 93);
    expect(s.tick).toBe(0);
    expect(s.swimmers).toHaveLength(names.length);
    expect(rank(s)).toBeGreaterThan(1);
    expect(rank(s)).toBeLessThan(names.length);
    const [p, ...others] = s.swimmers;
    expect([p.x, p.y, p.angle]).toEqual([size / 2, size / 2, 0]);
    expect(others.filter((r) => distance(p, r) < 350 ** 2).length).toBeGreaterThanOrEqual(2);
    for (const r of s.swimmers) {
      expect(hazard(r)).toBe('');
      expect(r.trail.every((t) => !hazard(point(t)))).toBeTrue();
    }
    const before = structuredClone(s);
    steps(s, 90);
    expect(s.lives).toBe(2);
    expect(p.length).toBeGreaterThan(before.score);
    expect(others.every((r, i) => distance(r, before.swimmers[i + 1]) > 0)).toBeTrue();
    expect(others.some((r, i) => r.length > before.swimmers[i + 1].length)).toBeTrue();
  }
});

test('Quiet keeps the starter seeds but puts the first double harvest across the creek', () => {
  const quiet = start();
  const [p] = quiet.swimmers;
  expect(distance(p, bloom(quiet))).toBeGreaterThan((1000 + bloomRadius) ** 2);
  expect(quiet.food.filter((f) => distance(f, bloom(quiet)) <= bloomRadius ** 2).length).toBeGreaterThanOrEqual(18);
  expect(quiet.food.slice(0, 3).map((f) => f.x - p.x)).toEqual([55, 112, 174]);
  const swift = start(1);
  expect(bloom(swift)).toEqual({ x: 2160, y: 1700 });
  expect(bloom(start(2))).toEqual(bloom(swift));
  for (const tick of [season, 2 * season, 3 * season, 4 * season]) {
    expect(bloom({ ...quiet, tick })).toEqual(bloom({ ...swift, tick }));
  }
});

test('cadence: absolute aim wraps, quick taps and diagonal holds turn gradually and coast after lift', () => {
  const s = alone(),
    p = s.swimmers[0];
  swim(s, { ...idle, aim: (3 * Math.PI) / 2 });
  expect(p.angle).toBeLessThan(0);
  expect(p.angle).toBeGreaterThan(-0.2);
  steps(s, 29);
  expect(p.angle).toBeCloseTo(-Math.PI / 2);
  steps(s, 30, { pressed: {}, held: { down: true, right: true } });
  expect(p.angle).toBeCloseTo(Math.PI / 4);
  swim(s, { held: {}, pressed: { left: true } });
  steps(s, 40);
  expect(Math.abs(p.angle)).toBeCloseTo(Math.PI);
});

test('cadence: trail samples by distance; pulsing boost cannot dodge the length cost', () => {
  const s = alone(),
    p = s.swimmers[0];
  const x = p.x,
    initial = p.length;
  steps(s, 10);
  expect(p.x - x).toBeCloseTo(30);
  expect(point(p.trail[0]).x).toBe(x + 30 - spacing);
  expect(point(p.trail[1]).x).toBe(x + 30 - 2 * spacing);
  const boost = { held: { a: true }, pressed: {} };
  steps(s, 8, boost);
  expect(p.boost).toBeTrue();
  expect(p.x - x).toBeGreaterThan(70);
  steps(s, 3);
  expect(p.boost).toBeFalse();
  expect(p.burn).toBe(0.5);
  steps(s, 8, boost);
  expect(p.length).toBe(initial - 1);
  expect(p.burn).toBe(0);
  expect(p.trail.length).toBeLessThanOrEqual(p.length);
  expect(s.score).toBe(initial);
});

test('growth: the same seed doubles only in the current cove; earned lengths exceed the old goal', () => {
  for (const tick of [0, season]) {
    const s = alone(),
      p = s.swimmers[0];
    const seed = { ...bloom(s), value: 2 };
    s.tick = tick;
    p.x = seed.x - 3;
    p.y = seed.y;
    p.trail = [];
    p.length = 500;
    s.food = [seed];
    swim(s, idle);
    expect(p.length).toBe(tick ? 502 : 504);
    expect(s.score).toBe(p.length);
    expect(s.records[0].length).toBe(p.length);
    expect(s.food).not.toContain(seed);
  }
});

test('recovery: one bank rescue shrinks the swimmer and resets the streak, then idle ends and freezes', () => {
  const s = start(),
    p = s.swimmers[0];
  p.x = size - 13;
  p.length = 40;
  s.lead = 150;
  swim(s, idle);
  expect([s.lives, s.crash, s.lead]).toEqual([1, 'bank', 0]);
  const recovered = s.swimmers[0];
  expect(recovered.length).toBeLessThan(40);
  expect(recovered.grace).toBeGreaterThan(0);
  expect(hazard(recovered)).toBe('');
  for (const r of s.swimmers.slice(1)) {
    expect(distance(recovered, r)).toBeGreaterThan(24 ** 2);
    expect(r.trail.every((t) => distance(recovered, point(t)) > 24 ** 2)).toBeTrue();
  }
  for (const level of [0, 1, 2] as Level[]) {
    const idleGame = start(level);
    steps(idleGame, 1600);
    expect(idleGame.lives).toBe(0);
    expect(idleGame.crash).toBeTruthy();
    expect(idleGame.swimmers[0].x).toBeWithin(0, size);
    const frozen = structuredClone(idleGame);
    steps(idleGame, 20);
    expect(idleGame).toEqual(frozen);
  }
});

test('the shore is solid, you cross your own body, and rivals still catch their own tail', () => {
  const s = alone(),
    p = s.swimmers[0];
  p.x = 2560 - 123;
  p.y = 1650;
  swim(s, idle);
  expect(s.crash).toBe('island');
  const loop = alone(),
    head = loop.swimmers[0];
  head.trail[head.trail.length - 1] = pack(head.x + 3, head.y);
  head.gap = spacing - 1;
  const grow = structuredClone(loop);
  grow.food.push({ x: head.x + 3, y: head.y, value: 1 });
  swim(loop, idle);
  swim(grow, idle);
  expect(loop.lives).toBe(2);
  expect([grow.lives, grow.crash]).toEqual([2, '']);
  const rivals = start(),
    r = rivals.swimmers[1];
  r.trail[r.trail.length - 1] = pack(r.x + 2, r.y);
  r.gap = spacing - 1;
  rivals.food = [{ x: Math.round(r.x) + 2, y: Math.round(r.y), value: 1 }];
  swim(rivals, idle);
  expect(rivals.swimmers[1].grace).toBeGreaterThan(0); // caught, and back shielded
});

test('traffic: both heads crash simultaneously, scatter food and re-enter clear of each other', () => {
  const s = start(),
    [p, r] = s.swimmers;
  Object.assign(r, { x: p.x + 27, y: p.y, angle: Math.PI, aim: Math.PI, trail: [] });
  s.food = [];
  swim(s, idle);
  expect(s.crash).toBe('rival');
  expect(s.swimmers[1].grace).toBeGreaterThan(0);
  expect(distance(s.swimmers[0], s.swimmers[1])).toBeGreaterThan(24 ** 2);
  expect(s.food.some((f) => distance(f, p) < 100 ** 2 && f.value > 1)).toBeTrue();
  expect(s.swimmers).toHaveLength(names.length);
});

test('rankings: a tie breaks the streak, 600 sole ticks award exactly once even after a loss of lead', () => {
  const records = [
    { length: 88, crowns: 1 },
    { length: 42, crowns: 3 },
    { length: 18, crowns: 0 },
  ];
  const s = start(1, records),
    [p, r] = s.swimmers;
  p.length = r.length = 100;
  s.lead = 599;
  swim(s, idle);
  expect(s.lead).toBe(0);
  p.length = 200;
  s.lead = 598;
  swim(s, idle);
  expect(s.records[1].crowns).toBe(3);
  swim(s, idle);
  expect(s.records[1]).toEqual({ length: 200, crowns: 4 });
  r.length = 300; // well clear of anything the wider head gathers meanwhile
  steps(s, 2);
  expect(s.lead).toBe(600);
  expect(rank(s)).toBe(2);
  expect(s.lives).toBe(2);
  expect(s.records[1].crowns).toBe(4);
  expect(records[1]).toEqual({ length: 42, crowns: 3 });
  expect(start(2, s.records).records).toEqual(s.records);
});

test('final impact retains the peak harvest and cannot take a permanent crown away', () => {
  const s = alone(),
    p = s.swimmers[0];
  s.lives = 1;
  s.lead = 600;
  s.records[0].crowns = 1;
  p.x = size - 13;
  s.food.push({ x: p.x - 9, y: p.y, value: 3 });
  swim(s, idle);
  expect(s.lives).toBe(0);
  expect(s.lead).toBe(600);
  expect(s.score).toBe(p.length);
  expect(s.records[0]).toEqual({ length: s.score, crowns: 1 });
});

test('traffic: grace permits passage through a rival body until its last protected tick', () => {
  const s = start(),
    [p, r] = s.swimmers;
  p.grace = 1;
  r.trail.push(pack(p.x + 3, p.y));
  r.length++;
  swim(s, idle);
  expect(s.lives).toBe(2);
  expect(p.grace).toBe(0);
  swim(s, idle);
  expect(s.crash).toBe('rival');
});

test('checkpoint: JSON replay across migrating food, AI turns, boosts and recovery is identical', () => {
  const s = start(2, undefined, 0);
  s.tick = season - 10;
  steps(s, 7, { held: { a: true }, pressed: {} });
  const restored: Arena = JSON.parse(JSON.stringify(s));
  for (let i = 0; i < 720; i++) {
    const input = { ...idle, aim: i < 20 ? -0.3 : 0 };
    swim(s, input);
    swim(restored, input);
  }
  expect(s).toEqual(restored);
  expect(s.rng).not.toBe(start(2, undefined, 0).rng);
});

test('the first recovery leaves room to steer after the shield expires on all opening currents', () => {
  for (const level of [0, 1, 2] as const) {
    const s = start(level);
    while (s.lives === 2 && s.tick < 1600) swim(s, idle);
    expect(s.lives).toBe(1);
    const protectedTicks = s.swimmers[0].grace;
    steps(s, protectedTicks + 30);
    expect(s.lives).toBe(1);
  }
});

test('eating widens any swimmer, to three times the start only when very long', () => {
  expect([14, 140, 257, 500, 900].map(girth).map((g) => +g.toFixed(2))).toEqual([1, 1.52, 2, 3, 3]);
  const reach = (length: number, who = 0) => {
    const s = start();
    const p = s.swimmers[who];
    Object.assign(p, { length, trail: [] });
    s.food = [{ x: Math.round(p.x) + 3, y: Math.round(p.y) + 36, value: 1 }];
    swim(s, idle);
    return p.length > length;
  };
  expect([reach(14), reach(500)]).toEqual([false, true]);
  expect([reach(14, 1), reach(500, 1)]).toEqual([false, true]);
});

test('a body is hit at its full width, yours and a rival’s alike', () => {
  const beside = (length: number, wide = 0) => {
    const s = start(),
      [p, r] = s.swimmers;
    s.swimmers.length = 2;
    s.food = [];
    for (const one of [p, r]) one.trail = [];
    s.swimmers[wide].length = length;
    Object.assign(r, { x: p.x, y: p.y + 40, angle: 0, aim: 0 });
    // A short stretch of body beside the other head, so only width decides it.
    s.swimmers[wide].trail = [pack(s.swimmers[wide].x, s.swimmers[wide].y)];
    swim(s, idle);
    return [s.lives, s.swimmers[1].grace > 0];
  };
  expect(beside(14)).toEqual([2, false]);
  expect(beside(500)).toEqual([2, true]);
  expect(beside(500, 1)).toEqual([1, false]);
});
