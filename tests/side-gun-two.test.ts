// Two rangers: what a fall costs, what is saved, and whose thumbs and keys are whose.
import { describe, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { decode, portable, slot, checkpoint, create, empty } from '../src/library';
import { TILE } from '../src/side/art';
import { weakpoint, HEALTH } from '../src/side/gun/boss';
import { gunReader, still, type GunPad } from '../src/side/gun/input';
import { stages, stageById } from '../src/side/gun/levels';
import { begin, carryOn, company, initial, lose, valid } from '../src/side/gun/state';
import { createWorld, die, step, HEARTS, TWO, type World } from '../src/side/gun/world';
import { arena, armoury, drive, jumping, screens } from './side-gun-kit';
import { solve } from './side-gun-solver';

const two = (id = 'sawmill', post = 0) => createWorld(stageById(id)!, { post, friend: 'pebble' });
const wait = (w: World, seconds: number) => {
  // Nothing can touch whoever is standing while the clock runs.
  for (let i = 0; i < seconds * 60; i++) {
    for (const h of [w.hero, w.mate!]) h.inv = 1;
    step(w);
  }
};
const settled = (w: World) => (wait(w, 0.5), w);

describe('a partner going down', () => {
  test('does not end the run, and they are back beside the other in a few seconds', () => {
    const w = settled(two());
    die(w, w.mate!);
    expect(w.status).toBe('play');
    wait(w, 2);
    expect(w.mate!.down).toBeGreaterThan(0);
    wait(w, 1.5);
    expect(w.mate).toMatchObject({ down: 0, hp: HEARTS });
    expect(Math.abs(w.mate!.x - w.hero.x)).toBeLessThan(TILE * 2);
  });
  test('either of the two', () => {
    const w = settled(two());
    die(w, w.hero);
    expect(w.status).toBe('play');
    const x = w.mate!.x;
    drive(w, () => ({ mate: { ...still(), x: 1 } }), 1);
    expect(w.mate!.x).toBeGreaterThan(x + 100);
  });
  test('with no comebacks left they still return, after about twelve seconds', () => {
    const w = settled(two());
    w.foes = [];
    for (let i = 0; i < TWO.spares; i++) {
      die(w, w.mate!);
      wait(w, 4);
    }
    die(w, w.mate!);
    wait(w, 10);
    expect(w.mate!.down).toBeGreaterThan(0);
    wait(w, 3);
    expect(w.mate).toMatchObject({ down: 0, hp: HEARTS });
  });
  test('but not against a great machine', () => {
    const w = arena(stageById('sawmill')!, 3, 'pebble', undefined, 'pebble');
    w.mate!.spare = 0;
    die(w, w.mate!);
    for (let i = 0; i < 13 * 60; i++) {
      w.hero.inv = 1;
      step(w);
    }
    expect(w.mate!.down).toBeGreaterThan(0);
  });
  test('once quickly; after that they sit out until the next checkpoint', () => {
    const w = settled(two());
    for (let i = 0; i < TWO.spares; i++) {
      die(w, w.mate!);
      wait(w, 4);
      expect(w.mate!.down).toBe(0);
    }
    die(w, w.mate!);
    wait(w, 8);
    expect(w.mate!.down).toBeGreaterThan(0);
    expect(w.status).toBe('play');
    const post = w.map.posts[0];
    Object.assign(w.hero, { x: post.col * TILE, y: (post.row + 1) * TILE - w.hero.h, ground: true });
    w.foes = [];
    wait(w, 0.2);
    expect(w.post).toBe(1);
    expect(w.mate).toMatchObject({ down: 0, spare: TWO.spares });
  });
  test('both down at once costs the life, and the guns with it', () => {
    const w = settled(two());
    die(w, w.mate!);
    die(w, w.hero);
    expect(w.status).toBe('dead');
    const s = initial();
    begin(s, 'sawmill', true);
    s.run!.weapon = 'fan';
    s.run!.friend = 'beam';
    lose(s);
    expect(s.run).toMatchObject({ lives: 2, weapon: 'pebble', friend: 'pebble' });
    carryOn(s);
    expect(s.run).toMatchObject({ lives: 3, friend: 'pebble' });
  });
  const apart = (w: World) => Math.abs(w.mate!.x - w.hero.x);
  test('a ranger brought back stands a length away, not inside the other', () => {
    const w = settled(two());
    w.foes = [];
    drive(w, () => ({ x: 1, mate: { ...still(), x: 1 } }), 0.5);
    die(w, w.mate!);
    wait(w, 3.5);
    expect(w.mate!.down).toBe(0);
    expect(apart(w)).toBeCloseTo(40, 0);
  });
  test('nor on entering a boss fight', () => {
    for (const stage of stages) {
      const w = two(stage.id);
      const { arena: at } = w.map;
      Object.assign(w.hero, { x: at.col * TILE + 120, y: (at.row + 1) * TILE - w.hero.h, ground: true });
      Object.assign(w.mate!, { x: at.col * TILE - 200, y: w.hero.y });
      w.foes = [];
      step(w);
      expect([stage.id, w.locked, Math.round(apart(w))]).toEqual([stage.id, true, 40]);
    }
  });
  test('the camera brings along whoever it would leave behind', () => {
    const w = settled(two());
    w.foes = [];
    const start = w.hero.x;
    drive(w, () => ({ mate: { ...still(), x: 1 } }), 3);
    expect(w.mate!.x).toBeGreaterThan(start + 300);
    expect(w.hero.x + w.hero.w).toBeGreaterThan(w.view.x);
  });
});

describe('saving two', () => {
  const game = games.find((g) => g.id === 'rustwood')!;
  test('the second gun is kept, exported and imported', () => {
    const s = initial();
    begin(s, 'sawmill', true);
    s.run!.post = 1;
    s.run!.friend = 'seeker';
    const book = empty();
    book.slots[slot('rustwood', 'solo')] = checkpoint(game, create(game, 'solo'), s);
    const back = decode(portable(book)!.backup, games).slots[slot('rustwood', 'solo')].state as typeof s;
    expect(back.run).toEqual(s.run!);
    expect(createWorld(stageById('sawmill')!, { post: 1, friend: back.run!.friend }).mate!.weapon).toBe('seeker');
  });
  test('nothing odd passes, and going back to one drops the partner', () => {
    const s = initial();
    begin(s, 'sawmill', true);
    for (const friend of [undefined, 'cannon', 3, null]) expect(valid({ ...s, run: { ...s.run!, friend } })).toBe(false);
    company(s, false);
    expect(s.run).not.toHaveProperty('friend');
    expect(valid(s)).toBe(true);
    company(s, true);
    expect(s.run!.friend).toBe('pebble');
  });
});

describe('the machines, for two', () => {
  test('are stouter, and every one can still be broken with every gun', () => {
    for (const stage of stages)
      for (const weapon of armoury) {
        const w = arena(stage, 3, weapon, undefined, weapon);
        expect(weakpoint(w.boss!).hp).toBe(HEALTH[stage.boss] * TWO.boss);
        expect([stage.id, weapon, solve(w, 600000).cleared]).toEqual([stage.id, weapon, true]);
      }
  }, 300000);
  // One person playing one trick beside a partner who has put the tablet down.
  const aims = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4);
  for (const stage of stages)
    test(`${stage.boss}: one trick and an idle partner do not beat it`, () => {
      const wins: string[] = [];
      for (const weapon of armoury)
        for (let at = 0; at < 15; at++)
          for (const [a, aim] of aims.entries())
            for (const [i, pad] of [
              () => ({ fire: true, aim }),
              (f: number) => ({ fire: true, aim, ...jumping(30, f) }),
              (f: number) => ({ fire: true, aim, ...jumping(52, f) }),
              () => ({ fire: true, aim, duck: true }),
            ].entries())
              if (drive(arena(stage, at, weapon, undefined, weapon), pad, 90).status === 'clear') wins.push(`${weapon} at ${at} aim ${a} rhythm ${i}`);
      expect(wins).toEqual([]);
    }, 120000);
});

