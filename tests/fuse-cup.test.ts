import { expect, test } from 'bun:test';
import { fuse } from '../src/action/fuse';
import { walker } from '../src/action/grid';
import {
  YARDS,
  between,
  champion,
  nextMatch,
  result,
  step,
  tournament,
  valid,
  warning,
  type Kind,
  type Yard,
} from '../src/action/fuse-model';
import { games } from '../src/catalog';
import { create, decode, empty, slot } from '../src/library';
import { personalBest } from '../src/records';
import { cup, hunter, masher, oneYard, press, still } from './fuse-kit';

const game = games.find((g) => g.id === 'fuse')!;
const run = (s: Yard, ticks: number, input = still) => {
  for (let i = 0; i < ticks; i++) step(s, i ? { ...input, pressed: {} } : input, 1 / 60);
  return s;
};
const reload = (s: Yard) => JSON.parse(JSON.stringify(s)) as Yard;
const hidden = (s: Yard) => JSON.stringify([...s.loot!].sort((a, b) => a.tile - b.tile));
// A clear lane along row 1, with a rival parked far away so that nothing decides the match.
function lane(players: 1 | 2 = 1) {
  const s = tournament({ players, seed: 7 });
  s.yard = s.yard.replaceAll('+', '.');
  s.loot = [];
  if (players === 1) s.crew = [walker(14), walker(154), null, null];
  return s;
}
const park = (s: Yard) => (s.crew[1] = walker(154));
function ticksHolding(s: Yard, ticks: number, keys: Parameters<typeof press>[0]) {
  for (let i = 0; i < ticks; i++) {
    park(s);
    s.charges = s.charges.filter((c) => c.owner === 0);
    step(s, { held: keys, pressed: {} }, 1 / 60);
  }
}

test('prizes land in different places every match and every cup', () => {
  const seen = new Set<string>();
  const s = tournament({ seed: 99 });
  for (let match = 0; match < 16; match++) {
    expect(s.loot!.map((p) => p.kind).sort()).toEqual(['guard', 'guard', 'kick', 'pots', 'pots', 'reach', 'speed', 'toss']);
    for (const p of s.loot!) expect(s.yard[p.tile]).toBe('+');
    seen.add(hidden(s));
    s.over = { winner: -1, hold: 0 };
    nextMatch(s);
  }
  expect(seen.size).toBe(16);
  for (let i = 0; i < 20; i++) seen.add(hidden(tournament()));
  expect(seen.size).toBe(36);
});

test('there are eight yards, each different, joined up and with a way out of every corner', () => {
  expect(YARDS).toHaveLength(8);
  expect(new Set(YARDS.map((y) => y.map)).size).toBe(8);
  expect(new Set(YARDS.map((y) => JSON.stringify([y.fuse, y.reach, y.flame, y.pace, y.sprout, y.sweeps.length]))).size).toBeGreaterThanOrEqual(7);
  for (const y of YARDS) {
    expect(y.map).toHaveLength(169);
    const seen = [14];
    for (const at of seen)
      for (const d of [-13, 13, -1, 1]) if (y.map[at + d] !== '#' && !seen.includes(at + d)) seen.push(at + d);
    expect(seen.length).toBe([...y.map].filter((c) => c !== '#').length);
    for (const tile of [14, 15, 27, 24, 23, 37, 144, 145, 131, 154, 153, 141]) expect('.~').toContain(y.map[tile]!);
  }
});

for (const [arena, yard] of YARDS.entries()) {
  test(`${yard.name}: plays, saves and resumes mid-match exactly`, () => {
    const s = tournament({ arena, seed: 5 + arena });
    const player = hunter(2);
    for (let i = 0; i < 1500 && !s.over; i++) {
      step(s, player(s), 1 / 60);
      if (i % 25) continue;
      const copy = reload(s);
      if (!valid(copy, 'solo')) throw Error(`refused its own save at tick ${i}: ${JSON.stringify(copy)}`);
      step(s, still, 1 / 60);
      step(copy, still, 1 / 60);
      expect(copy).toEqual(s);
    }
    fuse.paint(ctx, s);
  });
  test(`${yard.name}: can be won`, () => {
    for (let seed = 0; seed < 60; seed++) if (cup(tournament({ arena, seed: 11 + seed }), hunter(seed), 1)[0] === 0) return;
    throw Error('the player bot never won here');
  });
}
const ctx = new Proxy(
  { createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (obj, key) => Reflect.get(obj, key) ?? (() => {}) },
) as unknown as CanvasRenderingContext2D;

