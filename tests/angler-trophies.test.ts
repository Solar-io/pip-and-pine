// Weights, the trophy wall, what it does to saves, and the goals that ease after a late loss.
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { checkpoint, create, decode, portable, type Library } from '../src/library';
import { angler } from '../src/angler';
import { anglerCues } from '../src/angler/cues';
import { admired, depart, goalFor, heaviest, initial, kinds, lightest, pounds, refit, restart, species, stages, starred, status, tick, valid, whopper, worth } from '../src/angler/model';
import { MAX_W, MIN_W, WATER, type Angler, type Species } from '../src/angler/types';
import { news, trophyWall } from '../src/angler/wall';
import { angling } from './angler-bots';
import old from './angler-old-saves.json';

const DT = 1 / 60;
const game = games.find((g) => g.id === 'angler')!;
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));
/** Fish on to dusk. */
function finish(s: Angler, bot = angling()) {
  while (s.phase === 'fishing') tick(s, { held: {}, pressed: {}, ...bot(s) }, DT);
}
/** Bring one fish of a chosen weight aboard. */
function land(s: Angler, kind: Species, weight: number) {
  s.held = { id: s.nextId++, kind, x: s.boat, y: WATER, dir: 1, speed: 30, mood: 0, weight };
  s.fight = 'calm';
  s.pause = 1;
  s.hook = { x: s.boat, y: WATER };
  tick(s, { held: { up: true }, pressed: {} }, 0.1);
  expect(s.held).toBeNull();
}

// tests/angler-old-saves.json was written by the build before the trophy wall, whose later trips
// asked for 155, 215, 260 and 300 coins. Never regenerate it.
const saves = Object.entries(old.saves) as unknown as [string, Angler][];
const before = [50, 95, 155, 215, 260, 300];
for (const [name, saved] of saves)
  test(`an old save loads and plays on: ${name}`, () => {
    const s = copy(saved);
    expect(valid(s)).toBeTrue();
    const { goal, phase, score, takings, left } = s;
    expect(goal).toBe(before[s.stage - 1]);
    // The host reads the status and result before anything refits the save.
    expect(status(s)).toContain(`${takings}/${goal} coins`);
    refit(s);
    expect([s.goal, s.phase, s.score, s.takings, s.left]).toEqual([goal, phase, score, takings, left]);
    expect(s.wall).toEqual({});
    for (const f of [...s.fish, ...(s.held ? [s.held] : [])]) expect(f.weight).toBeWithin(lightest(f.kind), heaviest(f.kind) + 1);
    expect(valid(copy(s))).toBeTrue();
    if (phase === 'won' || phase === 'lost') return;
    // What was within reach still is: careful play clears the trip it was saved in.
    finish(s);
    expect(s.phase).toBe('shop' === phase ? 'shop' : s.stage === 6 ? 'won' : 'shop');
    expect(valid(copy(s))).toBeTrue();
    if (s.phase !== 'shop') return;
    // Past the second trip, the rest of that voyage keeps the goals it set out with.
    depart(s);
    expect(s.goal).toBe(saved.stage > 2 ? before[s.stage - 1] : stages[s.stage - 1].goal);
    expect(valid(copy(s))).toBeTrue();
  });

test('an old backup imports with its best score, and a new voyage from it starts the wall', () => {
  const book = decode(JSON.stringify(old.backup), games);
  const round = book.slots['solo:angler'];
  expect(round.record).toEqual({ best: 2724, gold: false });
  expect((round.state as Angler).goal).toBe(215);
  const next = create(game, 'solo', round);
  expect(next.record).toEqual({ best: 2724, gold: false });
  expect([(next.state as Angler).wall, (next.state as Angler).stage]).toEqual([{}, 1]);
});

