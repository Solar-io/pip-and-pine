// The ride: the cart goes by itself, a slow player can see it through, and nobody gets
// there by holding one thing down or beating one rhythm.
import { describe, expect, test } from 'bun:test';
import { TILE } from '../src/side/art';
import { still, type GunPad } from '../src/side/gun/input';
import { stageById } from '../src/side/gun/levels';
import { parseStage } from '../src/side/gun/parse';
import { createWorld, step, type Hero, type World } from '../src/side/gun/world';
import { cellAt } from '../src/side/tiles';
import { drive, jumping, screens } from './side-gun-kit';
import { aimAtSomething } from './side-gun-solver';

const ride = stageById('rattler')!;

// A slow player: looks ten times a second, presses once when a thing is this near, and
// takes half a second to turn the gun on anything.
function slow(w: World, near: number) {
  const thought = [new Map<string, boolean>(), new Map<string, boolean>()];
  const aims: (number | null)[] = [];
  let choice: Partial<GunPad>[] = [{}, {}];
  const look = (h: Hero, mind: Map<string, boolean>): Partial<GunPad> => {
    const front = h.x + h.w;
    const track = w.grid.rows - 3;
    let jump = false,
      duck = false;
    for (const thing of w.map.hazards) {
      const gap = thing.x - (front - 4);
      if (thing.kind === 'beam') duck ||= gap <= near + 30 && h.x + 4 < thing.x + thing.w;
      else jump ||= gap > 0 && gap <= near;
    }
    for (let col = Math.floor(h.x / TILE); col * TILE - front <= near; col++)
      if (!cellAt(w.grid, col, track) && cellAt(w.grid, col - 1, track)) jump ||= col * TILE - front > -16;
    const fresh = jump && h.ground && !mind.get('jump');
    mind.set('jump', jump && h.ground);
    return { duck, jump: fresh, jumped: fresh };
  };
  return (f: number): GunPad => {
    aims.push(aimAtSomething(w));
    if (f % 6 === 0) choice = [w.hero, w.mate].map((h, i) => (h ? look(h, thought[i]) : {}));
    const aim = aims[Math.max(0, aims.length - 30)];
    const of = (c: Partial<GunPad>) => ({ ...still(), fire: true, aim, ...c });
    const pads = choice.map(of);
    // A press counts once.
    choice = choice.map((c) => ({ ...c, jumped: false }));
    return w.mate ? { ...pads[0], mate: pads[1] } : pads[0];
  };
}

describe('the ride', () => {
  test('has all its pieces, and three places to start again from', () => {
    const map = parseStage(ride);
    expect(map.posts).toHaveLength(3);
    expect(map.hazards.filter((h) => h.kind === 'beam').length).toBeGreaterThan(6);
    expect(map.hazards.filter((h) => h.kind === 'rubble').length).toBeGreaterThan(6);
    expect(map.spawns.filter((s) => s.kind === 'handcar').length).toBeGreaterThan(1);
  });
  test('the cart rolls with nothing pressed, and doing nothing ends it soon', () => {
    for (const friend of [undefined, 'pebble'] as const) {
      const w = createWorld(ride, { friend });
      const x = w.hero.x;
      for (let i = 0; i < 60; i++) step(w);
      expect(w.hero.x - x).toBeCloseTo(ride.ride!, -1);
      drive(w, () => ({}), 60);
      expect([w.status, w.post]).toEqual(['dead', 0]);
    }
  });
  test('it can be hurried and held back, without turning round', () => {
    const at = (x: number) => drive(createWorld(ride), () => ({ x }), 1).hero;
    expect(at(1).x).toBeGreaterThan(at(0).x + 30);
    expect(at(-1).x).toBeLessThan(at(0).x - 30);
    expect(at(-1).face).toBe(1);
  });
  for (const players of [1, 2])
    test(`${players === 1 ? 'a slow player' : 'two slow players'} can ride the whole line without losing a life`, () => {
      for (const screen of Object.values(screens))
        for (const near of [18, 28, 36]) {
          const w = createWorld(ride, { screen, friend: players === 2 ? 'pebble' : undefined });
          const play = slow(w, near);
          for (let i = 0; i < 90 * 60 && w.status === 'play' && !w.locked; i++) step(w, play(i));
          expect([screen.w, near, w.status, w.locked, w.post]).toEqual([screen.w, near, 'play', true, 3]);
        }
    }, 120000);
  test('no speed, rhythm, crouch or aim gets one ranger past the first checkpoint, or two to the end', () => {
    for (const friend of [undefined, 'pebble'] as const)
      for (const screen of Object.values(screens))
        for (const x of [-1, 0, 1])
          for (const beat of [0, 24, 30, 38, 44, 52, 60, 70, 80, 96, 110])
            for (const duck of [false, true])
              for (const aim of [null, -Math.PI / 4, Math.PI]) {
                const pad = (f: number) => ({ x, fire: true, aim, ...(beat ? jumping(beat, f) : {}), duck: duck && (!beat || f % beat > beat * 0.75) });
                const w = drive(createWorld(ride, { screen, friend }), (f) => ({ ...pad(f), ...(friend && { mate: { ...still(), ...pad(f + 13) } }) }), 180);
                const got = friend ? w.status === 'clear' : w.post > 0;
                expect([friend, x, beat, duck, aim, got]).toEqual([friend, x, beat, duck, aim, false]);
              }
  }, 200000);
});
