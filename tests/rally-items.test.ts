import { expect, test } from 'bun:test';
import saves from './fixtures/rally-0.50.2.json';
import { average, race, styles, trial } from '../scripts/rally-balance';
import { games } from '../src/catalog';
import type { Input } from '../src/contract';
import { courses, finish } from '../src/race/circuit';
import { drivers, type Grid, type Item } from '../src/race/grid';
import { drive, grid, sparks, tailwind, validGrid } from '../src/race/drive';
import { draw, owlFall, owlLock } from '../src/race/drive/items';
import { decode, empty } from '../src/library';

const idle: Input = { held: {}, pressed: {} };
const fire: Input = { held: {}, pressed: { b: true } };
function run(s: Grid, frames: number, input = idle) {
  for (let i = 0; i < frames; i++) drive(s, input, 1 / 60);
}
// The player on a straight with the other seven far up the road and harmless.
function alone(item: Item = null) {
  const s = grid(0, 1);
  Object.assign(s, { distance: 500, speed: 46, item });
  s.rivals.forEach((r, i) => (r.distance = 800 + i * 9));
  return s;
}
const saved = (s: Grid) => {
  const copy = JSON.parse(JSON.stringify(s)) as Grid;
  expect(validGrid(copy)).toBeTrue();
  return copy;
};

test('bramble: left behind, spins the next kart; a line change, a jump or a shield beats it', () => {
  const s = alone('bramble'),
    [chaser] = s.rivals;
  chaser.distance = 488;
  run(s, 1, fire);
  expect(s.item).toBeNull();
  expect(s.drops).toHaveLength(1);
  const through = (patch: Partial<Grid['rivals'][number]>) => {
    const t = saved(s),
      r = t.rivals[0];
    Object.assign(r, { distance: t.drops![0][0] - 0.5, lane: t.drops![0][1], speed: 46, ...patch });
    run(t, 1);
    return { r, left: t.drops!.length };
  };
  expect(through({}).r.stun).toBeGreaterThan(0);
  expect(through({}).left).toBe(0);
  expect(through({ lane: 0.6 }).r.stun).toBe(0);
  expect(through({ flight: 0.5 }).r.stun).toBe(0);
  const shielded = through({ shield: 2 });
  expect(shielded.r.stun).toBe(0);
  expect(shielded.left).toBe(0);
  run(s, 15 * 60, { ...idle, held: { down: true } });
  expect(s.drops).toHaveLength(0);
});

test('drumclap: knocks karts close by; a shield blocks it; nobody near keeps it', () => {
  const s = alone('drum');
  run(s, 1, fire);
  expect(s.item).toBe('drum');
  expect(s.action.message).toBe('No target');
  const [near, guarded, far] = s.rivals;
  Object.assign(near, { distance: 508, lane: 0.3, speed: 46 });
  Object.assign(guarded, { distance: 493, lane: -0.6, speed: 46, shield: 2 });
  far.distance = 540;
  run(s, 1, fire);
  expect(s.item).toBeNull();
  expect(near.stun).toBeGreaterThan(0);
  expect(near.lane).toBeGreaterThan(0.6);
  expect(guarded.stun).toBe(0);
  expect(far.stun).toBe(0);
  expect(s.ring).toBeDefined();
  saved(s);
  run(s, 40);
  expect(s.ring).toBeUndefined();
});

test('kite: a long boost that brushes rocks and stings aside', () => {
  const s = alone('kite');
  run(s, 1, fire);
  expect(s.item).toBeNull();
  expect(s.boost).toBeGreaterThan(2.4);
  Object.assign(s, { distance: 265.8, lane: 0, threat: 0.2 });
  run(s, 30);
  expect(s.stun).toBe(0);
});

