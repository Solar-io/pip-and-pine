import { expect, test } from 'bun:test';
import { TILE } from '../src/side/art';
import { idle } from '../src/side/input';
import { cupsGrade, cups, desk, deskGrade, deskOver, fall, flip, found, orchard, orchardGrade, orchardOver, fruit, ROWS, type Orchard } from '../src/side/hop/bonus';
import { arena, roost } from '../src/side/hop/heron';
import { BAG } from '../src/side/hop/items';
import { level } from '../src/side/hop/levels';
import { complete, filled, initial, lose, reward, route, startOptions, unlocked, useItem, valid, type Full, type TansyState } from '../src/side/hop/state';
import { BOSS_HP, createWorld, hurt, spouting, step, type World } from '../src/side/hop/world';
import { aim, players, random, wholeGame } from './side-hop-slow';
import { solve } from './side-solver';
import old from './tansy-old-saves.json';

const clear = (s: TansyState, id: string) => complete(s, { level: id, power: 'small', seals: 0, secret: false });
const past = (...ids: string[]) => {
  const s = initial();
  for (const id of ids) clear(s, id);
  return s;
};
const wood = ['meadow', 'hollow', 'canopy', 'oak', 'marsh', 'frost', 'gale', 'keep'];

test('a finished save from the one-map build finds the ferry, and keeps what it had', () => {
  const s = filled(structuredClone(old.saves.finished) as TansyState);
  expect([unlocked(s, 'quay'), unlocked(s, 'landing'), unlocked(s, 'brine'), unlocked(s, 'shallows')]).toEqual([true, true, true, false]);
  expect(route(s, 'keep', 'quay')).toEqual(['quay']);
  expect([s.lives, s.power, Object.keys(s.seals).length, s.bag]).toEqual([9, 'glide', 9, []]);
  expect(valid(s)).toBeTrue();
  const early = filled(structuredClone(old.saves.midRun) as TansyState);
  expect([unlocked(early, 'quay'), unlocked(early, 'brine'), early.run]).toEqual([false, false, { level: 'canopy', checkpoint: true }]);
});

test('the isles open road by road, and are barred until the keep is clear', () => {
  const s = past(...wood);
  clear(s, 'brine');
  expect([unlocked(s, 'shallows'), unlocked(s, 'wreck')]).toEqual([true, false]);
  expect(valid({ ...initial(), at: 'landing' })).toBeFalse();
  expect(valid({ ...initial(), done: ['brine'] })).toBeFalse();
});

test('new fields in a backup are checked as strictly as the old ones', () => {
  const good = past('meadow');
  expect(valid(good)).toBeTrue();
  for (const change of [
    { bag: ['cake'] },
    { bag: Array(BAG + 1).fill('bubble') },
    { bag: 'bubble' },
    { shield: 1 },
    { clears: -1 },
    { visits: 0.5 },
    { visitor: { game: 'chess', at: 'meadow' } },
    { visitor: { game: 'cups', at: 'keep' } },
    { visitor: { game: 'cups', at: 'meadow', x: 1 } },
    { falls: { level: 'nowhere', n: 1 } },
    { falls: { level: 'meadow', n: 0 } },
    { taken: ['meadow', 'meadow'] },
  ])
    expect([change, valid({ ...good, ...change })]).toEqual([change, false]);
});

test('a visitor arrives after the first delivery, moves on after the next, and takes turns', () => {
  const s = past('meadow');
  expect(s.visitor?.game).toBe('cups');
  const first = s.visitor!.at;
  clear(s, 'hollow');
  expect([s.visitor!.game, s.visitor!.at === first]).toEqual(['cups', false]);
  expect(reward(s, 0)).toContain('Nothing is lost');
  expect([s.visitor, s.lives, s.bag, s.acorns]).toEqual([null, 5, [], 0]);
  clear(s, 'canopy');
  expect((s.visitor as unknown as { game: string }).game).toBe('stamps');
  expect(valid(s)).toBeTrue();
});

test('prizes: acorns, then a thing for the bag, then a life too, and a full bag pays in acorns', () => {
  const s = initial();
  s.acorns = 90;
  reward(s, 1);
  expect([s.acorns, s.lives]).toEqual([10, 6]);
  reward(s, 2);
  reward(s, 3);
  expect([s.bag.length, s.lives]).toEqual([2, 7]);
  s.bag = ['bubble', 'bubble', 'bubble', 'bubble'];
  reward(s, 2);
  expect([s.bag.length, s.acorns]).toEqual([BAG, 40]);
});

