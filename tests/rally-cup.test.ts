import { test, expect } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty } from '../src/library';
import { courses, finish } from '../src/race/circuit';
import { rank } from '../src/race/grid';

const game = games.find((g) => g.id === 'rally')!,
  cart = game.cabinet!;
const idle = { held: {}, pressed: {} };
const resume = (s: any) => {
  const book = empty();
  book.slots['solo:rally'] = { state: s, past: [], at: 1 };
  return decode(JSON.stringify(book), games).slots['solo:rally'].state as any;
};
function run(s: any) {
  for (let i = 0; i < 20000 && s.distance < finish; i++) cart.tick(s, idle, 1 / 60);
  expect(s.distance).toBe(finish);
  return resume(s);
}

test('Pine Cup has four distinct courses; the finish line at each stop awards points exactly once', () => {
  expect(courses).toHaveLength(4);
  expect(new Set(courses.map((c) => c.name)).size).toBe(4);
  let s = cart.initial();
  s.cup = true;
  for (let i = 0; i < 4; i++) {
    expect(s.course).toBe(i);
    expect(s.distance).toBe(0);
    expect(s.time).toBe(0);
    const done = run(s);
    expect(done).toEqual(s);
    expect(rank(s)).toBe(8);
    expect(s.results.length).toBe(i + 1);
    expect([...s.results[i]].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(s.results[i].at(-1)).toBe(0);
    cart.tick(s, idle, 1 / 60);
    expect(s).toEqual(done);
    expect(cart.pitStop!(s)).toBe(i !== 3);
    if (i !== 3) {
      expect(cart.result(s)).toBeNull();
      s = resume(s);
      cart.depart!(s);
      expect(resume(s)).toEqual(s);
      // The host saves on departure before the first frame. A reload here must
      // never allow a tier switch that strands points earned in another class.
      const restored = resume(s);
      expect(restored.time).toBe(0);
      expect(() => cart.setup!({} as HTMLElement, restored, () => {})).not.toThrow();
      cart.tick(restored, idle, 1 / 60);
      expect(resume(restored)).toEqual(restored);
    }
  }
  expect(cart.result(s)).toContain('Cup');
  expect(cart.result(s)).toContain('8th');
  const again = create(game, 'solo', { state: s, past: [], at: 1 }).state as any;
  expect(again.records).toEqual(s.records);
  expect(again.results).toHaveLength(0);
  expect(again.course).toBe(0);
});

test('only a matching course and class replays the personal ghost; changing it cannot affect the field', () => {
  const s = run(cart.initial()),
    record = s.records[s.tier];
  expect(record.time).toBe(s.time);
  expect(record.trace.length).toBeGreaterThan(200);
  const r = game.restart!(s, 'solo');
  expect(r.records).toEqual(s.records);
  const no = cart.initial();
  for (let f = 0; f < 1500; f++) {
    cart.tick(no, idle, 1 / 60);
    cart.tick(r, idle, 1 / 60);
  }
  expect(r.distance).toBe(no.distance);
  expect(r.rivals).toEqual(no.rivals);
  expect(resume(r)).toEqual(r);
  const bad = (patch: any) => ({
    ...r,
    records: r.records.map((rec: any) => (rec ? { ...rec, ...patch } : null)),
  });
  for (const b of [
    bad({ trace: '?' }),
    bad({ time: 2 }),
    bad({ trace: record.trace + '!!!!' }),
    { ...r, trace: 'x' },
    { ...r, results: [[1, 1, 1, 1, 1, 1, 1, 1]] },
    { ...r, cup: true, course: 2 },
  ])
    expect(() => resume(b)).toThrow();
});

test('speed classes change pace and keep all twelve records separate through backup and restart', () => {
  let s = cart.initial();
  for (const id of courses.keys()) {
    const times = [];
    for (const tier of [0, 1, 2]) {
      s.tier = tier;
      s.course = id;
      s = run(s);
      times.push(s.time);
      expect(s.records[id * 3 + tier].time).toBe(s.time);
      s = game.restart!(s, 'solo');
    }
    expect(new Set(times).size).toBe(3);
  }
  expect(s.records.filter(Boolean)).toHaveLength(12);
  expect(JSON.stringify(s).length).toBeLessThan(65000);
  expect(resume(s)).toEqual(s);
});
