import { expect, test } from 'bun:test';
import { dewdrop, dewMove, type DewAction } from '../src/wordplay/dew';
import { dealRacks, loom, loomMove, setup, type LoomAction } from '../src/wordplay/loom';
import { openingLoom, contestedLoom, wildLoom, nearWinLoom } from './wordplay-fixtures';

// A local DOM double exercises the actual render callbacks without a global
// game listener, live clock or browser dependency. Restore globals even on error.
class El {
  className = '';
  textContent = '';
  dataset: Record<string, string> = {};
  attrs: Record<string, string> = {};
  children: El[] = [];
  disabled = false;
  captured = -1;
  onclick?: () => void;
  onpointerdown?: (event: object) => void;
  onpointerup?: (event: object) => void;
  onpointercancel?: (event: object) => void;
  onkeydown?: (event: object) => void;
  classList = {
    add: (name: string) => { this.className += ` ${name}`; },
    toggle: (name: string, on: boolean) => {
      this.className = this.className.split(' ').filter(n => n !== name).join(' ');
      if (on) this.classList.add(name);
    },
  };
  append(...elements: El[]) { this.children.push(...elements); }
  prepend(...elements: El[]) { this.children.unshift(...elements); }
  replaceChildren(...elements: El[]) { this.children = elements; }
  all(): El[] { return [this, ...this.children.flatMap(el => el.all())]; }
  contains(el: El) { return this.all().includes(el); }
  setPointerCapture(id: number) { this.captured = id; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 400, height: 400 }; }
  setAttribute(name: string, value: string) { this.attrs[name] = value; }
  addEventListener() {}
  focus() {}
  by(cls: string) { return this.all().filter(el => el.className.split(' ').includes(cls)); }
  one(cls: string) {
    const el = this.by(cls)[0];
    if (!el) throw Error(`No ${cls}`);
    return el;
  }
  click() {
    expect(this.disabled).toBe(false);
    this.onclick!();
  }
}
function dom(run: (tree: El, root: HTMLElement, timer: { fire?: () => void; now: number }) => void) {
  const tree = new El(), clock = { now: 0, fire: undefined as (() => void) | undefined };
  const mocks = {
    document: { createElement: () => new El() }, HTMLButtonElement: El,
    performance: { now: () => clock.now },
    window: {
      setInterval(fn: () => void) { clock.fire = fn; return 1; },
      clearInterval(id?: number) { if (id === 1) clock.fire = undefined; },
    },
  };
  const originals = Object.getOwnPropertyDescriptors(globalThis);
  try {
    for (const [k, value] of Object.entries(mocks)) Object.defineProperty(globalThis, k, { configurable: true, value });
    run(tree, tree as unknown as HTMLElement, clock);
  } finally {
    for (const k of Object.keys(mocks)) {
      if (originals[k]) Object.defineProperty(globalThis, k, originals[k]);
      else Reflect.deleteProperty(globalThis, k);
    }
  }
}

test('Dewdrop session: pause checkpoints once, destruction never dispatches, restored time waits for Resume', () => {
  dom((tree, root, clock) => {
    const state = dewMove(dewdrop.initial('solo'), { type: 'start' });
    const actions: DewAction[] = [];
    const ctx = { busy: false, mode: 'solo' as const, dispatch: (a: DewAction) => actions.push(a) };
    const restored = dewdrop.render(root, state, { ...ctx, restored: true })!;
    expect(clock.fire).toBeUndefined();
    expect(tree.by('wd-tile')).toHaveLength(0);
    restored.pause();
    tree.one('wd-start').click();
    expect(actions).toEqual([{ type: 'resume' }]);
    restored.destroy();
    const live = dewdrop.render(root, state, ctx)!;
    clock.now = 4123;
    clock.fire!();
    expect(tree.one('wd-time').textContent).toBe('1:56');
    live.pause();
    live.pause();
    live.destroy();
    expect(clock.fire).toBeUndefined();
    expect(actions).toEqual([{ type: 'resume' }, { type: 'pause', left: 115877 }]);
    const next = dewdrop.render(root, { ...state, left: 500 }, ctx)!;
    clock.now += 501;
    clock.fire!();
    expect(actions.at(-1)).toEqual({ type: 'expire', left: 0 });
    next.destroy();
    expect(actions).toHaveLength(3);
  });
});

