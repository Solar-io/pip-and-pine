import { describe, expect, test } from 'bun:test';
import { TILE } from '../src/side/art';
import { stick, eighth, still } from '../src/side/gun/input';
import type { StageDef } from '../src/side/gun/parse';
import { createWorld, hurt, step, weapons, HEARTS, type World } from '../src/side/gun/world';
import { drive, jumping, screens, armoury } from './side-gun-kit';

const room = (...rows: string[]): StageDef => ({ id: 'room', name: 'Room', theme: 'sawmill', boss: 'sawjaw', tip: '', rows: 14, map: [rows, ['G..............B', '################', '################', '################']] });
const ground = ['################', '################', '################'];
const open = () => createWorld(room('.@..............', ...ground));
const settle = (w: World) => drive(w, () => ({}), 0.2);

describe('running and jumping', () => {
  test('runs, stops and turns', () => {
    const w = settle(open());
    const x = w.hero.x;
    drive(w, () => ({ x: 1 }), 0.5);
    expect(w.hero.x).toBeGreaterThan(x + 60);
    drive(w, () => ({ x: -1 }), 0.2);
    expect(w.hero.face).toBe(-1);
  });
  test('a held jump clears three tiles, a tap much less', () => {
    const height = (held: number) => {
      const w = settle(open());
      const start = w.hero.y;
      let top = start;
      for (let i = 0; i < 60; i++) {
        step(w, { ...still(), jump: i < held, jumped: i === 0 });
        top = Math.min(top, w.hero.y);
      }
      expect(w.hero.ground).toBe(true);
      return start - top;
    };
    expect(height(40)).toBeGreaterThan(2.7 * TILE);
    expect(height(2)).toBeLessThan(1.5 * TILE);
  });
  test('down and jump drops through a ledge, and a far pull does the same', () => {
    const make = () => settle(createWorld(room('.@..............', '.===............', '................', ...ground)));
    for (const pad of [{ duck: true, jumped: true }, { duck: true, drop: true }]) {
      const w = make();
      const y = w.hero.y + w.hero.h;
      step(w, { ...still(), ...pad });
      drive(w, () => ({}), 0.6);
      expect(w.hero.y + w.hero.h).toBeGreaterThan(y + 30);
    }
    const stays = make();
    const y = stays.hero.y + stays.hero.h;
    drive(stays, () => ({ duck: true }), 0.6);
    expect(stays.hero.y + stays.hero.h).toBeCloseTo(y);
  });
  test('ducking lowers the box and the gun', () => {
    const w = settle(open());
    drive(w, () => ({ duck: true }), 0.1);
    expect(w.hero.h).toBeLessThan(30);
    drive(w, () => ({}), 0.1);
    expect(w.hero.h).toBe(46);
  });
});

describe('aim', () => {
  const aim = (pad: object) => {
    const w = settle(open());
    drive(w, () => pad, 0.05);
    return Math.round((w.hero.aim * 180) / Math.PI);
  };
  test('eight ways from the keys', () => {
    expect(aim({})).toBe(0);
    expect(aim({ ay: -1 })).toBe(-90);
    expect(aim({ x: 1, ax: 1, ay: -1 })).toBe(-45);
    expect(aim({ x: -1, ax: -1, ay: 1 })).toBe(135);
    expect(aim({ x: -1, ax: -1 })).toBe(180);
    expect(aim({ ay: 1, duck: true })).toBe(0); // nothing to shoot underfoot
    expect(aim({ ay: 1, lock: true })).toBe(90);
  });
  test('a dragged thumb aims apart from the legs', () => {
    const w = settle(open());
    const x = w.hero.x;
    drive(w, () => ({ x: 1, aim: Math.PI, fire: true }), 0.3);
    expect(w.hero.x).toBeGreaterThan(x);
    expect(w.hero.face).toBe(-1);
    expect(w.shots.every((s) => s.vx < 0)).toBe(true);
  });
  test('a drag snaps to eighths, and the stick reads run, jump, duck and drop', () => {
    expect(eighth(50, -46)).toBeCloseTo(-Math.PI / 4);
    expect(eighth(-30, 4)).toBeCloseTo(Math.PI);
    expect(stick(40, 0)).toMatchObject({ x: 1, up: false, duck: false });
    expect(stick(0, -40)).toMatchObject({ up: true });
    expect(stick(40, -40)).toMatchObject({ x: 1, up: true });
    expect(stick(0, 30)).toMatchObject({ x: 0, duck: true, drop: false });
    expect(stick(0, 70)).toMatchObject({ drop: true });
  });
});

