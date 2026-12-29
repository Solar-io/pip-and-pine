// The thumbs and keys, driven through a page made of nothing but event targets.
import { afterEach, beforeEach, expect, test } from 'bun:test';
import { fightReader } from '../src/fighter/input';

const places: Record<string, [number, number, number]> = { punch: [260, 760, 90], kick: [345, 710, 90], block: [250, 665, 70], special: [330, 610, 74], super: [0, 0, 0] }; // no SUPER! until the meter is full
class Element extends EventTarget {
  className = '';
  textContent = '';
  dataset: Record<string, string> = {};
  style = { setProperty() {} } as Record<string, unknown>;
  children: Element[] = [];
  append(child: Element) {
    this.children.push(child);
  }
  setAttribute() {}
  removeAttribute() {}
  setPointerCapture() {}
  getBoundingClientRect() {
    const zone = Object.keys(places).find((name) => this.className.endsWith(`tb-${name}`));
    if (!zone) return { left: 0, top: 0, width: 390, height: 844 };
    const [x, y, size] = places[zone];
    return { left: x - size / 2, top: y - size / 2, width: size, height: size };
  }
}
const before = { document: globalThis.document, window: globalThis.window };
beforeEach(() => {
  globalThis.document = { createElement: () => new Element(), querySelector: () => null } as never;
  globalThis.window = new EventTarget() as never;
});
afterEach(() => Object.assign(globalThis, before));

function mount(two = false) {
  const surface = new Element();
  const reader = fightReader({ two: () => two, face: () => 1 })(surface as never, () => true, new AbortController().signal);
  const pointer = (type: string, id: number, x: number, y: number) =>
    surface.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: id, pointerType: 'touch', button: 0, clientX: x, clientY: y }));
  const key = (type: string, code: string) => window.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code, repeat: false }));
  return { reader, pointer, key };
}

test('a left thumb walks while the right taps the nearest button', () => {
  const { reader, pointer } = mount();
  pointer('pointerdown', 1, 80, 700);
  pointer('pointermove', 1, 130, 700);
  pointer('pointerdown', 2, 375, 830);
  const [first] = reader.read();
  expect([first.x, first.kick, first.punch]).toEqual([1, true, false]);
  // A press is one step long; a held direction is not.
  expect([reader.read()[0].x, reader.read()[0].kick]).toEqual([1, false]);
  pointer('pointerup', 1, 130, 700);
  expect(reader.read()[0].x).toBe(0);
});
test('Block is held for as long as the thumb is', () => {
  const { reader, pointer } = mount();
  pointer('pointerdown', 1, 250, 665);
  expect([reader.read()[0].block, reader.read()[0].block]).toEqual([true, true]);
  pointer('pointerup', 1, 250, 665);
  expect(reader.read()[0].block).toBe(false);
});
test('swipes on the attack side ask for all three specials and the throw, once each', () => {
  for (const [dx, dy, asked] of [[60, 0, 'special'], [0, -60, 'special2'], [0, 60, 'special3'], [-60, 0, 'grab']] as const) {
    const { reader, pointer } = mount();
    pointer('pointerdown', 1, 260, 760);
    reader.read();
    pointer('pointermove', 1, 260 + dx, 760 + dy);
    pointer('pointermove', 1, 260 + dx * 2, 760 + dy * 2);
    const pad = reader.read()[0];
    expect([pad[asked], pad.swiped]).toEqual([true, true]);
    const next = reader.read()[0];
    expect([next[asked], next.swiped]).toEqual([false, undefined]);
  }
});
test('keys work alone and in pairs, and thumbs are ignored for two', () => {
  const solo = mount();
  solo.key('keydown', 'KeyJ');
  solo.key('keydown', 'ArrowRight');
  expect([solo.reader.read()[0].punch, solo.reader.read()[0].x]).toEqual([true, 1]);
  const pair = mount(true);
  pair.key('keydown', 'KeyF');
  pair.key('keydown', 'KeyL');
  pair.key('keydown', 'ArrowLeft');
  pair.pointer('pointerdown', 1, 260, 760);
  const [one, two] = pair.reader.read();
  expect([one.punch, one.kick, one.x, two.kick, two.punch, two.x]).toEqual([true, false, 0, true, false, -1]);
});
