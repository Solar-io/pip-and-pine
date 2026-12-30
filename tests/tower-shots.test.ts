import { afterEach, expect, test } from 'bun:test';
import { apply, newBattle, shots, tick } from '../src/passes/combat';
import { kinds, type Battle } from '../src/passes/model';
import { pinewatch } from '../src/pinewatch';
import { quarry } from '../src/quarry';
import { battery, type Look } from '../src/shots';
import type { Keys } from '../src/contract';

// Shots are only drawn: they never touch what a game saves. These fingerprints were taken from the
// games as they were before towers had arrows and fireballs, over every tower, branch and level.
// Rounded, so a last-digit difference between two processors cannot look like a changed rule.
const line = (s: unknown) => JSON.stringify(s, (_, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v));
const print = (parts: string[]) => Bun.hash(parts.join('\n')).toString(16);

/** Every branch of every tower, on one pass, at one level. */
function pass(map: number, level: number, watch?: (b: Battle) => void) {
  const b = newBattle(map, 'Hard'),
    trace: string[] = [];
  b.gold = 1e6;
  b.towers.forEach((_, site) => {
    apply(b, { type: 'build', site, kind: kinds[site % 3] });
    const branch = (Math.floor(site / 3) % 2) as 0 | 1;
    // Leave the last few plain, so level one towers fire too.
    for (let n = 1; n < level && site < 9; n++) apply(b, { type: 'upgrade', site, branch });
    if (site % 4 === 1) apply(b, { type: 'target', site, priority: 'Strong' });
  });
  for (let n = 0; n < 40000 && !b.result; n++) {
    if (!b.live) apply(b, { type: 'launch' });
    if (n % 700 === 0 && b.enemies[0]) apply(b, { type: 'cast', power: 'Flare', at: b.hero.at });
    tick(b, 1 / 60);
    watch?.(b);
    if (n % 20 === 0) trace.push(line(b));
  }
  return print([...trace, line(b)]);
}
function lodge(order: number) {
  const s = pinewatch.initial(),
    trace: string[] = [];
  const frame = (k: Keys = {}) => {
    pinewatch.tick(s, { pressed: k, held: k }, 1 / 60);
  };
  s.gold = 5000;
  for (let site = 0; site < 8; site++) {
    s.selected = site;
    s.choice = site % 3;
    for (let j = 0; j <= site % 4; j++) frame({ a: true });
    if (s.towers[site]!.level > 1) s.towers[site]!.order = order;
  }
  for (let n = 0; n < 30000 && !pinewatch.result(s); n++) {
    s.selected = n % 8;
    frame(!s.live || n % 400 === 399 ? { b: true } : {});
    if (n % 20 === 0) trace.push(line(s));
  }
  return print([...trace, line(s)]);
}
function keep(level: number) {
  const s = quarry.initial(),
    trace: string[] = [];
  const frame = (k: Keys = {}) => {
    quarry.tick(s, { pressed: k, held: k }, 1 / 60);
  };
  s.ore = 5000;
  s.weapons = Array(88).fill(0);
  [24, 22, 27, 29, 45, 46, 49, 52, 31].forEach((cell, i) => {
    s.grid[cell] = 1 + level;
    s.weapons![cell] = i % 4;
  });
  for (let n = 0; n < 30000 && !quarry.result(s); n++) {
    s.selected = [24, 49, 36][n % 3];
    frame(!s.live ? { b: true } : n % 300 === 299 ? { a: true } : {});
    if (n % 20 === 0) trace.push(line(s));
  }
  return print([...trace, line(s)]);
}

test('Arrows, fireballs and shells change nothing in a saved game, on any tower, branch or level', () => {
  const now = {
    passes: [0, 1, 2, 3, 4].map((map) => pass(map, Math.min(4, 1 + map))),
    lodge: [0, 1, 2].map((order) => lodge(order)),
    keep: [1, 2, 3, 4].map((level) => keep(level)),
  };
  expect(now).toEqual({
    passes: ['8e9cc7285f852d53', 'a936f8a3110a974b', '91fb21403265883b', '96414d78485a220c', 'a1be1847cf69695e'],
    lodge: ['a94e4fbef2ddd178', '509772c617b13266', '19eccaa0d2e1c066'],
    keep: ['b5626afe4f62febb', 'b69eb7fad9e41d84', '977bb896a8f2d59d', 'cce1ccf07bdddcfe'],
  });
});