test('each thing in the bag does its job from the map, and none is wasted', () => {
  const s: Full = { ...past('meadow'), visitor: null, bag: ['honeycake', 'ember', 'bubble', 'whistle'], at: 'hollow' };
  expect(useItem(s, 0)).toBeTrue();
  expect([s.power, s.bag]).toEqual(['big', ['ember', 'bubble', 'whistle']]);
  expect(useItem(s, 0)).toBeTrue();
  expect(s.power).toBe('ember');
  expect(useItem(s, 0)).toBeTrue();
  expect(s.shield).toBeTrue();
  expect(useItem(s, 0)).toBeTrue();
  expect([s.visitor?.at, s.bag]).toEqual(['hollow', []]);
  s.bag = ['honeycake', 'bubble', 'whistle'];
  expect([useItem(s, 0), useItem(s, 1), useItem(s, 2), useItem(s, 3), s.bag.length]).toEqual([false, false, false, false, 3]);
  s.run = { level: 'hollow', checkpoint: false };
  s.power = 'small';
  expect(useItem(s, 0)).toBeFalse();
});

test('a soap bubble takes one hit and no more, and does not save from a pit', () => {
  const w = createWorld(level('brine')!, { shield: true });
  hurt(w);
  expect([w.status, w.hero.shield, w.hero.inv > 0]).toEqual(['play', false, true]);
  w.hero.inv = 0;
  hurt(w);
  expect(w.status as string).toBe('dead');
  const fallen = createWorld(level('brine')!, { shield: true });
  fallen.hero.y = 500;
  step(fallen);
  expect(fallen.status).toBe('dead');
});

test('falling again and again brings help: big, then a bubble, then a weaker guardian', () => {
  const s = initial();
  s.run = { level: 'keep', checkpoint: false };
  const help = () => {
    const o = startOptions(s, 'keep');
    return [o.power, o.shield, o.bossHp, o.patience! > 0];
  };
  expect(help()).toEqual(['small', false, BOSS_HP, false]);
  const falls = (n: number) => {
    for (let i = 0; i < n; i++) {
      lose(s);
      s.lives = 5;
      s.run = { level: 'keep', checkpoint: false };
    }
  };
  falls(1);
  expect(help()).toEqual(['small', false, BOSS_HP, true]);
  falls(1);
  expect(help()).toEqual(['big', false, BOSS_HP - 1, true]);
  falls(2);
  expect(help()).toEqual(['big', true, BOSS_HP - 3, true]);
  falls(30);
  expect(help()).toEqual(['big', true, 1, true]);
  // Another level, or clearing this one, starts again from nothing.
  expect(startOptions(s, 'meadow').power).toBe('small');
  clear(s, 'keep');
  expect(s.falls).toBeNull();
});

test('a parcel is left lying when the bag is full, and is not there twice', () => {
  const at = (w: World) => w.scenes[0].items.find((i) => i.kind === 'parcel')!;
  for (const full of [true, false]) {
    const w = createWorld(level('brine')!, { full });
    Object.assign(w.hero, { x: at(w).x, y: at(w).y - 4 });
    step(w);
    expect([full, w.cues.includes('parcel'), !!at(w)]).toEqual([full, !full, full]);
  }
  expect(createWorld(level('brine')!, { parcel: false }).scenes[0].items.some((i) => i.kind === 'parcel')).toBeFalse();
});

test('a rotten plank gives way underfoot and grows back', () => {
  const w = createWorld(level('wreck')!);
  const plank = w.scenes[0].planks[0];
  Object.assign(w.hero, { x: plank.x + 4, y: plank.y - w.hero.h });
  for (let i = 0; i < 20; i++) step(w);
  expect([plank.gone, w.hero.ground]).toEqual([0, true]);
  for (let i = 0; i < 20; i++) step(w);
  expect(plank.gone).toBeGreaterThan(0);
  w.hero.x = 3 * TILE; // back on firm ground while it mends
  w.hero.y = plank.y - w.hero.h;
  for (let i = 0; i < 200; i++) step(w);
  expect([w.status, plank.gone]).toEqual(['play', 0]);
});

test('a blowhole throws far higher than a jump, but only while it blows', () => {
  const height = (erupting: boolean) => {
    const w = createWorld(level('brine')!);
    const hole = w.scenes[0].spouts[0];
    Object.assign(w.hero, { x: hole.x + 5, y: hole.y - w.hero.h });
    while ((spouting(hole, w.t + 1 / 60) === 'on') !== erupting) w.t += 1 / 60;
    let top = w.hero.y;
    for (let i = 0; i < 40; i++) {
      step(w);
      top = Math.min(top, w.hero.y);
    }
    return (hole.y - w.hero.h - top) / TILE;
  };
  expect(height(false)).toBe(0);
  expect(height(true)).toBeGreaterThan(6);
});

