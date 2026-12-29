import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty } from '../src/library';
import { runner } from '../src/runner';
import { advance, setHeadStart, startRun, upgrade, validRun } from '../src/runner/course';
import { driftX, grovesToShield, moves, type Obstacle, type Pace, placeAt, places, type Run } from '../src/runner/model';
import { buy, equip, items, mission, tally } from '../src/runner/shop';
import { frame, play, reach, save, tick } from './runner-kit';
import earlier from './runner-saves-0.33.json';
import counted from './runner-saves-0.37.json';

const cart = games.find((g) => g.id === 'runner')!;
const valid = (s: Run) => validRun(save(s));
// A run that has been to the bank and back.
function rich(embers = 5000, pace: Pace = 0, seed = 5) {
  const s = startRun(pace, undefined, seed);
  s.bank = s.earned = embers;
  return s;
}

const own: Record<string, Obstacle[]> = {
  forest: ['log', 'arch', 'rock'], mine: ['gap', 'brace', 'cart'], river: ['snag', 'rope', 'barrel'],
  roofs: ['roofgap', 'washing', 'chimney'], dusk: ['nest', 'owl', 'stump'], crumble: ['crack', 'beam', 'rubble', 'fallen'],
};

test('every place is reached with its own obstacles and cleared by a perfect player at all paces', () => {
  for (const pace of [0, 1, 2] as const) {
    const seen: Record<string, Set<Obstacle>> = Object.fromEntries(places.map((p) => [p.id, new Set()]));
    for (const seed of [2, 8001, 0x7fffffff]) for (const left of [true, false]) {
      const s = startRun(pace, undefined, seed);
      while (!s.crash && s.distance < 7200) {
        for (const row of s.rows) {
          if (row.fork) continue;
          const place = placeAt(row.at).id;
          for (const kind of row.lanes) if (kind !== 'clear') seen[place]!.add(kind);
          if (row.lanes[0] === 'roofgap') expect(row.lanes).toEqual(['roofgap', 'roofgap', 'roofgap']);
          if (place === 'forest' && row.at < 500) expect(row.drift).toBeUndefined();
          if (!row.drift) continue;
          const { from, to } = row.drift;
          expect(Math.abs(from - to)).toBe(1);
          expect(['barrel', 'owl']).toContain(row.lanes[to + 1]!);
          if (row.lanes[to + 1] === 'barrel') expect(row.lanes[from + 1]).toBe('clear');
          expect(driftX(row, row.at - 60)).toBe(from);
          expect(driftX(row, row.at - 22)).toBe(to);
        }
        tick(s, play(s, left, true));
        if (s.flash || s.chase) throw Error(`Pace ${pace}, seed ${seed}: hit at ${s.distance} m`);
        if (Math.floor(s.distance) % 97 === 0) expect(valid(s)).toBeTrue();
      }
      expect([s.crash, valid(s)]).toEqual([null, true]);
    }
    for (const [id, kinds] of Object.entries(own)) expect([id, [...seen[id]!].sort()]).toEqual([id, [...kinds].sort()]);
    // The golden gate borrows from all the others, and after it the places come round again.
    const borrowed = new Set([...seen.gate!].map((k) => Object.keys(own).find((id) => own[id]!.includes(k))));
    expect(borrowed.size).toBeGreaterThanOrEqual(4);
    expect(placeAt(3500).id).toBe('forest');
    expect(placeAt(4000).id).toBe('mine');
  }
});

test('the first 500 m are laid as they were in 0.33', () => {
  for (const [name, old] of Object.entries(earlier as unknown as Record<string, Run>)) {
    if (old.distance + 65 >= 500 || old.crash) continue;
    const s = save(old);
    upgrade(s);
    expect([name, s.rows, s.trail]).toEqual([name, old.rows, old.trail]);
  }
});