test('owl: flies at the leader, stops following, and is dodged or shielded', () => {
  // The player leads on a stretch with no rocks; driver 6 sends the owl from behind.
  const strike = (dodge: (s: Grid) => void) => {
    const s = grid(0, 1);
    Object.assign(s, { distance: 750, speed: 40, item: null });
    s.rivals.forEach((r, i) => (r.distance = 400 - i * 10));
    s.rivals[5].item = 'owl';
    run(s, 1, { ...idle, wheel: 0 });
    expect(s.owl?.[0]).toBe(0);
    expect(s.action.message).toBe('Owl overhead');
    run(s, Math.round((owlFall - owlLock) * 60) + 2, { ...idle, wheel: 0 });
    const t = saved(s),
      locked = t.owl![2];
    dodge(t);
    for (let f = 0; f < 70 && t.owl; f++) {
      run(t, 1, { ...idle, wheel: 0 });
      if (t.owl) expect(t.owl[2]).toBe(locked); // it no longer follows
    }
    expect(t.owl).toBeUndefined();
    return t.action.message;
  };
  expect(strike(() => {})).toBe('Owl strike');
  expect(strike((t) => (t.lane = t.lane > 0 ? -0.8 : 0.8))).toBe('Dodged');
  expect(strike((t) => (t.shield = 2.5))).toBe('Blocked');
  // A leader holding one has nothing to send it at.
  const top = alone('owl');
  top.distance = 900;
  top.rivals.forEach((r) => (r.distance = 100));
  run(top, 1, fire);
  expect(top.item).toBe('owl');
});

test('mystery boxes: every item turns up, and the back of the field draws the comebacks', () => {
  const tally = (ahead: number) => {
    const n: Record<string, number> = {};
    const s = grid(0, 1);
    s.distance = 500;
    s.rivals.forEach((r, i) => (r.distance = i < ahead ? 540 + i : 400 - i));
    for (let t = 0; t < 2000; t++) {
      s.time = t / 60;
      const got = draw(s, 0, 4);
      n[got] = (n[got] ?? 0) + 1;
    }
    return n;
  };
  const first = tally(0),
    last = tally(7),
    middle = tally(4);
  expect(Object.keys({ ...first, ...middle, ...last }).sort()).toEqual(['bramble', 'drum', 'kite', 'owl', 'sting']);
  expect(first.owl ?? 0).toBe(0);
  expect(first.kite ?? 0).toBe(0);
  expect(first.bramble).toBeGreaterThan(900);
  expect(last.bramble ?? 0).toBe(0);
  expect(last.kite + last.owl).toBeGreaterThan(1300);
  expect(middle.owl).toBeLessThan(last.owl);
});

test('rivals use every item, and a leader is contested', () => {
  const seen = new Set<string>();
  let hitsOnLeader = 0;
  for (const course of courses.keys())
    for (const tier of [0, 1, 2]) {
      const s = grid(course, tier);
      for (let f = 0; f < 4000 && s.distance < finish; f++) {
        const held = s.rivals.map((r) => r.item);
        drive(s, { held: { a: s.charge }, pressed: { b: true }, wheel: -s.lane }, 1 / 60);
        s.rivals.forEach((r, i) => held[i] && r.item !== held[i] && seen.add(held[i]!));
      }
      for (let offset = 0; offset < 3; offset++) hitsOnLeader += race(course, tier, styles.drifter, offset).leadHits;
    }
  expect([...seen].sort()).toEqual(['bramble', 'drum', 'kite', 'owl', 'sting']);
  expect(hitsOnLeader / 36).toBeGreaterThan(1.5);
  for (const tier of [0, 1, 2]) {
    const r = average(tier, styles.drifter);
    // Somebody is within 25 m for part of every lead, and the gap at the flag stays small.
    expect(r.contested).toBeGreaterThan(0);
    expect(r.margin).toBeLessThan(220);
  }
});

test('catch-up: a trailing kart gets a tailwind, and a bad start is recoverable on Tour', () => {
  const s = alone();
  expect(tailwind(s, s)).toBe(1);
  expect(tailwind(s, s.rivals[6])).toBe(0);
  const even = alone();
  even.rivals.forEach((r) => (r.distance = 505));
  expect(tailwind(even, even)).toBe(0);
  run(s, 120, { ...idle, wheel: 0 });
  run(even, 120, { ...idle, wheel: 0 });
  expect(s.speed).toBeGreaterThan(even.speed + 4);
  expect(average(0, styles['late 3 s']).wins).toBeGreaterThan(0.5);
});

