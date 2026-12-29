import { expect, test } from 'bun:test';
import type { Input } from '../src/contract';
import { anglerCues } from '../src/angler/cues';
import { firstCatch, hullAt } from '../src/angler/paint';
import { buy, depart, initial, lightest, price, resize, result, stages, status, tick, valid, worth } from '../src/angler/model';
import { BED, MAX_W, MIN_W, WATER, type Angler, type Fish, type HazardKind, type Species } from '../src/angler/types';
import { angling, average, idle, lowered, play, reelAlways, slow, small, sweep, tries, trip, type Bot, type Hands } from './angler-bots';

const DT = 1 / 60;
function run(s: Angler, seconds: number, input: Partial<Input> | ((s: Angler) => Partial<Input>) = {}) {
  for (let i = 0; i < Math.round(seconds / DT) && s.phase === 'fishing'; i++)
    tick(s, { held: {}, pressed: {}, ...(typeof input === 'function' ? input(s) : input) }, DT);
}
const fish = (kind: Species, x: number, y: number, dir: 1 | -1 = -1): Fish => ({ id: 1, kind, x, y, dir, speed: 30, mood: 0, weight: lightest(kind) });
/** An empty sea with the hook at a chosen depth. */
function calm(y = 350): Angler {
  const s = initial(3, 500);
  s.fish = [];
  s.hazards = [];
  s.restock = 3;
  s.nextId = 100;
  s.hook.y = y;
  return s;
}
function hooked(kind: Species, y = 500) {
  const s = calm(y);
  s.held = fish(kind, s.hook.x, y);
  s.fight = 'calm';
  s.pause = 0.1;
  return s;
}
const hazard = (s: Angler, kind: HazardKind, x: number, y: number) => s.hazards.push({ id: s.nextId++, kind, x, y, dir: 1 });
/** Keep the fish doing one thing. */
const stuck = (s: Angler, fight: Angler['fight'], input: Partial<Input>, seconds: number) => {
  for (let i = 0; i < seconds / DT && s.held; i++) {
    s.fight = fight;
    s.surge = fight !== 'calm' && fight !== 'still';
    s.pause = 2;
    run(s, DT, input);
  }
};

test('a fish pays only when it reaches the boat, and repeats of a kind sell for less', () => {
  const s = hooked('minnow', 300);
  run(s, 0.2);
  expect(s.takings).toBe(0);
  run(s, 2, { held: { up: true } });
  expect([s.held, s.takings, s.purse, s.score, s.sold.minnow]).toEqual([null, 6, 6, 6, 1]);
  expect(s.quiet).toBeGreaterThan(3); // the first trip forgives sooner
  expect([0, 1, 2, 3, 9].map((n) => worth({ ...s, sold: { koi: n } }, 'koi'))).toEqual([140, 98, 63, 42, 42]);
});

test('small fish come up fast; a pike runs sideways and is lost unless the boat follows', () => {
  const small = hooked('perch'), big = hooked('pike');
  run(small, 0.5, { held: { up: true } });
  stuck(big, 'calm', { held: { up: true } }, 0.5);
  expect(500 - small.hook.y).toBeGreaterThan((500 - big.hook.y) * 1.25);
  const parked = hooked('pike');
  parked.run = 1;
  stuck(parked, 'run', { held: { up: true } }, 3);
  expect([parked.held, parked.hooks]).toEqual([null, 2]);
  const followed = hooked('pike');
  followed.run = 1;
  for (let i = 0; i < 90; i++) stuck(followed, 'run', { held: { up: true, right: followed.boat < followed.hook.x, left: followed.boat > followed.hook.x + 8 } }, DT);
  expect([followed.held?.kind, followed.hooks]).toEqual(['pike', 3]);
  expect(followed.tension).toBeLessThan(0.2);
});

test('a koi dives and takes line back; reeling against it snaps the line', () => {
  const eased = hooked('koi');
  stuck(eased, 'dive', {}, 1);
  expect(eased.hook.y).toBeGreaterThan(570);
  expect([eased.held?.kind, eased.tension]).toEqual(['koi', 0]);
  const hauled = hooked('koi');
  stuck(hauled, 'dive', { held: { up: true } }, 1);
  expect([hauled.held, hauled.hooks]).toEqual([null, 2]);
  const strong = hooked('koi');
  strong.upgrades.strength = 3;
  stuck(strong, 'dive', { held: { up: true } }, 0.8);
  expect(strong.held?.kind).toBe('koi');
});