test('mashing and idling still end a run early', () => {
  for (const pace of [0, 1, 2] as const) for (let seed = 1; seed <= 20; seed++) {
    let random = seed;
    const s = startRun(pace, undefined, seed);
    for (let i = 0; !s.crash && i < 6000; i++) {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      const key = (['left', 'right', 'up', 'down'] as const)[random >>> 30]!;
      tick(s, i % 9 ? {} : { [key]: true });
    }
    expect([s.crash !== null, s.distance < 500]).toEqual([true, true]);
  }
});

test('a first hit is a stumble; a second within eight seconds ends the run, a later one does not', () => {
  const s = startRun(0, undefined, 3);
  while (!s.chase) tick(s);
  expect([s.crash, s.chase, s.distance >= 55]).toEqual([null, 8, true]);
  expect(valid(s)).toBeTrue();
  const caught = save(s);
  while (!caught.crash) tick(caught);
  expect(caught.distance).toBe(80);
  expect(valid(caught)).toBeTrue();
  // Run clean until the beast drops back, then stumble again.
  while (s.chase) tick(s, play(s, true));
  expect(valid(s)).toBeTrue();
  const from = s.distance;
  while (!s.chase && !s.shield && !s.crash && s.distance < from + 400) tick(s);
  while (s.shield) tick(s);
  while (!s.chase && !s.crash) tick(s);
  expect(s.crash).toBeNull();
});

test('the sturdy shield takes two hits before the stumble', () => {
  const s = rich();
  expect(buy(s, 'plate')).toBeTrue();
  reach(s, 101, true);
  expect([s.shield, s.spare]).toEqual([true, true]);
  while (s.spare) tick(s);
  expect([s.shield, s.chase, valid(s)]).toEqual([true, 0, true]);
  while (s.shield) tick(s);
  expect([s.chase, valid(s)]).toEqual([0, true]);
  while (!s.chase) tick(s);
  expect([s.crash, valid(s)]).toEqual([null, true]);
});

test('a fallen lane is one stumble and puts the runner back on the road', () => {
  const s = startRun(2, undefined, 11);
  while (!s.rows.some((r) => r.lanes.includes('fallen'))) tick(s, play(s, false));
  const row = s.rows.find((r) => r.lanes.includes('fallen'))!;
  const edge = row.lanes.indexOf('fallen') - 1;
  expect(Math.abs(edge)).toBe(1);
  reach(s, row.at - 12);
  while (s.distance < row.at + 30) {
    const steer = s.chase ? {} : s.lane < edge ? { right: true } : s.lane > edge ? { left: true } : {};
    const { up, down } = play(s, false);
    tick(s, { ...steer, up, down });
    if (s.chase) break;
  }
  expect([s.crash, s.chase, s.lane]).toEqual([null, 8, 0]);
  reach(s, row.at + 40);
  expect(valid(s)).toBeTrue();
});

test('embers are banked as they are gathered and survive Play again, New game and a backup', () => {
  const s = startRun(0, undefined, 9);
  reach(s, 400, true);
  expect(s.embers).toBeGreaterThan(30);
  expect(s.bank).toBeGreaterThanOrEqual(s.embers);
  expect(s.bank).toBe(s.earned);
  const cheapest = Math.min(...items.map((i) => i.price));
  expect(cheapest).toBe(15);
  expect(s.bank).toBeGreaterThanOrEqual(cheapest);
  while (!s.crash) tick(s);
  expect(buy(s, 'fireflies')).toBeTrue();
  expect(valid(s)).toBeTrue();
  const book = empty();
  book.slots['solo:runner'] = { state: s, past: [], at: 1 };
  const loaded = decode(JSON.stringify(book), games).slots['solo:runner']!;
  const next = create(cart, 'solo', loaded).state as Run;
  expect(next).toMatchObject({ bank: s.bank, earned: s.earned, owned: ['fireflies'], wake: 'fireflies', missions: s.missions, best: s.best });
  expect(next.missions).not.toBe((loaded.state as Run).missions);
  expect([next.distance, next.embers, valid(next)]).toEqual([0, 0, true]);
});

