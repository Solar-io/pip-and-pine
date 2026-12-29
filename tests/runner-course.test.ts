import recent from './runner-saves-0.27.json';
import { expect, test } from 'bun:test';
import type { Keys } from '../src/contract';
import { decode, empty } from '../src/library';
import { games } from '../src/catalog';
import { runner } from '../src/runner';
import { advance, startRun, validRun } from '../src/runner/course';
import { moves, type Lane, type Pace, type Run } from '../src/runner/model';
import { frame, play, reach, save, tick } from './runner-kit';
import old from './runner-old-saves.json';

test('Staged opening: idle and one-trick play still fail early, a crash freezes the crossing', () => {
  for (const pace of [0, 1, 2] as const) {
    const s = startRun(pace);
    let frames = 0;
    while (!s.chase && frames++ < 360) tick(s);
    expect(frames / 60).toBeWithin(2.6, 4);
    expect([s.distance >= 55, s.crash]).toEqual([true, null]);
    while (!s.crash && frames++ < 600) tick(s);
    expect([s.distance, s.crash]).toEqual([80, 'arch']);
    const frozen = save(s);
    tick(s, { a: true });
    expect(s).toEqual(frozen);
    expect(validRun(frozen)).toBeTrue();
  }
  const still = startRun();
  while (!still.crash && still.distance < 500) {
    const { up, down } = play(still, false);
    tick(still, { up, down });
  }
  expect(still.crash).not.toBeNull();
  expect(still.distance).toBeLessThan(250);
});

test('Steering uses tap edges, queues two lanes and samples actual position, not destination', () => {
  const s = startRun();
  tick(s, { left: true });
  for (let i = 0; i < 12; i++) tick(s, {}, { left: true });
  expect([s.x, s.lane]).toEqual([-1, -1]);
  tick(s, { right: true });
  tick(s, { right: true, down: true });
  expect(s.lane).toBe(1);
  expect(s.x).toBeLessThan(0);
  for (let i = 0; i < 20; i++) tick(s);
  expect(s.x).toBe(1);
  expect(s.slide).toBeGreaterThan(0);
  const t = startRun();
  reach(t, 99.7);
  tick(t, { left: true });
  tick(t, { left: true });
  expect(t.lane).toBe(-1);
  expect(t.road).toBe('ridge');
});

test('Changing roads leaves all 65 metres of preview gates and trail in place', () => {
  for (const left of [true, false]) {
    const s = startRun(2, undefined, 17);
    for (let i = 0; i < 8; i++) {
      const at = 100 + i * 150;
      const grove = i % 2 === 0 ? left : !left;
      reach(s, at - 1, grove);
      const gates = s.rows.filter(r => r.at > at);
      const beads = s.trail.filter(e => e.at > at);
      expect(beads.at(-1)?.at).toBe(at + 60);
      reach(s, at, grove);
      expect(s.road).toBe(grove ? 'grove' : 'ridge');
      expect(s.rows).toEqual(gates);
      expect(s.trail.slice(0, -1)).toEqual(beads);
      expect(s.trail.at(-1)?.at).toBe(at + 65);
      expect(s.rows[0].lanes.indexOf('clear')).toBe(1 + s.trail[s.trail.length - 1].lane);
      expect(validRun(save(s))).toBeTrue();
    }
  }
});

test('Forks keep visible gates stable, double ridge pickups, and grant one consumable shield', () => {
  const grove = startRun(0, undefined, 123), ridge = startRun(0, undefined, 123);
  for (const s of [grove, ridge]) {
    reach(s, 99, s === grove);
    const preview = s.rows.filter(r => r.at > 100);
    reach(s, 101, s === grove);
    expect(s.rows).toEqual(preview);
    expect(s.road).toBe(s === grove ? 'grove' : 'ridge');
    expect(s.shield).toBe(s === grove);
    expect(s.score).toBe(101 + 10 * s.embers);
    const n = s.embers;
    tick(s, { [s === grove ? 'right' : 'left']: true });
    while (s.distance < 106) tick(s);
    expect(s.embers).toBe(n + 1);
    expect(s.score).toBe(106 + 10 * n + (s === grove ? 10 : 20));
  }
  expect(grove.rows.map(r => r.at)).not.toEqual(ridge.rows.map(r => r.at));
  while (grove.distance < 125) tick(grove);
  expect(grove.flash).toBeGreaterThan(0);
  expect(grove.shield).toBeFalse();
  expect(validRun(save(grove))).toBeTrue();
  while (!grove.crash && grove.distance < 400) tick(grove);
  expect(grove.crash).not.toBeNull();
  expect(validRun(save(grove))).toBeTrue();
});