test('the wall outlives New game and goes out and back in a backup', () => {
  const book: Library = { format: 'pip-and-pine/1', mode: 'solo', slots: {} };
  let round = create(game, 'solo');
  const s = round.state as Angler;
  land(s, 'perch', 150);
  land(s, 'perch', 90);
  land(s, 'darter', 210);
  const wall = { perch: { weight: 150, trip: 1, landed: 2 }, darter: { weight: 210, trip: 1, landed: 1 } };
  expect(s.wall).toEqual(wall);
  round = create(game, 'solo', checkpoint(game, round, s));
  const fresh = round.state as Angler;
  expect([fresh.wall, fresh.fresh, fresh.score, fresh.stage]).toEqual([wall, [], 0, 1]);
  expect(round.record!.best).toBe(s.score);
  // The next voyage has a wall of its own, not a hand on the old one.
  land(fresh, 'minnow', 40);
  expect(s.wall.minnow).toBeUndefined();
  book.slots['solo:angler'] = round;
  const back = decode(portable(book)!.backup, games).slots['solo:angler'];
  expect(back.state).toEqual(copy(round.state));
  expect(back.record).toEqual(round.record);
});

test('weights vary with every fish, stay in bounds and read out exactly', () => {
  for (const kind of kinds) {
    const seen: number[] = [];
    for (let seed = 1; seed < 4000 && seen.length < 400; seed++) {
      const s = initial(seed, 500);
      s.stage = 5;
      s.phase = 'shop';
      depart(s);
      seen.push(...s.fish.filter((f) => f.kind === kind).map((f) => f.weight));
    }
    expect([kind, Math.min(...seen) >= lightest(kind), Math.max(...seen) <= heaviest(kind)]).toEqual([kind, true, true]);
    expect([kind, new Set(seen).size > 20]).toEqual([kind, true]);
    // A record is worth chasing: the best is far above the usual, and whoppers are the few.
    const usual = seen.sort((a, b) => a - b)[seen.length / 2 | 0];
    expect([kind, seen.at(-1)! > usual * 1.8]).toEqual([kind, true]);
    const share = seen.filter((w) => whopper(kind, w)).length / seen.length;
    expect([kind, share > 0.06 && share < 0.22]).toEqual([kind, true]);
  }
  expect([23, 159, 160, 170, 1440, 14480].map(pounds)).toEqual(['2.3 oz', '15.9 oz', '1 lb', '1 lb 1 oz', '9 lb', '90 lb 8 oz']);
});

test('a first catch, a heavier one and a whopper each get their due; a lighter one leaves the wall alone', () => {
  const s = initial(3, 500);
  s.stage = 4;
  s.phase = 'shop';
  depart(s);
  const heavy = species.pike.heft * 2, middling = species.pike.heft;
  land(s, 'pike', middling);
  expect(s.prize).toMatchObject({ kind: 'pike', weight: middling, was: 0 });
  expect(s.fresh).toEqual(['pike']);
  expect(news(s)).toBe('New on the wall: Pike, 9 lb');
  land(s, 'pike', heavy);
  expect(s.prize).toMatchObject({ weight: heavy, was: middling });
  expect([s.wall.pike, s.fresh]).toEqual([{ weight: heavy, trip: 5, landed: 2 }, ['pike']]);
  land(s, 'pike', heavy);
  expect(s.prize!.weight > s.prize!.was).toBeFalse();
  // Level with the record is no record: the wall keeps the first.
  expect(s.wall.pike).toEqual({ weight: heavy, trip: 5, landed: 3 });
  const light = lightest('pike');
  expect([admired({ kind: 'pike', weight: heavy, was: 0 }), admired({ kind: 'pike', weight: heavy, was: heavy }), admired({ kind: 'pike', weight: light, was: heavy })]).toEqual([2.8, 2.2, 1.4]);
  // Only a fish worth chasing for the wall wears a star.
  const swimmer = { ...s.fish[0], kind: 'pike' as const };
  expect([starred(s, { ...swimmer, weight: heavy }), starred(s, { ...swimmer, weight: heavy + 10 }), starred({ ...s, wall: {} }, { ...swimmer, weight: middling })]).toEqual([false, true, false]);
  for (const kind of ['perch', 'koi', 'minnow'] as const) land(s, kind, lightest(kind));
  expect(news(s)).toBe('New on the wall: 4 kinds of fish');
  expect(valid(copy(s))).toBeTrue();
  // The fuss is over before the next cast is far down.
  for (let i = 0; i < 180; i++) tick(s, { held: {}, pressed: {} }, DT);
  expect(s.prize).toBeNull();
});