test('the shop sells between runs only, never on credit and never twice', () => {
  const s = rich(720);
  expect(buy(s, 'magnet')).toBeFalse();
  expect(buy(s, 'nothing')).toBeFalse();
  expect(equip(s, 'hero', 'bramble')).toBeFalse();
  expect(buy(s, 'bramble')).toBeTrue();
  expect([s.bank, s.hero, s.owned]).toEqual([20, 'bramble', ['bramble']]);
  expect(buy(s, 'bramble')).toBeFalse();
  expect(equip(s, 'wake', 'bramble')).toBeFalse();
  expect(equip(s, 'hero', 'pip')).toBeTrue();
  expect(valid(s)).toBeTrue();
  const running = rich();
  reach(running, 20);
  expect([buy(running, 'petals'), equip(running, 'wake', 'none')]).toEqual([false, false]);
  const all = rich(40000);
  for (const item of [...items].reverse()) expect(buy(all, item.id)).toBeTrue();
  expect(all.owned).toEqual(items.filter((i) => i.id !== 'start').map((i) => i.id));
  expect([all.boosts, valid(all)]).toEqual([1, true]);
});

test('the magnet gathers from the next lane, one ember per mark', () => {
  const plain = startRun(0, undefined, 4), magnet = rich(1200, 0, 4);
  expect(buy(magnet, 'magnet')).toBeTrue();
  for (const s of [plain, magnet]) {
    reach(s, 30);
    s.lane = 1;
    s.x = 1;
    while (s.distance < 45) tick(s);
  }
  expect(magnet.embers).toBeGreaterThan(plain.embers);
  reach(magnet, 900);
  expect(magnet.embers).toBeLessThanOrEqual(Math.floor(magnet.distance / 5));
  expect(valid(magnet)).toBeTrue();
});

test('missions count deeds across runs, pay once and are replaced', () => {
  const s = startRun(0, undefined, 6);
  expect(s.missions.map((m) => mission(m.n).text)).toEqual(['Jump 8 obstacles', 'Slide under 10 obstacles', 'Gather 40 embers']);
  reach(s, 120);
  expect(s.missions[0]!.done).toBeGreaterThan(0);
  expect(s.missions[1]!.done).toBeGreaterThan(0);
  const carried = startRun(0, s, 7);
  expect(carried.missions).toEqual(s.missions);
  reach(carried, 1500);
  const numbers = carried.missions.map((m) => m.n);
  expect(Math.max(...numbers)).toBeGreaterThan(4);
  expect(carried.bank).toBeGreaterThan(s.embers + carried.embers);
  expect(valid(carried)).toBeTrue();
  // Each kind of mission can be finished, and the list comes round again, longer.
  const t = startRun();
  for (let i = 0; i < 40; i++) {
    const next = t.missions[0]!, goal = mission(next.n), bank = t.bank;
    tally(t, goal.deed, goal.need);
    expect(t.bank).toBeGreaterThanOrEqual(bank + goal.pay);
    expect(t.missions.map((m) => m.n)).not.toContain(next.n);
  }
  expect(mission(9).need).toBe(2 * mission(0).need);
  expect(mission(90).need).toBe(3 * mission(0).need);
  expect(valid(t)).toBeTrue();
});

