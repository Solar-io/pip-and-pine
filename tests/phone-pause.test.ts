import { afterEach, beforeEach, expect, test } from 'bun:test';
import type { Cabinet } from '../src/contract';
import { mount } from '../src/cabinet';
import { phonePlay } from '../src/phone-play';

// Just enough of a page to hold one cabinet: a 393 × 852 phone with a 99 px shelf toolbar.
const TOOLBAR = 99;
const kept = new Map<string, PropertyDescriptor | undefined>();
const page = { width: 393, height: 852, touch: 5, coarse: true };
let resized: () => void;

// The few media features these layouts ask about. Any one part of a comma list is enough.
const matches = (query: string) => query.split(',').some((part) => {
  const [, name, value] = part.trim().match(/^\((pointer|max-width|max-height): (\w+)\)$/)!;
  return name === 'pointer' ? page.coarse === (value === 'coarse') : (name === 'max-width' ? page.width : page.height) <= parseInt(value!);
});

function put(name: string, value: unknown) {
  kept.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}
class Fake extends EventTarget {
  names = new Set<string>();
  sheet = new Map<string, string>();
  dataset: Record<string, string> = {};
  className = '';
  isConnected = true;
  children: Fake[] = [];
  width = 0;
  height = 0;
  box = () => ({ left: 0, top: 0, width: page.width, height: page.height, bottom: page.height });
  classList = {
    add: (...n: string[]) => n.forEach((x) => this.names.add(x)),
    remove: (...n: string[]) => n.forEach((x) => this.names.delete(x)),
    contains: (n: string) => this.names.has(n),
    toggle: (n: string, on: boolean) => (on ? this.names.add(n) : this.names.delete(n), on),
  };
  style = {
    setProperty: (k: string, v: string) => this.sheet.set(k, v),
    removeProperty: (k: string) => this.sheet.delete(k),
  };
  get clientWidth() { return page.width; }
  get clientHeight() { return page.height; }
  setAttribute() {}
  append(child: Fake) { child.isConnected = true; this.children.push(child); }
  remove() { this.isConnected = false; }
  getBoundingClientRect() { return this.box(); }
  getContext() {
    const pixels = { data: new Uint8ClampedArray(96) };
    return new Proxy({}, { get: (_, key) => () => (key === 'getImageData' ? pixels : undefined), set: () => true });
  }
  closest() { return { querySelector: (part: string) => (part === '#outcome' ? result : bar) }; }
}
let bar: Fake, result: Fake | null;

beforeEach(() => {
  Object.assign(page, { width: 393, height: 852, touch: 5, coarse: true });
  bar = new Fake();
  result = null;
  bar.box = () => ({ left: 0, top: 0, width: page.width, height: TOOLBAR, bottom: TOOLBAR });
  put('matchMedia', (query: string) => Object.defineProperty(new EventTarget(), 'matches', { get: () => matches(query) }));
  put('navigator', { get maxTouchPoints() { return page.touch; } });
  put('window', { devicePixelRatio: 2 });
  put('getComputedStyle', () => ({ position: 'fixed', getPropertyValue: () => '0' }));
  put('ResizeObserver', class {
    constructor(run: () => void) { resized = run; }
    observe() {}
    disconnect() {}
  });
  put('document', Object.assign(new EventTarget(), {
    documentElement: new Fake(),
    querySelector: () => null,
    createElement: () => Object.assign(new Fake(), { isConnected: false }),
  }));
});
afterEach(() => {
  for (const [name, was] of kept) was ? Object.defineProperty(globalThis, name, was) : Reflect.deleteProperty(globalThis, name);
  kept.clear();
});