test('Every tower, branch and the ranger lets go of its own kind of shot', () => {
  const waiting = new Set<Look>(['arrow', 'needle', 'flock', 'shard', 'glacier', 'rime', 'fireball', 'slag', 'cinder', 'blade', 'slash']);
  let walkers = 0;
  pass(0, 2, (b) => {
    for (const look of waiting) if (shots.out(b, look)) waiting.delete(look);
    const ghosts = shots.ghosts(b);
    walkers = Math.max(walkers, ghosts.length);
    // The rules are done with a raider the moment it is hit; only its picture walks on.
    for (const foe of ghosts) if (b.enemies.includes(foe)) throw new Error('A beaten raider is still in play');
  });
  expect([...waiting]).toEqual([]);
  expect(walkers).toBeGreaterThan(0);
});

type Foe = { at: number; hp: number; chill: number };
const range = () =>
  battery<object, Foe>({
    at: (_, foe) => [foe.at, 0],
    health: 'hp',
    signs: ['chill'],
    walk: (_, foe, dt) => void (foe.at += 10 * dt),
  });
/** One arrow over 104 units, which takes a fifth of a second. */
function arrow(yard: ReturnType<typeof range>, game: object, foe: Foe, hurt: number) {
  const land = yard.loose(game, { look: 'arrow', rank: 1, from: [foe.at - 104, 0], foe, foes: [foe] });
  foe.hp -= hurt;
  foe.chill = 1;
  land();
}
const still = globalThis.matchMedia;
afterEach(() => void (globalThis.matchMedia = still));

test('A target shows its hit when the shot lands, and a paused game holds the shot in the air', () => {
  const yard = range(),
    game = {},
    foe = { at: 0, hp: 50, chill: 0 };
  arrow(yard, game, foe, 20);
  yard.drift(game, 0.1);
  arrow(yard, game, foe, 5);
  // Asking again without moving the clock is what a paused game does.
  for (let i = 0; i < 100; i++) expect(yard.cast(game, [foe])).toEqual([{ foe, seen: { at: 0, hp: 50, chill: 0 } }]);
  yard.drift(game, 0.11);
  expect(yard.seen(game, foe)).toEqual({ at: 0, hp: 30, chill: 1 });
  yard.drift(game, 0.1);
  expect(yard.seen(game, foe)).toBe(foe);
  expect(foe.hp).toBe(25);
});

test('A beaten target walks on to meet its shot, then goes', () => {
  const yard = range(),
    game = {},
    foe = { at: 0, hp: 5, chill: 0 };
  arrow(yard, game, foe, 9);
  expect(yard.due(game, foe)).toBe(true);
  yard.drift(game, 0.1);
  const [ghost] = yard.cast(game, []);
  expect(ghost.foe).toBe(foe);
  expect(ghost.seen.hp).toBe(5);
  expect(ghost.seen.at).toBeCloseTo(1);
  yard.drift(game, 0.11);
  expect(yard.cast(game, [])).toEqual([]);
  expect(yard.due(game, foe)).toBe(false);
});

test('With reduced motion nothing flies, so hits show at once', () => {
  globalThis.matchMedia = ((query: string) => ({ matches: query.includes('reduce') })) as typeof matchMedia;
  const yard = range(),
    game = {},
    foe = { at: 0, hp: 50, chill: 0 },
    gone = { at: 0, hp: 5, chill: 0 };
  arrow(yard, game, foe, 20);
  arrow(yard, game, gone, 9);
  expect(yard.out(game, 'arrow')).toBe(false);
  expect(yard.cast(game, [foe])).toEqual([{ foe, seen: foe }]);
  expect(yard.cast(game, [foe])[0].seen.hp).toBe(30);
});

test('A crowded board never has more than ninety shots to draw', () => {
  const yard = range(),
    game = {};
  for (let i = 0; i < 300; i++) arrow(yard, game, { at: i, hp: 1, chill: 0 }, 1);
  expect(yard.ghosts(game).length).toBe(90);
});
