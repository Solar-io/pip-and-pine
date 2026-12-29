import { describe, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { checkpoint, create, decode, empty, portable } from '../src/library';
import { medalEarned, trial } from '../src/medals';
import { personalBest } from '../src/records';
import { stack } from '../src/tiles/stack';
import { cols, rows, RUBBLE } from '../src/tiles/stack-board';
import { again, choose, fresh, ways, type Stack, type Way } from '../src/tiles/stack-modes';
import { MAX_OWED, rise, type Level } from '../src/tiles/stack-rival';
import { child, lazy, press, race, unattacked } from './stack-bots';
import saves from './stack-saves-0.50.json';

const game = games.find((g) => g.id === 'blocks')!;
const start = (way: Way) => {
  const s: Stack = stack.initial();
  choose(s, way);
  return s;
};
const load = (book: unknown) => decode(JSON.stringify(book), games).slots['solo:blocks'];
const wrap = (state: unknown) => {
  const book = empty();
  book.slots['solo:blocks'] = { state, past: [], at: 1 };
  return book;
};
const through = (s: Stack) => load(wrap(JSON.parse(JSON.stringify(s)))).state as Stack;
// The bottom row lacks only column 3, which the opening corner rock fills from the spawn point.
function nearlyClear(s: Stack, count = 1) {
  s.piece = 0;
  s.rotation = 0;
  s.x = 3;
  s.y = 0;
  for (let r = 0; r < count; r++) for (let x = 0; x < cols; x++) if (x !== 3) s.board[(rows - 1 - r) * cols + x] = 2;
}
const rubble = (board: number[]) => board.filter((v) => v === RUBBLE).length / (cols - 1);

describe('saves recorded from 0.50.2', () => {
  test.each(['mid', 'done', 'lost', 'v05'] as const)('%s loads unchanged and stays a climb', (name) => {
    const stored = saves[name].slots['solo:blocks'];
    const round = load(saves[name]);
    expect(round.state).toEqual(stored.state);
    expect(round.record).toEqual(stored.record);
    expect((round.state as Stack).way).toBeUndefined();
  });
  test('a game in progress plays on, and can visit the other ways and come back', () => {
    const s = structuredClone(load(saves.mid).state) as Stack;
    expect(stack.result(s)).toBeNull();
    const before = structuredClone(s);
    choose(s, 'endless');
    press(s, { b: true });
    choose(s, 'fox');
    press(s, {}, 30);
    choose(s, 'climb');
    const { parked, best, ...run } = s;
    expect(best).toBe(10);
    expect(run).toEqual(before);
    expect(Object.keys(parked!).sort()).toEqual(['endless', 'fox']);
    press(s, { b: true });
    expect(s.score).toBe(before.score + 10);
  });
  test('a won climb keeps its words and its gold', () => {
    const round = load(saves.done);
    expect(stack.result(round.state as any)).toBe('Summit reached · 3010 points! · All pennants');
    expect(medalEarned(stack, round.state)).toBe(true);
    const next = create(game, 'solo', round);
    expect(next.record).toEqual({ best: 3010, gold: true });
    expect((next.state as Stack).lines).toBe(0);
  });
  test('an old best survives play in the new ways and a backup round trip', () => {
    let round = load(saves.done);
    round = create(game, 'solo', round);
    const s = round.state as Stack;
    choose(s, 'endless');
    s.lines = 40;
    s.score = 9000;
    round = checkpoint(game, round, s);
    expect(round.record).toEqual({ best: 3010, gold: true });
    const book = empty();
    book.slots['solo:blocks'] = round;
    expect(decode(portable(book)!.text, games).slots['solo:blocks']).toEqual(round);
  });
});

describe('ways to play', () => {
  test('each way keeps its own run through a reload', () => {
    const s = start('climb');
    const scores: Record<string, number> = {};
    for (const [i, way] of ways.entries()) {
      choose(s, way);
      for (let n = 0; n <= i; n++) press(s, { b: true }), press(s, {});
      scores[way] = s.score;
    }
    const loaded = through(s);
    expect(loaded).toEqual(JSON.parse(JSON.stringify(s)));
    for (const way of ways) {
      choose(loaded, way);
      expect(loaded.score).toBe(scores[way]);
      expect(through(loaded).score).toBe(scores[way]);
    }
  });
  test('New game keeps the way, bests, record and other runs', () => {
    const s = start('endless');
    press(s, { b: true });
    choose(s, 'owl');
    s.best = 500;
    s.tally = [[1, 2], [3, 4], [5, 6]];
    s.over = 'lost';
    const next = again(s);
    expect(next).toMatchObject({ way: 'owl', best: 500, tally: s.tally, score: 0, clock: 0 });
    expect(next.over).toBeUndefined();
    expect(next.parked!.endless!.score).toBe(10);
    expect(stack.valid(next)).toBe(true);
  });
  test('the climb falls at its old pace', () => {
    const s = start('climb');
    press(s, {}, 46);
    expect(s.y).toBe(0);
    press(s, {}, 2);
    expect(s.y).toBe(1);
  });
});

describe('endless', () => {
  test('starts at the climb’s pace and speeds up a little with every row', () => {
    const framesToFall = (lines: number) => {
      const s = start('endless');
      s.lines = lines;
      let n = 0;
      while (!s.y) press(s, {}), n++;
      return n;
    };
    const frames = [0, 9, 18, 36, 60, 90].map(framesToFall);
    expect(frames[0]).toBe(47);
    for (let i = 1; i < frames.length; i++) expect(frames[i]).toBeLessThan(frames[i - 1]);
    expect(framesToFall(500)).toBe(framesToFall(2000));
  });
  test('passes eighteen rows without ending, and saves its own best', () => {
    const s = start('endless');
    s.lines = 17;
    s.score = 1700;
    nearlyClear(s);
    press(s, { b: true });
    expect(s.lines).toBe(18);
    expect(stack.result(s)).toBeNull();
    expect(s.best).toBe(1810);
    expect(trial('blocks', s)).toBeUndefined();
    expect(medalEarned(stack, s)).toBe(false);
    expect(personalBest(stack, s)).toBeUndefined();
    s.lines = 30;
    s.score = 4000;
    for (let i = 0; i < 60 && !stack.result(s); i++) press(s, { b: true }), press(s, {});
    expect(stack.result(s)).toContain('Pass blocked');
    expect(stack.valid(s)).toBe(true);
    expect(again(s).best).toBe(s.best);
    expect(s.best!).toBeGreaterThanOrEqual(4000);
  });
});

describe('race', () => {
  test('a cleared row goes across and rises when the other side lands', () => {
    const s = start('fox');
    nearlyClear(s, 2);
    s.board[(rows - 2) * cols + 4] = 0;
    press(s, { b: true });
    expect([s.lines, s.sent, s.foe!.owed]).toEqual([2, 2, 2]);
    s.foe!.time = 100;
    press(s, {});
    expect(s.foe!.owed).toBe(0);
    expect(rubble(s.foe!.board)).toBe(2);
    expect(stack.valid(s)).toBe(true);
  });
  test('clearing cancels waiting rows first; otherwise they rise, four at most', () => {
    const s = start('fox');
    s.owed = 1;
    nearlyClear(s);
    press(s, { b: true });
    expect([s.owed, s.sent, s.foe!.owed]).toEqual([0, 0, 0]);
    const t = start('fox');
    t.owed = 7;
    press(t, { b: true });
    expect([t.owed, rubble(t.board)]).toEqual([3, 4]);
    expect(stack.status(t)).toContain('vs Fox');
    expect(stack.valid(t)).toBe(true);
  });
  test('rows pushed out of the top lose the race, counted once', () => {
    const s = start('cub');
    for (let y = 3; y < rows; y++) s.board[y * cols] = 1;
    s.owed = 4;
    s.piece = 4;
    press(s, { right: true });
    press(s, {});
    press(s, { b: true });
    expect(s.over).toBe('lost');
    press(s, { b: true }, 5);
    expect(s.tally).toEqual([[0, 1], [0, 0], [0, 0]]);
    expect(stack.result(s)).toBe('The Cub wins this one. The Cub’s rows helped push your pile to the top. · 0 won, 1 lost');
    expect(through(s).tally).toEqual(s.tally);
  });
  test('filling the computer’s pass wins, saved per strength', () => {
    const s = start('owl');
    for (let y = 2; y < rows; y++) s.foe!.board[y * cols + (y % cols)] = 1;
    s.foe!.owed = 4;
    s.foe!.time = 100;
    press(s, {});
    expect(s.over).toBe('won');
    expect(stack.result(s)).toBe('You beat the Owl! Your rows helped push the Owl’s pile to the top. · 1 won, 0 lost');
    expect(again(s).tally).toEqual([[0, 0], [0, 0], [1, 0]]);
    expect(stack.valid(s)).toBe(true);
    const round = checkpoint(game, create(game, 'solo'), s);
    expect(round.record).toBeUndefined();
  });
  test('the result names the cause, and the rows coming are counted', () => {
    const won = start('cub');
    for (let y = 2; y < rows; y++) won.foe!.board[y * cols + (y % cols)] = 1;
    for (let y = 0; y < 2; y++) won.foe!.board[y * cols + 3] = won.foe!.board[y * cols + 4] = 1;
    won.foe!.time = 100;
    press(won, {});
    expect(stack.result(won)).toBe('You beat the Cub! The Cub’s own rocks reached the top. · 1 won, 0 lost');
    const lost = start('fox');
    for (let y = 2; y < rows; y++) lost.board[y * cols + 3] = lost.board[y * cols + 4] = 1;
    press(lost, { b: true });
    expect(stack.result(lost)).toBe('The Fox wins this one. Your own rocks reached the top. · 0 won, 1 lost');
    const waiting = start('fox');
    waiting.owed = 3;
    expect(stack.status(waiting)).toContain('3 coming');
  });
  // The Cub’s rocks fall nearly twice as fast as they did, so its race is shorter too.
  test.each([['cub', 60], ['fox', 90], ['owl', 90]] as const)('left alone, the %s does not top out in the first %i seconds', (level, least) => {
    let early = 0;
    for (let seed = 1; seed <= 30; seed++) if (unattacked(level, seed * 13331) < least) early++;
    expect(early).toBeLessThanOrEqual(3);
  }, 60_000);
  test('a rock left alone against the Cub lands in under twenty seconds', () => {
    const s = start('cub');
    const pack = s.bag.join() + s.seed;
    let frames = 0;
    for (; frames < 60 * 40 && pack === s.bag.join() + s.seed; frames++) press(s, {});
    expect(frames / 60).toBeLessThan(20);
  });
  test('rows share one gap', () => {
    const board = Array(cols * rows).fill(0);
    expect(rise({ board, piece: 0, bag: [1], seed: 5 }, 3)).toBe(false);
    const gaps = [0, 1, 2].map((r) => board.slice((rows - 1 - r) * cols, (rows - r) * cols).indexOf(0));
    expect(new Set(gaps).size).toBe(1);
  });
  test.each(Object.keys(lazy))('one trick does not beat Fox or Owl: %s', (name) => {
    for (const level of ['fox', 'owl'] as const)
      for (let seed = 1; seed <= 4; seed++) {
        const r = race(level, lazy[name], seed * 7919);
        expect([level, seed, r.over]).toEqual([level, seed, 'lost']);
        expect(stack.valid(r.s)).toBe(true);
      }
  }, 60_000);
  test('a small child can beat the Cub', () => {
    let won = 0;
    for (let seed = 1; seed <= 20; seed++) if (race('cub', child, seed * 7919).over === 'won') won++;
    expect(won).toBeGreaterThanOrEqual(13);
  }, 60_000);
});

describe('imported saves are bounded', () => {
  const base = () => {
    const s = start('endless');
    choose(s, 'fox');
    s.best = 100;
    s.tally = [[0, 0], [0, 0], [0, 0]];
    return JSON.parse(JSON.stringify(s));
  };
  const cases: [string, (s: any) => void][] = [
    ['unknown way', (s) => (s.way = '<img>')],
    ['climb named', (s) => (s.way = 'climb')],
    ['best text', (s) => (s.best = '<b>')],
    ['best odd', (s) => (s.best = 15)],
    ['best huge', (s) => (s.best = 1e12)],
    ['short tally', (s) => (s.tally = [[0, 0]])],
    ['tally text', (s) => (s.tally[0][0] = '1')],
    ['tally negative', (s) => (s.tally[2][1] = -1)],
    ['parked list', (s) => (s.parked = [])],
    ['parked unknown', (s) => (s.parked.bear = s.parked.endless)],
    ['parked own way', (s) => (s.parked.fox = s.parked.endless)],
    ['parked null', (s) => (s.parked.endless = null)],
    ['parked records', (s) => (s.parked.endless.tally = [])],
    ['parked way', (s) => (s.parked.endless.way = 'owl')],
    ['parked nest', (s) => (s.parked.endless.parked = {})],
    ['parked bad board', (s) => (s.parked.endless.board[0] = RUBBLE)],
    ['parked race fields', (s) => (s.parked.endless.owed = 1)],
    ['no computer', (s) => delete s.foe],
    ['computer text', (s) => (s.foe = 'x')],
    ['computer board', (s) => (s.foe.board = [0])],
    ['computer cell', (s) => (s.foe.board[134] = RUBBLE + 1)],
    ['computer full row', (s) => s.foe.board.fill(1, 126)],
    ['computer rock', (s) => (s.foe.piece = 7)],
    ['computer bag', (s) => (s.foe.bag = [1, 1])],
    ['computer column', (s) => (s.foe.x = 9)],
    ['computer turn', (s) => (s.foe.rotation = 4)],
    ['computer time', (s) => (s.foe.time = null)],
    ['computer rows', (s) => (s.foe.owed = MAX_OWED + 1)],
    ['rows', (s) => (s.owed = -1)],
    ['sent', (s) => (s.sent = 0.5)],
    ['clock', (s) => (s.clock = 'late')],
    ['outcome', (s) => (s.over = 'drew')],
    ['player cell', (s) => (s.board[0] = RUBBLE + 1)],
    ['score', (s) => (s.score = 1e12)],
  ];
  test('the sample is sound', () => expect(stack.valid(base())).toBe(true));
  test.each(cases)('%s', (_, damage) => {
    const s = base();
    damage(s);
    expect(stack.valid(s)).toBe(false);
    expect(() => load(wrap(s))).toThrow();
  });
  test('a finished run cannot be set aside', () => {
    const s = base();
    s.parked.endless.lines = 0;
    for (let y = 0; y < 3; y++) for (let x = 0; x < cols - 1; x++) s.parked.endless.board[y * cols + x] = 1;
    s.parked.endless.x = 3;
    s.parked.endless.y = 0;
    s.parked.endless.fall = 0;
    expect(stack.valid(s)).toBe(false);
  });
});
