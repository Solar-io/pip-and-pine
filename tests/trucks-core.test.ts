import { describe, expect, test } from 'bun:test';
import {
  type Entry,
  type Input,
  type Race,
  type Rules,
  type Track,
  type TrackDef,
  RADIUS,
  STEP,
  aiInput,
  collide,
  createRace,
  idle,
  makeTrack,
  nitroCapacity,
  pointAt,
  step,
  topSpeed,
} from '../src/trucks';

// Figure eight: the two branches cross at the origin.
const points = Array.from({ length: 96 }, (_, i) => {
  const a = (i / 96) * Math.PI * 2;
  return { x: 95 * Math.sin(a), y: 55 * Math.sin(2 * a) };
});
const eight = (extra: Partial<TrackDef> = {}) => makeTrack({ points, width: 14, ...extra });
const LAPS = 4;

type Driver = (race: Race, i: number) => Input;
function run(track: Track, race: Race, seconds: number, human?: Driver, seen?: (race: Race) => void) {
  for (let n = 0; n < seconds / STEP && race.finished.length < race.trucks.length; n++) {
    step(
      track,
      race,
      race.trucks.map((t, i) => (t.ai ? aiInput(track, race, i) : (human?.(race, i) ?? idle))),
    );
    seen?.(race);
  }
  return race;
}
const solo = (entry: Entry, track = eight(), rules: Partial<Rules> = {}) =>
  run(track, createRace(track, [entry], LAPS, rules), 180);

describe('racing', () => {
  test('AI drivers finish a crossing track in one to two minutes without cheating progress', () => {
    const track = eight();
    const race = createRace(track, [{ skill: 0.2 }, { skill: 0.5 }, { skill: 0.8 }, { skill: 1 }], LAPS);
    const last = race.trucks.map((t) => t.progress);
    let jump = 0;
    let resets = 0;
    run(track, race, 180, undefined, (r) => {
      r.trucks.forEach((t, i) => {
        jump = Math.max(jump, Math.abs(t.progress - last[i]));
        last[i] = t.progress;
      });
      resets += r.events.filter((e) => e.kind === 'reset').length;
    });
    expect(race.finished.length).toBe(4);
    for (const t of race.trucks) {
      expect(t.finish!).toBeGreaterThan(45);
      expect(t.finish!).toBeLessThan(120);
    }
    expect(jump).toBeLessThan(2);
    expect(resets).toBe(0);
  });

  test('doing nothing, or holding gas without steering, cannot win or finish', () => {
    for (const lazy of [idle, { ...idle, gas: true }, { ...idle, gas: true, nitro: true }]) {
      const track = eight();
      const race = createRace(track, [{}, { skill: 0 }], LAPS);
      run(track, race, 180, () => lazy);
      expect(race.finished).toEqual([1]);
      expect(race.trucks[0].progress).toBeLessThan(track.length);
    }
  });

  test('the same driver is faster drifting than gripping', () => {
    const drifting = solo({ skill: 1, drift: true }).trucks[0].finish!;
    const gripping = solo({ skill: 1, drift: false }).trucks[0].finish!;
    expect(drifting).toBeLessThan(gripping - 1);
  });

  test('a held slide charges a boost past normal top speed', () => {
    const track = eight();
    const race = createRace(track, [{ skill: 1, drift: true }], LAPS);
    let fastest = 0;
    let boosts = 0;
    run(track, race, 40, undefined, (r) => {
      const t = r.trucks[0];
      boosts += r.events.filter((e) => e.kind === 'boost').length;
      if (t.boost > 0) fastest = Math.max(fastest, Math.hypot(t.vx, t.vy) / t.pace);
    });
    expect(boosts).toBeGreaterThan(3);
    expect(fastest).toBeGreaterThan(topSpeed(race.trucks[0].upgrades) * 1.1);
  });

  test('engine upgrades make a faster race', () => {
    const stock = solo({ skill: 1 }).trucks[0].finish!;
    const tuned = solo({ skill: 1, upgrades: { engine: 4, tyres: 4, nitro: 4 } }).trucks[0].finish!;
    expect(tuned).toBeLessThan(stock - 3);
  });

  test('a stuck AI recovers', () => {
    const track = eight();
    const race = createRace(track, [{ skill: 0.8 }], LAPS);
    const t = race.trucks[0];
    const p = pointAt(track, t.s);
    t.heading = p.angle + Math.PI / 2; // nose into the wall
    run(track, race, 20);
    expect(t.progress).toBeGreaterThan(150);
  });
});

