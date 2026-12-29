import { expect, test } from 'bun:test';
import { glow } from '../src/action/glow';
import {
  depart, ease, exits, GATE, gateOpen, HALO, hunters, load, maze, MAZES, next, passable, quarry, reach, sight, start, TILE,
  wx, wy, type Grove,
} from '../src/action/glow-model';
import { groups, mazes, PER_GROUP } from '../src/action/glow-mazes';
import { walker } from '../src/action/grid';
import { decode, checkpoint, create } from '../src/library';
import { cartridge } from '../src/cabinet';
import { medalEarned } from '../src/medals';
import { personalBest, validRecord } from '../src/records';
import { campaign, careful, step } from './glow-bot';
import old from './glow-old-saves.json';

const run = (s: Grove, frames: number, held: Parameters<typeof step>[1] = {}) => {
  for (let i = 0; i < frames; i++) step(s, held);
};
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));

test('thirty mazes in six groves, each bringing something new, hunters arriving gradually', () => {
  expect(MAZES).toBe(30);
  expect(groups.map((g) => g.twist)).toEqual(['garden', 'tunnels', 'gates', 'buds', 'dark', 'starfall']);
  expect(new Set(mazes.map((m) => m.rows.join(''))).size).toBe(MAZES);
  expect(new Set(maze.map((m) => m.name)).size).toBe(MAZES);
  expect(maze.map((m) => m.crew).slice(0, 2 * PER_GROUP + 1)).toEqual([2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4]);
  for (const m of maze) {
    const has = (c: RegExp) => c.test(m.cells);
    expect([has(/T/), has(/[AB]/), has(/o/)]).toEqual(
      m.twist === 'tunnels' ? [true, false, false]
        : m.twist === 'gates' ? [false, true, false]
        : m.twist === 'buds' ? [false, false, true]
        : m.twist === 'garden' ? [false, false, false]
        : [has(/T/), has(/[AB]/), has(/o/)],
    );
  }
  expect(new Set(hunters.map((h) => h.color)).size).toBe(4);
});

test('every maze is whole: all lights reachable in either gate phase, no dead ends, start never boxed in', () => {
  for (const m of maze) {
    expect(m.cells.length).toBe(m.n * m.n);
    expect([13, 15, 17]).toContain(m.n);
    expect([...m.cells.matchAll(/\*/g)].length).toBe(4);
    for (let row = 0; row < m.n; row++) {
      expect(m.cells[row * m.n] === 'T').toBe(m.cells[row * m.n + m.n - 1] === 'T');
      expect(m.cells.slice(0, m.n)).toBe('#'.repeat(m.n));
      expect(m.cells.slice(-m.n)).toBe('#'.repeat(m.n));
    }
    // No dead ends to be cornered in (a shut gate can make one for five seconds).
    if (m.index >= 2)
      for (let i = 0; i < m.cells.length; i++)
        if (m.cells[i] !== '#')
          expect([-m.n, m.n, -1, 1].filter((d) => (m.cells[next(m, i, d)] ?? '#') !== '#').length).toBeGreaterThan(1);
    for (const time of [0, GATE]) {
      const from = reach(m, m.start, time);
      for (let i = 0; i < m.cells.length; i++) if ('.*o'.includes(m.cells[i])) expect(from[i]).toBeLessThan(999);
      expect(exits(m, m.start, time).length).toBeGreaterThan(1);
      // Nobody starts close enough to pin the moth before the shield is gone.
      for (const nest of m.nests) {
        expect(passable(m, nest, time)).toBe(true);
        expect(from[nest]).toBeGreaterThanOrEqual(8);
      }
    }
  }
});