test('a head start begins at 500 m, is used up, and goes back if it was never run', () => {
  for (const pace of [0, 1, 2] as const) {
    const s = rich(100, pace);
    expect(setHeadStart(s, true)).toBeFalse();
    expect(buy(s, 'start')).toBeTrue();
    expect(setHeadStart(s, true)).toBeTrue();
    expect([s.distance, s.from, s.boosts, s.score, s.goals, valid(s)]).toEqual([500, 500, 0, 0, 0, true]);
    expect(placeAt(s.distance).id).toBe('mine');
    expect(s.rows[0]!.at).toBeGreaterThanOrEqual(540);
    expect(setHeadStart(s, false)).toBeTrue();
    expect([s.distance, s.boosts]).toEqual([0, 1]);
    expect(setHeadStart(s, true)).toBeTrue();
    // New game or a change of pace before the first step keeps the head start.
    expect((runner.restart!(s) as Run)).toMatchObject({ from: 0, boosts: 1 });
    expect(startRun(pace, s, 1, true)).toMatchObject({ from: 500, boosts: 0 });
    tick(s);
    expect(setHeadStart(s, false)).toBeFalse();
    expect(valid(s)).toBeTrue();
    reach(s, 1300, pace !== 1);
    expect([s.flash, s.chase, valid(s)]).toEqual([0, 0, true]);
    expect(s.score).toBeGreaterThanOrEqual(Math.floor(s.distance) - 500 + 10 * s.embers);
    expect(runner.restart!(s)).toMatchObject({ from: 0, boosts: 0, distance: 0 });
  }
});

test('0.33 saves load, continue on the new road and keep their records', () => {
  for (const [name, old] of Object.entries(earlier as unknown as Record<string, Run>)) {
    const book = empty();
    book.slots['solo:runner'] = { state: old, past: [], at: 1 };
    const s = decode(JSON.stringify(book), games).slots['solo:runner']!.state as Run;
    expect([name, s]).toEqual([name, old]);
    if (old.crash) {
      upgrade(s);
      expect([name, valid(s), s.rows, s.bank]).toEqual([name, true, old.rows, old.embers]);
      expect(runner.restart!(s)).toMatchObject({ best: old.best, goals: old.goals, bank: old.embers });
      continue;
    }
    tick(s);
    expect([name, valid(s), s.bank >= old.embers]).toEqual([name, true, true]);
    expect(s.best[s.pace]).toBeGreaterThanOrEqual(old.best[old.pace]);
    // Past 500 m the course has changed: nothing new within the next second.
    const from = s.distance;
    if (from + 65 >= 500) for (const row of s.rows) if (row.at >= 500) expect(row.at - from).toBeGreaterThan(s.speed);
    for (let i = 0; i < 6000 && !s.crash; i++) advance(s, { pressed: play(s, true), held: {} }, frame);
    // A save taken mid-move may cost one stumble or shield, never the run.
    expect([name, s.crash, valid(s)]).toEqual([name, null, true]);
  }
});

test('Fireflies bought at their first price of 30 still load', () => {
  const s = rich(100);
  expect(buy(s, 'fireflies')).toBeTrue();
  expect(s.bank).toBe(85);
  expect(validRun({ ...save(s), bank: 70 })).toBeTrue();
  expect(validRun({ ...save(s), bank: 86 })).toBeFalse();
});

test('tampered belongings, chase and course marks are refused', () => {
  const s = rich(400);
  buy(s, 'fireflies');
  reach(s, 130, true);
  expect(valid(s)).toBeTrue();
  const bad: Partial<Record<keyof Run, unknown>>[] = [
    { bank: s.bank + 1000 }, { bank: -1 }, { bank: 1.5 }, { earned: 0 }, { earned: 2e9 },
    { owned: ['fireflies', 'magnet'], bank: s.earned - 30 }, { owned: ['fireflies', 'fireflies'] }, { owned: ['start'] },
    { owned: ['gold'] }, { owned: 'magnet' }, { hero: 'bramble' }, { wake: 'petals' }, { wake: 'bramble' },
    { boosts: 9 }, { boosts: -1 }, { missions: [] }, { missions: [s.missions[0], s.missions[0], s.missions[2]] },
    { missions: [{ n: 0, done: 8 }, s.missions[1], s.missions[2]] },
    { missions: [{ n: 500, done: 0 }, s.missions[1], s.missions[2]] },
    { missions: [{ n: 0, done: 0, pay: 9999 }, s.missions[1], s.missions[2]] },
    { chase: 9 }, { chase: -1 }, { spare: true }, { era: 0 }, { era: 2 }, { from: 500 }, { from: 1 },
    { calm: 1e6 }, { calm: 3 }, { flash: 1 },
  ];
  for (const change of bad) expect([change, validRun({ ...save(s), ...change })]).toEqual([change, false]);
  const missing = save(s) as Partial<Run>;
  delete missing.bank;
  expect(validRun(missing)).toBeFalse();
  const river = startRun(0, undefined, 2);
  reach(river, 1010, true);
  while (!river.rows.some((r) => r.drift)) tick(river, play(river, true));
  expect(valid(river)).toBeTrue();
  const forged = save(river);
  delete forged.rows.find((r) => r.drift)!.drift;
  expect(validRun(forged)).toBeFalse();
});

