import { expect, test } from 'bun:test';
import { deck } from '../src/deck';
import type { Game, Mode } from '../src/contract';

// Exercise the real button handlers without a browser or runtime dependency.
class Stub {
  textContent = '';
  dataset: Record<string, string> = {};
  attrs: Record<string, string> = {};
  style = {};
  className = '';
  classList = { add: (c: string) => { this.className += ` ${c}`; } };
  disabled = false;
  children: Stub[] = [];
  onclick?: () => void;
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  append(...nodes: Stub[]) { this.children.push(...nodes); }
  replaceChildren(...nodes: Stub[]) { this.children = nodes; }
  cloneNode() { return this; }
  matches() { return false; }
  focus() {}
  all(): Stub[] { return [this, ...this.children.flatMap(c => c.all())]; }
  querySelectorAll() { return this.all().filter(n => n.onclick && !n.disabled); }
  count(cls: string) { return this.all().filter(n => n.className.split(' ').includes(cls)).length; }
  button(key: string) {
    const btn = this.all().find(c => c.dataset.focus === key);
    if (!btn) throw Error(`Missing button ${key}`);
    return btn;
  }
}
function simulate(game: Game, mode: Mode, initial = game.initial(mode)) {
  const root = new Stub();
  let state = initial;
  function render(busy = false) {
    game.render(root as unknown as HTMLElement, state, { mode, busy, dispatch(a) {
      const next = game.move(state, a);
      expect(next).not.toBe(state);
      state = next;
      expect(game.valid(state, mode)).toBe(true);
      render(!!game.result(state, mode));
    } });
    expect(root.children).toHaveLength(1);
    expect(root.children[0].dataset.game).toBe(game.id);
    expect(root.querySelectorAll().every(n => !!n.attrs['aria-label'])).toBe(true);
  }
  function click(key: string) {
    const btn = root.button(key);
    expect(btn.disabled).toBe(false);
    btn.onclick!();
  }
  render();
  return { root, click, render, state: () => state };
}
function dom(run: () => void) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const create = () => new Stub();
  // Memory starts its flip-back clock on a miss; here it never ticks.
  const idle = { addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(globalThis, 'window', { value: { ...idle, requestAnimationFrame: () => 1, cancelAnimationFrame() {} }, configurable: true });
  Object.defineProperty(globalThis, 'document', { value: { ...idle, createElement: create, createElementNS: create, querySelector: () => null }, configurable: true });
  try { run(); } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
    if (original) Object.defineProperty(globalThis, 'document', original);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}

test('Live opening selectors dispatch and locked boards disable all moves', () => dom(() => {
  for (const game of deck) for (const mode of game.modes) {
    const { root, render, click, state } = simulate(game, mode);
    const start = state();
    switch (game.id) {
      case 'freecell':
        expect(root.count('pc-face')).toBe(52);
        click('0-1');
        expect(state()).toBe(start);
        expect(root.count('pc-legal')).toBe(0);
        expect(root.button('8-1').attrs['aria-label']).not.toContain('Move to');
        click('8-1');
        expect(state()[8]).toEqual(start[0].slice(-1));
        break;
      case 'pyramid':
        expect(root.count('pc-face')).toBe(28);
        click('draw');
        expect(root.count('pc-face')).toBe(29);
        break;
      case 'tripeaks':
        expect(root.count('pc-face')).toBe(11);
        expect(root.count('pc-back')).toBe(19);
        click('draw');
        expect(root.count('pc-face')).toBe(11);
        break;
      case 'blackjack':
        expect(root.count('pc-face')).toBe(0);
        expect(root.button('bj-bet-max').attrs['aria-label']).toContain('20');
        click('bj-bet-5');
        expect(root.count('pc-face')).toBe(3);
        expect(root.count('pc-back')).toBe(1);
        expect(root.button('bj-double').disabled).toBe(root.button('bj-hit').disabled);
        click('bj-stand');
        expect(root.count('pc-face')).toBeGreaterThanOrEqual(4);
        expect(root.count('pc-back')).toBe(0);
        click('bj-next');
        expect(root.count('pc-face')).toBe(0);
        break;
      case 'pairs':
        expect(root.count('pc-face')).toBe(0);
        expect(root.count('pc-back')).toBe(16);
        click('flip-0'); click('flip-1');
        expect(root.count('pc-face')).toBe(2);
        // A miss has nothing to press; tests/deck-memory.test.ts turns it back.
        if (state().up.length) expect(root.querySelectorAll()).toHaveLength(0);
    }
    expect(state()).not.toBe(start);
    render(true);
    expect(root.querySelectorAll()).toHaveLength(0);
  }
}));

