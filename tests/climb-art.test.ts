import { afterAll, beforeAll, expect, test } from 'bun:test';
import { climb } from '../src/climb';
import { lands, landOf } from '../src/climb-art/lands';
import { around, paint } from '../src/climb-art/stage';
import { develop, view } from '../src/climb-picker';
import { restart, routes, setOut, tick, type Hike } from '../src/climb-model';

/** A context that keeps every number, colour and path it is given. */
function pen() {
  const log: string[] = [];
  const say = (name: string, args: unknown[]) => log.push(name + args.map((v) => (v && typeof v === 'object' ? (v instanceof Shape ? v.d : '*') : v)).join());
  const ctx: any = new Proxy({} as Record<string, unknown>, {
    get: (o, key) =>
      key in o
        ? o[String(key)]
        : (...args: unknown[]) => {
            say(String(key), args);
            if (/^create/.test(String(key))) return { addColorStop: (...stop: unknown[]) => say('stop', stop) };
            if (key === 'measureText') return { width: 20 };
          },
    set: (o, key, value) => {
      o[String(key)] = value;
      say(String(key) + '=', [value]);
      return true;
    },
  });
  return { ctx: ctx as CanvasRenderingContext2D, log };
}
let parsed = 0;
class Shape {
  constructor(readonly d = '') {
    parsed++;
  }
}
const before = { document: globalThis.document, Path2D: globalThis.Path2D };
beforeAll(() => void Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => pen().ctx }) }, Path2D: Shape }));
afterAll(() => void Object.assign(globalThis, before));

const drawn = (art: (c: CanvasRenderingContext2D) => void) => {
  const { ctx, log } = pen();
  art(ctx);
  const all = log.join('\n');
  expect(all.match(/.*(NaN|undefined|Infinity).*/)?.[0]).toBeUndefined();
  return all;
};
const draw = (s: Hike) => {
  const was = JSON.stringify(s),
    all = drawn((c) => paint(c, s));
  expect(JSON.stringify(s)).toBe(was);
  return all;
};
const on = (level: number, more: Partial<Hike> = {}): Hike => ({ ...climb.initial(), level, from: level, reached: level, clock: 3.1, cool: 2, ...more });
const goat = (level: number, mode: NonNullable<Hike['goat']>['mode'], t = 0.6, hp = 2) => ({ hp, x: routes[level - 1].west ? 45 : 455, mode, t });