// Run on, always by the Grove, until `forks` signs are behind.
function groveRun(s: Run, forks: number) {
  while (!s.crash && s.forks < forks) tick(s, play(s, true));
  expect(s.crash).toBeNull();
}

test('only the first Grove of a run and every third after it give a shield', () => {
  const s = startRun(0, undefined, 5);
  const given: boolean[] = [];
  for (let fork = 1; fork <= 7; fork++) {
    groveRun(s, fork);
    given.push(s.shield);
    expect([s.groves, valid(s)]).toEqual([fork, true]);
    s.shield = false; // as if it had taken its hit
  }
  expect(given).toEqual([true, false, false, true, false, false, true]);
  expect([0, 1, 2, 3, 4].map(grovesToShield)).toEqual([1, 3, 2, 1, 3]);
  expect(startRun(0, s).groves).toBe(0);
});

test('a shield not yet used is kept through the Groves that give none', () => {
  const s = startRun(0, undefined, 5);
  groveRun(s, 3);
  expect([s.shield, s.groves, valid(s)]).toEqual([true, 3, true]);
  expect(validRun({ ...save(s), groves: 0 })).toBeFalse();
  expect(validRun({ ...save(s), groves: 4 })).toBeFalse();
});

test('a Ridge pickup banks two embers and still counts as one gathered', () => {
  const s = startRun(0, undefined, 9);
  reach(s, 102);
  s.missions = [{ n: 0, done: 0 }, { n: 1, done: 0 }, { n: 3, done: 0 }]; // none pays for embers
  s.bank = s.earned = 100;
  let ridge = 0;
  while (s.distance < 245) {
    const { bank, earned, embers } = s;
    tick(s, play(s, false));
    if (s.embers > embers && s.missions.every((m) => m.n < 4)) {
      ridge++;
      expect([s.road, s.embers - embers, s.bank - bank, s.earned - earned]).toEqual(['ridge', 1, 2, 2]);
    }
  }
  expect(ridge).toBeGreaterThan(5);
  expect(valid(s)).toBeTrue();
});

test('0.37 saves load, keep what was bought at the old prices and run on', () => {
  for (const [name, old] of Object.entries(counted as unknown as Record<string, Run>)) {
    const book = empty();
    book.slots['solo:runner'] = { state: old, past: [], at: 1 };
    const s = decode(JSON.stringify(book), games).slots['solo:runner']!.state as Run;
    expect([name, s]).toEqual([name, old]);
    upgrade(s);
    expect([name, valid(s), s.bank, s.owned, s.best]).toEqual([name, true, old.bank, old.owned, old.best]);
    for (let i = 0; i < 600 && !s.crash; i++) tick(s, play(s, name !== 'ridge'));
    expect([name, valid(s)]).toEqual([name, true]);
    expect(runner.restart!(s)).toMatchObject({ bank: s.bank, owned: old.owned, groves: 0 });
  }
  const all = (counted as unknown as Record<string, Run>).boughtAll!;
  expect(all.owned).toEqual(['bramble', 'nettle', 'fireflies', 'petals', 'magnet', 'plate']);
  // Still no money from nowhere.
  expect(validRun({ ...save(all), bank: all.earned })).toBeFalse();
});