test('Both roads stay clearable at each cap using real inputs, including opposite-edge detours', () => {
  for (const pace of [0, 1, 2] as Pace[]) for (const seed of [0, 17, 23456, 0xffffffff]) {
    for (const left of [false, true]) {
      const s = startRun(pace, undefined, seed);
      let rows = 0, forced = 0, last = 0;
      while (!s.crash && s.distance < 4000) {
        const row = s.rows[0];
        if (row && row.at !== last) {
          // The later rows of a fallen stretch are one obstacle, not a new gate.
          const stretch = row.lanes.includes('fallen') && row.lanes.filter((k) => k === 'clear').length === 2;
          if (!stretch) expect((row.at - last) / [30, 34, 38][pace]).toBeGreaterThan(0.5);
          expect(row.at - s.distance).toBeLessThanOrEqual(65);
          expect(row.lanes.every((k) => moves[k] === 'around')).toBeFalse();
          if (row.lanes.filter(k => moves[k] === 'around').length === 2 && s.speed === [30, 34, 38][pace]) forced++;
          if (!stretch) last = row.at;
          rows++;
        }
        const forks = s.forks;
        tick(s, play(s, left, true));
        if (forks !== s.forks) {
          expect(s.road).toBe(left ? 'grove' : 'ridge');
          expect(validRun(save(s))).toBeTrue();
        }
        if (s.flash || s.chase) throw Error(`Pace ${pace}, seed ${seed}: hit at ${s.distance} m`);
      }
      expect(s.crash).toBeNull();
      expect(s.speed).toBe([30, 34, 38][pace]);
      expect(s.forks).toBe(27);
      expect(rows).toBeGreaterThan(130);
      expect(forced).toBeGreaterThan(10);
      expect(s.goals).toBe(7);
      expect(validRun(save(s))).toBeTrue();
    }
  }
});

test('Reload is deterministic mid-trick, mid-lane and across changing roads; records follow pace', () => {
  const s = startRun(2, undefined, 493);
  let copy = save(s), checkpoints = 0;
  for (let i = 0; i < 12000; i++) {
    const input = play(s, s.forks % 2 === 0);
    tick(s, input);
    tick(copy, input);
    if (i % 97 === 0) {
      copy = save(copy);
      expect(validRun(copy)).toBeTrue();
      expect(copy).toEqual(s);
      expect(JSON.stringify(copy).length).toBeLessThan(3500);
      checkpoints++;
    }
  }
  expect(checkpoints).toBeGreaterThan(120);
  expect(s.crash).toBeNull();
  expect(s.goals).toBe(7);
  const newPace = startRun(0, s, 64);
  reach(newPace, 120);
  expect(newPace.best).toEqual([newPace.score, 0, s.score]);
  expect(newPace.goals).toBe(7);
  expect(s.best).toEqual([0, 0, s.score]);
  const again = startRun(2, newPace, 65);
  expect(again.best).toEqual(newPace.best);
  expect(again.score).toBe(0);
  expect(validRun(save(again))).toBeTrue();
});

test('Untrusted saves reject invalid physics, scoring, array contents, road and crash', () => {
  const s = startRun();
  reach(s, 104, true);
  const bad = [
    null, {}, [], 1, { ...s, extra: [] }, { ...s, seed: 2 ** 32 }, { ...s, pace: 3 },
    { ...s, x: Infinity }, { ...s, lane: 0.5 }, { ...s, speed: 25 }, { ...s, jump: 1 },
    { ...s, air: 0.1, slide: 0.5 }, { ...s, flash: NaN }, { ...s, distance: Infinity },
    { ...s, forks: 0 }, { ...s, shield: false }, { ...s, road: 'hill' }, { ...s, goals: 8 },
    { ...s, score: s.score + 1 }, { ...s, embers: 900 }, { ...s, ridgeEmbers: 1 },
    { ...s, best: [0, 0, 0] }, { ...s, best: [s.score, -1, 0] }, { ...s, crash: 'log' },
    { ...s, rows: Array(10000) }, { ...s, trail: null }, { ...s, trail: s.trail.slice(1) },
  ];
  for (const value of bad) expect(validRun(value)).toBeFalse();
  const corrupt = save(s);
  corrupt.rows[0].lanes[0] = 'arch';
  expect(validRun(corrupt)).toBeFalse();
  const forged = save(s);
  forged.trail[0].lane = 1;
  expect(validRun(forged)).toBeFalse();
  const dead = startRun();
  while (!dead.crash) tick(dead);
  expect(validRun({ ...dead, crash: 'log' })).toBeFalse();
  expect(validRun({ ...dead, crash: null })).toBeFalse();
});