test('a lanternfish goes rigid, then bolts; each spell comes in that order', () => {
  const s = hooked('lanternfish');
  const seen: string[] = [];
  for (let i = 0; i < 600; i++) {
    run(s, DT);
    if (seen.at(-1) !== s.fight) seen.push(s.fight);
    s.hook.y = 500;
  }
  expect(seen.slice(0, 4)).toEqual(['calm', 'still', 'bolt', 'calm']);
  const bolting = hooked('lanternfish');
  stuck(bolting, 'bolt', { held: { up: true } }, 0.6);
  expect(bolting.hooks).toBe(2);
});

test('a small fish left on the hook is live bait: a big one takes it, and Old Tom takes nothing else', () => {
  for (const big of ['pike', 'koi', 'oldtom'] as const) {
    const y = big === 'oldtom' ? 620 : 560;
    const s = hooked('perch', y);
    s.fish = [{ ...fish(big, s.hook.x + 100, y + 10), id: 2 }];
    run(s, 4);
    expect(s.held?.kind).toBe(big);
    expect(s.hooks).toBe(3);
  }
  const bare = calm(640);
  bare.fish = [fish('oldtom', bare.hook.x + 10, 640)];
  run(bare, 3);
  expect(bare.held).toBeNull();
});

test('drop in front: a fish takes only what is ahead of its nose, and a fresh catch spooks the water', () => {
  for (const [dir, taken] of [[-1, true], [1, false]] as const) {
    const s = calm(300);
    s.fish = [fish('minnow', s.boat + 12, 300, dir)];
    run(s, DT);
    expect(!!s.held).toBe(taken);
  }
  const s = calm(300);
  s.quiet = 8;
  s.quietX = s.boat;
  s.fish = [fish('minnow', s.boat + 12, 300)];
  run(s, DT);
  expect(s.held).toBeNull();
});

test('minnows and perch travel in schools that turn together', () => {
  const s = initial(5, 500);
  const schools = () => {
    const found: Record<number, Fish[]> = {};
    for (const f of s.fish) if (f.school) (found[f.school] ??= []).push(f);
    return Object.values(found);
  };
  expect(Math.max(...schools().map((g) => g.length))).toBeGreaterThanOrEqual(3);
  run(s, 30);
  for (const group of schools()) expect(new Set(group.map((f) => f.dir)).size).toBe(1);
});

test('a wide sea starts with its hazards and schools spread out, and a turn keeps each school together', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const s = initial(seed, MAX_W);
    s.stage = stages.length - 1;
    s.phase = 'shop';
    depart(s);
    for (const kind of ['shark', 'crab', 'snag'] as const) {
      const at = s.hazards.filter((h) => h.kind === kind).map((h) => h.x).sort((a, b) => a - b);
      expect(at.length).toBeGreaterThan(3);
      for (let i = 1; i < at.length; i++) expect([seed, kind, at[i] - at[i - 1] > 80]).toEqual([seed, kind, true]);
    }
    const leaders = s.fish.filter((f) => f.school === f.id);
    for (const a of leaders)
      for (const b of leaders) if (a.id < b.id) expect(Math.hypot(a.x - b.x, (a.y - b.y) * 3)).toBeGreaterThan(90);
  }
  const s = initial(3, 500);
  for (const f of s.fish) if (f.school) f.x = 200 + (f.id - f.school) * 26;
  resize(s, 0.46);
  // Without this the school would squeeze up with the screen: 26 apart would become 17.
  for (const a of s.fish)
    for (const b of s.fish) if (a.school && a.school === b.school) expect(a.x - b.x).toBeCloseTo((a.id - b.id) * 26, 6);
});

test('each hazard has its own cost', () => {
  const shark = hooked('koi', 450);
  hazard(shark, 'shark', shark.hook.x - 10, 450);
  run(shark, DT);
  expect([shark.held, shark.hooks]).toEqual([null, 2]);

  for (const kind of ['crab', 'snag'] as const) {
    const s = calm(BED - 10);
      hazard(s, kind, s.boat, BED);
    run(s, 0.6);
    expect([kind, s.hooks]).toEqual([kind, 2]);
  }

  for (const kind of ['boot', 'can'] as const) {
    const s = calm(400);
    hazard(s, kind, s.boat, 400);
    run(s, DT);
    expect(s.junk).toBeGreaterThan(0);
    const empty = calm(400);
    run(s, 0.5, { held: { up: true } });
    run(empty, 0.5, { held: { up: true } });
    expect(s.hook.y).toBeGreaterThan(empty.hook.y + 40);
    run(s, 4, { held: { up: true } });
    expect([s.junk, s.hazards.length, s.hooks]).toEqual([0, 0, 3]);
  }

  const jelly = hooked('perch', 400);
  hazard(jelly, 'jelly', jelly.hook.x, 400);
  run(jelly, DT);
  expect([jelly.held, jelly.stall > 0, jelly.fish.length, jelly.hooks]).toEqual([null, true, 1, 3]);
});

