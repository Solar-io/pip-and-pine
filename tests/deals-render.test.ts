import { expect, test } from 'bun:test';
import type { Game } from '../src/contract';
import { deals } from '../src/deals';
import { nameOf } from '../src/cards/art';
import { round, type Kind } from '../src/deals/poker';
import { field, matches } from '../src/deals/color';

// Exercise actual control callbacks and inspect both text and accessible labels.
class Node {
  children: Node[] = [];
  className = '';
  classList = { add: (...classes: string[]) => { this.className += ` ${classes.join(' ')}`; } };
  dataset: Record<string, string> = {};
  attrs: Record<string, string> = {};
  textContent = '';
  onclick?: () => void;
  disabled = false;
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  append(...items: Node[]) { this.children.push(...items); }
  replaceChildren(...items: Node[]) { this.children = items; }
  cloneNode() { return this; }
  matches() { return false; }
  focus() {}
  tree(): Node[] { return [this, ...this.children.flatMap(c => c.tree())]; }
  querySelectorAll() { return this.tree().filter(n => !n.disabled && n.onclick); }
  labels() { return this.tree().map(n => n.attrs['aria-label']); }
  count(cls: string) { return this.tree().filter(n => n.className.split(' ').includes(cls)).length; }
}
function dom(run: () => void) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const create = () => new Node();
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: create, createElementNS: create } });
  try { run(); } finally {
    if (original) Object.defineProperty(globalThis, 'document', original);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}
function ui(g: Game, s = g.initial('solo')) {
  const root = new Node();
  function show(busy = false) {
    g.render(root as unknown as HTMLElement, s, { mode: 'solo', busy, dispatch(a) {
      const next = g.move(s, a);
      expect(next).not.toBe(s);
      s = next;
      expect(g.valid(s, 'solo')).toBe(true);
      show(!!g.result(s, 'solo') || !!g.turn(s));
    } });
    expect(root.children).toHaveLength(1);
    expect(root.children[0].dataset.game).toBe(g.id);
  }
  function click(key: string) {
    const btn = root.querySelectorAll().find(n => n.dataset.focus === key);
    if (!btn) throw Error(`No active ${key}`);
    expect(btn.attrs['aria-label']).toBeTruthy();
    btn.onclick!();
  }
  show();
  return { root, click, show, state: () => s };
}

test('Poker opening and call selectors; no hidden opponent in the DOM, including after a fold', () => dom(() => {
  for (const g of deals.slice(1)) {
    const kind = g.id as Kind;
    const { root, click, state, show } = ui(g);
    const hand = round(kind, state()).hands[1];
    const hidden = kind === 'stud' ? hand.slice(0, 2) : hand;
    const masked = () => {
      expect(root.count('pc-back')).toBe(hidden.length);
      for (const c of hidden) expect(root.labels()).not.toContain(nameOf(c));
    };
    masked();
    if (kind === 'stud') expect(root.labels()).toContain(nameOf(hand[2]));
    show(true);
    expect(root.querySelectorAll()).toHaveLength(0);
    show();
    click('check');
    expect(g.turn(state())).toBe(1);
    expect(root.querySelectorAll()).toHaveLength(0);
    masked();
    const facing = ui(g, g.move(state(), 'bet'));
    facing.click('fold');
    expect(facing.root.count('pc-back')).toBe(2 * hidden.length);
    expect(facing.root.querySelectorAll()).toHaveLength(1);
    facing.click('next');
    expect(facing.state().hand).toBe(2);
  }
}));

test('Five Card Draw selection stays ephemeral and showdown reveals exactly ten faces', () => dom(() => {
  const g = deals[1], s = { ...g.initial('solo'), plays: ['check', 'check'] };
  const { root, click, state } = ui(g, s);
  for (const i of [0, 1, 2, 3]) click(`swap-${i}`);
  expect(root.count('pc-selected')).toBe(3);
  expect(state()).toBe(s);
  click('swap-0');
  click('exchange');
  expect(state().plays[2]).toEqual([1, 2]);
  const end = ui(g, { ...state(), plays: [...state().plays, [], 'check', 'check'] });
  expect(end.root.count('pc-back')).toBe(0);
  expect(end.root.count('pc-face')).toBe(10);
  expect(end.root.querySelectorAll()).toHaveLength(1);
  end.click('next');
  expect(end.state().hand).toBe(2);
}));

test('Deciding all-in showdown explains aces over kings without private card elements', () => dom(() => {
  const g = deals[2];
  const top = [12, 25, 0, 13, 1, 15, 33, 47, 10];
  const deal = [...top, ...Array.from({ length: 52 }, (_, i) => i).filter(i => !top.includes(i))];
  const s = { ...g.initial('solo'), deal, plays: ['big', 'raise', 'call', 'big', 'raise', 'call'] };
  expect(g.valid(s, 'solo')).toBe(true);
  expect(g.result(s, 'solo')).toContain('Pine wins');
  const { root } = ui(g, s);
  const lines = root.tree().map(n => n.textContent).join(' ');
  expect(lines).toContain('K K J 9 8');
  expect(lines).toContain('A A J 9 8');
  expect(root.count('pc-card')).toBe(0);
  expect(root.querySelectorAll()).toHaveLength(0);
}));

test('Color Rush lets players choose without signaling a match, wild calls commit only after choosing', () => dom(() => {
  const g = deals[0];
  const wild = { deal: [36, ...Array.from({ length: 40 }, (_, i) => i).filter(i => i !== 36)], plays: [] };
  const game = ui(g, wild);
  game.click('play-36');
  expect(game.state()).toBe(wild);
  expect(game.root.count('dl-swatch')).toBe(4);
  game.click('cancel');
  expect(game.state()).toBe(wild);
  game.click('play-36');
  game.click('color-2');
  expect(field(game.state()).color).toBe(2);
  for (let i = 0; i < 20; i++) {
    const { root, click, show, state } = ui(g);
    const start = state();
    const f = field(start);
    expect(root.count('pc-legal')).toBe(0);
    const first = f.hands[0].find(c => matches(f, c));
    click(first === undefined ? 'draw' : `play-${first}`);
    if (state() === start) click('color-0');
    expect(state()).not.toBe(start);
    show(true);
    expect(root.querySelectorAll()).toHaveLength(0);
  }
}));