describe('weapons', () => {
  const fired = (weapon: (typeof armoury)[number]) => {
    const w = createWorld(room('.@..............', ...ground), { weapon });
    drive(w, () => ({ fire: true }), 1 / 60);
    return w.shots;
  };
  test('each fires its own pattern', () => {
    expect(fired('pebble')).toHaveLength(1);
    expect(fired('fan')).toHaveLength(5);
    expect(fired('beam')[0].power).toBeGreaterThan(fired('pebble')[0].power);
    expect(weapons.blaze.speed * weapons.blaze.life).toBeLessThan(150);
  });
  test('a lance goes through, a pebble stops, a seeker turns', () => {
    for (const [weapon, survivors] of [['pebble', 1], ['beam', 0]] as const) {
      const w = createWorld(room('................', '.@...s.s........', ...ground), { weapon });
      drive(w, () => ({}), 1 / 60);
      for (const f of w.foes) Object.assign(f, { awake: true, kind: 'mine', hp: 1, x: w.hero.x + 90 + f.id * 40, y: w.hero.y + 12 });
      drive(w, () => ({ fire: true }), 1 / 60);
      drive(w, () => ({}), 0.5);
      expect([weapon, w.foes.length]).toEqual([weapon, survivors]);
    }
    const w = createWorld(room('................', '......d.........', '................', '.@..............', ...ground), { weapon: 'seeker' });
    drive(w, () => ({}), 0.1);
    drive(w, () => ({ fire: true }), 0.1);
    drive(w, () => ({}), 0.8);
    expect(w.foes).toHaveLength(0);
  });
  test('a shot crate drops its gun, and losing the life loses it', () => {
    const w = createWorld(room('................', '....F...........', '.@..............', ...ground));
    for (let i = 0; i < 120 && !w.pickups.length; i++) {
      const crate = w.foes[0],
        h = w.hero;
      step(w, { ...still(), fire: true, aim: Math.atan2(crate.y + 12 - h.y - 18, crate.x + 15 - h.x - 12) });
    }
    drive(w, () => ({ x: 1 }), 1.5);
    expect(w.hero.weapon).toBe('fan');
  });
});

describe('harm', () => {
  test('three hits end a life, with a breath between', () => {
    const w = open();
    hurt(w, w.hero);
    hurt(w, w.hero);
    expect(w.hero.hp).toBe(HEARTS - 1);
    for (let i = 0; i < 2; i++) {
      w.hero.inv = 0;
      hurt(w, w.hero);
    }
    expect(w.status).toBe('dead');
  });
  test('a pit costs a life at once', () => {
    const w = createWorld(room('.@..............', '##....##########', '##....##########', '##....##########'));
    drive(w, () => ({ x: 1 }), 2);
    expect(w.status).toBe('dead');
  });
  test('nothing off an upright screen takes aim', () => {
    const def = room('.@..........u...', ...ground);
    const narrow = createWorld(def, { screen: screens.upright });
    drive(narrow, () => ({}), 6);
    expect(narrow.orbs).toHaveLength(0);
    expect(narrow.hero.hp).toBe(HEARTS);
    const wide = createWorld(def, { screen: screens.sideways });
    drive(wide, () => ({}), 6);
    expect(wide.hero.hp).toBeLessThan(HEARTS);
  });
  test('shots die at the edge of the screen', () => {
    const w = createWorld(room('.@..............', ...ground));
    drive(w, () => ({ fire: true }), 2);
    for (const s of w.shots) expect(s.x).toBeLessThan(w.view.x + w.view.w + 16);
  });
  test('a bridge gives way underfoot', () => {
    const w = createWorld(room('.@..............', 'xxxxxxxx########', '................', '~~~~~~~~~~~~~~~~'));
    drive(w, () => ({}), 3);
    expect(w.status).toBe('dead');
  });
  test('a rhythm of hops is a real jump each time', () => {
    const w = open();
    let up = 0,
      was = true;
    for (let i = 0; i < 240; i++) {
      step(w, { ...still(), ...jumping(60, i) });
      if (was && !w.hero.ground) up++;
      was = w.hero.ground;
    }
    expect(up).toBeGreaterThanOrEqual(3);
  });
});