test('every peak paints cleanly through everything that can happen on it, and never touches the save', () => {
  routes.flatMap((r, i) => (r.low ? [[i + 1, r, false], [i + 1, r.low, true]] : [[i + 1, r, false]]) as [number, (typeof routes)[number], boolean][]).forEach(([level, route, low]) => {
    for (const more of [
      {}, { jump: 0.5 }, { steps: 0.4, x: route.ropes[0] || route.gold[0] }, { hammer: 0.6, row: 2 }, { cool: 0.2 }, { lanterns: 1 }, { lanterns: 3 },
      { hp: 0 }, { falls: routes.map(() => 4), hp: 2, clock: 1 }, { clock: 5 }, { clock: 6 }, { clock: 13.2 },
      { cracks: route.planks?.map((_, n) => 0.5 + n * 0.9) }, { stones: [{ x: 300, row: 3, dx: 1 }, { x: 90, row: 0, dx: -1 }] },
      ...(route.owls ? [{ owl: { t: 0.5, x: 250, row: 1, dir: 1 } }, { owl: { t: 1.4, x: 250, row: 1, dir: -1 } }] : []),
    ] as Partial<Hike>[]) draw(on(level, { ...more, ...(low && { low }) }));
  });
  draw(on(9, { finished: true }));
});
test('a real climb paints cleanly frame after frame, and soon has every shape it needs', () => {
  for (const level of [2, 5, 6, 8, 9]) {
    const s = on(level),
      { ctx, log } = pen();
    for (let i = 0; i < 1500 && s.hp; i++) {
      const turn = Math.floor(i / 70) % 4;
      tick(s, { pressed: i % 97 === 0 ? { a: true } : {}, held: turn === 0 ? { right: true } : turn === 2 ? { left: true } : { up: true } } as Parameters<typeof tick>[1], 1 / 60);
      if (i === 700) parsed = 0;
      paint(ctx, s);
      expect(log.find((l) => /NaN|undefined|Infinity/.test(l))).toBeUndefined();
      log.length = 0;
    }
    // Parsing path text is the dear part of a frame on a phone. It is done once a shape.
    expect(parsed).toBeLessThan(120);
  }
});
test('nine peaks, nine places: on the field, around it and on their cards', () => {
  const phone = { left: 0, right: 500, top: -230, bottom: 850 },
    card = { left: 0, right: 500, top: 0, bottom: 640 };
  expect(lands.length).toBe(routes.length);
  expect(new Set(routes.map((_, i) => drawn((c) => landOf(i + 1).paint(c, card)))).size).toBe(9);
  expect(new Set(routes.map((_, i) => drawn((c) => around(c, on(i + 1), phone)))).size).toBe(9);
});
test('the goat shows what he is about to do, and how much fight he has left', () => {
  for (const level of routes.flatMap((r, i) => (r.goat ? [i + 1] : []))) {
    const poses = [
      on(level, { goat: goat(level, 'ready', 2) }), on(level, { goat: goat(level, 'ready', 2), cool: 0.3 }),
      ...(['tell', 'charge', 'back', 'dizzy', 'beaten'] as const).map((mode) => on(level, { goat: goat(level, mode, 0.6, mode === 'beaten' ? 0 : 2) })),
    ].map(draw);
    expect(new Set(poses).size).toBe(7);
    expect(draw(on(level, { goat: goat(level, 'ready', 2, 1) }))).not.toBe(poses[0]);
  }
});
test('the wind, the owl and a loose board all give warning before they strike', () => {
  const windy = routes.findIndex((r) => r.wind) + 1,
    wooded = routes.findIndex((r) => r.owls) + 1,
    loose = routes.findIndex((r) => r.planks) + 1;
  const words = (s: Hike) => draw(s).split('\n').length;
  expect(words(on(windy, { clock: 5 }))).toBeGreaterThan(words(on(windy, { clock: 3.1 })));
  expect(words(on(wooded, { owl: { t: 0.5, x: 250, row: 1, dir: 1 } } as Partial<Hike>))).toBeGreaterThan(words(on(wooded)));
  const cracks = routes[loose - 1].planks!.map(() => 0);
  expect(draw(on(loose, { cracks: [0.3, ...cracks.slice(1)] }))).not.toBe(draw(on(loose, { cracks })));
});
test('a peak card is painted once, however often the picker is opened again', () => {
  const log: string[][] = [],
    was = { document: globalThis.document, requestAnimationFrame: globalThis.requestAnimationFrame };
  Object.assign(globalThis, {
    document: {
      createElement: () => {
        const { ctx, log: mine } = pen();
        log.push(mine);
        return { dataset: {}, setAttribute() {}, getContext: () => ctx };
      },
    },
    requestAnimationFrame: (next: () => void) => (next(), 0),
  });
  try {
    routes.forEach((_, i) => view(i + 1));
    develop(1);
    const once = log.map((l) => l.length);
    expect(Math.min(...once)).toBeGreaterThan(20);
    develop(1);
    expect(log.map((l) => l.length)).toEqual(once);
  } finally {
    Object.assign(globalThis, was);
  }
});
test('coming up from the lower part, the view climbs to the upper', () => {
  const s = on(4, { low: true, clock: 9 }),
    { ctx, log } = pen(),
    frame = () => {
      log.length = 0;
      paint(ctx, s);
      return log.filter((l) => l.startsWith('drawImage')).length;
    };
  const lower = draw(on(4, { low: true }));
  expect(lower).toContain('Lower part');
  expect(draw(on(4))).toContain('Upper part');
  expect(draw(on(1))).not.toContain('part');
  frame();
  Object.assign(s, { low: false, clock: 0.3 });
  const rising = frame();
  s.clock = 1;
  expect(rising).toBe(frame() + 1); // the lower sheet, dropping away underneath
});
test('looking through the peaks sets nothing off; reaching the next one does', () => {
  const s = { ...climb.initial(), reached: 5 };
  draw(s);
  setOut(s, 2);
  const picked = draw(s);
  expect(draw({ ...s })).toBe(picked);
  // The same hike, one beacon on.
  const t = on(1);
  draw(t);
  Object.assign(t, { ...climb.initial(), level: 2, reached: 2 });
  expect(draw(t)).not.toBe(draw({ ...t }));
});
test('starting over from a hike in progress still draws', () => {
  const s = on(6, { hp: 0, falls: routes.map(() => 2) });
  draw(s);
  draw(restart(s));
});