// Just enough of a page for the reader: a surface, its marks and the window's keys.
function page(wide: number, players: () => boolean) {
  const heard: Record<string, (e: any) => void> = {};
  const element = (): any => ({
    dataset: {}, style: { setProperty() {}, removeProperty() {} }, append() {}, setAttribute() {}, removeAttribute() {}, setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
    addEventListener: (type: string, run: (e: any) => void) => void (heard[type] = run),
  });
  const g = globalThis as any;
  const was = [g.document, g.window];
  g.document = { createElement: element, querySelector: () => null };
  g.window = { addEventListener: (type: string, run: (e: any) => void) => void (heard[type] = run) };
  const surface = { ...element(), getBoundingClientRect: () => ({ left: 0, top: 0, width: wide, height: 1000 }) };
  const reader = gunReader(() => ({ x: 0, y: 0 }), players)(surface as HTMLElement, () => true, new AbortController().signal);
  const send = (type: string, e: object) => heard[type]({ preventDefault() {}, pointerType: 'touch', ...e });
  const restore = () => ([g.document, g.window] = was);
  return { reader, send, restore };
}
const acting = (p?: GunPad) => p && [p.x, p.fire, p.jumped];

describe('controls', () => {
  test('on a shared tablet each half has its own stick and trigger', () => {
    const { reader, send, restore } = page(1000, () => true);
    send('pointerdown', { pointerId: 1, clientX: 100, clientY: 800 }); // the first one's stick
    send('pointerdown', { pointerId: 2, clientX: 900, clientY: 800 }); // the second one's trigger
    send('pointermove', { pointerId: 1, clientX: 160, clientY: 800 });
    let pad = reader.read();
    expect(acting(pad)).toEqual([1, false, false]);
    expect(acting(pad.mate)).toEqual([0, true, false]);
    send('pointerup', { pointerId: 2 });
    send('pointerdown', { pointerId: 3, clientX: 600, clientY: 800 }); // the second one's stick, pushed up
    send('pointermove', { pointerId: 3, clientX: 600, clientY: 740 });
    pad = reader.read();
    expect(acting(pad)).toEqual([1, false, false]);
    expect(acting(pad.mate)).toEqual([0, false, true]);
    restore();
  });
  test('alone, the halves are stick and trigger as before', () => {
    const { reader, send, restore } = page(1000, () => false);
    send('pointerdown', { pointerId: 1, clientX: 600, clientY: 800 });
    const pad = reader.read();
    expect([pad.fire, pad.mate]).toEqual([true, undefined]);
    restore();
  });
  test('one keyboard: the left hand and the arrows', () => {
    const { reader, send, restore } = page(1000, () => true);
    for (const code of ['KeyD', 'KeyG', 'ArrowLeft', 'Comma']) send('keydown', { code });
    const pad = reader.read();
    expect(acting(pad)).toEqual([1, false, true]);
    expect(acting(pad.mate)).toEqual([-1, true, false]);
    restore();
  });
});

test('two who only mash the same buttons clear no stage on foot', () => {
  for (const stage of stages.filter((s) => !s.ride))
    for (const screen of Object.values(screens))
      for (const beat of [0, 24, 38, 52, 70, 96]) {
        const pad = (f: number) => ({ x: 1, fire: true, ...(beat ? jumping(beat, f) : {}) });
        const w = drive(createWorld(stage, { screen, friend: 'pebble' }), (f) => ({ ...pad(f), mate: { ...still(), ...pad(f + 13) } }), 180);
        expect([stage.id, beat, w.status === 'clear']).toEqual([stage.id, beat, false]);
      }
}, 200000);

test('two can finish every stage from its start', () => {
  for (const stage of stages) expect([stage.id, solve(createWorld(stage, { friend: 'pebble' }), 600000).cleared]).toEqual([stage.id, true]);
}, 300000);