// A plainer player than `play`: 0.2 s to react after each gate, then exactly one
// tap per trick, somewhere from 0.29 to 0.15 s before the obstacle. A tap made
// while still in the air is lost, so each move must be over before the next.
test('Every pace stays clearable for 20 km with one unhurried, imprecise tap per trick', () => {
  for (const pace of [0, 1, 2] as const) for (const seed of [1, 99, 4242]) for (const left of [true, false]) {
    let random = seed, gate = 0, since = 0, lead = 0, tapped = false, jumps = 0, slides = 0;
    const s = startRun(pace, undefined, seed);
    while (!s.crash && s.distance < 20000) {
      const row = s.rows[0];
      let pressed: Keys = {};
      if (row) {
        if (row.at !== gate) {
          gate = row.at;
          since = 0;
          tapped = false;
          random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
          lead = 0.15 + 0.14 * random / 2 ** 32;
        }
        since += frame;
        let target: Lane = left ? -1 : 1;
        if (!row.fork) while (moves[row.lanes[target + 1]!] === 'around') target += left ? 1 : -1;
        const time = (row.at - s.distance) / s.speed;
        if (since >= 0.2 && s.lane !== target && Math.abs(s.lane - s.x) < 0.45)
          pressed = s.lane < target ? { right: true } : { left: true };
        const move = moves[row.lanes[target + 1]!];
        if (!tapped && time <= lead && (move === 'jump' || move === 'slide')) {
          tapped = true;
          if (move === 'jump') { pressed.up = true; jumps++; }
          else { pressed.down = true; slides++; }
        }
      }
      tick(s, pressed);
      if (s.flash || s.chase) throw Error(`Pace ${pace}, seed ${seed}: hit at ${s.distance} m`);
    }
    expect([pace, seed, left, s.crash]).toEqual([pace, seed, left, null]);
    expect(s.speed).toBe([30, 34, 38][pace]);
    expect(Math.min(jumps, slides)).toBeGreaterThan(100);
  }
});

test('Runs saved at the earlier, slower speeds load, keep their records and run on', () => {
  for (const [name, saved] of Object.entries(old as unknown as Record<string, Run>)) {
    const book = empty();
    book.slots['solo:runner'] = { state: saved, past: [], at: 1 };
    const s = decode(JSON.stringify(book), games).slots['solo:runner'].state as Run;
    expect(s).toEqual(saved);
    const best = [...s.best], jump = s.jump, from = s.distance;
    tick(s);
    expect(validRun(save(s))).toBeTrue();
    if (s.crash) {
      expect([name, s.distance]).toEqual(['galeCrash', 55]);
      expect(startRun(s.pace, s).best).toEqual(saved.best);
      continue;
    }
    expect(s.speed).toBeGreaterThanOrEqual(Math.min([30, 34, 38][s.pace], [14, 17, 20][s.pace] + from / 100));
    expect(s.best[s.pace]).toBeGreaterThanOrEqual(best[s.pace]);
    if (jump) expect(Math.abs(s.jump - jump)).toBeLessThan(0.2);
    reach(s, from + 1000);
    expect(validRun(save(s))).toBeTrue();
  }
  const between = { ...(old as unknown as Record<string, Run>).galeCapJump, speed: 25 };
  expect(validRun(between)).toBeFalse();
});

test('Breeze runs as Gale used to, and each faster pace starts and tops out higher', () => {
  expect([0, 1, 2].map((p) => startRun(p as Pace).speed)).toEqual([14, 17, 20]);
});

test('Runs saved by 0.27.0 load and move to the faster speeds mid-trick', () => {
  for (const [name, saved] of Object.entries(recent as unknown as Record<string, Run>)) {
    const s = save(saved);
    expect([name, validRun(s)]).toEqual([name, true]);
    if (s.crash) continue;
    const before = s.speed;
    tick(s);
    expect(s.speed).toBeGreaterThan(before);
    expect([name, validRun(save(s))]).toEqual([name, true]);
  }
});