describe('progress', () => {
  const place = (track: Track, race: Race, s: number, angle = pointAt(track, s).angle) => {
    const t = race.trucks[0];
    const p = pointAt(track, s);
    Object.assign(t, { x: p.x, y: p.y, heading: angle, vx: 0, vy: 0 });
    return t;
  };

  test('turning onto the other branch at the crossing earns nothing', () => {
    const track = eight();
    const race = createRace(track, [{}], LAPS);
    // the start line is the crossing; the other branch passes it half a lap on
    const half = track.length / 2;
    const t = race.trucks[0];
    const start = t.progress;
    const other = pointAt(track, half);
    Object.assign(t, { x: 0, y: 0, heading: other.angle });
    run(track, race, 4, () => ({ ...idle, gas: true }));
    expect(Math.hypot(t.x, t.y)).toBeGreaterThan(20); // it did drive off down branch two
    expect(Math.abs(t.progress - start)).toBeLessThan(20);
    // and teleporting half a lap ahead is not credited either
    place(track, race, half - 60);
    run(track, race, 0.1);
    expect(Math.abs(t.progress - start)).toBeLessThan(20);
  });

  test('wrong way is detected and loses distance', () => {
    const track = eight();
    const race = createRace(track, [{}], LAPS);
    const t = place(track, race, track.length - 4, pointAt(track, track.length - 4).angle + Math.PI);
    const start = t.progress;
    run(track, race, 2, () => ({ ...idle, gas: true }));
    expect(t.wrong).toBeGreaterThan(1);
    expect(t.progress).toBeLessThan(start - 10);
    expect(race.events.some((e) => e.kind === 'lap')).toBe(false);
  });

  test('walls hold a truck on the track', () => {
    const track = eight();
    const race = createRace(track, [{}], LAPS);
    let worst = 0;
    run(track, race, 30, () => ({ ...idle, gas: true, nitro: true, steer: 0.3 }), (r) => {
      const t = r.trucks[0];
      const gap = Math.min(...Array.from({ length: 1000 }, (_, n) => {
        const p = pointAt(track, (n / 1000) * track.length);
        return Math.hypot(t.x - p.x, t.y - p.y);
      }));
      worst = Math.max(worst, gap);
    });
    expect(worst).toBeLessThan(track.width / 2 - RADIUS + 0.5);
  });
});

describe('collisions', () => {
  test('momentum is kept, energy is not created, trucks separate', () => {
    const race = createRace(eight(), [{}, {}], 1);
    const [a, b] = race.trucks;
    Object.assign(a, { x: 0, y: 0, vx: 20, vy: 3 });
    Object.assign(b, { x: 2.5, y: 1, vx: -5, vy: 0 });
    const energy = () => a.vx ** 2 + a.vy ** 2 + b.vx ** 2 + b.vy ** 2;
    const before = energy();
    collide(race, 0, 1);
    expect(a.vx + b.vx).toBeCloseTo(15);
    expect(a.vy + b.vy).toBeCloseTo(3);
    expect(energy()).toBeLessThan(before);
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(RADIUS * 2);
    expect(b.vx).toBeGreaterThan(a.vx);
  });

  test('a truck jumping over another does not touch it', () => {
    const race = createRace(eight(), [{}, {}], 1);
    const [a, b] = race.trucks;
    Object.assign(a, { x: 0, y: 0, vx: 20 });
    Object.assign(b, { x: 1, y: 0, z: 4 });
    collide(race, 0, 1);
    expect(a.vx).toBe(20);
    expect(a.x).toBe(0);
  });
});