for (const level of ['easy', 'normal'] as const) {
  test(`idle never wins the cup on ${level}`, () => {
    for (let arena = 0; arena < 8; arena++) {
      const s = tournament({ level, arena, seed: 3 + arena });
      cup(s, () => still);
      expect(champion(s)).not.toBe(0);
    }
  });
  test(`mashing never wins the cup on ${level}`, () => {
    let cups = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const s = tournament({ level, arena: seed % 8, seed: seed * 101 });
      cup(s, masher(seed * 7919));
      if (champion(s) === 0) cups++;
    }
    expect(cups).toBe(0);
  });
}

test('the first match against Normal rivals moves exactly as the one-yard game did', () => {
  const old = oneYard(),
    now = tournament();
  for (let i = 0; i < 1200 && !result(old); i++) {
    step(old, still, 1 / 60);
    step(now, still, 1 / 60);
    expect(now.crew).toEqual(old.crew);
    expect(now.yard).toBe(old.yard);
  }
  expect(old.crew[0]).toBeNull();
});

test('Easy brings two slower rivals', () => {
  const easy = tournament({ level: 'easy', seed: 1 }),
    normal = tournament({ seed: 1 });
  expect([easy.crew.filter(Boolean).length, normal.crew.filter(Boolean).length]).toEqual([3, 4]);
  run(easy, 10);
  run(normal, 10);
  expect(easy.crew[1]!.left).toBeGreaterThan(normal.crew[1]!.left);
});

test('alone on Easy the Shield is there at the start and returns ten seconds after it saves you', () => {
  expect(fuse.initial('solo').level).toBe('easy');
  expect(tournament({ level: 'easy', seed: 1 }).hands![0]!.guard).toBeTrue();
  expect(tournament({ seed: 1 }).hands![0]!.guard).toBeFalse();
  expect(tournament({ level: 'easy', players: 2, seed: 1 }).hands!.map((h) => h.guard)).toEqual([false, false]);
  const s = tournament({ level: 'easy', seed: 1 });
  s.crew = [s.crew[0]!, s.crew[1]!, null, null];
  s.flame[14] = 0.4;
  step(s, { held: {}, pressed: {} }, 1 / 60);
  expect([s.crew[0] !== null, s.hands![0]!.guard, s.hands![0]!.mend]).toEqual([true, false, 10]);
  expect(valid(reload(s), 'solo')).toBeTrue();
  s.crew[1] = { ...walker(154) };
  for (let i = 0; i < 590 && !s.over; i++) step(s, { held: {}, pressed: {} }, 1 / 60);
  expect(s.hands![0]!.guard).toBeFalse();
  for (let i = 0; i < 20 && !s.over; i++) step(s, { held: {}, pressed: {} }, 1 / 60);
  expect([s.hands![0]!.guard, s.hands![0]!.mend, s.over]).toEqual([true, undefined, null]);
  const normal = tournament({ seed: 1 });
  expect(valid({ ...normal, hands: [{ ...normal.hands![0]!, mend: 5 }] })).toBeFalse();
});

test('two players walk and plant independently, at the same time', () => {
  const s = lane(2);
  step(s, { held: { right: true }, pressed: {}, other: { held: { left: true }, pressed: {} } }, 1 / 60);
  expect([s.crew[0]!.dir, s.crew[1]!.dir]).toEqual([1, -1]);
  step(s, { held: {}, pressed: { a: true }, other: { held: { up: true }, pressed: {} } }, 1 / 60);
  run(s, 20);
  expect(s.charges.map((c) => c.owner)).toEqual([0]);
  step(s, { held: {}, pressed: {}, other: press({ a: true }) }, 1 / 60);
  run(s, 20);
  expect(s.charges.map((c) => c.owner).sort()).toEqual([0, 1]);
  expect(s.hands![0]).not.toBe(s.hands![1]);
  // Player one's keys alone never move player two.
  const t = lane(2);
  run(t, 60, press({ down: true }));
  expect(t.crew[1]).toEqual(walker(154));
  expect(valid(reload(s), 'together')).toBeTrue();
  expect(valid(reload(s), 'solo')).toBeFalse();
});

