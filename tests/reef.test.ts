import { expect, test } from 'bun:test';
import { reef } from '../src/action/reef';
import {
  boards, depart, ease, floor, groups, half, load, patience, powers, progress, REEFS, SHORE, start, tick, upgrade,
  vein, type Power, type Sea,
} from '../src/action/reef-model';
import { checkpoint, create, decode, empty } from '../src/library';
import { cartridge } from '../src/cabinet';
import { medalEarned } from '../src/medals';
import { bestLabel, personalBest, validRecord } from '../src/records';
import { aimer, casual, follow, mash, none, voyage, type Bot } from './reef-bots';
import old from './reef-old-saves.json';

const DT = 1 / 60;
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const step = (s: Sea, n = 1, held: Record<string, boolean> = {}) => {
  for (let i = 0; i < n; i++) tick(s, { held, pressed: i ? {} : held }, DT);
};
const game = cartridge(reef);
const paper = new Proxy(
  { createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => Reflect.get(o, k) ?? (() => {}), set: () => true },
) as unknown as CanvasRenderingContext2D;
// How far one attempt at the whole sea gets.
const reached = (bot: Bot, retry = false, minutes = 30) => {
  const s = start();
  voyage(s, bot, minutes, retry);
  expect(reef.valid(copy(s))).toBeTrue();
  return s.cleared;
};
// A moving bubble just under a cell, heading straight up.
const under = (s: Sea, i: number) => {
  s.ball = { x: 39 + (i % 8) * 57, y: 82 + Math.floor(i / 8) * 32 + 37, dx: 0, dy: -300 };
};

test('thirty reefs in six groups, a guardian every tenth, the first three as they were', () => {
  expect(REEFS).toBe(30);
  expect(groups.length).toBe(6);
  expect(new Set(boards.map((b) => b.rows.join(''))).size).toBe(REEFS);
  expect(boards.flatMap((b, i) => (b.boss ? [i + 1] : []))).toEqual([10, 20, 30]);
  expect(boards.slice(0, 3).map((b) => b.rows.join(''))).toEqual(
    ['fresh', 'bed2-mid', 'bed3-mid'].map((_, bed) => upgradeless(bed)),
  );
  for (const b of boards)
    b.rows.forEach((row, r) => {
      expect(row).toMatch(/^[.pgmorru]{8}$/);
      if (b.drift?.includes(r)) expect(row[0]! + row[7]).toBe('..');
    });
});
function upgradeless(bed: number) {
  return [
    ['...mm...', '.pmggmp.', 'pmgoogmp', 'ggp..pgg', '.p....p.'],
    ['g..pp..g', 'pg.oo.gp', '.mgppgm.', '..goog..', '.pm..mp.', 'mg....gm'],
    ['..poop..', '.pmoomp.', 'pg.oo.gp', 'og.oo.go', '.pmggmp.', '..g..g..', 'm..pp..m'],
  ][bed]!.join('');
}

test('a player who aims clears every reef', () => {
  expect(reached(aimer())).toBe(REEFS);
}, 60000);

test('only following the bubble gets through reef 10 with retries, and aim matters after', () => {
  let first = 0;
  for (let k = 0; k < 20; k++) {
    const s = start();
    const bot = follow(k);
    // Twelve retries a reef, then give up.
    for (let i = 0; i < 400000 && s.cleared < 10; i++) {
      if (s.stage === 'play') tick(s, bot(s), DT);
      else if (s.stage === 'lost' && s.tries >= 12) break;
      else depart(s);
    }
    expect(s.cleared).toBeGreaterThanOrEqual(10);
    if (reached(follow(k)) < REEFS) first++;
  }
  // Without retries it does not sail the whole map.
  expect(first).toBeGreaterThanOrEqual(18);
}, 120000);

test('retries are kind enough that even a rough aim gets through them all', () => {
  for (let k = 1; k <= 10; k++) expect(reached(casual(k), true, 120)).toBe(REEFS);
}, 60000);

