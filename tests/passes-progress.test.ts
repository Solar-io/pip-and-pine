import { test, expect } from 'bun:test';
import {
  initialCampaign,
  startBattle,
  atlas,
  settle,
  stars,
  unlocked,
  validCampaign,
} from '../src/passes/progress';
import { difficulties, type Campaign, type Difficulty } from '../src/passes/model';
import { maps, gap, locate, project, totals } from '../src/passes/maps';
import { fivePasses } from '../src/passes/game';
import { apply, tick } from '../src/passes/combat';
import { create, decode, empty } from '../src/library';
import { games } from '../src/catalog';

// Unit-level scoring boundary only. Full encounters use the combat simulator.
function score(s: Campaign, map: number, d: Difficulty, lives?: number) {
  expect(startBattle(s, map, d)).toBe(true);
  const b = s.battle!;
  b.lives = lives ?? b.maxLives;
  b.result = b.lives ? 'won' : 'lost';
  settle(s);
  return stars(b);
}

test('Five Passes: only victories unlock adjacent maps, regardless of difficulty', () => {
  const s = initialCampaign();
  expect(startBattle(s, 1, 'Easy')).toBe(false);
  expect(score(s, 0, 'Normal', 0)).toBe(0);
  expect(unlocked(s, 1)).toBe(false);
  for (let i = 0; i < maps.length; i++) {
    expect(score(s, i, difficulties[i % 3], 1)).toBe(1);
    expect(unlocked(s, i + 1)).toBe(i + 1 < maps.length);
    expect(unlocked(s, i + 2)).toBe(false);
    atlas(s);
    expect(validCampaign(structuredClone(s))).toBe(true);
  }
  expect(startBattle(s, -1, 'Hard')).toBe(false);
  expect(startBattle(s, 1.5, 'Hard')).toBe(false);
});

test('Five Passes: half hearts, perfect defense, replay and New game preserve separate bests', () => {
  const s = initialCampaign();
  score(s, 0, 'Normal');
  const cap = s.battle!.maxLives;
  expect(score(s, 0, 'Normal', cap - 1)).toBe(2);
  expect(score(s, 0, 'Normal', Math.ceil(cap / 2))).toBe(2);
  expect(score(s, 0, 'Normal', Math.ceil(cap / 2) - 1)).toBe(1);
  expect(score(s, 0, 'Easy', 1)).toBe(1);
  expect(score(s, 0, 'Hard', 0)).toBe(0);
  expect(s.records[0]).toEqual({ Normal: { lives: cap, stars: 3 }, Easy: { lives: 1, stars: 1 } });
  startBattle(s, 1, 'Easy');
  expect(startBattle(s, 0, 'Easy')).toBe(false);
  const fresh = create(fivePasses, 'solo', { state: s, at: 0, past: [] }).state as Campaign;
  expect(fresh.records).toEqual(s.records);
  expect(fresh.records[0]).not.toBe(s.records[0]);
  expect(fresh.battle).toBeNull();
  expect(s.screen).toBe('battle');
  expect(validCampaign(fresh)).toBe(true);
});

test('Five Passes: reject forged access, contradictory phases, invalid scores and bad live snapshots', () => {
  const s = initialCampaign();
  const book = empty();
  const check = (state: unknown) => {
    book.slots['solo:pinewatch'] = { state, at: 0, past: [] };
    expect(() => decode(JSON.stringify(book), games)).toThrow('Invalid game in backup');
  };
  for (const bad of [
    { map: 1 },
    { map: -1 },
    { map: '0' },
    { screen: 'battle' },
    { difficulty: 'toString' },
    { records: [] },
    { records: [null, {}, {}, {}, {}] },
  ])
    check({ ...s, ...bad });
  for (const row of [
    { Normal: { lives: 1, stars: 3 } },
    { Easy: { lives: 300, stars: 3 } },
    { Hard: { lives: 0, stars: 1 } },
    { Hard: { lives: 1.5, stars: 1 } },
    { Normal: null },
    { Other: { lives: 2, stars: 1 } },
  ])
    check({ ...s, records: [row, {}, {}, {}, {}] });
  check({ ...s, records: [{}, { Easy: { lives: 1, stars: 1 } }, {}, {}, {}] });
  startBattle(s, 0, 'Normal');
  for (const bad of [
    { screen: 'atlas' },
    { screen: 'debrief' },
    { difficulty: 'Hard' },
    { battle: { ...s.battle, map: 7 } },
    { battle: { ...s.battle, enemies: [null] } },
    { battle: { ...s.battle, hero: null } },
  ])
    check({ ...s, ...bad });
});

test('Five Passes: every site reaches a road and distance agrees with roadblock projection', () => {
  expect(maps).toHaveLength(5);
  for (const [map, m] of maps.entries()) {
    expect(m.sites.length).toBeGreaterThanOrEqual(12);
    for (const [i, point] of m.sites.entries()) {
      const r = project(map, point);
      expect(r.gap).toBeGreaterThan(45);
      expect(r.gap).toBeLessThan(100);
      expect(gap(locate(map, r), r.at)).toBeLessThan(1e-6);
      for (const other of m.sites.slice(i + 1)) expect(gap(point, other)).toBeGreaterThan(80);
    }
    for (const [route, points] of m.routes.entries()) {
      expect(locate(map, { route, distance: 0 })).toEqual(points[0]);
      expect(gap(locate(map, { route, distance: totals[map][route] }), points.at(-1)!)).toBeLessThan(1e-6);
    }
  }
});

test('Five Passes: every map and difficulty resumes exactly after a real combat checkpoint', () => {
  const s = initialCampaign();
  for (let map = 0; map < maps.length; map++) {
    for (const d of difficulties) {
      expect(startBattle(s, map, d)).toBe(true);
      const b = s.battle!;
      expect(apply(b, { type: 'build', kind: 'Archer', site: 0 })).toBe(true);
      expect(apply(b, { type: 'launch' })).toBe(true);
      for (let i = 0; i < 175; i++) tick(b, 1 / 60);
      const book = empty();
      book.slots['solo:pinewatch'] = { state: s, at: 0, past: [] };
      const copy = decode(JSON.stringify(book), games).slots['solo:pinewatch'].state as Campaign;
      for (let i = 0; i < 300; i++) {
        tick(b, 1 / 60);
        tick(copy.battle!, 1 / 60);
      }
      expect(copy).toEqual(s);
      expect(validCampaign(copy)).toBe(true);
      atlas(s);
    }
    score(s, map, 'Easy');
    atlas(s);
  }
});