test('a two-player match gives the yard to whoever is left standing, or to nobody', () => {
  for (const [a, b, winner] of [
    [false, true, 0],
    [true, false, 1],
    [true, true, -1],
  ] as const) {
    const s = lane(2);
    if (a) s.flame[14] = 0.4;
    if (b) s.flame[154] = 0.4;
    step(s, still, 1 / 60);
    expect(s.over!.winner).toBe(winner);
    expect(s.wins).toEqual([Number(winner === 0), Number(winner === 1)]);
  }
});

const give = (s: Yard, kind: Kind) => {
  s.drops = [{ tile: s.crew[0]!.tile, kind }];
  step(s, still, 1 / 60);
};

test('a prize is hidden until its crate breaks, then picked up', () => {
  const s = tournament({ seed: 4 });
  s.loot = [{ tile: 16, kind: 'speed' }];
  s.charges = [{ tile: 14, owner: 0, fuse: 0.01, slide: 0, roll: 0, from: 14, air: 0 }];
  s.crew = [walker(29), walker(154), null, null];
  step(s, still, 1 / 60);
  expect([s.loot, s.drops]).toEqual([[], [{ tile: 16, kind: 'speed' }]]);
  run(s, 40);
  s.crew[0] = walker(16);
  step(s, still, 1 / 60);
  expect([s.hands![0]!.speed, s.drops!.length]).toEqual([true, 0]);
  expect(valid(reload(s))).toBeTrue();
});

test('kick: walking into a pot sends it rolling until something stops it', () => {
  const s = lane();
  s.charges = [{ tile: 15, owner: 0, fuse: 2.2, slide: 0, roll: 0, from: 15, air: 0 }];
  ticksHolding(s, 30, { right: true });
  expect(s.charges[0]!.tile).toBe(15);
  give(s, 'kick');
  ticksHolding(s, 90, { right: true });
  expect(s.charges[0]!.tile).toBe(24);
  expect(s.charges[0]!.slide).toBe(0);
  expect(valid(reload(s))).toBeTrue();
});

test('throw: a second press lobs the pot underfoot over a crate; without the prize it stays', () => {
  for (const toss of [false, true]) {
    const s = lane();
    if (toss) give(s, 'toss');
    ticksHolding(s, 11, { right: true });
    ticksHolding(s, 40, {});
    const at = s.crew[0]!.tile;
    step(s, press({ a: true }), 1 / 60);
    s.yard = s.yard.slice(0, at + 1) + '+' + s.yard.slice(at + 2);
    step(s, press({ a: true }), 1 / 60);
    expect(s.charges.filter((c) => !c.owner).map((c) => c.tile)).toEqual([toss ? at + 3 : at]);
  }
});

test('a held Plant key lays one pot and never throws it', () => {
  const s = lane();
  give(s, 'toss');
  ticksHolding(s, 11, { right: true });
  ticksHolding(s, 40, {});
  const at = s.crew[0]!.tile;
  step(s, press({ a: true }), 1 / 60);
  ticksHolding(s, 30, { a: true });
  expect(s.charges.filter((c) => !c.owner).map((c) => c.tile)).toEqual([at]);
});

test('extra pots, long blast and speed change what a courier can do', () => {
  const s = lane();
  give(s, 'pots');
  for (let i = 0; i < 3; i++) {
    step(s, press({ a: true }), 1 / 60);
    ticksHolding(s, 12, { right: true });
    ticksHolding(s, 4, {});
  }
  expect(s.charges.filter((c) => !c.owner)).toHaveLength(3);
  expect(valid(reload(s))).toBeTrue();
  const slow = lane(),
    fast = lane(),
    far = lane();
  give(fast, 'speed');
  ticksHolding(slow, 40, { right: true });
  ticksHolding(fast, 40, { right: true });
  expect(fast.crew[0]!.tile).toBeGreaterThan(slow.crew[0]!.tile);
  give(far, 'reach');
  far.charges = [{ tile: 66, owner: 0, fuse: 0.01, slide: 0, roll: 0, from: 66, air: 0 }];
  step(far, still, 1 / 60);
  expect(far.flame[69]).toBeGreaterThan(0);
});