test('doing nothing and mashing buttons clear no reef', () => {
  expect(reached(() => none, false, 2)).toBe(0);
  for (let k = 0; k < 10; k++) expect(reached(mash(k), false, 5)).toBe(0);
}, 60000);

test('each group links its suns its own way', () => {
  const linked = (board: number) => {
    const s = start(board, board);
    s.coral = '.'.repeat(10) + 'gg' + '.'.repeat(5) + 'gogg' + '.'.repeat(4) + 'g.g' + '.'.repeat(12);
    return vein(s, 18).sort((a, b) => a - b);
  };
  expect(linked(0)).toEqual([17, 18, 19, 20]); // across
  expect(linked(1)).toEqual([11, 18, 20, 25, 27]); // slant
  expect(linked(2)).toEqual([10, 11, 17, 18, 19, 20, 25, 27]); // both
});

test('a rock takes two hits, the drill one, and an urchin shell lets an urchin go', () => {
  const s = start(3, 3);
  under(s, 0);
  step(s);
  expect(s.coral[0]).toBe('R');
  expect(reef.valid(copy(s))).toBeTrue();
  under(s, 0);
  step(s);
  expect(s.coral[0]).toBe('.');
  s.pierce = 3;
  under(s, 7);
  step(s);
  expect([s.coral[7], s.pierce, s.ball.dy < 0]).toEqual(['.', 2, true]);
  const u = start(10, 10);
  under(u, 3 * 8);
  step(u);
  expect(u.urchins.length).toBe(1);
});

test('all six powers fall, are caught and do what they say', () => {
  const caught = (kind: Power) => {
    const s = start(5, 5);
    step(s, 1, { a: true });
    s.drops = [{ x: 240, y: 510, kind }];
    step(s);
    expect([s.drops.length, s.taken]).toEqual([0, 1]);
    expect(reef.valid(copy(s))).toBeTrue();
    return s;
  };
  expect(Object.keys(powers)).toEqual(['multi', 'wide', 'catch', 'drill', 'shield', 'slow']);
  expect(caught('multi').extra.length).toBe(2);
  expect(half(caught('wide'))).toBe(76);
  expect(caught('drill').pierce).toBe(3);

  const net = caught('shield');
  net.ball = { x: 60, y: 540, dx: 0, dy: 300 };
  step(net, 4);
  expect([net.shield, net.lives, net.ball.dy < 0]).toEqual([0, 4, true]);

  const slow = caught('slow');
  const quick = copy(slow);
  quick.slow = 0;
  step(slow);
  step(quick);
  expect(Math.hypot(slow.ball.dx, slow.ball.dy) / Math.hypot(quick.ball.dx, quick.ball.dy)).toBeCloseTo(0.75, 5);

  const hold = caught('catch');
  hold.ball = { x: 260, y: 488, dx: 0, dy: 300 };
  step(hold, 2, { a: true });
  expect([hold.ball.dy, hold.catches, hold.grip]).toEqual([0, 2, 20]);
  for (let i = 0; i < 30; i++) tick(hold, { held: { a: true }, pressed: {} }, DT); // a held key keeps it
  expect(hold.ball.dy).toBe(0);
  expect(reef.valid(copy(hold))).toBeTrue();
  step(hold, 1, { a: true });
  expect(hold.ball.dy).toBeLessThan(0);
  expect(hold.ball.dx).toBeGreaterThan(0); // it leaves at the angle of the place it was caught
  hold.ball = { x: 240, y: 488, dx: 0, dy: 300 };
  step(hold, 200);
  expect(hold.ball.dy).not.toBe(0); // and lets go by itself
});

test('a serve is lost only with the last bubble', () => {
  const s = start();
  s.ball = { x: 30, y: 570, dx: 0, dy: 300 };
  s.extra = [{ x: 300, y: 300, dx: 0, dy: -300 }];
  step(s, 2);
  expect([s.lives, s.extra.length, s.ball.x]).toEqual([4, 0, 300]);
  s.ball = { x: 30, y: 570, dx: 0, dy: 300 };
  step(s, 2);
  expect([s.lives, s.ball.dy]).toEqual([3, 0]);
});