test('drifting wins several seconds on every course; a part charge pays a little', () => {
  for (const course of courses.keys())
    for (const tier of [0, 1]) expect(trial(course, tier, styles.steady) - trial(course, tier, styles.drifter)).toBeGreaterThan(3);
  const slide: Input = { held: { down: true, right: true }, pressed: {} };
  const release = (frames: number) => {
    const s = alone();
    Object.assign(s, { distance: 120, lane: -0.5 });
    run(s, frames, slide);
    const charge = s.drift;
    run(s, 1);
    return { charge, boost: s.boost, message: s.action.message };
  };
  expect(release(12).boost).toBe(0);
  const mini = release(30),
    full = release(55);
  expect(mini.charge).toBeGreaterThanOrEqual(sparks);
  expect(mini.message).toBe('Mini boost');
  expect(full.message).toBe('Drift boost');
  expect(full.boost).toBeGreaterThan(mini.boost * 1.8);
});

test('the gentlest class: no drifting still wins, clumsy still finishes, one input never wins', () => {
  expect(average(0, styles.steady).wins).toBeGreaterThan(0.8);
  for (const tier of [0, 1, 2]) {
    expect(average(tier, styles.clumsy).finished).toBe(1);
    for (const name of ['idle', 'hold right', 'hold drift+right']) expect(average(tier, styles[name]).rank).toBe(8);
    // Boost and Item alone, with no steering, do not win either.
    for (const course of courses.keys()) {
      const s = grid(course, tier);
      for (let f = 0; f < 12000 && s.distance < finish; f++)
        drive(s, { held: { a: true }, pressed: { a: f % 20 === 0, b: f % 20 === 0 } }, 1 / 60);
      expect(s.distance).toBe(finish);
      expect(drivers(s).filter((d) => d.distance > s.distance).length).toBeGreaterThan(2);
    }
  }
});

test('saves written by 0.50.2 load, keep their records and finish under the new rules', () => {
  const cart = games.find((g) => g.id === 'rally')!.cabinet!;
  for (const state of [saves.cup, saves.mid]) {
    const book = empty();
    book.slots['solo:rally'] = { state: structuredClone(state), past: [], at: 1 };
    const s = decode(JSON.stringify(book), games).slots['solo:rally'].state as any;
    expect(s).toEqual(state);
    const records = structuredClone(s.records);
    for (let i = 0; i < 14000 && s.distance < finish; i++) {
      cart.tick(s, { held: { a: s.charge }, pressed: { b: i % 90 === 0 }, wheel: -s.lane }, 1 / 60);
      if (i % 120 === 0) expect(cart.valid(JSON.parse(JSON.stringify(s)))).toBeTrue();
    }
    expect(s.distance).toBe(finish);
    expect(cart.valid(s)).toBeTrue();
    records.forEach((r: unknown, i: number) => r && expect(s.records[i]).toBeTruthy());
    expect(s.results.length).toBe(state.results.length + Number(s.cup));
  }
  const early = structuredClone(saves.early) as unknown as Grid;
  expect(validGrid(early)).toBeTrue();
  run(early, 600);
  expect(validGrid(early)).toBeTrue();
});

test('backup rejects malformed brambles, ring, owl and items', () => {
  const s = grid(0, 1);
  for (const patch of [
    { item: 'toString' },
    { drops: {} },
    { drops: [[0, 0]] },
    { drops: [[0, 2, 1]] },
    { drops: Array(13).fill([0, 0, 1]) },
    { ring: [0, 0, 9] },
    { owl: [8, 1, 0] },
    { owl: [1.5, 1, 0] },
    { owl: [1, owlFall + 1, 0] },
    { owl: undefined },
  ])
    expect(validGrid({ ...s, ...patch })).toBeFalse();
});
