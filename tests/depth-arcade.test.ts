import { expect, test } from 'bun:test';
import { star } from '../src/action/star';
import { fuse } from '../src/action/fuse';
import { oneYard } from './fuse-kit';
import { walker } from '../src/action/grid';
import type { Cabinet, Keys } from '../src/contract';

function step<S>(g: Cabinet<S>, s: S, n = 1, held: Keys = {}) {
  for (let t = 0; t < n; t++) g.tick(s, { held, pressed: {} }, 1 / 60);
}

test('Patrol: warning locks a lane; spending Pulse during the dive removes the attacker', () => {
  const s = star.initial();
  step(star, s, 160);
  expect(s.dive?.age).toBeLessThan(0.9);
  const target = s.dive!;
  expect(star.valid({ ...s, dive: { ...target, lane: -1 } })).toBeFalse();
  expect(star.valid({ ...s, dive: { ...target, age: 8 } })).toBeFalse();
  expect(star.valid({ ...s, dive: { ...target, slot: 0 } })).toBeFalse();
  step(star, s, 60, { right: true });
  expect(s.dive?.lane).toBe(target.lane);
  expect(s.dive?.age).toBeGreaterThan(0.9);
  s.charge = 6;
  step(star, s, 1, { b: true });
  expect(s.dive).toBeNull();
  expect(s.swarm.some((d) => d.slot === target.slot)).toBeFalse();
  expect(star.valid(s)).toBeTrue();
  expect(star.valid({ ...s, dive: target })).toBeFalse();
});

test('Patrol: the last formation has a shielded heart; pulse can bypass both guards', () => {
  const s = star.initial();
  s.wave = 3;
  s.swarm = [
    { slot: 6, hp: 2 },
    { slot: 9, hp: 2 },
    { slot: 12, hp: 2 },
  ];
  s.safe = 0;
  s.bolts = [{ x: 240, y: 72 }];
  step(star, s);
  expect(s.swarm[1].hp).toBe(2);
  expect(star.status(s)).toContain('Guard');
  s.charge = 6;
  s.bolts = [{ x: 240, y: 72 }];
  step(star, s, 1, { b: true });
  expect(s.swarm[1].hp).toBe(1);
  expect(star.status(s)).toContain('Open');
  expect(star.valid(s)).toBeTrue();
});

test('Fuse: stamped crates leave loot after the flames; a guard absorbs one fire and not the next', () => {
  const s = oneYard();
  s.charges = [{ owner: 0, tile: 14, fuse: 0.01 }];
  s.crew = [walker(29), walker(154), null, null];
  step(fuse, s);
  expect(s.drops).toContain(16);
  step(fuse, s, 30);
  s.crew[0] = walker(16);
  step(fuse, s);
  expect(s.guard).toBeTrue();
  expect(s.drops).not.toContain(16);
  s.flame[16] = 0.46;
  step(fuse, s, 30);
  expect(s.crew[0]).toBeTruthy();
  expect(s.guard).toBeFalse();
  step(fuse, s, 40);
  s.flame[16] = 0.46;
  step(fuse, s);
  expect(fuse.result(s)).toBe('Caught in the blast');
  expect(fuse.valid(s)).toBeTrue();
  expect(fuse.valid({ ...s, drops: [16, 16] })).toBeFalse();
  expect(fuse.valid({ ...s, drops: [16], yard: oneYard().yard })).toBeFalse();
  expect(fuse.valid({ ...s, guard: 42 })).toBeFalse();
});