test('a record rings a bell over the coins', () => {
  const s = initial(3, 500), cue = anglerCues(), heard: string[] = [];
  const hear = () => (heard.length = 0, cue(s, (voice) => heard.push(voice)), heard.join(' '));
  hear();
  land(s, 'perch', 150);
  expect(hear()).toBe('coin coin bell bell bell bell');
  land(s, 'perch', 90);
  expect(hear()).toBe('coin coin');
});

test('only the later goals rose, and they come down after a late loss', () => {
  expect(stages.map((_, i) => goalFor(i + 1, 0))).toEqual([50, 95, 240, 300, 310, 320]);
  expect(stages.map((_, i) => goalFor(i + 1, 1))).toEqual(before);
  let s = initial(3, 500);
  const end = (phase: Angler['phase'], stage: number) => {
    Object.assign(s, { phase, stage });
    const { seed } = s;
    s = restart(s);
    expect([s.stage, s.phase, s.goal, s.w]).toEqual([1, 'fishing', 50, 500]);
    expect(s.seed === seed).toBeFalse();
    return s.mercy;
  };
  // Lost early, or simply started over: nothing changes. Lost late: eased, until a voyage is won.
  expect([end('lost', 2), end('fishing', 5), end('lost', 3), end('lost', 6), end('lost', 1), end('fishing', 4), end('won', 6), end('won', 6)]).toEqual([0, 0, 1, 1, 1, 1, 0, 0]);
  // Repeats pay as they always did on the first two trips and go on falling after that.
  const pays = (stage: number) => [0, 1, 2, 3, 4, 5, 9].map((n) => worth({ ...s, stage, sold: { koi: n } }, 'koi'));
  expect(pays(1)).toEqual([140, 98, 63, 42, 42, 42, 42]);
  expect(pays(2)).toEqual(pays(1));
  expect(pays(3)).toEqual([140, 98, 63, 42, 21, 7, 7]);
});

test('a wall from an untrusted backup is refused unless every part of it is sound', () => {
  const good = () => {
    const s = initial(2, 500);
    land(s, 'perch', 150);
    return s as any;
  };
  expect(valid(copy(good()))).toBeTrue();
  const bad: ((s: any) => void)[] = [
    (s) => delete s.wall,
    (s) => delete s.mercy,
    (s) => delete s.prize,
    (s) => (s.wall = null),
    (s) => (s.wall = []),
    (s) => (s.wall = '<img src=x>'),
    (s) => (s.wall.shark = s.wall.perch),
    (s) => (s.wall['<img src=x onerror=alert(1)>'] = s.wall.perch),
    (s) => (s.wall.perch.weight = '1 lb'),
    (s) => (s.wall.perch.weight = 1e9),
    (s) => (s.wall.perch.weight = 150.5),
    (s) => (s.wall.perch.weight = 163), // above a pound the scales read whole ounces
    (s) => (s.wall.perch.trip = 0),
    (s) => (s.wall.perch.trip = 7),
    (s) => (s.wall.koi = { weight: 1120, trip: 1, landed: 1 }), // there are none in the millpond
    (s) => (s.wall.perch.landed = 0),
    (s) => (s.wall.perch.name = 'x'),
    (s) => (s.fresh = ['koi']),
    (s) => (s.fresh = ['perch', 'perch']),
    (s) => (s.fresh = 'perch'),
    (s) => (s.prize.kind = 'whale'),
    (s) => (s.prize.t = 60),
    (s) => (s.prize.was = -1),
    (s) => (s.prize = {}),
    (s) => (s.mercy = 2),
    (s) => (s.mercy = 0.5),
    (s) => (s.goal = 49),
    (s) => delete s.fish[0].weight,
    (s) => (s.fish[0].weight = 0),
  ];
  for (const [i, spoil] of bad.entries()) {
    const s = good();
    spoil(s);
    let ok: boolean | string = false;
    try {
      ok = valid(copy(s));
    } catch {
      ok = 'threw';
    }
    expect([i, ok]).toEqual([i, false]);
  }
});