test('the line reaches the bed from the first cast; a dragged hook pays out at once but reels no faster than the reel', () => {
  const s = calm(182);
  expect(s.upgrades.line).toBe(0);
  run(s, 3, { held: { down: true } });
  expect(s.hook.y).toBe(BED);
  run(s, DT, { dragY: [-600] });
  expect(BED - s.hook.y).toBeLessThan(5);
  run(s, 1);
  // Lifting the thumb eases off: no long queue of reeling is left behind.
  expect(BED - s.hook.y).toBeLessThan(60);
});

test('a still thumb reels in after a moment', () => {
  const s = calm(400);
  run(s, 0.2, { stow: true });
  expect(s.hook.y).toBe(400);
  run(s, 1, { stow: true });
  expect(s.hook.y).toBeLessThan(260);
});

test('dusk: the goal opens the shop, purchases carry over, a short haul or no hooks ends it', () => {
  const s = calm(182);
  s.takings = s.purse = s.score = 200;
  s.left = 0.01;
  run(s, DT);
  expect(s.phase).toBe('shop');
  expect(result(s)).toBeNull();
  expect(valid(s)).toBeTrue();
  expect(price(s, 'reel')).toBe(45);
  expect(buy(s, 'reel')).toBeTrue();
  expect(buy(s, 'hooks')).toBeTrue();
  expect([s.purse, s.upgrades.reel, s.upgrades.hooks]).toEqual([100, 1, 1]);
  s.purse = 0;
  expect(buy(s, 'reel')).toBeFalse();
  expect(valid(s)).toBeTrue();
  depart(s);
  expect([s.stage, s.phase, s.takings, s.hooks, s.goal]).toEqual([2, 'fishing', 0, stages[1].hooks + 1, stages[1].goal]);
  expect(buy(s, 'reel')).toBeFalse();
  s.left = 0.01;
  run(s, DT);
  expect([s.phase, result(s)]).toEqual(['lost', 'Short of the goal · 200']);

  const snagged = calm(BED - 10);
  snagged.hooks = 1;
  hazard(snagged, 'snag', snagged.boat, BED);
  run(snagged, DT);
  expect([snagged.phase, result(snagged)]).toEqual(['lost', 'Out of hooks · 0']);
  expect(valid(snagged)).toBeTrue();
  expect(status(initial())).toBe(`1/6 · 0/${stages[0].goal} coins · ${stages[0].seconds}s · 3 hooks`);
});

test('the sea takes any screen shape and keeps everything in its place across it', () => {
  const s = initial(9, 500);
  run(s, 3, { held: { down: true, right: true } });
  s.takings = s.purse = s.score = 30;
  const share = s.boat / s.w;
  const hookAt = s.hook.y;
  expect(resize(s, 852 / 393)).toBe(MAX_W);
  expect(s.boat / s.w).toBeCloseTo(share, 6);
  const wide = s.fish.length;
  expect(valid(s)).toBeTrue();
  expect(resize(s, 393 / 852)).toBe(332);
  expect(resize(s, 0.1)).toBe(MIN_W);
  expect(s.fish.length).toBeLessThan(wide);
  // A screen of this width holds what a sea born this wide holds, no more.
  const counts = (t: Angler) => [t.fish, t.hazards].map((list) => list.map((i) => i.kind).sort().join());
  expect(counts(s)).toEqual(counts(initial(9, MIN_W)));
  expect([s.boat / s.w, s.hook.y, s.purse]).toEqual([expect.closeTo(share, 6), hookAt, 30]);
  expect(valid(s)).toBeTrue();
  expect(resize(s, NaN)).toBe(MIN_W);
});

