import { describe, expect, test } from 'bun:test';
import { opening, PATIENT } from '../src/side/rush/boss';
import { pen, surface, type Level } from '../src/side/rush/level';
import { AIR, createWorld, DASH, hurt, step, TOP, type World } from '../src/side/rush/world';
import { duel, pad } from './side-rush-kit';

const course = (build: (p: ReturnType<typeof pen>) => void) => {
  const p = pen('t', 'Test', 'lagoon', '');
  build(p);
  return p.done();
};
const run = (w: World, ticks: number, p = pad(), each?: () => void) => {
  for (let i = 0; i < ticks && w.status === 'play'; i++) {
    step(w, { ...p, jumped: p.jumped && i === 0 });
    each?.();
  }
  return w;
};
// Set Pim on the first track at x, moving.
const at = (level: Level, x: number, gsp = 0) => {
  const w = createWorld(level);
  const ground = surface(level.tracks[0], x)!;
  Object.assign(w.hero, { x, y: ground.y, angle: ground.angle, gsp, ground: true, track: 0 });
  step(w, pad());
  w.hero.gsp = gsp;
  return w;
};

describe('slopes', () => {
  const vee = course((p) => p.flat(600).hill(300, 150).flat(600).hill(300, -150).flat(300));
  test('downhill adds speed and uphill takes it, along the angle of the ground', () => {
    const w = at(vee, 590, 200);
    let steepest = 0;
    run(w, 70, pad(), () => (steepest = Math.max(steepest, w.hero.angle)));
    expect(steepest).toBeGreaterThan(0.4);
    expect(w.hero.gsp).toBeGreaterThan(260);
    expect(w.hero.ground).toBe(true);
    const up = at(vee, 1490, 500);
    run(up, 40);
    expect(up.hero.angle).toBeLessThan(-0.4);
    expect(up.hero.gsp).toBeLessThan(300);
  });
  test('a steep bank cannot be walked up from rest: Pim slides back down and is not stuck', () => {
    const wall = course((p) => p.flat(600).hill(200, -260).flat(300));
    const w = at(wall, 560);
    let top = 600;
    run(w, 600, pad(1), () => (top = Math.min(top, w.hero.y)));
    expect(top).toBeGreaterThan(600 - 200);
    expect(w.hero.x).toBeLessThan(800);
  });
  test('a jump leaves a slope along its normal', () => {
    const w = at(vee, 1650, 0);
    expect(w.hero.angle).toBeLessThan(-0.4);
    run(w, 1, pad(0, 0, true, true));
    expect(w.hero.ground).toBe(false);
    expect(w.hero.vx).toBeLessThan(-100);
    expect(w.hero.vy).toBeLessThan(-300);
  });
  test('a kicker throws a fast runner into the air and lets a slow one walk off', () => {
    const ramp = course((p) => p.flat(600).kicker(200, -80).flat(10).hill(200, 80).flat(400));
    const airtime = (speed: number) => {
      const w = at(ramp, 560, speed);
      let air = 0;
      run(w, 120, pad(), () => (air += Number(!w.hero.ground)));
      return air;
    };
    expect(airtime(700)).toBeGreaterThan(20);
    expect(airtime(190)).toBe(0);
  });
  test('rolling runs away downhill faster than running feet keep up', () => {
    const long = course((p) => p.flat(200).hill(900, 450).flat(900));
    const roll = run(at(long, 200, 300), 90, pad(0, 1));
    const stand = run(at(long, 200, 300), 90);
    expect(roll.hero.roll).toBe(true);
    expect(roll.hero.x).toBeGreaterThan(stand.hero.x + 40);
  });
  test('standing still, holding down winds up and letting go dashes', () => {
    const flat = course((p) => p.flat(1200));
    const w = run(at(flat, 100), 40, pad(0, 1));
    expect(w.hero.charge).toBe(1);
    expect(w.hero.x).toBeCloseTo(100, 0);
    run(w, 1);
    expect(w.hero.gsp).toBeGreaterThan(DASH + 200);
    expect(w.hero.roll).toBe(true);
  });
});

describe('loops', () => {
  const level = course((p) => p.flat(900).loop(90).flat(900));
  const loop = level.loops[0];
  const ride = (speed: number, p = pad()) => {
    const w = at(level, loop.x - 6, speed);
    let top = 1e9,
      far = 0;
    run(w, 150, p, () => {
      top = Math.min(top, w.hero.y);
      far = Math.max(far, w.hero.x);
    });
    return { w, top, far };
  };
  test('speed carries a runner right round and out the other side', () => {
    const { w, top } = ride(600);
    expect(top).toBeLessThan(loop.y - loop.r + 8);
    expect(w.hero.x).toBeGreaterThan(loop.x + loop.r);
    expect(w.hero.loop).toBeNull();
  });
  test('too slow, he drops back out the way he came', () => {
    for (const speed of [120, 250, 340]) {
      const { w, far } = ride(speed);
      expect([speed, far <= loop.x + loop.r + 1, w.hero.x < loop.x]).toEqual([speed, true, true]);
    }
  });
  test('it cannot be hopped through', () => {
    const w = at(level, loop.x - 40, 420);
    run(w, 1, pad(1, 0, true, true));
    let far = 0;
    run(w, 40, pad(1, 0, true), () => (far = Math.max(far, w.hero.x)));
    expect(far).toBeLessThan(loop.x);
  });
});

