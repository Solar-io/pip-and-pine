// Coil Creek: kings that move on, words kept on the screen, and news of a new skin.
import { expect, test } from 'bun:test';
import { kings, longGoal, skins, words } from '../src/race/arena/depth';
import { waters } from '../src/race/arena/kings';
import { paintArena } from '../src/race/arena/paint';
import { start, swim } from '../src/race/arena/swim';
import { validArena } from '../src/race/arena/validate';
import { pack, type Arena } from '../src/race/arena/world';
import { firstKing } from '../src/race/arena/depth';

const idle = { held: {}, pressed: {} };
function visit(id: number, at = { x: 2400, y: 2400 }): Arena {
  const s = start();
  s.swimmers.length = 1;
  s.food = [];
  s.tick = firstKing + 1;
  Object.assign(s.swimmers[0], { x: 1800, y: 1800, angle: 0, trail: [] });
  s.depth!.king = { id, mode: 0, t: 100, body: { ...at, angle: 0, aim: 0, length: kings[id].length, trail: [pack(at.x - 10, at.y)], gap: 0, grace: 0, boost: false, burn: 0 } };
  return s;
}
const frames = (s: Arena, seconds: number) => {
  for (let i = 0; i < seconds * 60 && s.depth!.king; i++) {
    s.tick++;
    waters(s);
  }
};

test('a king who is not beaten swims off after about forty-five seconds, and calls again', () => {
  for (const id of [0, 1, 2]) {
    const s = visit(id);
    s.depth!.drops = [];
    frames(s, 40);
    expect([id, !!s.depth!.king]).toEqual([id, true]);
    frames(s, 25);
    expect([id, s.depth!.king]).toEqual([id, null]);
    expect(s.depth!.due).toBeGreaterThan(s.tick);
  }
});
test('he never leaves in the middle of an attack', () => {
  const s = visit(1);
  Object.assign(s.depth!.king!, { mode: 1, t: 75, stay: 1 });
  frames(s, 0.5);
  expect(s.depth!.king!.mode).toBe(1);
});
test('a visit is kept in the save', () => {
  const s = start(0);
  s.tick = firstKing;
  swim(s, idle);
  expect(s.depth!.king!.stay).toBeGreaterThan(0);
  expect(validArena(s)).toBeTrue();
  s.depth!.king!.stay = 1e9;
  expect(validArena(s)).toBeFalse();
});

// A brush that records words and where they were put.
function paint(s: Arena, wide: number, tall: number) {
  const written: { text: string; x: number; y: number; half: number }[] = [];
  const measure = (text: string) => ({ width: text.length * 11 });
  const nothing: any = () => new Proxy(nothing, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing()) });
  const pen: any = new Proxy(
    { canvas: { width: wide * 2, height: tall * 2 } } as any,
    {
      get: (o, k) =>
        k === 'canvas' ? o.canvas
        : k === 'measureText' ? measure
        : k === 'fillText' ? (text: string, x: number, y: number, max = 1e9) => written.push({ text, x, y, half: Math.min(max, measure(text).width) / 2 })
        : () => nothing(),
      set: () => true,
    },
  );
  const path = globalThis.Path2D;
  globalThis.Path2D ??= class {} as any;
  paintArena(pen, s);
  globalThis.Path2D = path;
  return written;
}
test('what a king shouts stays on a phone screen, under the cards and above the thumb', () => {
  for (const [id, mode, shout] of [[1, 1, 'Get off the line!'], [2, 1, 'Ooh, shiny! Get in the way!']] as const)
    for (const [dx, dy] of [[-190, -300], [190, 300], [0, -200]]) {
      const s = visit(id, { x: 1800 + dx, y: 1800 + dy });
      s.depth!.king!.mode = mode;
      const said = paint(s, 390, 760).find((w) => w.text === shout)!;
      expect([shout, said.x - said.half >= 0, said.x + said.half <= 390, said.y >= 230, said.y <= 760 * 0.62]).toEqual([shout, true, true, true, true]);
    }
});

test('a newly earned skin is announced once', () => {
  const s = start(0);
  s.swimmers[0].length = longGoal;
  swim(s, idle);
  const sunrise = skins.findIndex((skin) => skin.name === 'Sunrise');
  expect(words(s.depth!.note.id)![0]).toBe('New skin: Sunrise!');
  expect(s.depth!.note.id).toBe(10 + sunrise);
  expect(validArena(s)).toBeTrue();
  for (let i = 0; i < 300; i++) swim(s, idle);
  expect(words(s.depth!.note.id)?.[0] ?? '').not.toContain('New skin');
});