test('a careful player finishes all thirty mazes, and needs over fifteen minutes of play', () => {
  const { s, times, losses } = campaign();
  expect(s.stage).toBe('done');
  expect(s.cleared).toBe(MAZES);
  expect(times.length).toBe(MAZES);
  expect(glow.result(s)).toBe('Every grove aglow!');
  expect(glow.valid(copy(s))).toBe(true);
  // Lost attempts do not count towards the fifteen minutes.
  expect(times.reduce((a, b) => a + b, 0)).toBeGreaterThan(15 * 60);
  // Not so tight that the first two groves turn anyone away.
  expect(losses.slice(0, 2 * PER_GROUP).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(2);
}, 30_000);

test('doing nothing and mashing never clear a maze', () => {
  const idle = glow.initial();
  run(idle, 60 * 600);
  expect([idle.cleared, idle.stage]).toEqual([0, 'lost']);
  for (let seed = 1; seed <= 5; seed++) {
    let random = seed;
    const s = glow.initial();
    let keys = {};
    for (let i = 0; i < 60 * 600; i++) {
      if (i % 12 === 0) keys = { [['up', 'down', 'left', 'right'][(random = (random * 48271) % 2147483647) % 4]]: true };
      step(s, keys);
      if (s.stage === 'lost') depart(s);
    }
    expect([s.level, s.cleared]).toEqual([0, 0]);
    expect(glow.valid(copy(s))).toBe(true);
  }
});

test('a finished maze waits at a pit stop, unlocks the next and keeps your place', () => {
  const s = glow.initial();
  s.lights = s.lights.replace(/[^ ]/g, ' ');
  s.lights = s.lights.slice(0, 83) + '.' + s.lights.slice(84);
  run(s, 11, { left: true });
  expect([s.stage, s.cleared]).toEqual(['clear', 1]);
  expect(glow.pitStop!(s)).toBe(true);
  expect(glow.nextFor!(s)).toBe('Next maze');
  expect(glow.result(s)).toBeNull();
  expect(glow.valid(copy(s))).toBe(true);
  glow.depart!(s);
  expect([s.level, s.stage, s.hearts]).toEqual([1, 'play', 3]);
  load(s, 5);
  expect(s.level).toBe(1);
  load(s, 0);
  expect([s.level, s.cleared]).toEqual([0, 1]);
  const again = glow.restart!(s);
  expect([again.level, again.cleared]).toEqual([1, 1]);
  const round = checkpoint(cartridge(glow), create(cartridge(glow), 'solo'), s);
  expect(round.record).toEqual({ best: 1, gold: false });
});

test('losing every heart offers the same maze again with a spare heart, up to two', () => {
  const s = glow.initial();
  for (const [tries, hearts] of [[1, 4], [2, 5], [3, 5]]) {
    s.hearts = 1;
    s.safe = 0;
    s.shades[0] = walker(s.moth.tile);
    step(s);
    expect([s.stage, s.hearts]).toEqual(['lost', 0]);
    expect(glow.nextFor!(s)).toBe('Try again');
    expect(glow.valid(copy(s))).toBe(true);
    const gone = copy(s);
    run(s, 5, { right: true });
    expect(s).toEqual(gone);
    glow.depart!(s);
    expect([s.level, s.tries, s.hearts, s.stage]).toEqual([0, tries, hearts, 'play']);
  }
});

test('each hunter caught in one light is worth double, and waits at home until it fades', () => {
  const s = start(10, 10);
  s.halo = HALO;
  const worth: number[] = [];
  for (let j = 0; j < 4; j++) {
    s.shades[j] = walker(s.moth.tile);
    const before = s.score;
    step(s);
    worth.push(s.score - before);
    expect(s.shades[j].tile).toBe(maze[10].nests[j]);
  }
  expect(worth).toEqual([200, 400, 800, 1600]);
  expect(s.caught).toBe(15);
  expect(s.hearts).toBe(3);
  expect(glow.valid(copy(s))).toBe(true);
  run(s, HALO * 60);
  expect(s.caught).toBe(0);
});

test('a second bloom while the light lasts mends a heart', () => {
  for (const lasting of [true, false]) {
    const s = glow.initial();
    s.hearts = 2;
    s.moth = walker(23);
    run(s, 11, { right: true });
    expect(s.halo).toBe(HALO);
    if (!lasting) s.halo = 0.1;
    s.safe = 2;
    run(s, 110, { down: true });
    expect([s.moth.tile, s.hearts, s.links]).toEqual([154, lasting ? 3 : 2, lasting ? 1 : 0]);
  }
});

test('one bloom cannot be counted twice', () => {
  const s = glow.initial();
  s.moth = walker(23);
  run(s, 11, { right: true });
  run(s, 11, { left: true });
  run(s, 11, { right: true });
  expect(s.links).toBe(0);
});

test('tunnels carry the moth across, gates shut, buds take two visits, dark mazes light with a bloom', () => {
  const tunnel = maze.find((m) => m.twist === 'tunnels')!;
  const s = start(tunnel.index, tunnel.index);
  const mouth = tunnel.cells.indexOf('T');
  s.moth = walker(mouth);
  s.shades = s.shades.map((_, j) => walker(tunnel.nests[j]));
  run(s, 3, { left: true });
  expect(wx(tunnel, s.moth)).toBeLessThan(TILE);
  run(s, 6, { left: true });
  expect(wx(tunnel, s.moth)).toBeGreaterThan((tunnel.n - 1) * TILE);
  expect(glow.valid(copy(s))).toBe(true);
  run(s, 2, { left: true });
  expect(s.moth.tile).toBe(next(tunnel, mouth, -1));

  const gated = maze.find((m) => m.twist === 'gates')!;
  const a = gated.cells.indexOf('A');
  expect([passable(gated, a, 0), passable(gated, a, GATE), passable(gated, a, 2 * GATE)]).toEqual([true, false, true]);
  expect(gateOpen('B', 0)).toBe(false);

  const sleepy = maze.find((m) => m.twist === 'buds')!;
  const b = start(sleepy.index, sleepy.index);
  b.shades = b.shades.map((_, j) => walker(sleepy.nests[j]));
  const bud = sleepy.cells.indexOf('o');
  const [d] = exits(sleepy, bud, 0);
  b.moth = { tile: bud + d, dir: -d, left: 0.05, queued: 0 };
  b.moth.left = 1;
  run(b, 11);
  expect([b.moth.tile, b.lights[bud]]).toEqual([bud, '.']);
  expect(glow.valid(copy(b))).toBe(true);

  const dark = start(20, 20);
  expect(sight(dark)).toBeGreaterThan(0);
  dark.halo = 1;
  expect(sight(dark)).toBeNull();
  expect(sight(start())).toBeNull();
});

test('each hunter keeps its one habit', () => {
  const s = start(10, 10);
  const m = maze[10];
  expect(quarry(s, 0)).toBe(s.moth.tile);
  expect(s.lights[quarry(s, 1)]).toBe('*');
  s.moth.dir = exits(m, m.start, 0)[0];
  expect(quarry(s, 2)).not.toBe(s.moth.tile);
  expect(quarry(s, 3)).toBe(s.moth.tile);
  s.shades[3] = walker(next(m, m.start, exits(m, m.start, 0)[0]));
  expect(quarry(s, 3)).toBe(m.nests[3]);
});

test('the Moonlit trail medal needs a clean maze past the first grove', () => {
  const s = start(5, 5);
  s.lights = s.lights.replace(/[^ ]/g, ' ');
  s.stage = 'clear';
  s.cleared = 6;
  expect(personalBest(glow, s)).toEqual({ best: 6, gold: true });
  expect(personalBest(glow, { ...s, hearts: 2 })).toEqual({ best: 6, gold: false });
  expect(medalEarned(glow, s)).toBe(false);
});

test('tampered saves are refused', () => {
  const s = glow.initial();
  run(s, 40, careful(s));
  expect(glow.valid(copy(s))).toBe(true);
  const last = s.lights.length - 1;
  for (const bad of [
    { v: 3 }, { level: 1 }, { level: 30 }, { cleared: 31 }, { cleared: -1 }, { stage: 'done' }, { stage: 'clear' },
    { stage: 'lost' }, { hearts: 0 }, { hearts: 4 }, { tries: 100 }, { halo: 7 }, { caught: 1 }, { caught: 16 },
    { links: 1 }, { score: -1 }, { bonus: { x: 0, y: 0, points: 3, life: 0 } }, { lights: s.lights.slice(1) },
    { lights: s.lights.slice(0, last) + '.' }, { lights: s.lights.replace('.', '*') }, { lights: s.lights.replace(/[^ ]/g, ' ') },
    { shades: s.shades.slice(1) }, { moth: walker(0) }, { moth: { ...s.moth, dir: 15 } }, { extra: 1 },
  ])
    expect(glow.valid({ ...copy(s), ...bad })).toBe(false);
});

// Saves written by the two-grove game, captured before it changed.
const saves = old.saves as unknown as Record<string, any>;

test('old saves load, continue where they were and keep their hearts and lights', () => {
  for (const name of ['fresh', 'early', 'halo', 'linked', 'second', 'beforeLinks']) {
    const s = copy(saves[name]);
    expect(glow.valid(s)).toBe(true);
    expect(glow.result(s)).toBeNull();
    expect(glow.status(copy(s))).toContain(`Maze ${s.level + 1}/30`);
    const before = copy(s);
    step(s, careful({ ...copy(s), v: 2 }));
    expect([s.v, s.level, s.cleared, s.hearts, s.stage]).toEqual([2, before.level, before.level, before.hearts, 'play']);
    expect(s.shades.length).toBe(before.shades.length);
    expect(glow.valid(copy(s))).toBe(true);
    run(s, 120);
    expect(glow.valid(copy(s))).toBe(true);
  }
});

test('a finished old game stays finished and unlocks what it had earned', () => {
  for (const [name, title, cleared] of [['won', 'Both groves aglow!', 2], ['lost', 'Lost in the mist', 1]] as const) {
    const s = copy(saves[name]);
    expect(glow.valid(s)).toBe(true);
    expect(glow.result(s)).toStartWith(title);
    const again = glow.restart!(s);
    expect([again.level, again.cleared]).toEqual([cleared, cleared]);
    expect(glow.valid(again)).toBe(true);
    expect(s).toEqual(saves[name]);
  }
});

test('old bests survive, in a backup too', () => {
  const game = cartridge(glow);
  for (const name of ['won', 'lost'] as const) {
    const record = (old.bests as any)[name];
    expect(validRecord(game, record)).toBe(true);
    expect(personalBest(glow, saves[name], record)).toEqual(record);
    expect(personalBest(glow, glow.restart!(copy(saves[name])), record)!.best).toBeGreaterThanOrEqual(record.best);
    const book = decode(
      JSON.stringify({ format: 'pip-and-pine/1', mode: 'solo', slots: { 'solo:glow': { state: saves[name], past: [], at: 1, record } } }),
      [game],
    );
    expect(book.slots['solo:glow'].record).toEqual(record);
  }
});

// How far the first hunter gets in one frame.
const stride = (tries: number) => {
  const s = start(3, 3, tries);
  const m = maze[3];
  const from = [wx(m, s.shades[0]), wy(m, s.shades[0])];
  run(s, 1);
  return Math.hypot(wx(m, s.shades[0]) - from[0], wy(m, s.shades[0]) - from[1]);
};

test('hunters slow 8% with each loss on a maze, to 40% at most, and a new maze starts over', () => {
  expect([0, 1, 2, 5, 9, 99].map(ease)).toEqual([1, 0.92, 0.84, 0.6, 0.6, 0.6]);
  expect(stride(1) / stride(0)).toBeCloseTo(0.92, 5);
  expect(stride(9) / stride(0)).toBeCloseTo(0.6, 5);

  const s = start(3, 3);
  for (const tries of [1, 2]) {
    Object.assign(s, { stage: 'lost', hearts: 0 });
    depart(s);
    expect(s.tries).toBe(tries);
  }
  expect(glow.valid(copy(s))).toBeTrue();
  load(s, 2);
  expect(s.tries).toBe(0);
  Object.assign(s, start(3, 3, 4), { stage: 'clear', cleared: 4, lights: ' '.repeat(maze[3].cells.length) });
  depart(s);
  expect([s.level, s.tries]).toEqual([4, 0]);
});
