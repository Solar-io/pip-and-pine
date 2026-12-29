// A two-player save opened where there is no room for two sets of thumbs.
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { art } from '../src/side/gun/art';
import { seatNames } from '../src/side/gun/input';
import { mountRustwood } from '../src/side/gun/session';
import { begin, initial, type RustwoodState } from '../src/side/gun/state';

// Just enough of a page for the session: elements that keep their children and clicks.
const made: any[] = [];
function element(tag = 'div'): any {
  const heard: Record<string, () => void> = {};
  const el: any = {
    tag, className: '', textContent: '', dataset: {}, children: [] as any[], style: { setProperty() {}, removeProperty() {} },
    append: (...more: any[]) => void el.children.push(...more),
    insertBefore: (child: any) => void el.children.push(child),
    remove() {}, setAttribute() {}, removeAttribute() {}, focus() {},
    addEventListener: (type: string, run: () => void) => void (heard[type] = run),
    click: () => heard.click?.(),
    getContext: () => ({}),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 800, bottom: 0 }),
    querySelector: (name: string) => el.children.find((c: any) => '.' + c.className === name) ?? null,
    querySelectorAll: () => [],
  };
  made.push(el);
  return el;
}
const names = ['document', 'window', 'matchMedia', 'innerWidth', 'innerHeight', 'requestAnimationFrame', 'cancelAnimationFrame'] as const;
const was = new Map<string, PropertyDescriptor | undefined>();
const put = (key: string, value: unknown) => Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
beforeEach(() => {
  made.length = 0;
  for (const key of names) was.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  put('document', { createElement: element, querySelector: () => null, getElementById: () => null });
  put('window', { addEventListener() {}, devicePixelRatio: 1 });
  put('matchMedia', () => ({ matches: true })); // a finger, on a phone
  put('innerWidth', 390);
  put('innerHeight', 800);
  put('requestAnimationFrame', () => 1);
  put('cancelAnimationFrame', () => {});
});
afterEach(() => {
  for (const [key, d] of was) d ? Object.defineProperty(globalThis, key, d) : Reflect.deleteProperty(globalThis, key);
});

const pair = () => {
  const s = initial();
  begin(s, 'sawmill', true);
  s.run!.friend = 'beam';
  return s;
};
function open(s: RustwoodState) {
  const saves: RustwoodState[] = [];
  const session = mountRustwood(element(), s, (next) => saves.push(next), art);
  const press = (label: string) => made.filter((e) => e.tag === 'button' && e.textContent === label).at(-1)!.click();
  return { session, saves, press };
}
const whose = () => made.filter((e) => e.className.startsWith('side-seals')).map((e) => e.dataset.who);

describe('a two-player save in a narrow window', () => {
  test('keeps player two through carrying on and pausing', () => {
    const { session, saves, press } = open(pair());
    press('Carry on');
    session.pause();
    expect(saves.at(-1)!.run).toMatchObject({ friend: 'beam' });
    session.destroy();
  });
  test('plays one ranger, with no name beside the hearts', () => {
    const { session } = open(pair());
    expect(whose()).toEqual(['', '']);
    session.destroy();
  });
});

test('with two, each set of hearts is named', () => {
  put('matchMedia', () => ({ matches: false })); // mouse and keyboard
  const { session } = open(pair());
  expect(whose()).toEqual([...seatNames]);
  session.destroy();
});