test('Dewdrop render: capture and interpolate a real row, cancel restores tap selection; undo and gather work', () => {
  dom((tree, root) => {
    const state = dewMove(dewdrop.initial('solo'), { type: 'practice' });
    const actions: DewAction[] = [];
    const session = dewdrop.render(root, state, { mode: 'solo', busy: false, dispatch: a => actions.push(a) })!;
    const grid = tree.one('wd-grid'), tiles = tree.by('wd-tile');
    const event = { pointerId: 7, isPrimary: true, button: 0, clientX: 50, clientY: 50, target: tiles[0] };
    grid.onpointerdown!(event);
    expect(grid.captured).toBe(7);
    grid.onpointercancel!(event);
    expect(tree.one('wd-undo').disabled).toBe(true);
    grid.onpointerdown!(event);
    grid.onpointerup!({ ...event, clientX: 350 });
    expect(actions[0]).toEqual({ type: 'word', path: [0, 1, 2, 3], left: state.left });
    session.destroy();
    expect(actions).toHaveLength(1);
    const again = dewdrop.render(root, state, { mode: 'solo', busy: false, dispatch: a => actions.push(a) })!;
    for (const tile of tree.by('wd-tile').slice(0, 4)) tile.click();
    tree.one('wd-undo').click();
    expect(tree.one('wd-trail').textContent).toBe(state.board.slice(0, 3));
    tree.by('wd-tile')[3].click();
    tree.one('wd-gather').click();
    expect(actions[1]).toEqual(actions[0]);
    again.destroy();
  });
});

test('Loom: CPU always shows only the human hand; independent Together reveal shows the current rack', () => {
  dom((tree, root) => {
    let n = 0;
    const state = loomMove(setup(dealRacks(() => n++ ? 0.2 : 0)), { type: 'pass' });
    const rack = () => tree.by('wl-letter').map(b => b.textContent).join('');
    expect(state.hands[0]).not.toBe(state.hands[1]);
    loom.render(root, state, { mode: 'solo', busy: true, dispatch: () => { throw Error('busy'); } });
    expect(rack()).toBe(state.hands[0]);
    expect(tree.all().filter(b => b.onclick).every(b => b.disabled)).toBe(true);
    loom.render(root, state, { mode: 'together', busy: false, dispatch: () => {} });
    expect(rack()).toBe(state.hands[1]);
    expect(tree.all().find(t => t.attrs['aria-current'])?.textContent).toContain('Player 2');
  });
});

test('Loom: keyboard placement previews the real score without dispatch and commits only on Weave', () => {
  dom((tree, root) => {
    const actions: LoomAction[] = [];
    loom.render(root, setup(dealRacks(() => 0)), { mode: 'solo', busy: false, dispatch: a => actions.push(a) });
    const cells = tree.by('wl-cell');
    for (const [i, key] of [...'pine'].entries()) {
      tree.one('wp-loom').onkeydown!({ target: cells[110 + i], key, preventDefault() {} });
    }
    expect(actions).toHaveLength(0);
    expect(tree.one('wl-weave').textContent).toContain('+6');
    tree.one('wl-weave').click();
    expect(actions).toHaveLength(1);
  });
});

test('Loom: Together click recipe weaves the last rack; the public finish exposes neither hand', () => {
  dom((tree, root) => {
    const { state, action } = nearWinLoom();
    const moves: LoomAction[] = [];
    loom.render(root, state, { mode: 'together', busy: false, dispatch: a => moves.push(a) });
    tree.one('wl-dir').click();
    tree.by('wl-cell')[119].click();
    for (const i of [0, 2, 6, 4, 1, 3, 5]) tree.by('wl-letter')[i].click();
    expect(tree.one('wl-weave').textContent).toContain('+32');
    tree.one('wl-weave').click();
    expect(moves).toEqual([action]);
    loom.render(root, loomMove(state, action), { mode: 'together', busy: true, dispatch: () => { throw Error('ended'); } });
    expect(tree.by('wl-cell')).toHaveLength(225);
    expect(tree.by('wl-rack')).toHaveLength(0);
    expect(tree.by('wl-letter')).toHaveLength(0);
    expect(tree.all().some(el => el.onclick)).toBe(false);
  });
});

