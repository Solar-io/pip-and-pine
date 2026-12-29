import { test, expect } from 'bun:test';
import { strategy } from '../src/strategy';

// Walk the actual buttons, including the temporary source selection that
// never reaches the shell. Each dispatched action must be legal on its own.
class Element {
  className = '';
  textContent = '';
  dataset: Record<string,string> = {};
  attrs: Record<string,string> = {};
  children: Element[] = [];
  style = { setProperty() {} };
  disabled = false;
  onclick?: (event: { detail: number }) => void;
  classList = {
    add: (name: string) => { this.className += ' ' + name; },
    toggle: (name: string, on: boolean) => {
      this.className = this.className.split(' ').filter(c => c !== name).join(' ');
      if (on) this.classList.add(name);
    },
  };
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  append(...els: Element[]) { this.children.push(...els); }
  all(): Element[] { return [this, ...this.children.flatMap(child => child.all())]; }
}

const previews: Record<string,number[]> = {
  checkers: [42,35,17,26,35,17,10,24,44,35,19,28,35],
  gomoku: [84,85,70,98,56,71,42,28,69,72,97,86],
  dots: [0,20,4,21,1,5,22,2,23,6,7,3,24,9,26,25,8,10,28],
  tictactoe: [0,4,8,2,6,3],
  morris: [0,8,1,9,4,3,6,10,4,2,3,13,11,18,14],
};

test('Together: preview clicks use enabled, named spots and never dispatch on source selection', () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => new Element() } });
  try {
    for (const game of strategy) {
      let state = game.initial('together');
      let root = new Element();
      function paint(busy: boolean) {
        root = new Element();
        game.render(root as unknown as HTMLElement, state, { mode: 'together', busy, dispatch(action) {
          const next = game.move(state, action);
          expect(next).not.toBe(state);
          state = next;
          paint(false);
        }});
        expect(root.children.length).toBe(1);
        expect(root.children[0].dataset.board).toBe(game.id);
      }
      paint(false);
      for (const i of previews[game.id]) {
        const button = root.all().find(n => n.dataset.spot === String(i))!;
        expect(`${game.id} ${i}: ${button.disabled ? 'disabled' : 'enabled'}`).toEndWith('enabled');
        expect(button.attrs['aria-label']).toBeTruthy();
        const old = state;
        button.onclick!({ detail: 1 });
        if (button.className.includes('st-source')) expect(state).toBe(old);
        else expect(state).not.toBe(old);
      }
      expect(game.result(state, 'together')).toBeNull();
      expect(game.valid(state, 'together')).toBe(true);
      paint(true);
      expect(root.all().filter(n => n.onclick).every(b => b.disabled)).toBe(true);
    }
  } finally {
    if (before) Object.defineProperty(globalThis, 'document', before);
    else Reflect.deleteProperty(globalThis,'document');
  }
});