describe('nothing is passed through at top speed', () => {
  test('a sheer face stops him, on the ground and in the air', () => {
    const level = course((p) => p.flat(600).step(-200).flat(400));
    const w = at(level, 560, TOP);
    run(w, 30, pad(1));
    expect(w.hero.x).toBeLessThanOrEqual(600);
    const air = createWorld(level);
    Object.assign(air.hero, { x: 560, y: 560, vx: TOP, vy: 0, ground: false });
    run(air, 30);
    expect(air.hero.x).toBeLessThanOrEqual(600);
  });
  test('the fastest fall lands on a thin ledge', () => {
    const level = course((p) => p.ledge(100, 40, 200).flat(600));
    const w = createWorld(level);
    Object.assign(w.hero, { x: 200, y: 200, vy: TOP, ground: false });
    run(w, 40);
    expect([w.hero.ground, w.hero.y]).toEqual([true, 560]);
  });
});

describe('pearls, shields and breath', () => {
  const flat = course((p) => p.flat(1500));
  test('a hit scatters them, some can be caught again, and with none it is a fall', () => {
    const w = at(flat, 500);
    w.pearls = 30;
    hurt(w, 520);
    expect([w.pearls, w.loose.length, w.status]).toEqual([0, 20, 'play']);
    run(w, 200, pad(-1));
    expect(w.pearls).toBeGreaterThan(0);
    w.pearls = 0;
    w.hero.inv = 0;
    hurt(w, 520);
    expect(w.status).toBe('dead');
  });
  test('a bubble shield takes one hit and keeps the pearls', () => {
    const w = at(flat, 500);
    w.pearls = 5;
    w.hero.shield = true;
    hurt(w, 520);
    expect([w.pearls, w.hero.shield, w.status]).toEqual([5, false, 'play']);
  });
  test('breath runs out under water, and a bubble refills it', () => {
    const level = course((p) => p.flat(200).pool(600, 170));
    level.bubbles = [];
    const dive = () => {
      const w = createWorld(level);
      Object.assign(w.hero, { x: 600, y: 700, ground: false });
      return w;
    };
    expect(run(dive(), (AIR - 1) * 60).status).toBe('play');
    expect(run(dive(), (AIR + 2) * 60).status).toBe('dead');
    const saved = run(dive(), (AIR - 2) * 60);
    level.bubbles = [{ x: saved.hero.x, y: saved.hero.y - 16 }];
    saved.bubbles = [0];
    run(saved, 1);
    expect(saved.hero.air).toBe(AIR);
  });
});

describe('the machines need both answers', () => {
  const deck = course((p) => p.flat(200).arena('pike'));
  const fight = (play: (w: World, i: number) => ReturnType<typeof pad>, after?: (w: World) => void) => {
    const w = createWorld(deck);
    w.hero.x = deck.boss!.left + 100;
    let least = w.boss!.hp;
    for (let i = 0; i < 60 * 180; i++) {
      if (w.status === 'dead') break;
      w.hero.shield = true; // never let a mistake end the experiment
      w.hero.inv = Math.min(w.hero.inv, 0.6);
      step(w, play(w, i));
      after?.(w);
      least = Math.min(least, w.boss!.hp);
    }
    return { least, w };
  };
  const toward = (w: World) => Math.sign(w.boss!.x - w.hero.x) || 1;
  test('jumping at it, however often, takes a low opening only after two go begging, and as help', () => {
    for (const every of [20, 45, 70]) {
      let hp = 0,
        missed = 0;
      const begged: number[] = []; // misses on the clock at each hit on a low opening
      const { w } = fight(
        (w, i) => {
          hp = w.boss!.hp;
          missed = w.boss!.missed;
          return pad(toward(w), 0, i % every < every - 3, i % every === 0);
        },
        (w) => {
          if (w.boss!.hp < hp && (w.boss!.max - hp) % 2 === 1) begged.push(missed);
        },
      );
      expect([every, begged.length > 0, begged.filter((n) => n < PATIENT), w.helped]).toEqual([every, true, [], true]);
    }
  });
  test('dashing at it, however often, never gets past the first round', () => {
    const { least, w } = fight((w, i) => (i % 100 < 5 ? pad(toward(w)) : i % 100 < 50 ? pad(0, 1) : pad()));
    expect(opening(w.boss!)).toBe('high');
    expect(least).toBe(w.boss!.max);
  });
  test('answering each opening in turn breaks it without cheating', () => {
    const w = createWorld(deck);
    w.hero.x = deck.boss!.left + 100;
    expect(duel(w)).toBe(true);
  });
});