test('a save reloaded in the middle of a fight plays on exactly the same', () => {
  const s = initial(4, 500);
  const bot = angling();
  for (let i = 0; i < 20000 && !(s.held && s.stage === 1); i++) tick(s, { held: {}, pressed: {}, ...bot(s) }, DT);
  s.held = { ...s.held!, kind: 'pike', weight: lightest('pike') };
  const copy = JSON.parse(JSON.stringify(s)) as Angler;
  expect(valid(copy)).toBeTrue();
  const input = (t: Angler) => ({ held: { up: !t.surge } });
  run(s, 6, input);
  run(copy, 6, input);
  expect(copy).toEqual(s);
});

test('every state of a whole voyage is a valid save', () => {
  for (const width of [MIN_W, MAX_W]) {
    const bot = angling();
    let n = 0;
    play((s) => {
      if (n++ % 90 === 0) expect(valid(JSON.parse(JSON.stringify(s)))).toBeTrue();
      return bot(s);
    }, width, 2);
  }
});

test('untrusted backups are refused', () => {
  const good = () => initial(2, 500);
  expect(valid(good())).toBeTrue();
  const bad: ((s: any) => void)[] = [
    (s) => (s.extra = '<img>'),
    (s) => delete s.seed,
    (s) => (s.w = 100),
    (s) => (s.w = '500'),
    (s) => (s.stage = 7),
    (s) => (s.phase = 'won'),
    (s) => (s.phase = 'shop'),
    (s) => (s.goal = 1),
    (s) => (s.left = 9999),
    (s) => (s.hooks = 99),
    (s) => (s.hooks = 0),
    (s) => (s.purse = 500),
    (s) => (s.score = 1e9),
    (s) => (s.takings = -1),
    (s) => (s.hook = { x: 250, y: BED + 1 }),
    (s) => (s.hook = { x: NaN, y: WATER }),
    (s) => (s.fish[0].kind = 'shark'),
    (s) => (s.fish[0].onclick = 'x'),
    (s) => (s.fish[0].school = 'a'),
    (s) => (s.fish = Array(500).fill(s.fish[0])),
    (s) => (s.held = {}),
    (s) => (s.hazards = [{ id: 1, kind: 'mine', x: 1, y: 300, dir: 1 }]),
    (s) => (s.junk = 1),
    (s) => (s.fight = 'fly'),
    (s) => (s.sold = { whale: 1 }),
    (s) => (s.upgrades.reel = 9),
    (s) => (s.upgrades = null),
    (s) => (s.notes = [{ x: 1, y: 300, text: 'x'.repeat(200), good: true, t: 1 }]),
  ];
  for (const [i, spoil] of bad.entries()) {
    const s = good();
    spoil(s);
    expect([i, valid(s)]).toEqual([i, false]);
  }
  for (const value of [null, [], 3, 'angler', {}]) expect(valid(value)).toBeFalse();
});

test('the line makes a sound when something happens to it', () => {
  const s = calm(182);
  const cue = anglerCues();
  const heard: string[] = [];
  const hear = () => cue(s, (voice) => heard.push(voice));
  hear();
  s.hook.y = 300;
  hear();
  s.held = fish('perch', s.boat, 300);
  hear();
  s.takings = 15;
  s.held = null;
  hear();
  s.hooks--;
  hear();
  expect(heard).toEqual(['splash', 'marimba', 'marimba', 'coin', 'coin', 'crash', 'wood']);
});

test('the first trip says what to do next, until something has been landed', () => {
  const s = calm(182);
  expect(firstCatch(s, true)?.[0]).toContain('Drag down');
  s.hook.y = 300;
  expect(firstCatch(s, true)?.join(' ')).toContain('ahead');
  s.held = fish('perch', s.boat, 300);
  expect(firstCatch(s, true)?.join(' ')).toContain('Rest a thumb');
  expect(firstCatch(s, false)?.join(' ')).toContain('↑');
  s.score = 6;
  expect(firstCatch(s, true)).toBeNull();
  s.held = null;
  s.sold = { minnow: 3 };
  expect(firstCatch(s, true)?.join(' ')).toContain('different kind');
  expect(firstCatch({ ...s, score: 0, stage: 2 }, true)).toBeNull();
});

test('the hull never leaves the screen, while the hook still reaches the fish at the edges', () => {
  for (const w of [MIN_W, 700, MAX_W]) {
    expect([hullAt(0, w), hullAt(w, w), hullAt(w / 2, w)]).toEqual([76, w - 76, w / 2]);
    const s = initial(1, w);
    s.fish = [];
    run(s, 8, { held: { left: true } });
    expect(s.boat).toBe(16);
  }
});