// Just enough of a page to read the wall back as text.
class Part {
  children: Part[] = [];
  className = '';
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  onclick?: () => void;
  onclose?: () => void;
  own = '';
  open = false;
  static focused: Part | null = null;
  constructor(public tag: string) {}
  set textContent(text: string) { this.own = text; }
  get textContent(): string { return this.own + this.children.map((c) => c.textContent).join(''); }
  set innerHTML(_: string) { throw Error('nothing on the wall may pass through markup'); }
  append(...parts: (Part | string)[]) {
    this.children.push(...parts.map((p) => (typeof p === 'string' ? Object.assign(new Part('#text'), { own: p }) : p)));
  }
  replaceChildren(...parts: Part[]) { this.children = parts; }
  setAttribute(k: string, v: string) { this.attributes[k] = v; }
  toggleAttribute(k: string, on: boolean) { if (on) this.attributes[k] = ''; else delete this.attributes[k]; }
  getContext() { return null; }
  showModal() { this.open = true; }
  close() { this.open = false; this.onclose?.(); }
  focus() { Part.focused = this; }
  all(name: string): Part[] { return this.children.flatMap((c) => [...(c.className === name || c.tag === name ? [c] : []), ...c.all(name)]); }
}
const real = ['document', 'window', 'ResizeObserver'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const);
beforeAll(() => {
  const stand = (k: string, value: unknown) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  stand('document', { createElement: (tag: string) => new Part(tag) });
  stand('window', { devicePixelRatio: 1 });
  stand('ResizeObserver', class { observe() {} disconnect() {} });
});
afterAll(() => {
  for (const [k, was] of real) if (was) Object.defineProperty(globalThis, k, was); else delete (globalThis as any)[k];
});

test('the wall shows every kind: weights for what was landed, and how to land the rest', () => {
  const s = initial(3, 500);
  land(s, 'perch', 150);
  for (let i = 0; i < 1300; i++) s.wall.perch!.landed++;
  const [button, dialog] = trophyWall(s) as unknown as Part[];
  expect(button.attributes['aria-label']).toBe('Trophy wall, 1 of 7 kinds landed');
  expect(dialog.children).toEqual([]);
  button.onclick!();
  expect(dialog.open).toBeTrue();
  const plaques = dialog.all('tw-plaque');
  expect(plaques.map((p) => p.all('h3')[0].textContent)).toEqual(['Old Tom', 'Koi', 'Pike', 'Lanternfish', 'Darter', 'Perch', 'Minnow']);
  const [tom, koi, , , , perch] = plaques.map((p) => p.textContent);
  expect(tom).toBe('Old TomOn trip 6. He takes only live bait.');
  expect(koi).toContain('From trip 4.');
  expect(perch).toBe('NewPerch15 ozMillpond Dawn 1,301 landed');
  dialog.all('tw-close')[0].onclick!();
  expect([dialog.open, dialog.children.length, Part.focused === button]).toEqual([false, 0, true]);
});

test('the end of a voyage says what is new on the wall, and when the goals will ease', () => {
  const end = (change: Partial<Angler>) => {
    const s = initial(3, 500), panel = new Part('div');
    land(s, 'perch', 150);
    Object.assign(s, change);
    angler.setup!(panel as unknown as HTMLElement, s, () => {});
    return panel.all('tw-told').map((p) => p.textContent).join();
  };
  const lower = 'The next voyage’s goals will be a little lower';
  expect(end({ phase: 'lost' })).toBe('New on the wall: Perch, 15 oz');
  expect(end({ phase: 'lost', stage: 4 })).toBe(`New on the wall: Perch, 15 oz\n${lower}`);
  expect(end({ phase: 'lost', stage: 4, fresh: [] })).toBe(lower);
  // Nothing is promised that will not happen: the goals are at their floor, or the voyage was won.
  expect([end({ phase: 'lost', stage: 4, mercy: 1, fresh: [] }), end({ phase: 'won', stage: 6, fresh: [] }), end({ stage: 4 })]).toEqual(['', '', '']);
});

test('a whole voyage on any screen fills the wall with sound records', () => {
  for (const width of [MIN_W, 700, MAX_W]) {
    const s = initial(11, width), bot = angling();
    for (let trip = 0; trip < 6 && s.phase === 'fishing'; trip++) {
      finish(s, bot);
      expect(valid(copy(s))).toBeTrue();
      expect(s.fresh.every((kind) => s.wall[kind]!.trip === s.stage)).toBeTrue();
      depart(s);
    }
    expect(Object.keys(s.wall).length).toBeGreaterThanOrEqual(4);
  }
});