test('each yard twist takes effect', () => {
  const at = (id: string) => tournament({ arena: YARDS.findIndex((y) => y.id === id), seed: 8 });
  // Regrowth: a broken crate returns once nobody is near.
  const n = at('nursery');
  const crate = n.yard.indexOf('+');
  n.loot = [];
  n.flame = n.flame.slice();
  n.charges = [{ tile: crate - 1, owner: 0, fuse: 0.01, slide: 0, roll: 0, from: crate - 1, air: 0 }];
  n.yard = n.yard.slice(0, crate - 1) + '.' + n.yard.slice(crate);
  n.crew = [walker(144), walker(154), null, null];
  step(n, still, 1 / 60);
  expect(n.yard[crate]).toBe('.');
  for (let i = 0; i < 600; i++) {
    n.crew = [walker(144), walker(154), null, null];
    n.charges = [];
    step(n, still, 1 / 60);
  }
  expect(n.yard[crate]).toBe('+');
  expect(valid(reload(n))).toBeTrue();
  // The tower's bell is early.
  const t = at('tower');
  t.time = 29;
  t.spare = 61;
  expect(warning(t)).toMatchObject({ rows: [6] });
  // Mud and ice change the walking pace where the ground is marked.
  for (const [id, slower] of [
    ['bog', true],
    ['pond', false],
  ] as const) {
    const s = at(id);
    const rough = [...YARDS[s.arena!]!.map].findIndex((c, i) => c === '~' && s.yard[i + 1] === '.');
    const smooth = [...YARDS[s.arena!]!.map].findIndex((c, i) => c === '.' && s.yard[i] === '.' && s.yard[i + 1] === '.');
    const after = (tile: number) => {
      s.crew = [walker(tile), walker(154), null, null];
      step(s, press({ right: true }), 1 / 60);
      return s.crew[0]!.left;
    };
    expect(after(rough) > after(smooth)).toBe(slower);
  }
});

test('the cup runs match to match on new yards and ends at three wins', () => {
  const s = tournament({ seed: 21, arena: 6 });
  const yards: number[] = [];
  for (let match = 1; match <= 3; match++) {
    yards.push(s.arena!);
    s.crew = [s.crew[0]!, null, null, null];
    step(s, still, 1 / 60);
    expect([s.wins, s.quick]).toEqual([[match, 0], true]);
    expect(result(s)).toBeNull();
    expect(between(s)).toBeFalse(); // the last blast is shown first
    run(s, 90);
    expect(valid(reload(s))).toBeTrue();
    expect(between(s)).toBe(match < 3);
    if (match < 3) nextMatch(s);
  }
  expect(yards).toEqual([6, 7, 0]);
  expect(result(s)).toBe('You win the Orchard Cup 3–0');
  expect(personalBest(fuse, s)).toEqual({ best: 3, gold: true });
  // A new cup opens on the next yard and keeps the rivals chosen.
  const next = fuse.restart!(s, 'solo');
  expect([next.arena, next.level, next.wins]).toEqual([1, 'normal', [0, 0]]);
});

test('old bests survive a cup, and two players set none', () => {
  const s = tournament({ seed: 2 });
  expect(personalBest(fuse, s, { best: 3, gold: true })).toEqual({ best: 3, gold: true });
  const two = tournament({ players: 2, seed: 2 });
  two.crew[1] = null;
  expect(personalBest(fuse, two)).toBeUndefined();
  expect(personalBest(fuse, tournament({ level: 'easy' }))).toBeUndefined();
});

test('backups hold a cup in both modes and refuse a tampered one', () => {
  const book = empty();
  for (const mode of ['solo', 'together'] as const) book.slots[slot('fuse', mode)] = create(game, mode);
  expect(decode(JSON.stringify(book), games)).toEqual(book);
  const good = tournament({ seed: 3 });
  for (const bad of [
    { ...good, wins: [4, 0] },
    { ...good, wins: [3, 0] },
    { ...good, arena: 8 },
    { ...good, level: 'hard' },
    { ...good, players: 2 },
    { ...good, v: 3 },
    { ...good, extra: 1 },
    { ...good, loot: [{ tile: 14, kind: 'guard' }] },
    { ...good, loot: [{ tile: 16, kind: 'gold' }] },
    { ...good, hands: [{ ...good.hands![0]!, pots: 9 }] },
    { ...good, over: { winner: 0, hold: 0 } },
    { ...good, charges: [{ tile: 14, owner: 0, fuse: 1 }] },
  ])
    expect(valid(bad)).toBeFalse();
  expect(valid(oneYard(), 'together')).toBeFalse();
});
