import { expect, test } from 'bun:test';
import { fuse } from '../src/action/fuse';
import { cast, pair, portrait } from '../src/action/fuse-art/folk';
import { look, team } from '../src/action/fuse-art/look';
import { potPoint, stage } from '../src/action/fuse-art/stage';
import { emblem } from '../src/action/fuse-art/things';
import { printYard } from '../src/action/fuse-art/yard';
import { KINDS, prizesOn, step, tournament, valid, YARDS, type Charge, type Yard } from '../src/action/fuse-model';
import { x, y } from '../src/action/grid';
import { hunter, oneYard, still } from './fuse-kit';

/** A context that keeps every number and colour it is given. */
function pen() {
  const log: string[] = [];
  const ctx: any = new Proxy({} as Record<string, unknown>, {
    get: (o, key) =>
      key in o
        ? o[String(key)]
        : (...args: unknown[]) => {
            log.push(String(key) + args.map((v) => (typeof v === 'object' ? '*' : v)).join());
            if (/^create/.test(String(key))) return { addColorStop: (...stop: unknown[]) => log.push('stop' + stop) };
          },
    set: (o, key, value) => {
      o[String(key)] = value;
      log.push(String(key) + '=' + (typeof value === 'object' ? '*' : value));
      return true;
    },
  });
  return { ctx: ctx as CanvasRenderingContext2D, log };
}
const drawn = (paint: (c: CanvasRenderingContext2D) => void) => {
  const { ctx, log } = pen();
  paint(ctx);
  const all = log.join('\n');
  expect(all.match(/.*(NaN|undefined|Infinity).*/)?.[0]).toBeUndefined();
  return all;
};
const draw = (s: Yard) => {
  const before = JSON.stringify(s),
    all = drawn((c) => stage(c, s));
  expect(JSON.stringify(s)).toBe(before);
  return all;
};
const open = (s: Yard) => [...s.yard].flatMap((ch, i) => (ch === '.' && !s.crew.some((w) => w?.tile === i) ? [i] : []));
const pot = (tile: number, more: Partial<Charge> = {}): Charge => ({ tile, owner: 0, fuse: 1.2, slide: 0, roll: 0, from: tile, air: 0, ...more });

test('every yard paints cleanly in every state, and never touches the save', () => {
  for (let arena = 0; arena < YARDS.length; arena++)
    for (const players of [1, 2] as const) {
      const s = tournament({ arena, players, seed: 5 + arena });
      draw(s);
      // Real play, so that crates have broken and somebody is out between two pictures.
      const bot = hunter(arena);
      for (let i = 0; i < 480 && !s.over; i++) {
        step(s, players === 1 ? bot(s) : still, 1 / 60);
        if (i % 40 === 0) draw(s);
      }
      const free = open(s),
        busy: Yard = structuredClone(s);
      busy.drops = KINDS.map((kind, i) => ({ kind, tile: free[i]! }));
      busy.charges = [pot(free[7]!), pot(free[8]!, { slide: 1, roll: 0.4, fuse: 0.3 }), pot(free[9]!, { from: free[9]! - 3, air: 0.1, owner: 1 })];
      busy.flame[free[10]!] = 0.3;
      Object.assign(busy.hands![0]!, { guard: true, reach: true, kick: true, toss: true, speed: true, pots: 2, grace: 0.5 });
      expect(draw(busy)).not.toBe(draw(s));
      for (const spare of [31, 24.6, 12, 0.4]) draw({ ...busy, spare, time: 90 - spare });
      for (const winner of [0, 1, -1] as const)
        for (const wins of [[1, 1], winner === 1 ? [2, 3] : [3, 0]] as [number, number][])
          for (const hold of [0.6, 0]) draw({ ...busy, charges: [], over: { winner, hold }, wins });
    }
}, 60_000);
test('a round saved by the one-yard build still has its picture', () => {
  const s = oneYard(),
    bot = hunter(3);
  expect(valid(s)).toBe(true);
  for (let i = 0; i < 900 && !s.over; i++) {
    step(s, bot(s), 1 / 60);
    if (i % 30 === 0) draw(s);
  }
});
test('eight yards, each its own place inside the wall and around it', () => {
  expect(look.map((k) => k.id)).toEqual(YARDS.map((yard) => yard.id) as any);
  for (const key of ['floor', 'block', 'crate', 'land'] as const) expect(new Set(look.map((k) => String(k[key]))).size).toBe(8);
  const phone = { left: 0, right: 520, top: -300, bottom: 830 };
  const inside = YARDS.map((_, n) => drawn((c) => printYard(c, n, false))),
    outside = YARDS.map((_, arena) => drawn((c) => fuse.surround!.paint(c, tournament({ arena, seed: 1 }), phone)));
  expect(new Set(inside).size).toBe(8);
  expect(new Set(outside).size).toBe(8);
  // Evening falls on the yard and its surroundings together.
  const late = { ...tournament({ seed: 1 }), spare: 20, time: 70 };
  const key = (s: Yard) => fuse.surround!.key!(s, phone);
  expect(key(late)).not.toBe(key(tournament({ seed: 1 })));
  expect(drawn((c) => printYard(c, 0, true))).not.toBe(inside[0]);
});
test('no two couriers and no two prizes look the same', () => {
  const faces = [...cast.map((who, n) => drawn((c) => portrait(c, who, n))), drawn((c) => portrait(c, pair[1]!, 1))];
  expect(new Set(faces).size).toBe(5);
  expect(new Set(team.map((t) => t[0])).size).toBe(4);
  expect(new Set(KINDS.map((kind) => drawn((c) => emblem(c, kind)))).size).toBe(6);
});
test('a crate never gives away what is hidden in it', () => {
  const s = tournament({ seed: 9 });
  expect(s.loot!.length).toBeGreaterThan(0);
  expect(prizesOn(s)).toEqual([]);
  expect(draw({ ...s, loot: [] })).toBe(draw(s));
});
test('a rolling pot is drawn between tiles, and a thrown one above them', () => {
  expect(potPoint(pot(20))).toEqual([x(20), y(20)]);
  expect(potPoint(pot(20, { slide: 1, roll: 0.5 }))).toEqual([x(20) + 20, y(20)]);
  const [a, b] = potPoint(pot(23, { from: 20, air: 0.125 }));
  expect(a).toBeCloseTo((x(20) + x(23)) / 2);
  expect(b).toBeLessThan(y(20) - 20);
});
