import { test, expect } from 'bun:test';
import { cards } from '../src/cards';
import { nameOf } from '../src/cards/art';
import { type Eights, type EAction } from '../src/cards/rules';

// Record exactly which nodes the renderer creates. No layout engine or browser
// required: the privacy property concerns the content, not computed visibility.
class NodeStub {
  className = '';
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  children: NodeStub[] = [];
  textContent = '';
  disabled = false;
  onclick?: () => void;
  classList = { add: (value: string) => { this.className += ` ${value}`; } };
  setAttribute(k: string, v: string) { this.attributes[k] = v; }
  cloneNode() { return this; }
  append(...nodes: NodeStub[]) { this.children.push(...nodes); }
  prepend(...nodes: NodeStub[]) { this.children.unshift(...nodes); }
  replaceChildren(...nodes: NodeStub[]) { this.children = nodes; }
  matches() { return false; }
  focus() {}
  querySelector() { return null; }
  querySelectorAll() { return this.all().filter(n => !n.disabled && n.onclick); }
  all(): NodeStub[] { return [this, ...this.children.flatMap(child => child.all())]; }
  find(cls: string) { return this.all().filter(n => n.className.split(' ').includes(cls)); }
}
function withRoot(run: (root: NodeStub) => void) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const create = () => new NodeStub();
  Object.defineProperty(globalThis, 'document', { value: { createElement: create, createElementNS: create }, configurable: true });
  try { run(create()); }
  finally {
    if (original) Object.defineProperty(globalThis, 'document', original);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}

test('Shell listings, mode and privacy hooks are wired in requested order', () => {
  expect(cards.map(g => [g.id, g.name, g.modes, !!g.privateHands])).toEqual([
    ['klondike', 'Klondike', ['solo'], false], ['golf', 'Golf Solitaire', ['solo'], false],
    ['eights', 'Crazy Eights', ['solo', 'together'], true]
  ]);
  for (const g of cards) {
    expect(g.blurb.length).toBeLessThanOrEqual(80);
    expect(g.rules.join(' ')).toContain('Keyboard');
  }
});

test('Private rendering emits exactly the active hand and public discard, never both hands', () => withRoot(root => {
  const game = cards[2];
  const state: Eights = { hands: [[1, 7, 17], [14, 28, 42]], discard: [0], suit: 0, turn: 0,
    stock: Array.from({ length: 52 }, (_, i) => i).filter(i => ![0, 1, 7, 17, 14, 28, 42].includes(i)) };
  const actions: EAction[] = [];
  function paint(busy: boolean) {
    game.render(root as unknown as HTMLElement, state, { mode: 'together', busy, dispatch: a => actions.push(a) });
  }
  function verify() {
    const hand = root.find('pc-hand')[0];
    expect(hand.children.map(btn => btn.attributes['aria-label'])).toEqual(state.hands[state.turn].map(nameOf));
    expect(hand.children.every(btn => !btn.disabled)).toBeTrue();
    expect(root.find('pc-legal')).toHaveLength(0);
    expect(root.find('pc-face')).toHaveLength(4);
    const visible = root.all().flatMap(el => [el.textContent, ...Object.values(el.attributes), ...Object.values(el.dataset)]).join('|');
    for (const privateCard of [...state.stock, ...state.hands[1 - state.turn]]) expect(visible).not.toContain(nameOf(privateCard));
  }
  paint(false);
  verify();
  root.find('pc-hand')[0].children[2].onclick!();
  expect(actions).toEqual([]);
  root.find('pc-hand')[0].children[1].onclick!();
  verify();
  expect(actions).toEqual([]);
  root.find('pc-choice')[3].onclick!();
  expect(actions).toEqual([{ type: 'play', card: 7, suit: 3 }]);
  state.turn = 1;
  paint(true);
  expect(root.find('pc-face')).toHaveLength(1);
  expect(root.find('pc-hand')).toHaveLength(0);
  paint(false);
  verify();
}));

test('Solo rendering exposes only public faces and drawing dispatches one action', () => withRoot(root => {
  for (const game of cards.slice(0, 2)) {
    const s = game.initial('solo');
    const actions: unknown[] = [];
    game.render(root as unknown as HTMLElement, s, { mode: 'solo', busy: false, dispatch: a => actions.push(a) });
    expect(root.find('pc-face')).toHaveLength(game.id === 'klondike' ? 7 : 36);
    expect(root.find('pc-back')).toHaveLength(game.id === 'klondike' ? 22 : 1);
    if (!game.result(s, 'solo')) {
      root.find('pc-deck')[0].onclick!();
      expect(actions).toEqual([{ type: 'draw' }]);
    }
  }
}));

test('Selecting the waste four of spades does not identify the five of hearts', () => withRoot(root => {
  const game = cards[0];
  const s = game.initial('solo');
  // Swap cards in a real deal so the rules still see all 52 cards exactly once.
  const piles = [s.stock, ...s.columns.flatMap((c: any) => [c.down,c.up])];
  function place(id: number, dest: number[]) {
    const src = piles.find(p => p.includes(id));
    const idx = src.indexOf(id);
    src[idx] = dest.at(-1);
    dest[dest.length-1] = id;
  }
  place(42,s.stock); place(30,s.columns[6].up);
  const state = game.move(s,{type:'draw'});
  expect(game.valid(state,'solo')).toBeTrue();
  const actions:unknown[]=[];
  game.render(root as unknown as HTMLElement,state,{mode:'solo',busy:false,dispatch:a=>actions.push(a)});
  const slot=(key:string)=>root.all().find(el=>el.dataset.focus===key)!;
  slot('7-1').onclick!();
  expect(root.find('pc-selected')).toHaveLength(1);
  expect(root.find('pc-legal')).toHaveLength(0);
  expect(root.find('pc-prompt')[0].textContent).not.toMatch(/gold|destination/i);
  expect(slot('6-1').attributes['aria-label']).not.toContain('Move to');
  slot('8-1').onclick!(); // illegal foundation does not move the card
  expect(actions).toHaveLength(0);
  slot('6-1').onclick!();
  expect(actions).toEqual([{type:'move',from:7,count:1,to:6}]);
}));
