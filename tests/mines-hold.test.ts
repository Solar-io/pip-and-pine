import { expect, jest, test } from 'bun:test';
import { mines } from '../src/puzzles';
import type { Session } from '../src/contract';

// Model the synchronous destroy/redraw in the shell, including clicks retargeted
// to a new button after the original pointer target has disappeared.
class Part extends EventTarget {
  children: Part[] = [];
  style = { setProperty() {} };
  disabled = false;
  className = '';
  classList = { contains: (name: string) => this.className === name };
  onclick?: () => void;
  attributes = new Map<string, string>();
  setAttribute(name: string, value: string) { this.attributes.set(name, value); }
  before(child: Part) { this.parent?.children.splice(this.parent.children.indexOf(this), 0, child); }
  focused = false;
  focus() { this.focused = true; }
  setPointerCapture() {}
  querySelectorAll() { return this.children; }
  getBoundingClientRect() {
    const left = ((this.parent?.children.indexOf(this) ?? 40) - 40) * 32;
    return { left, top: 0, right: left + 32, bottom: 32 };
  }
  parent?: Part;
  append(child: Part) { child.parent = this; this.children.push(child); }
  replaceChildren(child: Part) { this.children = [child]; }
  querySelector(selector: string): Part | null {
    if (selector.startsWith('[data-mines')) {
      const group = this.children[0].children.find(p => p.className === 'ppz-mine-levels');
      return group?.children.find(b => selector === `[data-mines="${b.attributes.get('data-mines')}"]`) ?? null;
    }
    const child = new Part();
    if (selector.endsWith('-grid') || selector.endsWith('-actions')) this.append(child);
    return child;
  }
  fire(type: string, cell: Part, x = 16, pointerType = 'touch', detail = 1) {
    const e = Object.assign(new Event(type, { cancelable: true }), {
      pointerId: 3, pointerType, isPrimary: true, button: 0, clientX: x, clientY: 16, detail,
    });
    Object.defineProperty(e, 'target', { value: cell.disabled ? this : cell });
    this.dispatchEvent(e);
    if (type === 'click' && !e.defaultPrevented && !cell.disabled) cell.onclick?.();
    return e;
  }
}

function board(run: (ui: ReturnType<typeof mount>) => void) {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const doc = Object.assign(new EventTarget(), { createElement: () => new Part() });
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true });
  jest.useFakeTimers();
  const ui = mount();
  try {
    run(ui);
  } finally {
    ui.end();
    jest.useRealTimers();
    if (before) Object.defineProperty(globalThis, 'document', before);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}
function mount() {
  const root = new Part();
  const moves: Parameters<typeof mines.move>[1][] = [];
  let field = mines.initial('solo'), session: Session | void;
  function draw() {
    session?.destroy();
    session = mines.render(root as unknown as HTMLElement, field, {
      mode: 'solo', busy: !!mines.result(field, 'solo'),
      dispatch(action) {
        moves.push(action);
        const next = mines.move(field, action);
        if (next === field) return;
        field = next;
        draw();
      },
    });
  }
  draw();
  return {
    moves, state: () => field, pause: () => session?.pause(), end: () => session?.destroy(),
    levels: () => root.children[0].children.find(p => p.className === 'ppz-mine-levels')?.children,
    toggle: () => root.children[0].children.at(-1)!.children[+!field.flagging].onclick?.(),
    disabled: (i: number) => root.children[0].children.at(-2)!.children[i].disabled,
    cell(i = 40) {
      const grid = root.children[0].children.at(-2)!, cell = grid.children[i];
      return (type: string, x?: number, device?: string, detail?: number) => grid.fire(type, cell, (x ?? 16) + (i - 40) * 32, device, detail);
    },
  };
}

test('level controls select a density, survive a hold and disappear on first dig', () => board(ui => {
  expect(ui.levels()?.map(b => b.attributes.get('data-mines'))).toEqual(['10', '14', '18']);
  ui.levels()![2].onclick?.();
  expect(ui.levels()![2].focused).toBe(true);
  ui.cell(0)('pointerdown');
  jest.advanceTimersByTime(680);
  expect(ui.levels()![2].attributes.get('aria-pressed')).toBe('true');
  expect(ui.state().flags).toEqual([0]);
  ui.cell()('click', 16, '', 0);
  expect(ui.state().bombs).toHaveLength(18);
  expect(ui.levels()).toBeUndefined();
}));

test('680 ms touch marks and unmarks in Dig; neither old nor replacement click digs', () => board(ui => {
  for (const flags of [[40], []]) {
    const old = ui.cell();
    old('pointerdown');
    jest.advanceTimersByTime(680);
    expect(ui.state().flags).toEqual(flags);
    expect(ui.disabled(40)).toBe(flags.length > 0);
    expect(ui.disabled(41)).toBe(false);
    old('pointerup');
    old('click');
    ui.cell()('click');
    ui.cell(41)('click', 16, '');
    expect(ui.state().open).toEqual([]);
  }
  expect(ui.moves).toEqual([{ flag: 40 }, { flag: 40 }]);
  const next = ui.cell();
  next('pointerdown');
  next('pointerup');
  next('click');
  expect(ui.state().open).toContain(40);
  expect(ui.moves).toHaveLength(3);
}));

for (const device of ['mouse', 'pen', 'touch']) {
  test(`${device}: small jitter still holds once, then a fresh tap works in Flag`, () => board(ui => {
    ui.toggle();
    const cell = ui.cell();
    cell('pointerdown', 16, device);
    cell('pointermove', 20, device);
    jest.advanceTimersByTime(680);
    cell('pointerup', 20, device);
    ui.cell()('click', 20, device);
    expect(ui.moves).toEqual([-1, { flag: 40 }]);
    const next = ui.cell();
    next('pointerdown', 16, device);
    jest.advanceTimersByTime(120);
    next('pointerup', 16, device);
    next('lostpointercapture', 16, device);
    next('click', 16, device);
    expect(ui.moves).toEqual([-1, { flag: 40 }, 40]);
    expect(ui.state().flags).toEqual([]);
    expect(ui.state().flagging).toBe(true);
  }));
}

test('slop, moving off the edge, scroll, pointer loss and pause never become taps', () => board(ui => {
  const cell = ui.cell();
  for (const reason of ['pointercancel', 'lostpointercapture', 'move', 'edge', 'scroll', 'escape', 'pause', 'destroy']) {
    const x = reason === 'edge' ? 29 : 16;
    cell('pointerdown', x);
    if (reason === 'move' || reason === 'edge') cell('pointermove', reason === 'edge' ? 33 : 27);
    else if (reason === 'scroll') document.dispatchEvent(new Event('scroll'));
    else if (reason === 'escape') document.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    else if (reason === 'pause') ui.pause();
    else if (reason === 'destroy') ui.end();
    else cell(reason);
    jest.advanceTimersByTime(680);
    cell('pointerup', x);
    cell('click');
    expect(ui.moves).toEqual([]);
  }
}));

test('a rejected eleventh flag consumes release, not the next keyboard activation', () => board(ui => {
  for (let i = 0; i <= 10; i++) {
    const cell = ui.cell(i);
    cell('pointerdown');
    jest.advanceTimersByTime(680);
    cell('pointerup');
    cell('click');
  }
  expect(ui.state().flags).toHaveLength(10);
  expect(ui.state().open).toEqual([]);
  ui.cell(10)('click', 16, '', 0);
  expect(ui.state().open).toContain(10);
}));