test('Old Longshanks can be beaten, on the boards and on his perch', () => {
  let w: World = createWorld(level('lamp')!);
  const floor = w.boss!.y + w.boss!.h;
  // His perch is above anything a jump reaches.
  expect(floor - roost(w.scenes[0], 0).y).toBeGreaterThan(4.3 * TILE);
  expect(arena(w.scenes[0]).length).toBe(2);
  w = solve(w, aim(w))!;
  const tricks = new Set<string>();
  for (let hp = BOSS_HP; hp > 0; hp--) {
    const goal = aim(w);
    let trick = '';
    const next = solve(w, {
      ...goal,
      done: (v) => {
        if (v.boss!.hp >= hp) return false;
        trick = v.boss!.y + v.boss!.h < floor - 2 * TILE ? 'perch' : 'boards';
        return true;
      },
    }, 300_000);
    expect([hp, !!next]).toEqual([hp, true]);
    tricks.add(trick);
    w = next!;
  }
  expect([...tricks].sort()).toEqual(['boards', 'perch']);
  for (let i = 0; i < 200; i++) step(w, idle());
  expect(w.status).toBe('clear');
}, 120_000);

test('the cups cannot be won by always choosing the same one', () => {
  const games = Array.from({ length: 600 }, (_, seed) => cups(seed));
  for (const slot of [0, 1, 2]) {
    const flawless = games.filter((g) => cupsGrade(g.filter((r) => found(r) === slot).length) === 3).length;
    const paid = games.filter((g) => cupsGrade(g.filter((r) => found(r) === slot).length) > 0).length;
    expect(flawless / games.length).toBeLessThan(0.08);
    expect(paid / games.length).toBeLessThan(0.35);
    // Nor by watching nothing but where it started.
    expect(games.filter((g) => g.every((r) => found(r) === r.under)).length / games.length).toBeLessThan(0.1);
  }
  // Watching wins.
  expect(cupsGrade(games[0].filter((r) => found(r) === found(r)).length)).toBe(3);
});

test('the stamps pay memory, not tapping along the rows', () => {
  let tapped = 0;
  for (let seed = 0; seed < 300; seed++) {
    const d = desk(seed);
    for (let round = 0; round < 20 && !deskOver(d); round++) for (let i = 0; i < 12; i++) flip(d, i);
    tapped += +(deskGrade(d) > 0);
    // A player who remembers every face turned up.
    const m = desk(seed);
    const known = new Map<number, number>();
    for (let i = 0; i < 12 && !deskOver(m); i++) {
      if (m.solved[i]) continue;
      flip(m, i);
      const twin = known.get(m.cards[i]);
      if (twin !== undefined && twin !== i) flip(m, twin);
      else {
        known.set(m.cards[i], i);
        const next = m.cards.findIndex((_, j) => j > i && !m.solved[j] && ![...known.values()].includes(j));
        if (next < 0) break;
        flip(m, next);
        const pair = known.get(m.cards[next]);
        if (m.solved[next]) continue;
        known.set(m.cards[next], next);
        if (pair !== undefined) {
          flip(m, pair);
          flip(m, next);
        }
      }
    }
    for (const [face, i] of known) {
      const j = m.cards.findIndex((c, k) => c === face && k !== i);
      if (!m.solved[i]) flip(m, i), flip(m, j);
    }
    expect([seed, deskGrade(m) > 0]).toEqual([seed, true]);
  }
  expect(tapped / 300).toBeLessThan(0.05);
});

test('the orchard wants the basket moved: standing still or swaying blindly wins nothing', () => {
  const run = (seed: number, choose: (o: Orchard) => number) => {
    const o = orchard(seed);
    while (!orchardOver(o)) {
      o.lane = choose(o);
      fall(o);
    }
    return orchardGrade(o);
  };
  const blind: ((o: Orchard) => number)[] = [() => 0, () => 1, () => 2, (o) => [0, 1, 2, 1][o.t % 4], (o) => [0, 2][o.t % 2], (o) => [0, 1, 2, 1][(o.t >> 1) % 4]];
  const roll = random(5);
  blind.push(() => Math.floor(roll() * 3));
  for (const [i, way] of blind.entries()) {
    const paid = Array.from({ length: 200 }, (_, seed) => run(seed, way)).filter(Boolean).length;
    expect([i, paid < 20]).toEqual([i, true]);
  }
  // Going to the acorn that is about to land takes everything.
  for (let seed = 0; seed < 200; seed++) {
    const grade = run(seed, (o) => {
      for (let row = ROWS - 2; row >= 0; row--) {
        const lane = [0, 1, 2].find((l) => fruit(o, row, l) === 'acorn');
        if (lane !== undefined) return lane;
      }
      return o.lane;
    });
    expect([seed, grade]).toEqual([seed, 3]);
  }
});

test('a slow, clumsy player gets through both maps, both guardians included', () => {
  const out = wholeGame(players[0]);
  expect(out.filter((o) => !o.won).map((o) => o.id)).toEqual([]);
}, 900_000);
