import { expect, test } from 'bun:test';
import type { Game } from '../src/contract';
import { originalRelays, relays } from '../src/relays';
import { dashV2 } from '../src/relays/dash-v2';
import { oldPebble } from './pebble-old';

// Inspect the rendered table, including disabled controls, data and accessible labels.
class ElementStub {
  children: ElementStub[] = [];
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  className = '';
  classList = { add: (name: string) => (this.className += ` ${name}`) };
  style = {};
  textContent = '';
  constructor(public tag: string) {}
  append(...nodes: ElementStub[]) { this.children.push(...nodes); }
  replaceChildren(...nodes: ElementStub[]) { this.children = nodes; }
  setAttribute(name: string, value: string) { this.attributes[name] = value; }
  all(): ElementStub[] { return [this, ...this.children.flatMap((n) => n.all())]; }
  querySelector(selector: string) {
    return this.all().find((n) => selector.startsWith('.')
      ? n.className.split(' ').includes(selector.slice(1))
      : selector === `[data-pawn="${n.dataset.pawn}"]`);
  }
  text() { return this.all().map((n) => n.textContent).join(' '); }
}

function table(run: (node: ElementStub, paint: (game: Game, state: unknown, busy?: boolean) => HTMLElement) => void) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const node = new ElementStub('main');
  const root = node as unknown as HTMLElement;
  try {
    Object.defineProperty(globalThis, 'document', {
      configurable: true, value: { createElement: (tag: string) => new ElementStub(tag) },
    });
    run(node, (game, state, busy = true) => {
      game.render(root, state, { mode: 'solo', busy, dispatch: () => { throw Error('unexpected dispatch'); } });
      return root;
    });
  } finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}

const dash = oldPebble;

test('Visible races · Pine reads the saved roll, chooses one runner and holds the committed board', () => {
  expect(originalRelays.every((g) => !g.cpuBeats)).toBeTrue();
  expect(dash.cpuBeats).toBeFunction();
  table((node, paint) => {
    const start = dashV2.move({ ...dashV2.initial('solo'), die: 2 }, 'A');
    const before = structuredClone(start);
    const prep = dash.cpuBeats!(paint(dash, start), start, 'roll');
    prep[0].show();
    expect(node.children[0].dataset.beat).toBe('read');
    expect(node.text()).toContain('Pine');
    expect(start).toEqual(before);
    const saved = { ...start, die: 3 };
    const beats = dash.cpuBeats!(paint(dash, saved), saved, 'A');
    expect(beats).toHaveLength(2);
    expect(beats[0].ms).toBeGreaterThanOrEqual(500);
    expect(beats[1].ms).toBeGreaterThanOrEqual(400);
    beats[0].show();
    expect(node.children[0].dataset.beat).toBe('read');
    expect(node.text()).toContain('Pine rolled 3');
    expect(node.querySelector('.rl-die')?.attributes['aria-label']).toBe('Die 3');
    expect(node.querySelector('.rl-ready')).toBeUndefined();
    beats[1].show();
    expect(node.children[0].dataset.beat).toBe('choice');
    expect(node.querySelector('.rl-ready')?.dataset.pawn).toBe('1-0');
    expect(node.querySelector('.rl-die')?.attributes['aria-label']).toBe('Die 3');
    expect(node.text()).not.toContain('A → 5');
    expect(saved.teams[1][0]).toBe(2);
    const result = dash.move(saved, 'A');
    const hold = dash.cpuBeats!(paint(dash, result), result);
    expect(hold.map((b) => b.ms)).toEqual([700]);
    expect([...prep, ...beats, ...hold].reduce((n, beat) => n + beat.ms, 0)).toBeLessThanOrEqual(2000);
    hold[0].show();
    expect(node.children[0].dataset.beat).toBe('result');
    expect(node.text()).toContain('Pine rolled 3 · A → 5');
    expect(node.text()).toContain('A 5');
    expect(node.querySelector('.rl-head')?.text()).toContain('Pine · Blue');
    for (const die of [0, 4]) {
      paint(dash, structuredClone({ ...result, die }), false);
      expect(node.text()).toContain('Pine rolled 3 · A → 5');
      expect(node.children[0].dataset.beat).toBeUndefined();
    }
  });
});

test('Visible races · repeated sixes keep the right actor and a reload never repeats a landing', () => {
  table((node, paint) => {
    const start = dashV2.initial('solo');
    const human = dash.move({ ...start, die: 6 }, 'A');
    paint(dash, structuredClone(human), false);
    expect(node.text()).toContain('You rolled 6 · A → 7');
    expect(node.text()).toContain('Roll again');
    const old = { ...human, seat: 1 };
    expect(dash.valid(old, 'solo')).toBeTrue();
    paint(dash, structuredClone(old));
    expect(node.querySelector('.rl-head')?.text()).toContain('Pine · Blue');
    expect(node.text()).not.toContain('Roll again');
    const reply = dash.move({ ...old, die: 6 }, 'A');
    dash.cpuBeats!(paint(dash, reply), reply)[0].show();
    expect(node.text()).toContain('Pine rolled 6 · A → 8');
    expect(node.text()).toContain('Pine rolls again');
    const saved = structuredClone(reply);
    const beats = dash.cpuBeats!(paint(dash, saved), saved, dash.cpu!(saved));
    beats[0].show();
    expect(node.children[0].dataset.beat).toBe('read');
    expect(node.text()).not.toContain('A → 8');
    const next = dash.move({ ...saved, die: 2 }, 'A');
    paint(dash, structuredClone(next), false);
    expect(node.text()).toContain('Pine rolled 2 · A → 10');
    expect(node.text()).not.toContain('rolls again');
  });
});

test('Pebble keeps the last Blue move through Orange bonus rolls without inviting a second pending throw', () => {
  table((node, paint) => {
    const orange = dash.move({ ...dash.initial('solo'), die: 2 }, 'A');
    const blue = dash.move({ ...orange, die: 3 }, 'A');
    let s = blue;
    for (let i = 0; i < 2; i++) {
      s = dash.move({ ...s, die: 6 }, 'A');
      expect(dash.valid(s, 'solo')).toBeTrue();
      paint(dash, structuredClone(s), false);
      expect(node.text()).toContain('Pine rolled 3 · A → 5');
      expect(node.text()).toContain('Roll again');
      paint(dash, { ...s, die: 2 }, false);
      expect(node.text()).not.toContain('Roll again');
    }
    for (const priorBlue of [null, [], {}, 'Blue rolled 6 · Pass', 'Blue rolled 3 · A → 99', orange.news, '<img>'])
      expect(dash.valid({ ...s, priorBlue }, 'solo')).toBeFalse();
    expect(dash.valid({ ...blue, priorBlue: blue.news }, 'solo')).toBeFalse();
    const passed = dash.move({ ...s, die: 2 }, 'A');
    expect(passed.priorBlue).toBeUndefined();
    expect(dash.valid(passed, 'solo')).toBeTrue();
  });
});
