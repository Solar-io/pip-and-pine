import { expect, test } from 'bun:test';
import { originalRelays as relays } from '../src/relays';
import { match } from './relays-play';
import { pebbleContest, pebbleFixture } from './relays-fixtures';

// Minimal DOM at the host boundary. Inspect actual rendered controls, not the
// model: a disabled rival card left in markup would still be a disclosure.
class NodeStub {
  children: NodeStub[] = [];
  style = {};
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  className = '';
  classList = { add: (cls: string) => (this.className += ` ${cls}`) };
  disabled = false;
  onclick?: () => void;
  focused = false;
  constructor(public tag: string) {}
  append(...children: NodeStub[]) {
    this.children.push(...children);
  }
  replaceChildren(...children: NodeStub[]) {
    this.children = children;
  }
  setAttribute(key: string, value: string) {
    this.attributes[key] = value;
  }
  focus() {
    this.focused = true;
  }
  all(): NodeStub[] {
    return [this, ...this.children.flatMap((n) => n.all())];
  }
  querySelector(tag: string) {
    return this.all().find((n) => n.tag === tag);
  }
  control(key: string) {
    return this.all().find((n) => n.dataset.move === key)!;
  }
}

function withRoot(run: (root: NodeStub) => void) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  try {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: {
        createElement: (tag: string) => new NodeStub(tag),
      },
    });
    run(new NodeStub('main'));
  } finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}

const [dash] = relays;

test('Together · fixture button selectors dispatch the winning moves; no cards remain at game over', () => {
  withRoot((root) => {
    for (const [i, { state: s, clicks }] of [pebbleFixture()].entries()) {
      const g = relays[i];
      let state = s;
      const draw = () =>
        g.render(root as unknown as HTMLElement, state, {
          mode: 'together',
          busy: !!g.result(state, 'together'),
          dispatch: (key) => {
            state = g.move(state, key);
          },
        });
      draw();
      for (const selector of clicks) root.control(selector.split('"')[1]).onclick!();
      expect(g.result(state, 'together')).toContain('Player 1 wins');
      draw();
      expect(root.all().some((n) => n.tag === 'button')).toBe(false);
    }
  });
});

test('All four runners can lead a full roll or split; every opening roll exposes AB', () => {
  withRoot((root) => {
    const received: string[] = [];
    const draw = (dice: number[]) =>
      dash.render(
        root as unknown as HTMLElement,
        { log: [], dice },
        {
          mode: 'together',
          busy: false,
          dispatch: (key) => received.push(key),
        },
      );
    draw([]);
    root.control('roll').onclick!();
    expect(received).toEqual(['roll']);
    for (let a = 1; a <= 4; a++)
      for (let b = 1; b <= 4; b++) {
        draw([a, b]);
        expect(root.control('AB').disabled).toBe(false);
        expect(root.all().filter((n) => n.className.includes('rl-token'))).toHaveLength(8);
        for (const name of 'ABCD') {
          root.control(`runner-${name}`).onclick!();
          expect(root.control(`runner-${name}`).attributes['aria-pressed']).toBe('true');
          expect(root.control(name)).toBeDefined();
        }
      }
    expect(received).toEqual(['roll']);
  });
});

test('The contested capture offers distinct actions, not hidden script-only moves', () => {
  withRoot((root) => {
    for (const [game, state, tap, keys] of [
      [dash, pebbleContest(), 'runner-B', ['JB', 'B']],
    ] as const) {
      const played: string[] = [];
      game.render(root as unknown as HTMLElement, state, {
        mode: 'together',
        busy: false,
        dispatch: (key) => played.push(key),
      });
      root.control(tap).onclick!();
      for (const key of keys) expect(root.control(key).disabled).toBe(false);
      expect(played).toEqual([]);
      root.control(keys[0]).onclick!();
      expect(played).toEqual([keys[0]]);
    }
  });
});
