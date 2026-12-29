// What Tansy's Trail forgives: a mailbox reached, and a heron who plays only where he can be seen.
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TILE } from '../src/side/art';
import { drawWorld } from '../src/side/hop/draw';
import { roost } from '../src/side/hop/heron';
import { level } from '../src/side/hop/levels';
import { mountTansy } from '../src/side/hop/session';
import { carryOn, initial, lose, startOptions, useItem, valid, type Full } from '../src/side/hop/state';
import { createWorld, step } from '../src/side/hop/world';

const atMailbox = (lives: number): Full => ({ ...initial(), lives, run: { level: 'meadow', checkpoint: true }, visitor: null, bag: ['honeycake'] });

describe('a mailbox reached', () => {
  test('is kept when the last life goes, and Continue starts there', () => {
    const s = atMailbox(1);
    lose(s);
    expect(valid(s)).toBeTrue();
    carryOn(s);
    expect(startOptions(s, 'meadow').checkpoint).toBeTrue();
  });
  test('does not stop the bag being used from the map', () => {
    const s = atMailbox(3);
    expect(useItem(s, 0)).toBeTrue();
    expect(s.run).toEqual({ level: 'meadow', checkpoint: true });
  });
});

// Perched at one side of the arena, with Tansy standing where asked.
function perched(from: number) {
  const w = createWorld(level('lamp')!);
  const s = w.scenes[0];
  const b = w.boss!;
  const to = roost(s, 1);
  Object.assign(b, { state: 'perch', aim: 1, t: 0, x: to.x - b.w / 2, y: to.y - b.h });
  Object.assign(w.hero, { x: to.x + from * TILE, y: s.spouts.at(-1)!.y - w.hero.h, ground: true, inv: 99 });
  return { w, b, to };
}
test('the heron drops feathers only while he is on the screen', () => {
  for (const [from, drops] of [[-11, false], [-2, true]] as const) {
    const { w } = perched(from);
    let feathers = 0;
    for (let i = 0; i < 200; i++) {
      step(w);
      feathers += +w.fx.some((f) => f.kind === 'feather');
    }
    expect([from, feathers > 0]).toEqual([from, drops]);
  }
});
test('an arrow points to him when he is off the screen', () => {
  const { w, b } = perched(-11);
  const tips: number[] = [];
  const nothing: any = () => new Proxy(nothing, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing()) });
  const pen: any = new Proxy({}, { get: (_, k) => (k === 'moveTo' ? (x: number) => tips.push(x) : () => nothing()), set: () => true });
  const art: any = new Proxy({}, { get: () => () => {} });
  const view = { x: b.x - 600, y: 0, w: 400, h: 600, t: 0 };
  drawWorld(pen, art, w, view);
  expect(tips).toContain(view.x + view.w - 6);
  tips.length = 0;
  drawWorld(pen, art, w, { ...view, x: b.x - 100 });
  expect(tips).not.toContain(b.x + 300 - 6);
});

// Just enough of a page for the session: elements that keep their children and clicks.
const made: any[] = [];
function element(tag = 'div'): any {
  const heard: Record<string, () => void> = {};
  const el: any = {
    tag, className: '', textContent: '', dataset: {}, children: [] as any[], style: { setProperty() {}, removeProperty() {} },
    append: (...more: any[]) => void el.children.push(...more),
    prepend() {},
    insertBefore: (child: any) => void el.children.push(child),
    remove() {}, setAttribute() {}, removeAttribute() {}, focus() {},
    addEventListener: (type: string, run: () => void) => void (heard[type] = run),
    click: () => heard.click?.(),
    getContext: () => ({}),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 800, bottom: 0 }),
    querySelector: (name: string) => el.children.find((c: any) => c.tag === name || '.' + c.className === name) ?? element(name),
    querySelectorAll: () => [],
  };
  made.push(el);
  return el;
}
const names = ['document', 'window', 'requestAnimationFrame', 'cancelAnimationFrame'] as const;
const was = new Map<string, PropertyDescriptor | undefined>();
const put = (key: string, value: unknown) => Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
beforeEach(() => {
  made.length = 0;
  for (const key of names) was.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  put('document', { createElement: element, querySelector: () => null, getElementById: () => null });
  put('window', { addEventListener() {}, devicePixelRatio: 1 });
  put('requestAnimationFrame', () => 1);
  put('cancelAnimationFrame', () => {});
});
afterEach(() => {
  for (const [key, d] of was) d ? Object.defineProperty(globalThis, key, d) : Reflect.deleteProperty(globalThis, key);
});

test('going to the world map keeps the mailbox', () => {
  const saves: Full[] = [];
  const session = mountTansy(element(), atMailbox(3), (s) => saves.push(s as Full), new Proxy({}, { get: () => () => {} }) as any);
  made.filter((e) => e.tag === 'button' && e.textContent === 'World map').at(-1)!.click();
  expect(saves.at(-1)!.run).toEqual({ level: 'meadow', checkpoint: true });
  session.destroy();
});

test('Continue starts again at the mailbox', () => {
  const s = atMailbox(1);
  lose(s);
  const saves: Full[] = [];
  const session = mountTansy(element(), s, (next) => saves.push(next as Full), new Proxy({}, { get: () => () => {} }) as any);
  made.filter((e) => e.tag === 'button' && e.textContent === 'Continue with 5 lives').at(-1)!.click();
  expect([saves.at(-1)!.lives, saves.at(-1)!.run]).toEqual([5, { level: 'meadow', checkpoint: true }]);
  expect(made.filter((e) => e.textContent === 'Carry on').length).toBeGreaterThan(0);
  session.destroy();
});
