import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { star as classic } from '../src/action/star';
import { create, decode, empty } from '../src/library';
import type { Cabinet, Key } from '../src/contract';
import { bindTouch } from '../src/touch';

const game = games.find(g => g.id === 'star')!;
const cart = game.cabinet!;
const blank = { held: {}, pressed: {} };
function roundTrip(state: unknown) {
  const book = empty();
  book.slots['solo:star'] = { state, at: 12, past: [] };
  return decode(JSON.stringify(book), games).slots['solo:star'].state;
}

test('Patrol shelf starts Lantern Run; live v1 classic saves still fly exactly as before', () => {
  const original = classic.initial();
  for (let i = 0; i < 160; i++) classic.tick(original, blank, 1 / 60);
  const saved = roundTrip(original);
  expect(saved).toEqual(original);
  for (let i = 0; i < 61; i++) {
    const input = { held: { a: true, left: i < 20 }, pressed: {} };
    cart.tick(saved, input, 1 / 60);
    classic.tick(original, input, 1 / 60);
  }
  expect(saved).toEqual(original);
  expect(cart.status(saved)).toBe(classic.status(original));
  const fresh = create(game, 'solo', { state: saved, past: [], at: 12 }).state;
  expect(fresh).toMatchObject({ patrol: 1, mission: 0, phase: 'flight' });
  expect(roundTrip(fresh)).toEqual(fresh);
  expect(() => roundTrip({ ...cart.initial(), patrol: 2 })).toThrow();
  expect(() => roundTrip({ ...original, patrol: 1 })).toThrow();
});

function drag(c: Cabinet) {
  const pad = new EventTarget() as HTMLCanvasElement;
  pad.setPointerCapture = () => {};
  pad.hasPointerCapture = () => false;
  pad.getBoundingClientRect = () => ({ width: 300, height: 475 }) as DOMRect;
  const dragX: number[] = [], dragY: number[] = [], keys: Key[] = [];
  bindTouch(pad, pad, c, {
    running: () => true, signal: new AbortController().signal, press: (_, k) => keys.push(k),
    drag: x => dragX.push(x), vertical: (y: number) => dragY.push(y),
    release() {}, pulse() {}, turn() {}, climb() {},
  });
  const send = (name: string, x: number, y: number, id = 1) => pad.dispatchEvent(Object.assign(
    new Event('pointer' + name), { pointerType: 'touch', pointerId: id, clientX: x, clientY: y }));
  send('down', 60, 100);
  send('move', 110, 5, 2);
  send('move', 100, 40);
  send('up', 91, 50);
  return { dragX, dragY, keys };
}

test('Patrol tracks both touch axes at CSS scale without spending Overdrive; classic still holds Fire', () => {
  expect(drag(classic).keys).toEqual(['a']);
  const gesture = drag(cart);
  expect(gesture.keys).toEqual([]);
  const s = cart.initial(), y = s.y;
  cart.tick(s, { ...blank, ...gesture }, 1 / 60);
  for (let i = 0; i < 30; i++) cart.tick(s, blank, 1 / 60);
  expect((s.x - 240) * 300 / 480).toBeCloseTo(31);
  expect((s.y - y) * 475 / 760).toBeCloseTo(-50);
  expect(s.boost).toBe(0);
  expect(s.bolts.length).toBeGreaterThan(0);
  expect(roundTrip(s)).toEqual(s);
});
