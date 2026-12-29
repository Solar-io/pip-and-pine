import { expect, test } from 'bun:test';
import type { Game, Mode, Session } from '../src/contract';
import { pig, shut } from '../src/dice';
import { farkle, renderFarkle } from '../src/farkle';
import { create, decode, empty, step } from '../src/library';
import { peaks, yacht } from '../src/yacht';

const seeded = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
function random<T>(source: () => number, play: () => T) {
  const old = Math.random;
  Math.random = source;
  try { return play(); } finally { Math.random = old; }
}
const sizes: [Game, Mode, number[]][] = [
  [yacht, 'solo', [1, 2, 3, 4]], [yacht, 'together', [2, 3, 4]],
  [peaks, 'solo', [1, 2, 3, 4]], [peaks, 'together', [2, 3, 4]],
  [farkle, 'solo', [1, 2, 3, 4]], [farkle, 'together', [2, 3, 4]],
  [pig, 'solo', [2, 3, 4]], [pig, 'together', [2, 3, 4]],
  [shut, 'solo', [1, 2, 3, 4]],
];
// The person (chair 0) is played simply; computer chairs use the game's own choices.
function choose(game: Game, s: any) {
  if (game.turn(s) > 0 || game.id === 'farkle' || game.id === 'shut') return random(() => { throw Error('cpu rolled'); }, () => game.cpu!(s));
  if (game.id === 'pig') return s.round >= 15 || s.scores[0] + s.round >= 100 ? 'hold' : 'roll';
  return s.rolls ? { score: s.sheets[0].indexOf(null) } : 'roll';
}
const restore = (game: Game, mode: Mode, state: unknown) => {
  const book = empty();
  book.slots[`${mode}:${game.id}`] = { ...create(game, mode), state };
  return decode(JSON.stringify(book), [game]).slots[`${mode}:${game.id}`].state;
};

test('table sizes and defaults', () => {
  for (const g of [yacht, peaks, farkle]) expect(g.seats).toEqual({ solo: [2, 1, 3, 4], together: [2, 3, 4] });
  expect(pig.seats).toEqual({ solo: [2, 3, 4], together: [2, 3, 4] });
  expect(shut.seats).toEqual({ solo: [1, 2, 3, 4] });
  for (const [game, mode] of sizes) expect(game.chairs!(game.initial(mode))).toBe(game.id === 'shut' ? 1 : 2);
  expect(shut.initial('solo')).toEqual({ up: [1, 2, 3, 4, 5, 6, 7, 8, 9], dice: [], one: false });
});

for (const [game, mode, chairs] of sizes)
  test(`${game.name} (${mode}): every table size plays to a result, in turn order, and reloads`, () => {
    for (const n of chairs) random(seeded(n * 977 + game.id.length), () => {
      let round = create(game, mode, undefined, n);
      expect(game.chairs!(round.state)).toBe(n);
      const played = new Set<number>();
      for (let i = 0; i < 3000 && game.result(round.state, mode) === null; i++) {
        const s: any = round.state;
        const turn = game.turn(s);
        played.add(turn);
        const next = step(game, round, mode, choose(game, s));
        expect(next).not.toBe(round);
        expect(next.past).toEqual([]);
        expect([turn, (turn + 1) % n]).toContain(game.turn(next.state));
        expect(game.valid(next.state, mode)).toBeTrue();
        if (i % 7 === 0) expect(restore(game, mode, next.state)).toEqual(next.state);
        round = next;
      }
      expect(game.result(round.state, mode)).not.toBeNull();
      expect(played.size).toBe(n);
      expect(restore(game, mode, round.state)).toEqual(round.state);
      expect(game.move(round.state, 'roll')).toBe(round.state);
    });
  });