test('the combo grows until the bubble comes back, and the best score stays', () => {
  const s = start();
  for (const i of [3, 4]) {
    under(s, i);
    step(s);
  }
  expect([s.combo, s.score, s.best]).toEqual([2, 30, 30]);
  s.ball = { x: 240, y: 488, dx: 0, dy: 300 };
  step(s);
  expect(s.combo).toBe(0);
  const fresh = reef.restart!(s);
  expect([fresh.score, fresh.best]).toEqual([0, 30]);
});

test('wings that grow back stay inside the walls', () => {
  const s = start(10, 10);
  Object.assign(s, { narrow: 0.01, x: 44, ball: { x: 240, y: 300, dx: 0, dy: -300 } });
  step(s);
  expect([s.narrow, s.x]).toEqual([0, 59]);
  expect(reef.valid(copy(s))).toBeTrue();
});

test('an urchin pinches the wings and costs no serve', () => {
  const s = start(10, 10);
  s.wide = 5;
  s.urchins = [{ x: 240, y: 500, vx: 0 }];
  step(s);
  expect([half(s), s.wide, s.lives]).toEqual([36, 0, 4]);
  expect(reef.valid(copy(s))).toBeTrue();
});

test('the tide loses the round; each loss slows the bubble and holds back the tide, up to a limit', () => {
  expect(patience(start())).toBe(0);
  const s = start(3, 3);
  s.sink = patience(s) - 1;
  s.ball = { x: 240, y: 488, dx: 0, dy: 300 };
  expect(floor(s)).toBeLessThan(SHORE);
  step(s);
  expect([s.stage, s.lives]).toEqual(['lost', 0]);
  expect(reef.valid(copy(s))).toBeTrue();
  expect([reef.result(s), reef.pitStop!(s), reef.nextFor!(s)]).toEqual([null, true, 'Try again']);
  depart(s);
  expect([s.stage, s.board, s.tries, s.lives, s.sink]).toEqual(['play', 3, 1, 4, 0]);
  expect(patience(s)).toBe(patience(start(3, 3)) + 2);
  expect([0, 1, 6, 9].map((tries) => patience({ board: 10, tries }))).toEqual([14, 16, 26, 26]);
  expect(patience({ board: 0, tries: 9 })).toBe(0);
  expect([0, 1, 5, 9].map(ease)).toEqual([1, 0.94, 0.7, 0.7]);
});

test('a guardian takes many hits, throws urchins and ends its reef', () => {
  const s = start(9, 9);
  step(s, 1, { a: true });
  s.time = 3.19;
  step(s);
  expect(s.urchins.length).toBe(1);
  s.boss = 1;
  s.time = 0;
  s.ball = { x: 240, y: 133, dx: 0, dy: -300 };
  step(s);
  expect([s.boss, s.stage, s.cleared]).toEqual([0, 'clear', 10]);
  expect(reef.valid(copy(s))).toBeTrue();
});

test('a clear reef is a pit stop; the map replays what is unlocked and no more', () => {
  const s = start(0, 0);
  s.coral = '.'.repeat(36) + 'p...';
  step(s, 1);
  s.ball = { x: 267, y: 246, dx: 0, dy: -300 };
  step(s);
  expect([s.stage, s.cleared, reef.nextFor!(s)]).toEqual(['clear', 1, 'Next reef']);
  const score = s.score;
  depart(s);
  expect([s.board, s.lives, s.score]).toEqual([1, 5, score]); // sailing on keeps the run
  load(s, 5);
  expect(s.board).toBe(1);
  load(s, 0);
  expect([s.board, s.score, s.best, s.cleared]).toEqual([0, 0, score, 1]);
  expect(reef.restart!(s).board).toBe(1);
});

