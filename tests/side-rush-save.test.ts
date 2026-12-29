import { describe, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { bestLabel, personalBest, validRecord } from '../src/records';
import { levelById, levels } from '../src/side/rush/levels';
import { savedPost, worldPost } from '../src/side/rush/level';
import { createWorld, step } from '../src/side/rush/world';
import { pad } from './side-rush-kit';
import { begin, clock, complete, initial, unlocked, valid } from '../src/side/rush/state';

const game = games.find((g) => g.id === 'rush')!;
const through = (big = 31) => {
  const s = initial();
  for (const level of levels) {
    begin(s, level.id);
    complete(s, 3600, 40, big);
  }
  return s;
};

describe('saving', () => {
  test('a fresh, a running and a finished save are all good after a trip through JSON', () => {
    const s = initial();
    expect(game.valid(s, 'solo')).toBe(true);
    begin(s, 'lagoon');
    Object.assign(s.run!, { post: 2, time: 900, big: 5 });
    expect(game.valid(JSON.parse(JSON.stringify(s)), 'solo')).toBe(true);
    expect(valid(through())).toBe(true);
  });
  test('acts open in order and each keeps its own best time, pearls and big pearls', () => {
    const s = initial();
    expect(unlocked(s, 'lagoon-2')).toBe(false);
    begin(s, 'lagoon');
    expect(complete(s, 2000, 30, 1)).toEqual({ time: true, pearls: true });
    expect([unlocked(s, 'lagoon-2'), unlocked(s, 'reeds')]).toEqual([true, false]);
    begin(s, 'lagoon');
    expect(complete(s, 2500, 50, 2)).toEqual({ time: false, pearls: true });
    expect(s.records.lagoon).toEqual({ time: 2000, pearls: 50, big: 3 });
    expect(s.run).toBeNull();
    expect(clock(3725)).toBe('1:02.08');
  });
  test('a finish with help out files its bests like any other', () => {
    const s = initial();
    begin(s, 'lagoon');
    s.run!.helped = true;
    expect(complete(s, 900, 80, 3)).toEqual({ time: true, pearls: true });
    expect(s.records.lagoon).toEqual({ time: 900, pearls: 80, big: 3 });
    expect([unlocked(s, 'lagoon-2'), valid(s)]).toEqual([true, true]);
    begin(s, 'lagoon');
    s.run!.helped = true;
    expect(complete(s, 2000, 30, 4)).toEqual({ time: false, pearls: false });
    expect(s.records.lagoon).toEqual({ time: 900, pearls: 80, big: 7 });
  });
  test('an act an older build left untimed takes the next finish as its best', () => {
    const s = initial();
    s.records.lagoon = { time: 0, pearls: 0, big: 3 };
    expect(valid(s)).toBe(true);
    begin(s, 'lagoon');
    expect(complete(s, 2000, 30, 0)).toEqual({ time: true, pearls: true });
    expect(s.records.lagoon).toEqual({ time: 2000, pearls: 30, big: 3 });
  });
  test('choosing the act under way keeps the clock; another starts fresh', () => {
    const s = through();
    begin(s, 'reeds');
    s.run!.time = 500;
    begin(s, 'reeds');
    expect(s.run!.time).toBe(500);
    begin(s, 'cliffs');
    expect(s.run!.time).toBe(0);
  });
  test('a player from the five-act build keeps every door that was open, and earns the new ones', () => {
    const old = { kind: 'rush-1' as const, records: { lagoon: { time: 900, pearls: 1, big: 1 }, reeds: { time: 900, pearls: 1, big: 1 } }, run: null };
    expect(game.valid(old, 'solo')).toBe(true);
    const open = (s: Parameters<typeof unlocked>[0]) => levels.filter((l) => unlocked(s, l.id)).map((l) => l.id);
    expect(open(old)).toEqual(['lagoon', 'lagoon-2', 'reeds', 'reeds-2', 'cliffs']);
    // Playing on writes down what was carried, and a later clear does not widen it.
    const s = structuredClone(old) as ReturnType<typeof initial>;
    begin(s, 'cliffs');
    complete(s, 900, 1, 0);
    expect([s.carried, open(s).at(-1), open(s).includes('millworks'), valid(s)]).toEqual([2, 'cliffs-2', false, true]);
    expect(valid(game.restart!(s, 'solo'))).toBe(true);
    // Someone who has only just started cannot skip a second act.
    const fresh = initial();
    begin(fresh, 'lagoon');
    complete(fresh, 900, 1, 0);
    expect(open(fresh)).toEqual(['lagoon', 'lagoon-2']);
  });
  test('refuses anything tampered with', () => {
    const fresh = () => {
      const s = initial();
      begin(s, 'lagoon');
      complete(s, 1000, 10, 1);
      begin(s, 'lagoon-2');
      return s;
    };
    expect(valid(fresh())).toBe(true);
    const bad: ((s: any) => void)[] = [
      (s) => (s.extra = 1),
      (s) => (s.kind = 'rush-2'),
      (s) => (s.records = []),
      (s) => (s.records = { reeds: s.records.lagoon }),
      (s) => (delete s.carried, (s.records = { lagoon: s.records.lagoon, 'lagoon-2': s.records.lagoon })),
      (s) => (s.records.nowhere = s.records.lagoon),
      (s) => (s.records.lagoon = null),
      (s) => (s.records.lagoon.time = -1),
      (s) => delete s.run.helped,
      (s) => (s.run.helped = 1),
      (s) => (s.records.lagoon.time = 1.5),
      (s) => (s.records.lagoon.pearls = -1),
      (s) => (s.records.lagoon.big = 32),
      (s) => (s.records.lagoon.score = 1),
      (s) => (s.run.act = 'cliffs'),
      (s) => (s.run.act = 'reeds'),
      (s) => (s.records.reeds = { ...s.records.lagoon }),
      (s) => (s.carried = 1.5),
      (s) => (s.carried = 6),
      (s) => (s.carried = 2),
      (s) => (s.carried = '1'),
      (s) => (s.run.act = 'constructor'),
      (s) => (s.run.post = 99),
      (s) => (s.run.time = -1),
      (s) => (s.run.time = '5'),
      (s) => (s.run.big = 99),
      (s) => (s.run.pearls = 3),
      (s) => (s.run = []),
    ];
    for (const [i, spoil] of bad.entries()) {
      const s = fresh();
      spoil(s);
      expect([i, valid(s)]).toEqual([i, false]);
    }
    for (const junk of [null, 1, 'x', [], {}]) expect(valid(junk)).toBe(false);
  });
  test('the shelf keeps acts cleared, and gold for every big pearl', () => {
    expect(personalBest(game, initial())).toBeUndefined();
    const done = personalBest(game, through())!;
    expect(done).toEqual({ best: 10, gold: true });
    expect(validRecord(game, done)).toBe(true);
    expect(bestLabel('rush', done)).toBe('Best 10 acts');
    expect(personalBest(game, through(15))).toEqual({ best: 10, gold: false });
  });
});

test('the post added to Millworks leaves saved post numbers naming the places they did', () => {
  const level = levelById('millworks')!;
  const x = (saved: number) => level.posts[worldPost(level, saved)].x;
  // The four posts of saves made before the added one, then the new one.
  expect([0, 1, 2, 3].map(x)).toEqual([80, 2844, 8166, 11554]);
  expect(x(4)).toBeGreaterThan(8166);
  expect(x(4)).toBeLessThan(level.pits.at(-2)!.from);
  level.posts.forEach((_, i) => expect(worldPost(level, savedPost(level, i))).toBe(i));
  const s = through();
  s.run = { act: 'millworks', post: 4, time: 900, big: 5, helped: false };
  expect(valid(JSON.parse(JSON.stringify(s)))).toBe(true);
});

test('a slow runner who reaches the added post comes back to it, not to the far side of the hill', () => {
  const level = levelById('millworks')!;
  const w = createWorld(level, { post: worldPost(level, 2) });
  w.hero.x = level.posts[level.added!].x + 1;
  step(w, pad(1));
  expect(savedPost(w.level, w.post)).toBe(4);
});