test('untrusted saves: wrong sizes, turns and histories are refused', () => {
  const bad = (game: Game, mode: Mode, chairs: number, patches: object[]) => {
    const good = game.initial(mode, chairs);
    expect(game.valid(good, mode)).toBeTrue();
    for (const patch of patches) expect([patch, game.valid({ ...good, ...patch }, mode)]).toEqual([patch, false]);
  };
  const blank = Array(12).fill(null);
  bad(yacht, 'solo', 3, [{ turn: 3 }, { turn: 1 }, { turn: -1 }, { sheets: [] }, { sheets: Array(5).fill(blank) },
    { lasts: undefined }, { lasts: [null, null] }, { lasts: [0, null, null] }, { lasts: ['<b>', null, null] }, { lastPine: 0 }]);
  bad(yacht, 'solo', 2, [{ lasts: [null, null] }]);
  expect(yacht.valid(yacht.initial('solo', 1), 'together')).toBeFalse();
  bad(farkle, 'solo', 1, [{ turns: undefined }, { turns: -1 }, { turns: '2' }, { turn: 1 }, { lastPine: { kind: 'bust', amount: 0 } }]);
  bad(farkle, 'solo', 3, [{ turn: 3 }, { did: undefined }, { did: [1, null, null] }, { did: ['x', null, null] }, { turns: 0 },
    { points: [0, 0, 0, 0, 0] }, { lastPine: { kind: 'bust', amount: 0 } }]);
  expect(farkle.valid(farkle.initial('solo', 1), 'together')).toBeFalse();
  bad(pig, 'solo', 4, [{ seat: 4 }, { seat: .5 }, { did: undefined }, { did: [null] }, { did: ['<i>', null, null, null] }, { scores: [0] }]);
  bad(pig, 'solo', 2, [{ did: [null, null] }, { seat: 2 }]);
  bad(shut, 'solo', 3, [{ turn: 3 }, { turn: 1 }, { seats: 5 }, { seats: 1 }, { scores: [4] }, { scores: undefined },
    { closed: [1] }, { closed: [] }, { closed: ['<b>'] }]);
  bad(shut, 'solo', 1, [{ turn: 0 }, { scores: [] }, { closed: [3] }]);
  expect(shut.valid({ ...shut.initial('solo', 2), turn: 1, scores: [46] }, 'solo')).toBeFalse();
});

test('Shut the Box with rivals: pass the box, lowest total wins, ties said plainly', () => {
  const stuck = { ...shut.initial('solo', 3), up: [1, 2], dice: [6, 6] };
  expect(shut.result(stuck, 'solo')).toBeNull();
  expect(shut.move(stuck, [1, 2])).toBe(stuck);
  expect(shut.cpu!(stuck)).toBe('next');
  const second = shut.move(stuck, 'next');
  expect(second).toEqual({ up: [1, 2, 3, 4, 5, 6, 7, 8, 9], dice: [], one: false, seats: 3, turn: 1, scores: [3] });
  expect(shut.move(second, 'next')).toBe(second);
  const last = { ...stuck, turn: 2, scores: [3, 9] };
  expect(shut.move(last, 'next')).toBe(last);
  expect(shut.result(last, 'solo')).toBe('Tie: You and Juniper · 3 each');
  expect(shut.result({ ...last, scores: [9, 12] }, 'solo')).toBe('Juniper wins · 9–12–3 left');
  expect(shut.result({ ...last, scores: [3, 3] }, 'solo')).toBe('Tie · 3 each');
  // A shut box does not end the table early: the next chair still gets a turn.
  const boxed = { ...shut.initial('solo', 2), up: [], dice: [] };
  expect(shut.result(boxed, 'solo')).toBeNull();
  expect(shut.move(boxed, 'next').scores).toEqual([0]);
});

test('results name the winner or the tie at three chairs', () => {
  const full = (v: number) => Array(12).fill(v);
  const done = { ...yacht.initial('solo', 3), sheets: [full(1), full(2), full(2)] };
  expect(yacht.result(done, 'solo')).toBe('Tie: Pine and Juniper · 24 each');
  expect(yacht.result({ ...done, sheets: [full(3), full(2), full(1)] }, 'solo')).toBe('You win · 36–24–12');
  expect(yacht.result({ ...done, sheets: [full(1), full(2), full(3)] }, 'together')).toBe('Player 3 wins · 12–24–36');
  expect(yacht.result({ ...yacht.initial('solo', 1), sheets: [full(2)] }, 'solo')).toBe('Final score · 24');
  expect(farkle.result({ ...farkle.initial('solo', 1), points: [5050], turns: 14 }, 'solo')).toBe('Done · 5,050 in 14 turns');
});

