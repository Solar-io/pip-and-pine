import { expect, test } from 'bun:test';
import type { Game } from '../src/contract';
import { chess } from '../src/classics/chess';
import { backgammon, rolled } from '../src/classics/backgammon';
import { mahjong } from '../src/classics/mahjong';

// Host-independent smoke of the actual selection closures, including legal targets
// that only become enabled between dispatches. No DOM dependency or timers.
class Spot {
  className = '';
  title = '';
  disabled = false;
  textContent = '';
  children: Spot[] = [];
  dataset: Record<string, string> = {};
  attrs: Record<string, string> = {};
  style = { setProperty() {} };
  classList = {
    add: (c: string) => {
      this.className += ' ' + c;
    },
    toggle: (c: string, on: boolean) => {
      this.className = this.className
        .split(' ')
        .filter((x) => x !== c)
        .join(' ');
      if (on) this.classList.add(c);
    },
  };
  setAttribute(key: string, value: string) {
    this.attrs[key] = value;
  }
  append(...items: Spot[]) {
    this.children.push(...items);
  }
  onclick?: (event: { detail: number }) => void;
  all(): Spot[] {
    return [this, ...this.children.flatMap((c) => c.all())];
  }
}
function mount<S, A>(g: Game<S, A>, s: S) {
  const root = new Spot();
  let next = s;
  g.render(root as unknown as HTMLElement, s, {
    busy: false,
    mode: 'together',
    dispatch(a) {
      next = g.move(s, a);
    },
  });
  expect(root.children.length).toBe(1);
  expect(root.children[0].dataset.board).toBe(g.id);
  const all = root.all();
  function choose(match: (b: Spot) => boolean) {
    const b = all.find(match)!;
    expect(b.disabled).toBe(false);
    expect(b.attrs['aria-label']).toBeTruthy();
    b.onclick!({ detail: 1 });
    return next;
  }
  return { choose, all };
}
test('Opening clicks: e2-e4, roll 6/1 and make the bar point, Hint and its lit partner', () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => new Spot() },
  });
  try {
    const start = chess.initial('together'),
      squares = mount(chess, start);
    expect(squares.choose((b) => b.dataset.spot === 'e2')).toBe(start);
    expect(squares.choose((b) => b.dataset.spot === 'e4' && b.className.includes('cl-target')).history).toBe(
      'e2e4',
    );
    const opening = backgammon.initial('together');
    expect(mount(backgammon, opening).choose((b) => b.dataset.action === 'roll').roll).toHaveLength(2);
    let s = rolled(opening, 6, 1);
    for (const n of ['13', '8']) {
      const board = mount(backgammon, s);
      expect(board.choose((b) => b.dataset.point === n)).toBe(s);
      s = board.choose((b) => b.dataset.point === '7' && b.className.includes('cl-target'));
    }
    expect(s.cells[7]).toBe(2);
    expect(s.turn).toBe(1);
    let deal = mahjong.initial('solo');
    for (let i = 0; i < 3; i++) {
      const garden = mount(mahjong, deal);
      expect(garden.choose((b) => b.title === 'Hint')).toBe(deal);
      expect(garden.all.filter((b) => b.className.includes('cl-suggest'))).toHaveLength(2);
      deal = garden.choose((b) => b.className.includes('cl-suggest') && b.attrs['aria-pressed'] === 'false');
      expect(deal.tiles.filter(Boolean)).toHaveLength(70 - i * 2);
    }
  } finally {
    if (before) Object.defineProperty(globalThis, 'document', before);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});