describe('surfaces, air and state', () => {
  // a straight along the top of a long rectangle
  const oblong = (extra: Partial<TrackDef> = {}) =>
    makeTrack({
      points: [{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 80 }, { x: 0, y: 80 }],
      width: 14,
      ...extra,
    });
  const launch = (track: Track, rules: Partial<Rules>) => {
    const race = createRace(track, [{}], 1, rules);
    Object.assign(race.trucks[0], { x: 10, y: 0, heading: 0, vx: 28, s: 10, nitro: 0 });
    return race;
  };
  const gas = { ...idle, gas: true };

  test('mud and water slow, tyres claw some back', () => {
    const dist = (kind?: 'mud' | 'water', tyres = 0) => {
      const track = oblong(kind ? { patches: [{ x: 60, y: 0, r: 60, kind }] } : {});
      const race = launch(track, {});
      race.trucks[0].upgrades.tyres = tyres;
      run(track, race, 2, () => gas);
      return race.trucks[0].x;
    };
    expect(dist('mud')).toBeLessThan(dist('water'));
    expect(dist('water')).toBeLessThan(dist() - 4);
    expect(dist('mud', 4)).toBeGreaterThan(dist('mud') + 3);
  });

  const stadium = oblong({ ramps: [{ x: 30, y: 0, angle: 0, length: 8, width: 14, height: 3 }] });
  function jump(air: (race: Race) => Input, tricks = true) {
    const race = launch(stadium, { gravity: 14, tricks });
    const seen: string[] = [];
    let peak = 0;
    let squash = 0;
    run(
      stadium,
      race,
      3,
      (r) => (r.trucks[0].air ? air(r) : gas),
      (r) => {
        peak = Math.max(peak, r.trucks[0].z);
        squash = Math.max(squash, r.trucks[0].squash);
        seen.push(...r.events.map((e) => e.kind));
      },
    );
    return { t: race.trucks[0], seen, peak, squash };
  }

  test('ramps launch and landings compress the suspension', () => {
    const { seen, peak, squash, t } = jump(() => gas);
    expect(seen).toContain('jump');
    expect(seen).toContain('land');
    expect(peak).toBeGreaterThan(5);
    expect(squash).toBeGreaterThan(0.2);
    expect(t.air).toBe(false);
    expect(seen).not.toContain('botch');
  });

  test('a landed flip refills nitro, a half flip crashes, no tricks means no judging', () => {
    const clean = jump((r) => ({ ...idle, brake: r.trucks[0].pitch < Math.PI * 1.8 }));
    expect(clean.seen).toContain('trick');
    expect(clean.t.nitro).toBe(nitroCapacity(clean.t.upgrades));
    // flip started too late in the fall: lands part way round
    const botched = jump((r) => ({ ...idle, brake: r.trucks[0].vz < -5 }));
    expect(botched.seen).toContain('botch');
    expect(botched.t.vx).toBeLessThan(clean.t.vx);
    const spun = jump((r) => ({ ...idle, steer: r.trucks[0].spin < Math.PI * 1.8 ? 1 : 0 }));
    expect(spun.seen).toContain('trick');
    expect(spun.seen).not.toContain('botch');
    const sideways = jump((r) => ({ ...idle, steer: r.trucks[0].vz < -10 ? 1 : 0 }));
    expect(sideways.seen).toContain('botch');
    expect(jump(() => ({ ...idle, brake: true }), false).seen).not.toContain('botch');
  });

  test('pickups and crushables are used once', () => {
    const track = oblong({
      pickups: [{ x: 20, y: 0, kind: 'cash' }],
      obstacles: [{ x: 40, y: 0, r: 2 }],
    });
    const race = launch(track, {});
    const seen: string[] = [];
    run(track, race, 2, () => gas, (r) => seen.push(...r.events.map((e) => e.kind)));
    expect(seen.filter((k) => k === 'pickup').length).toBe(1);
    expect(seen.filter((k) => k === 'crush').length).toBe(1);
    expect(race.trucks[0].cash).toBe(1);
    expect(race.crushed).toEqual([true]);
  });

  test('a saved race resumes exactly', () => {
    const track = eight({
      patches: [{ x: 95, y: 0, r: 10, kind: 'mud' }],
      ramps: [{ x: 40, y: 38, angle: 0.3, length: 6, width: 14, height: 2 }],
      pickups: [{ x: -95, y: 0, kind: 'nitro' }],
    });
    const race = createRace(track, [{ skill: 0.4 }, { skill: 0.9 }], LAPS, { tricks: true });
    run(track, race, 20);
    const saved = JSON.parse(JSON.stringify(race)) as Race;
    expect(saved).toEqual(race);
    run(track, race, 20);
    run(track, saved, 20);
    expect(saved).toEqual(race);
  });
});