test('Fuse: the long pot badge changes blast reach, and the warning precedes a late lane fire', () => {
  const s = oneYard();
  s.crew = [walker(17), walker(154), null, null];
  s.charges = [{ owner: 0, tile: 17, fuse: 0.01 }];
  s.reach = true;
  step(fuse, s);
  expect(s.flame[20]).toBe(0); // crate at 19
  const f = oneYard();
  f.crew = [walker(14), walker(154), null, null];
  f.reach = true;
  f.charges = [{ owner: 0, tile: 70, fuse: 0.01 }];
  f.yard = f.yard.replaceAll('+', '.');
  step(fuse, f);
  expect(f.flame[73]).toBeGreaterThan(0);
  f.time = 59;
  f.spare = 31;
  expect(fuse.status(f)).toContain('Rows');
  step(fuse, f, 62);
  expect(f.flame[14]).toBeGreaterThan(0);
  expect(fuse.valid(f)).toBeTrue();
});

// The host draws a resumed save before the first simulation step. No hidden migration in paint.
const ctx = new Proxy(
  { createLinearGradient: () => ({ addColorStop() {} }) },
  {
    get: (obj, key) => Reflect.get(obj, key) ?? (() => {}),
  },
) as unknown as CanvasRenderingContext2D;
for (const [game, added] of [
  [star, 'open dive'],
  [fuse, 'drops guard reach grace'],
] as const) {
  test(`${game.name}: legacy mid-session JSON paints unchanged, resumes, and resaves`, () => {
    const g: Cabinet = game;
    const s: any = game === fuse ? oneYard() : g.initial();
    step(g, s, 61, { a: true });
    for (const k of added.split(' ')) delete s[k];
    const json = JSON.stringify(s);
    expect(g.valid(JSON.parse(json))).toBeTrue();
    expect(g.valid({ ...s, [added.split(' ')[0]]: 'bad' })).toBeFalse();
    g.paint(ctx, s);
    expect(JSON.stringify(s)).toBe(json);
    const copy = JSON.parse(json);
    for (let i = 0; i < 122; i++) {
      step(g, s);
      step(g, copy);
      if (!g.valid(JSON.parse(JSON.stringify(s)))) throw Error(`${g.id} save broke on frame ${i}`);
    }
    expect(s).toEqual(copy);
    expect(JSON.stringify(s).length).toBeLessThan(15000);
    g.paint(ctx, s);
    expect(s).toEqual(copy);
  });
}

test('Patrol: sweeping the formations with Fire and Pulse clears the three stages', () => {
  const s = star.initial();
  let right = true,
    crown = false;
  for (let i = 0; i < 4800 && !star.result(s); i++) {
    if (i % 20 === 0) {
      if (s.x >= 390) right = false;
      if (s.x <= 90) right = true;
    }
    step(star, s, 1, { a: true, b: true, right, left: !right });
    if (!star.valid(s)) throw Error('invalid flight frame ' + i);
    if (!s.time && s.wave === 3) {
      crown = true;
      expect(s.swarm.find((d) => d.slot === 9)?.hp).toBe(4);
      star.paint(ctx, s);
    }
  }
  expect(crown).toBeTrue();
  expect(star.result(s)).toBe('Clear skies!');
});

test('Fuse: violet plants ahead of a moving courier, red waits until in range', () => {
  const probe = (i: number) => {
    const s = oneYard();
    s.yard = s.yard.replaceAll('+', '.');
    s.crew = [{ ...walker(14), dir: 1 }, null, null, null];
    s.crew[i] = walker(18);
    step(fuse, s);
    expect(fuse.valid(s)).toBeTrue();
    return s.charges.length;
  };
  expect(probe(1)).toBe(0);
  expect(probe(2)).toBe(1);
});

test('Fuse: tap to plant, cut the corner, wait out the blast and take the shield', () => {
  const s = oneYard();
  step(fuse, s, 12, { right: true });
  fuse.tick(s, { held: { left: true }, pressed: { a: true } }, 1 / 60);
  step(fuse, s, 11, { left: true });
  step(fuse, s, 12, { down: true });
  step(fuse, s, 157);
  expect(s.crew[0]?.tile).toBe(27);
  expect(s.drops).toContain(16);
  step(fuse, s, 12, { up: true });
  step(fuse, s, 24, { right: true });
  expect(s.guard).toBeTrue();
  expect(fuse.valid(s)).toBeTrue();
});