test('Blackjack shows settled stacks after reload and leaves bankruptcy to the shell', () => dom(() => {
  const game = deck.find(g => g.id === 'blackjack')!;
  const opening = [4, 9, 5, 7, 10]; // double 11 against 18 and draw a jack
  const deal = [...opening, ...Array.from({ length: 52 }, (_, i) => i).filter(c => !opening.includes(c))];
  const hand = { deal, hits: 0, stood: false, bet: 5, doubled: false };
  const start = (chips: number) => simulate(game, 'solo', { version: 2, chips, hand });
  const short = start(31);
  expect(short.root.button('bj-double').disabled).toBe(true);
  short.click('bj-hit');
  expect(short.root.button('bj-hit').disabled).toBe(true);
  short.click('bj-stand');
  short.click('bj-next');
  expect(short.root.button('bj-bet-5').disabled).toBe(true);
  expect(short.root.button('bj-bet-max').attrs['aria-label']).toContain('4');
  const live = start(20);
  live.click('bj-double');
  const saved = simulate(game, 'solo', JSON.parse(JSON.stringify(live.state())));
  expect(saved.root.all().find(n => n.className === 'pc-stat')?.textContent).toBe('You 30 · Dealer 10');
  expect(saved.root.all().find(n => n.className === 'pc-prompt')?.textContent).toContain('+10 chips');
  saved.click('bj-next');
  expect(saved.state().chips).toBe(30);
  const final = start(30);
  final.click('bj-double');
  expect(final.root.querySelectorAll()).toHaveLength(0);
  expect(final.root.all().find(n => n.className === 'pc-stat')?.textContent).toBe('You 40 · Dealer 0');
  const old = simulate(game, 'solo', { deal, hits: 0, stood: false });
  old.click('bj-stand');
  expect(old.root.querySelectorAll()).toHaveLength(0);
}));

test('Pyramid accepts pairs without revealing complements and Tri Peaks exposes its new card', () => dom(() => {
  const initial = { deal: Array.from({ length: 52 }, (_, i) => i), plays: [] };
  const p = simulate(deck[1], 'solo', initial);
  expect(p.root.count('pd-kings')).toBe(1);
  p.click('card-26'); // ace and queen
  expect(p.root.count('pc-legal')).toBe(0);
  expect(p.root.button('card-24').attrs['aria-label']).not.toContain('makes 13');
  p.click('card-24');
  expect(p.state().plays).toEqual([[26, 24]]);
  p.click('card-25'); // single tap on a king still removes it
  expect(p.state().plays).toEqual([[26, 24], [25]]);
  p.click('draw');
  expect(p.root.count('pd-kings')).toBe(1);
  p.click('card-28'); p.click('card-22'); // waste three and tableau ten
  expect(p.state().plays.at(-1)).toEqual([28, 22]);
  const t = simulate(deck[2], 'solo', initial);
  t.click('card-27');
  expect(t.root.button('card-27').attrs['aria-label']).toMatch(/^Discard,/);
  expect(t.root.all().filter(n => n.dataset.focus === 'card-27')).toHaveLength(1);
  expect(t.root.button('card-27').disabled).toBe(true);
  t.click('card-26');
  expect(t.root.count('pc-back')).toBe(18);
  expect(t.root.button('card-17').attrs['aria-label']).not.toContain('face down');
}));
