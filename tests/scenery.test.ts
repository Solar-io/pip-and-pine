import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { star as classicStar } from '../src/action/star';
import { rally as classicRally } from '../src/race/rally';
import { coil as classicCoil } from '../src/race/coil';
import { sections, type Bleed, type Cabinet, type Outlook } from '../src/contract';
import { spread } from '../src/room';
import { outside, sow } from '../src/surround';

const cabinet = (id: string) => games.find((g) => g.id === id)!.cabinet! as Cabinet;
const framed: [string, Cabinet][] = [
  ...[...sections.Arcade, ...sections['Tower defense']]
    .filter((id) => id !== 'tansy' && id !== 'mudpie' && id !== 'rustwood' && id !== 'rumble' && id !== 'rush' && id !== 'thunderbell' && id !== 'overcrest') // mounted stages, not cabinets
    .map((id): [string, Cabinet] => [id, cabinet(id)])
    .filter(([, cart]) => cart.surround),
  ['classic star', classicStar],
  ['classic rally', classicRally],
  ['classic coil', classicCoil],
];

// Writes down every call and colour, so two paintings can be compared stroke by stroke.
function sketch() {
  const log: string[] = [];
  const say = (name: string, args: unknown[]) =>
    log.push(name + args.map((v) => (typeof v === 'number' ? v.toFixed(3) : typeof v === 'object' ? '*' : v)).join());
  const nested = (name: string): unknown =>
    new Proxy({}, { get: (_, key) => (...args: unknown[]) => say(`${name}.${String(key)}`, args) });
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (obj, key) =>
      key in obj
        ? obj[String(key)]
        : (...args: unknown[]) => {
            say(String(key), args);
            if (/^create/.test(String(key))) return nested(String(key));
            if (key === 'measureText') return { width: 20 };
          },
    set: (obj, key, value) => {
      obj[String(key)] = value;
      say(String(key), ['=', value]);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, log };
}
// The room left around a field on an upright and a turned phone, in field units.
function views({ width: w, height: h }: Cabinet): Outlook[] {
  const tall = Math.max(60, ((w * 852) / 393 - h) / 2),
    wide = Math.max(60, ((h * 852) / 393 - w) / 2);
  return [
    { left: 0, right: w, top: -tall, bottom: h + tall },
    { left: -wide, right: w + wide, top: 0, bottom: h },
  ];
}
function withCanvas(run: () => void) {
  const old = { document: globalThis.document, Path2D: globalThis.Path2D };
  try {
    Object.assign(globalThis, {
      document: { createElement: () => ({ getContext: () => sketch().ctx }) },
      Path2D: class {
        constructor() {
          return sketch().ctx;
        }
      },
    });
    run();
  } finally {
    Object.assign(globalThis, old);
  }
}

test('every playfield reaches the edge of a phone: it is drawn that far or has scenery around it', () => {
  for (const id of [...sections.Arcade, ...sections['Tower defense']].filter((id) => id !== 'tansy' && id !== 'mudpie' && id !== 'rustwood' && id !== 'rumble' && id !== 'rush' && id !== 'thunderbell' && id !== 'overcrest')) {
    const cart = cabinet(id);
    expect([id, !!cart.surround || cart.paint.length >= 3]).toEqual([id, true]);
  }
});

test('scenery paints upright and turned at any moment without touching the save, and the same way twice', () => {
  withCanvas(() => {
    for (const [name, cart] of framed) {
      const s = cart.initial();
      for (const steps of [0, 1, 90]) {
        for (let i = 0; i < steps; i++) cart.tick(s, { held: {}, pressed: {} }, 1 / 60);
        const saved = JSON.stringify(s);
        for (const view of views(cart)) {
          const first = sketch(),
            second = sketch();
          cart.surround!.paint(first.ctx, s, view);
          cart.surround!.paint(second.ctx, s, view);
          expect([name, first.log.length > 5]).toEqual([name, true]);
          expect(first.log.join('\n') === second.log.join('\n') ? name : `${name} shuffled`).toBe(name);
          expect(first.log.filter((line) => /NaN|Infinity|undefined/.test(line)).slice(0, 3)).toEqual([]);
          const key = cart.surround!.key?.(s, view);
          expect(typeof key).not.toBe('object'); // compared by identity, so never a fresh object
          expect(cart.surround!.key?.(s, view)).toBe(key);
        }
        expect(JSON.stringify(s)).toBe(saved);
      }
    }
  });
});

test('a world behind the notch keeps the clear picture at its size and only adds to its edges', () => {
  const canvas = { width: 0, height: 0 } as HTMLCanvasElement;
  const bleed: Bleed = { side: 9, top: 9, bottom: 9 };
  spread(canvas, 400, 800, { width: 200, height: 400, side: 0, top: 0, bottom: 0 }, 0.5, bleed);
  expect([canvas.width, canvas.height, bleed]).toEqual([800, 1600, { side: 0, top: 0, bottom: 0 }]);
  spread(canvas, 400, 800, { width: 200, height: 400, side: 0, top: 59, bottom: 34 }, 0.5, bleed);
  expect(bleed).toEqual({ side: 0, top: 118, bottom: 68 });
  expect([canvas.width, canvas.height]).toEqual([800, 2 * (800 + 118 + 68)]);
  spread(canvas, 800, 400, { width: 400, height: 200, side: 59, top: 0, bottom: 21 }, 0.5, bleed);
  expect([canvas.width, canvas.height]).toEqual([2 * (800 + 2 * 118), 2 * (400 + 42)]);
});

test('scattered scenery is repeatable and knows the field from the ground around it', () => {
  const [a, b, c] = [sow(7), sow(7), sow(8)];
  const list = Array.from({ length: 200 }, a);
  expect(Array.from({ length: 200 }, b)).toEqual(list);
  expect(Array.from({ length: 200 }, c)).not.toEqual(list);
  expect(list.every((v) => v >= 0 && v < 1)).toBeTrue();
  expect(new Set(list.map((v) => Math.floor(v * 10))).size).toBe(10);
  expect([outside(-1, 5, 10, 10), outside(5, 11, 10, 10), outside(5, 5, 10, 10)]).toEqual([true, true, false]);
  expect([outside(-1, 5, 10, 10, 4), outside(-5, 5, 10, 10, 4)]).toEqual([false, true]);
});