// Balance. Seeds are fixed, so these are exact replays, not chances.
const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
const widths = [MIN_W, 700, MAX_W];
const voyages = (make: () => Bot, width: number) => seeds.map((seed) => play(make(), width, seed));
const mean = (runs: ReturnType<typeof voyages>) => runs.reduce((n, r) => n + r.s.score, 0) / runs.length;
const played = new Map<number, ReturnType<typeof voyages>>();
const careful = (width: number) => played.get(width) ?? played.set(width, voyages(() => angling(), width)).get(width)!;

test('careful play wins the voyage at least three times in four on a narrow, middling or wide sea', () => {
  for (const width of widths) {
    const runs = careful(width);
    expect([width, runs.filter((r) => r.s.phase === 'won').length >= 30]).toEqual([width, true]);
    // The first two trips are for learning: hardly ever lost.
    expect([width, runs.filter((r) => r.trips.length > 2).length >= 37]).toEqual([width, true]);
  }
});

test('careful play lands more than a later goal asks, but about twice it at the very most', () => {
  for (const width of widths)
    for (const stage of [3, 4, 5, 6]) {
      const hauls = careful(width).flatMap((r) => r.trips.filter((t) => t.stage === stage).map((t) => t.takings)).sort((a, b) => a - b);
      const share = hauls[hauls.length >> 1] / stages[stage - 1].goal;
      expect([width, stage, share > 1.3 && share < 2.1]).toEqual([width, stage, true]);
    }
});

test('clumsier hands lose voyages but not heart: late losses ease the goals until one is won', () => {
  const middling = (hands: Hands, width: number) => seeds.map((seed) => tries(angling({ hands, seed }), width, seed)).sort((a, b) => a - b);
  for (const width of widths) {
    const [fair, late, young] = [average, slow, small].map((hands) => middling(hands, width));
    // Voyages to the first win: for half of the players, then for nine in ten.
    expect([width, fair[20] <= 1, fair[36] <= 2]).toEqual([width, true, true]);
    expect([width, late[20] <= 2, late[36] <= 4]).toEqual([width, true, true]);
    expect([width, young[20] <= 5, young[36] <= 11]).toEqual([width, true, true]);
    // Slow hands win at the first try about one time in three where the sea is narrowest, but not always.
    expect([width, late[11] === 1, late[30] > 1]).toEqual([width, true, true]);
  }
}, 60_000);

test('chasing one kind alone seldom sees the last four trips through, and pike never do', () => {
  for (const width of widths)
    for (const [kind, most] of [['pike', 1], ['lanternfish', 16], ['koi', 1]] as const) {
      const through = seeds.filter((seed) => [3, 4, 5, 6].every((stage) => trip(angling({ only: [kind] }), width, stage, seed) >= stages[stage - 1].goal));
      expect([width, kind, through.length <= most]).toEqual([width, kind, true]);
    }
});

test('no single habit gets past the second trip', () => {
  const habits: Record<string, () => Bot> = {
    idle: () => idle,
    'never moves, hook down': () => lowered,
    'shallow minnows only': () => angling({ only: ['minnow'] }),
    'reel always': () => reelAlways,
    sweep,
  };
  for (const width of widths)
    for (const [name, make] of Object.entries(habits))
      for (const r of voyages(make, width)) expect([name, width, r.s.phase, r.trips.length <= 2]).toEqual([name, width, 'lost', true]);
});

test('a parked boat, always casting deepest and blind tapping each score under half of careful play', () => {
  for (const width of widths) {
    for (const [name, style] of [['parked', { parked: true }], ['deepest', { deepest: true }], ['blind', { blind: true }]] as const) {
      const score = mean(voyages(() => angling(style), width));
      expect([name, width, score < mean(careful(width)) / 2]).toEqual([name, width, true]);
    }
  }
});

test('losing the last hook after the goal is met finishes the trip', () => {
  for (const [stage, phase] of [[1, 'shop'], [stages.length, 'won']] as const) {
    const s = calm(BED - 10);
    Object.assign(s, { stage, goal: stages[stage - 1].goal, takings: stages[stage - 1].goal, score: stages[stage - 1].goal, day: stages[stage - 1].seconds, left: 30, hooks: 1 });
    hazard(s, 'snag', s.boat, BED);
    run(s, DT);
    expect([s.phase, s.hooks]).toEqual([phase, 0]);
    expect(result(s) ?? '').not.toContain('Out of hooks');
    expect(valid(structuredClone(s))).toBeTrue();
  }
});