test('Yacht: the highlighted cell belongs to the rival who is scoring', () => {
  const marked: Record<string, string>[] = [{}, {}, {}, {}, {}];
  const row = { dataset: {} as Record<string, string>, children: marked.map(dataset => ({ dataset })) };
  const note = {};
  const root = { querySelector: () => ({
    dataset: {}, querySelector: (q: string) => (q === '.py-note' ? note : { querySelectorAll: () => [] }),
    querySelectorAll: (q: string) => q === 'button.py-row' ? Array(12).fill(row) : [],
  }) };
  const s = { ...yacht.initial('solo', 4), turn: 2, rolls: 3, dice: [1, 1, 2, 3, 4] };
  yacht.cpuBeats!(root as unknown as HTMLElement, s, { score: 0 }).at(-1)!.show();
  expect(marked.map((d): unknown => d.pick)).toEqual([undefined, undefined, undefined, 'cell', undefined]);
});

test('computer choices use only the table: no dice are drawn while deciding', () => {
  random(() => { throw Error('cpu rolled'); }, () => {
    for (const [game, mode] of sizes) expect(() => game.cpu!(game.initial(mode, game.seats!.solo!.at(-1)))).not.toThrow();
  });
});

class Part {
  className = '';
  textContent = '';
  children: Part[] = [];
  dataset: Record<string, string> = {};
  style = {};
  disabled = false;
  setAttribute() {}
  removeAttribute() {}
  append(...parts: Part[]) { this.children.push(...parts); }
  replaceChildren(...parts: Part[]) { this.children = parts; }
  querySelector() { return undefined; }
  all(cls: string): Part[] {
    return [...(this.className.split(' ').includes(cls) ? [this] : []), ...this.children.flatMap(p => p.all(cls))];
  }
}
function farkleTable(state: any, pace: number, fast: boolean) {
  const original = Object.getOwnPropertyDescriptors(globalThis);
  const frames: FrameRequestCallback[] = [];
  const target = { addEventListener() {}, removeEventListener() {} };
  const fake = {
    document: { ...target, hidden: false, createElement: () => new Part(), querySelector: () => null },
    window: { ...target, requestAnimationFrame: (f: FrameRequestCallback) => frames.push(f), cancelAnimationFrame: () => (frames.length = 0) },
  };
  try {
    for (const [k, value] of Object.entries(fake)) Object.defineProperty(globalThis, k, { configurable: true, value });
    const root = new Part(), actions: unknown[] = [];
    const session = renderFarkle(root as unknown as HTMLElement, state,
      { mode: 'solo', busy: state.turn > 0, dispatch: a => actions.push(a) },
      { audible: new Part() as unknown as HTMLElement, pass() {}, pace, fast }) as (Session & { skip(): void }) | undefined;
    let now = 0, ms = 0;
    while (frames.length && ms < 10_000) { frames.shift()!(now); now += 20; ms += 20; }
    session?.destroy();
    return { root, actions, ms };
  } finally {
    for (const k of Object.keys(fake)) {
      if (original[k]) Object.defineProperty(globalThis, k, original[k]);
      else Reflect.deleteProperty(globalThis, k);
    }
  }
}

test('Farkle: a named rival turn follows the pace setting and Skip', () => {
  const juniper = { ...farkle.initial('solo', 4), turn: 2 };
  const slow = farkleTable(juniper, 1, false), quick = farkleTable(juniper, .35, false), skipped = farkleTable(juniper, 1, true);
  expect([slow.actions, quick.actions, skipped.actions]).toEqual([['roll'], ['roll'], ['roll']]);
  expect(slow.ms).toBeGreaterThanOrEqual(1250);
  expect(quick.ms).toBeLessThan(600);
  expect(skipped.ms).toBe(20);
  expect(slow.root.all('dt-status')[0].textContent).toBe('Juniper to roll');
  expect(slow.root.all('pp-chair')).toHaveLength(4);
  expect(slow.root.all('dt-seat')).toHaveLength(1);
  // The person’s own screen has no beats to hurry.
  expect(farkleTable(farkle.initial('solo', 4), 1, true).actions).toEqual([]);
});

test('Farkle: alone, a miss starts the next turn and counts it', () => {
  const s = farkle.initial('solo', 1);
  const miss = random(() => .25, () => farkle.move({ ...s, remaining: 1, bank: 300 }, 'roll'));
  expect(miss).toMatchObject({ turn: 0, turns: 1, bust: true, points: [0] });
  const banked = farkle.move({ ...miss, bank: 500 }, 'bank');
  expect(banked).toMatchObject({ turns: 2, points: [500] });
});