test('Loom: phone map, pan, orient and Whole preserve a contested crossing and draft', () => {
  dom((tree, root) => {
    const { state, action } = contestedLoom();
    const calls: LoomAction[] = [];
    loom.render(root, state, { mode: 'together', busy: false, dispatch: a => calls.push(a) });
    const cell = (at: number) => tree.by('wl-cell').find(t => t.dataset.spot === String(at))!;
    expect(tree.by('wl-cell')).toHaveLength(225);
    tree.one('wl-zoom').click();
    expect(tree.by('wl-cell')).toHaveLength(49);
    for (const [region, corner] of [[0, 0], [2, 14], [6, 210], [8, 224]]) {
      tree.by('wl-patch')[region].click();
      expect(cell(corner)).toBeDefined();
    }
    tree.one('wl-left').click();
    tree.one('wl-up').click();
    expect(cell(112)).toBeDefined();
    tree.by('wl-patch')[8].click();
    tree.one('wl-dir').click();
    cell(162).click();
    tree.by('wl-letter')[5].click();
    expect(tree.by('wl-loose')).toHaveLength(1);
    tree.one('wl-zoom').click();
    expect(tree.by('wl-cell')).toHaveLength(225);
    expect(cell(162).textContent).toBe('S');
    tree.one('wl-zoom').click();
    for (const slot of [2, 1, 0, 6]) tree.by('wl-letter')[slot].click();
    expect(tree.one('wp-note').textContent).toContain('PEWS 9');
    expect(tree.one('wp-note').textContent).toContain('NET 3');
    expect(tree.one('wl-weave').textContent).toContain('+31');
    expect(calls).toEqual([]);
    tree.one('wl-weave').click();
    expect(calls).toEqual([action]);
  });
});

test('Loom: every integration click list commits the recorded action, including both repeated slots and a chosen wild', () => {
  for (const recipe of [openingLoom, contestedLoom, wildLoom, nearWinLoom]) dom((tree, root) => {
    const { state, action, clicks } = recipe();
    const sent: LoomAction[] = [];
    loom.render(root, state, { mode: 'together', busy: false, dispatch: a => sent.push(a) });
    for (const selector of clicks) {
      const [, cls] = selector.match(/^\.([a-z-]+)/)!;
      const attribute = selector.match(/data-(spot|letter)="([^"]+)"/);
      const button = tree.by(cls).find(b => (!selector.includes(':not') || !b.className.includes('wl-used')) &&
        (!attribute || b.dataset[attribute[1]] === attribute[2]));
      if (!button) throw Error(selector);
      button.click();
    }
    expect(sent).toEqual([action]);
  });
});

test('Loom: exchange needs a selection and confirmation, Clear cancels pass without spending tiles', () => {
  dom((tree, root) => {
    const actions: LoomAction[] = [], s = openingLoom().state;
    loom.render(root, s, { mode: 'together', busy: false, dispatch: a => actions.push(a) });
    tree.one('wl-pass').click();
    expect(tree.one('wl-pass').textContent).toBe('Confirm pass');
    tree.one('wl-clear').click();
    expect(tree.one('wl-pass').textContent).toBe('Pass');
    tree.one('wl-swap').click();
    expect(tree.one('wl-weave').disabled).toBe(true);
    tree.by('wl-letter')[1].click();
    tree.by('wl-letter')[4].click();
    expect(tree.one('wl-weave').textContent).toBe('Trade 2');
    expect(actions).toHaveLength(0);
    tree.one('wl-weave').click();
    expect(actions).toEqual([{ type: 'swap', letters: s.hands[0][1] + s.hands[0][4] }]);
  });
});

test('Loom: rack-first phone opening, auto-pan, recall, assignment and Clear leave the saved game untouched', () => {
  dom((tree, root) => {
    for (let i = 0; i < 9; i++) {
      const state = setup(dealRacks(() => i / 9)), actions: LoomAction[] = [];
      loom.render(root, state, { mode: 'solo', busy: false, dispatch: a => actions.push(a) });
      tree.one('wl-zoom').click();
      tree.by('wl-letter')[0].click();
      tree.by('wl-cell').find(c => c.dataset.spot === '112')!.click();
      for (const j of [1, 2, 3]) tree.by('wl-letter')[j].click();
      expect(tree.by('wl-cell').some(c => c.dataset.spot === '116')).toBe(true);
      tree.one('wl-zoom').click();
      expect(tree.by('wl-loose').length).toBe(4);
      expect(tree.one('wl-weave').textContent).toContain('+');
      tree.one('wl-weave').click();
      expect(loomMove(state, actions[0]).moves).toHaveLength(1);
    }
    const { state } = wildLoom();
    const before = JSON.stringify(state);
    loom.render(root, state, { mode: 'together', busy: false, dispatch: () => { throw Error('draft'); } });
    tree.by('wl-cell')[218].click();
    tree.by('wl-letter')[4].click();
    expect(tree.one('wl-weave').disabled).toBe(true);
    expect(tree.one('wp-note').textContent).toContain('wild');
    tree.by('wl-pick')[4].click();
    expect(tree.one('wl-wild').dataset.value).toBe('0');
    tree.by('wl-letter')[4].click();
    expect(tree.by('wl-used')).toHaveLength(0);
    tree.one('wl-clear').click();
    expect(tree.by('wl-loose')).toHaveLength(0);
    expect(JSON.stringify(state)).toBe(before);
  });
});