function table() {
  const outer = new Fake(), canvas = new Fake();
  let painted = 0, repaints = 0;
  // A square field, with the page's scenery above and below it.
  canvas.box = () => ({ left: 0, top: 230, width: page.width, height: page.width, bottom: 230 + page.width });
  const cart = { id: 'glow', width: 520, height: 520, surround: { paint: () => { painted++; } } } as unknown as Cabinet;
  const phone = phonePlay(outer as unknown as HTMLElement, canvas as unknown as HTMLCanvasElement, cart, {}, () => {},
    () => { repaints++; phone.scenery(); }, { side: 0, top: 0, bottom: 0 }, new AbortController().signal);
  const scene = () => outer.children.some((c) => c.className === 'arc-scene' && c.isConnected);
  return { outer, phone, scene, painted: () => painted, repaints: () => repaints };
}

test('a phone game keeps its scenery on the whole screen before a run and on Pause', () => {
  const { outer, phone, scene, painted } = table();
  for (const running of [false, true, false]) {
    phone.fit(running);
    const before = painted();
    phone.scenery();
    expect(outer.classList.contains('arc-live')).toBe(true);
    expect(scene()).toBe(true);
    expect(painted()).toBe(before + 1);
    // The toolbar floats over the still picture only. In play its room goes back to the game.
    expect(outer.sheet.get('--shelf')).toBe(running ? undefined : `${TOOLBAR + 4}px`);
  }
});

test('the result of a finished game counts with the toolbar, so the picture starts below it', () => {
  result = new Fake();
  let foot = 0;
  result.box = () => ({ left: 0, top: TOOLBAR, width: page.width, height: foot && foot - TOOLBAR, bottom: foot || TOOLBAR + 12 });
  const { outer, phone } = table();
  phone.fit(false);
  expect(outer.sheet.get('--shelf')).toBe(`${TOOLBAR + 4}px`); // nothing to say yet
  foot = 262;
  resized();
  expect(outer.sheet.get('--shelf')).toBe('266px');
});

test('a game that has ended keeps the whole screen on a phone or tablet, and is redrawn when turned', () => {
  // The few parts of a cabinet that mounting asks for, each made the first time it is wanted.
  class Part extends Fake {
    parts = new Map<string, Part>();
    firstElementChild = {};
    querySelector(name: string) {
      if (!this.parts.has(name)) this.parts.set(name, new Part());
      return this.parts.get(name)!;
    }
    replaceChildren(...children: Fake[]) { this.children = children; }
    append() {} // text and buttons, which no assertion here reads
    after() {}
  }
  let paints = 0;
  const cart = {
    id: 'glow', name: 'Glow Grove', width: 520, height: 520, controls: {}, status: () => '', result: () => 'Lost in the mist',
    paint: () => { paints++; },
  } as unknown as Cabinet;
  const over = () => {
    Object.assign(document, { createElement: () => new Part() });
    const root = new Part();
    const session = mount(root as unknown as HTMLElement, cart, {}, () => {});
    return { outer: root.children[0]!, session };
  };
  for (const [width, height] of [[393, 852], [852, 393], [1032, 1290], [1376, 954]] as const) {
    Object.assign(page, { width, height });
    const { outer, session } = over();
    expect(outer.classList.contains('arc-live')).toBe(true);
    expect(outer.classList.contains('arc-over')).toBe(true);
    const before = paints;
    resized();
    expect(paints).toBe(before + 1);
    session.destroy();
  }
  // A desktop shows the result above the framed table, as before.
  Object.assign(page, { width: 1440, height: 900, touch: 0, coarse: false });
  expect(over().outer.classList.contains('arc-live')).toBe(false);
});

test('turning a paused phone lays the picture out again and redraws it', () => {
  const { phone, scene, repaints, painted } = table();
  phone.fit(true);
  resized();
  expect(repaints()).toBe(0); // the running game draws its own next frame
  phone.fit(false);
  const before = painted();
  Object.assign(page, { width: 852, height: 393 });
  resized();
  expect(repaints()).toBe(1);
  expect(painted()).toBe(before + 1);
  expect(scene()).toBe(true);
});

test('swipes hold the page still in play and leave a paused page alone', () => {
  const { outer, phone } = table();
  const swipe = () => {
    const e = new Event('touchmove', { cancelable: true });
    outer.dispatchEvent(e);
    return e.defaultPrevented;
  };
  phone.fit(true);
  expect(swipe()).toBe(true);
  phone.fit(false);
  expect(swipe()).toBe(false);
});

