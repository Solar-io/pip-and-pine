import { describe, expect, test } from 'bun:test';
import { follow, HUD, newCamera, runner } from '../src/side/rush/camera';
import { levels } from '../src/side/rush/levels';
import { surface } from '../src/side/rush/level';
import { createWorld, step, type World } from '../src/side/rush/world';
import { macros, pad, play, search } from './side-rush-kit';

const screens = [[393, 852], [852, 393], [1440, 900]] as const;

test('five places, two acts each, five big pearls an act and a machine at the end of each place', () => {
  const themes = ['lagoon', 'reeds', 'cliffs', 'millworks', 'moonfalls'];
  expect(levels.map((l) => `${l.theme} ${l.act}`)).toEqual(themes.flatMap((t) => [`${t} 1`, `${t} 2`]));
  expect(levels.map((l) => l.big.length)).toEqual(Array(10).fill(5));
  expect<unknown>(levels.map((l) => l.boss?.kind)).toEqual(['crab', 'frog', 'winch', 'grinder', 'pike'].flatMap((k) => [undefined, k]));
  // Each second act brings something of its own; no first act has it.
  expect(levels.filter((l) => l.act === 1 && l.gadgets.length)).toEqual([]);
  expect<unknown>(levels.filter((l) => l.act === 2).map((l) => [l.gadgets[0]?.kind ?? 'none', l.tracks.some((t) => t.kind === 'lily')])).toEqual([
    ['clam', false], ['none', true], ['wind', false], ['stamper', false], ['moon', false],
  ]);
  for (const l of levels) {
    expect(l.goal.x).toBeGreaterThan(9000);
    expect(l.sluices.length).toBeGreaterThan(0);
    expect(l.tracks.filter((t) => t.kind === 'ledge').length).toBeGreaterThan(l.id === 'reeds-2' ? -1 : 1);
  }
});

test('every thorn rests on something', () => {
  for (const l of levels)
    for (const t of l.thorns)
      expect([l.id, t.x, l.tracks.some((track) => Math.abs((surface(track, t.x)?.y ?? 1e9) - t.y) < 2)]).toEqual([l.id, t.x, true]);
});

// The scripted player finishes each act by pad alone, while three screens watch him do it.
for (const level of levels)
  test(`${level.name} can be finished, and every screen sees far enough ahead`, () => {
    const eyes = screens.map(([w, h]) => ({ w, h, camera: newCamera() }));
    let fast = 0,
      blind = 0,
      lost = 0,
      unseen = 0,
      beheaded = 0;
    const done = play(level, (world) => {
      const h = world.hero;
      const speed = runner(world).speed;
      for (const eye of eyes) {
        const boss = world.boss && world.boss.state !== 'wait' && world.boss.state !== 'dead' ? world.boss : undefined;
        const view = follow(eye.camera, eye.w, eye.h, runner(world), level.bottom, false, boss?.x);
        // A machine that has opened up is in the picture.
        // Its whole head, and a claw about to drop, are clear of the score line.
        const tell = boss && (boss.state === 'attack' || (boss.state === 'warn' && boss.t > 0.5));
        if (tell && (boss.y - 120 - eye.camera.y) * view.scale < HUD - 4) beheaded++;
        if (tell && (boss.arena.floor - 298 - eye.camera.y) * view.scale < HUD - 4) beheaded++;
        if (boss?.state === 'open' && boss.t > 1 && Math.abs(boss.x - eye.camera.x - view.w / 2) > view.w / 2) unseen++;
        const x = h.x - eye.camera.x,
          y = h.y - eye.camera.y;
        if (world.status === 'play' && (x < 0 || x > view.w || y < 0 || y > view.h)) lost++;
        // The deck is framed round the machine instead.
        if (speed > 380 && h.x > 600 && !boss) {
          fast++;
          if ((view.w - x) / speed < 0.5) blind++;
        }
      }
    });
    expect(done?.status).toBe('clear');
    expect(lost).toBe(0);
    expect(unseen).toBe(0);
    expect(beheaded).toBe(0);
    expect(fast).toBeGreaterThan(100);
    // Only in the instant after a turn or a sudden boost.
    expect(blind / fast).toBeLessThan(0.05);
  }, 30000);

for (const level of levels)
  test(`holding right never finishes ${level.name}, and earns no help`, () => {
    let world = createWorld(level);
    for (let i = 0; i < 60 * 240 && world.status !== 'clear'; i++) {
      step(world, pad(1));
      if (world.status === 'dead') world = createWorld(level, { post: world.post, aid: world.aid });
    }
    expect(world.status).not.toBe('clear');
    expect([world.aid.lifts, world.aid.bridges]).toEqual([[], []]);
  }, 30000);

test('a dash from the basin climbs every sluice, and pushing on alone never does', () => {
  for (const level of levels)
    for (const sluice of level.sluices) {
      const basin = level.tracks.findIndex((t) => t.points[0].x === sluice.from && t.points[0].y === sluice.floor);
      const stand = () => {
        const world = createWorld(level);
        Object.assign(world.hero, { x: sluice.from + 30, y: sluice.floor, ground: true, track: basin });
        return world;
      };
      const pushing = stand();
      for (let i = 0; i < 60 * 30; i++) step(pushing, pad(1));
      expect(pushing.hero.x).toBeLessThan(sluice.to);
      expect(pushing.aid.lifts).toEqual([]);
      const dashing = stand();
      for (let i = 0; i < 40; i++) step(dashing, pad(0, 1));
      for (let i = 0; i < 300; i++) step(dashing, pad(1));
      expect(dashing.hero.x).toBeGreaterThan(sluice.to);
    }
}, 30000);

for (const level of levels)
  test(`every big pearl and high board in ${level.name} can be reached`, () => {
    const from = (x: number, back: number) => createWorld(level, { post: level.posts.reduce((n, p, i) => (p.x < x - back ? i : n), 0) });
    const found = (start: World, done: (w: World) => boolean, x: number, y: number) =>
      !!search(start, done, (w) => -Math.hypot(w.hero.x - x, (w.hero.y - 18 - y) * 1.5), { limit: 25000, moves: macros });
    level.big.forEach((p, i) => expect([i, found(from(p.x, 500), (w) => !!(w.big & (1 << i)), p.x, p.y)]).toEqual([i, true]));
    level.tracks.forEach((track, i) => {
      if (track.kind !== 'ledge') return;
      const mid = track.points[track.points.length >> 1];
      expect([i, found(from(track.points[0].x, 200), (w) => w.hero.ground && w.hero.track === i, mid.x, mid.y)]).toEqual([i, true]);
    });
  }, 30000);
