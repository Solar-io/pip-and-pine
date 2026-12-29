import { expect, test } from 'bun:test';
import { follow, newCamera, runner } from '../src/side/rush/camera';
import { surface } from '../src/side/rush/level';
import { levels } from '../src/side/rush/levels';
import { createWorld, step, type Pad } from '../src/side/rush/world';
import { pad } from './side-rush-kit';

const screens = [[393, 852], [852, 393], [1440, 900]] as const;
const level = levels[0];
// Somewhere level to stand, with nobody about.
const flat = (() => {
  const ground = level.tracks.filter((t) => t.kind === 'ground');
  for (let x = 900; ; x += 20)
    if (ground.some((t) => Array.from({ length: 41 }, (_, i) => surface(t, x - 400 + i * 20)?.y).every((y, _, all) => y !== undefined && y === all[0]))) return x;
})();

function watch(w: number, h: number) {
  const world = createWorld(level),
    camera = newCamera();
  world.foes.length = 0;
  world.hero.x = flat;
  world.hero.y = level.tracks.map((t) => (t.kind === 'ground' ? surface(t, flat)?.y : undefined)).find((y) => y !== undefined)!;
  const look = () => {
    const view = follow(camera, w, h, runner(world), level.bottom);
    return { x: camera.x, y: camera.y, w: view.w, hero: world.hero.x };
  };
  // What the view does while the pad is held for a while and then let go.
  const press = (held: Pad, ticks: number, then = 240) => {
    const from = look(),
      seen = [from];
    for (let i = 0; i < ticks + then; i++) {
      step(world, i < ticks ? { ...held, jumped: held.jump && i === 0 } : pad());
      seen.push(look());
    }
    const way = held.x < 0 ? -1 : 1,
      out = seen.map((s) => (s.x - from.x) * way),
      end = seen[seen.length - 1];
    let path = 0;
    for (let i = 1; i < seen.length; i++) path += Math.abs(seen[i].x - seen[i - 1].x);
    return { hero: (end.hero - from.hero) * way, far: Math.max(...out), back: Math.max(...out) - (end.x - from.x) * way, path, bob: Math.max(...seen.map((s) => Math.abs(s.y - from.y))), seen, end };
  };
  press(pad(), 1);
  return { world, camera, look, press };
}

for (const [w, h] of screens) {
  test(`a tap either way does not swing the view at ${w}x${h}`, () => {
    for (const ticks of [4, 8, 14]) {
      const eye = watch(w, h);
      for (const way of [1, -1, -1, 1]) {
        const tap = eye.press(pad(way), ticks);
        expect(Math.abs(tap.hero)).toBeLessThan(40);
        // The view may keep up with him. It may not run on ahead, nor come back when he stops.
        expect(tap.far).toBeLessThan(Math.max(0, tap.hero) + 1);
        expect(tap.back).toBeLessThan(1);
        expect(tap.path).toBeLessThan(Math.abs(tap.hero) + 1);
      }
    }
  });

  test(`he runs, stops and hops without the view coming back or bobbing at ${w}x${h}`, () => {
    const eye = watch(w, h);
    const run = eye.press(pad(1), 50);
    expect(run.hero).toBeGreaterThan(120);
    expect(run.back).toBeLessThan(1);
    // Nor does the picture grow again under him once he is still.
    expect(run.end.w).toBeGreaterThan(Math.max(...run.seen.map((s) => s.w)) - 8);
    const hop = eye.press(pad(0, 0, true), 40);
    expect(hop.bob).toBeLessThan(6);
    expect(hop.path).toBeLessThan(1);
  });
}

test('it does look round for somebody who really goes back, and on again when he does', () => {
  for (const [w, h] of screens) {
    const back = newCamera();
    for (let i = 0; i < 300; i++) follow(back, w, h, { x: 5000 - i * 3, feet: 600, speed: -180 }, level.bottom);
    const left = follow(back, w, h, { x: 4103, feet: 600, speed: -180 }, level.bottom);
    expect((4103 - back.x) / left.w).toBeGreaterThan(0.6);
    for (let i = 0; i < 300; i++) follow(back, w, h, { x: 4103 + i * 3, feet: 600, speed: 180 }, level.bottom);
    const right = follow(back, w, h, { x: 5000, feet: 600, speed: 180 }, level.bottom);
    expect((5000 - back.x) / right.w).toBeLessThan(0.4);
  }
});

test('flat out he sees half a second ahead, and the country stands still while he loops', () => {
  for (const [w, h] of screens) {
    const camera = newCamera(),
      pace = 890 / 60;
    let x = 5000,
      view = follow(camera, w, h, { x, feet: 600, speed: 890 }, 700);
    for (let i = 0; i < 120; i++) view = follow(camera, w, h, { x: (x += pace), feet: 600, speed: 890 }, 700);
    expect((camera.x + view.w - x) / 890).toBeGreaterThan(0.5);
    for (let i = 0; i < 60; i++) follow(camera, w, h, { x, feet: 600, speed: 600 }, 700);
    const still = camera.x;
    for (let a = 0; a < Math.PI * 2; a += 0.1) follow(camera, w, h, { x: x + 90 * Math.sin(a), feet: 600 - 90 * (1 - Math.cos(a)), speed: 200, air: true, loop: true }, 700);
    expect(Math.abs(camera.x - still)).toBeLessThan(8);
  }
});

test('a faster screen moves the view no faster', () => {
  const at = (paints: number) => {
    const camera = newCamera();
    for (let tick = 0; tick < 90; tick++) for (let i = 0; i < paints; i++) follow(camera, 1440, 900, { x: 5000 + tick * tick * 0.08, feet: 600 - tick, speed: tick * 9.6, tick }, 700);
    return [camera.x, camera.y, camera.zoom];
  };
  expect(at(2)).toEqual(at(1));
});