test('a desktop still puts the framed table back on the shelf when paused', () => {
  Object.assign(page, { width: 1280, height: 800, touch: 0, coarse: false });
  const { outer, phone, scene } = table();
  phone.fit(false);
  expect(outer.classList.contains('arc-live')).toBe(false);
  expect(scene()).toBe(false);
  expect(outer.sheet.has('--shelf')).toBe(false);
});

test('a tablet plays on the whole screen like a phone, whichever way it is held', () => {
  for (const [width, height] of [[1032, 1376], [1376, 1032], [744, 1133], [1133, 744]] as const) {
    Object.assign(page, { width, height });
    const { outer, phone, scene } = table();
    for (const running of [false, true]) {
      phone.fit(running);
      phone.scenery();
      expect(outer.classList.contains('arc-touch')).toBe(true);
      expect(outer.classList.contains('arc-live')).toBe(true);
      expect(scene()).toBe(true);
    }
  }
});

test('a tablet-sized window or a touch laptop keeps the framed table and its buttons', () => {
  for (const touch of [0, 10]) {
    Object.assign(page, { width: 1032, height: 1376, touch, coarse: false });
    const { outer, phone, scene } = table();
    phone.fit(true);
    expect(outer.classList.contains('arc-touch')).toBe(false);
    expect(outer.classList.contains('arc-live')).toBe(false);
    expect(scene()).toBe(false);
  }
});

test('a fluid world takes the shape of the screen, or of its stage on a desktop, and fills it', () => {
  for (const [width, height, touch, w] of [[393, 852, 5, 332], [852, 393, 5, 1560], [1200, 700, 0, 1234], [360, 852, 5, 330]] as const) {
    Object.assign(page, { width, height, touch, coarse: !!touch });
    const outer = new Fake(), canvas = new Fake(), stage = new Fake();
    (outer as unknown as { querySelector: () => Fake }).querySelector = () => stage;
    let fitted = 0;
    const cart = {
      id: 'angler', width: 500, height: 720,
      resize: (_: unknown, aspect: number) => (fitted = Math.round(Math.max(330, Math.min(1560, 720 * aspect)))),
    } as unknown as Cabinet;
    const bleed = { side: 0, top: 0, bottom: 0 };
    const phone = phonePlay(outer as unknown as HTMLElement, canvas as unknown as HTMLCanvasElement, cart, {}, () => {}, () => {}, bleed, new AbortController().signal);
    phone.fit(false);
    expect(fitted).toBe(w);
    // Two backing pixels a unit, the field plus its bleed exactly as wide and tall as the screen.
    expect(canvas.width / canvas.height).toBeCloseTo(width / height, 2);
    expect(Math.abs(canvas.width / 2 - 2 * bleed.side - w)).toBeLessThan(2);
    expect(Math.abs(canvas.height / 2 - bleed.top - bleed.bottom - 720)).toBeLessThan(2);
    expect(outer.sheet.get('--ratio')).toBe(String(w / 720));
  }
});

test('the toolbar over a paused fluid game shrinks the picture without reshaping the world', () => {
  const widths: number[] = [];
  for (const top of [0, TOOLBAR]) {
    put('getComputedStyle', () => ({ position: 'fixed', getPropertyValue: (k: string) => (k === 'padding-top' ? String(top) : '0') }));
    const outer = new Fake(), canvas = new Fake(), stage = new Fake();
    (outer as unknown as { querySelector: () => Fake }).querySelector = () => stage;
    const cart = { id: 'angler', width: 500, height: 720, resize: (_: unknown, aspect: number) => (widths.push(Math.round(720 * aspect)), widths.at(-1)) } as unknown as Cabinet;
    phonePlay(outer as unknown as HTMLElement, canvas as unknown as HTMLCanvasElement, cart, {}, () => {}, () => {}, { side: 0, top: 0, bottom: 0 }, new AbortController().signal).fit(false);
  }
  expect(widths[1]).toBe(widths[0]);
});