test('every reef saves, resumes and paints the same', () => {
  for (let board = 0; board < REEFS; board++) {
    const s = start(board, board);
    const bot = follow(board);
    for (let i = 0; i < 600; i++) {
      tick(s, bot(s), DT);
      if (i % 20) continue;
      const json = JSON.stringify(s);
      expect(json.length).toBeLessThan(15000);
      if (!reef.valid(JSON.parse(json))) throw Error(`reef ${board + 1} frame ${i}: ${json}`);
      reef.paint(paper, s);
      reef.surround!.paint(paper, s, { left: -60, top: -40, right: 540, bottom: 600 });
      expect(JSON.stringify(s)).toBe(json);
    }
  }
});

test('a save from the slower tide still loads and gets room to play', () => {
  const s = start(10, 10);
  s.sink = 20; // 0.44.0 allowed 23 returns here; this build allows 14.
  expect(reef.valid(s)).toBeTrue();
  step(upgrade(s));
  expect([s.stage, s.sink, floor(s) < SHORE]).toEqual(['play', patience(s) - 3, true]);
});

test('tampered saves are refused', () => {
  const s = start(3, 3);
  for (const bad of [
    { v: 3 }, { board: 4 }, { cleared: 31 }, { lives: 9 }, { lives: 0 }, { stage: 'clear' }, { stage: 'done' }, { score: 1 },
    { best: -1 }, { coral: s.coral.replace('r', 'o') }, { coral: 'o' + s.coral.slice(1) }, { boss: 3 }, { x: 5 },
    { wide: 5, narrow: 5 }, { sink: 999 }, { sink: 100 }, { ball: { x: 240, y: 300, dx: 0, dy: 0 } },
    { ball: { x: 240, y: 300, dx: 0, dy: -9000 } }, { extra: Array(3).fill({ x: 240, y: 300, dx: 0, dy: -300 }) },
    { drops: [{ x: 240, y: 300, kind: 'life' }] }, { drops: [{ x: 240, y: 300, kind: ['wide'] }] },
    { urchins: [{ x: 240, y: 300 }] }, { extra: null }, { more: 1 },
  ])
    expect([bad, reef.valid({ ...s, ...bad })]).toEqual([bad, false]);
});

const saves = old as Record<string, any>;
test('every save from the three-reef game loads, paints untouched and plays on', () => {
  for (const [name, saved] of Object.entries(saves)) {
    const s = copy(saved) as Sea;
    expect([name, reef.valid(s)]).toEqual([name, true]);
    reef.paint(paper, s);
    reef.status(s);
    expect(s).toEqual(saved);
    const book = empty();
    book.slots['solo:reef'] = { state: s, past: [], at: 1 };
    expect(decode(JSON.stringify(book), [game]).slots['solo:reef']!.state).toEqual(saved);
    if (reef.result(s)) continue;
    for (let i = 0; i < 30; i++) reef.tick(s, { held: { a: true }, pressed: {} }, DT);
    expect([name, s.v, reef.valid(copy(s))]).toEqual([name, 2, true]);
    expect([s.board, s.cleared]).toEqual([saved.bed, saved.bed]);
  }
});

test('finished games from before stay finished, and the shelf best carries on', () => {
  expect([reef.result(saves.won), reef.result(saves.lost)]).toEqual(['Three reefs cleared!', 'Out of serves']);
  expect([progress(saves.won), progress(saves.lost)]).toEqual([3, 0]);
  expect(medalEarned(game, saves.won)).toBeTrue();
  const before = { best: 3, gold: true };
  expect(validRecord(game, before)).toBeTrue();
  expect(personalBest(game, start(), before)).toEqual(before);
  expect(personalBest(game, saves.won)).toEqual({ best: 3, gold: true });
  expect(bestLabel('reef', { best: 12, gold: false })).toBe('Best 12 reefs');
  const onward = reef.restart!(copy(saves.won));
  expect([onward.board, onward.cleared, reef.valid(onward)]).toEqual([3, 3, true]);
  const wide = upgrade(copy(saves.wide));
  expect(wide.wide).toBeGreaterThan(0);
  const slot = checkpoint(game, create(game, 'solo'), start(29, 30));
  expect(slot.record).toEqual({ best: 30, gold: false });
});
