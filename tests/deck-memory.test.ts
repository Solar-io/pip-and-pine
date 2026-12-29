import { expect, test } from 'bun:test';
import type { Mode, Session } from '../src/contract';
import { pairs, type Flip, type Memory } from '../src/deck/memory';
import { delay } from '../src/deck/memory-speed';

class Stub {
  textContent = '';
  dataset: Record<string, string> = {};
  attrs: Record<string, string> = {};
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
  all(): Stub[] { return [this, ...this.children.flatMap(c => c.all())]; }
  querySelectorAll() { return this.all().filter(n => n.onclick && !n.disabled); }
}

// Ranks sit in order twice, so 0 and 1 miss while 0 and 8 match.
const deal = [0, 1, 2, 3, 4, 5, 6, 7, 13, 14, 15, 16, 17, 18, 19, 20];

// The real render and the real clock, with frames, visibility and the dialog driven by hand.
function play(mode: Mode, run: (t: ReturnType<typeof table>) => void, saved?: string) {
  const names = ['window', 'document'] as const;
  const before = names.map(n => Object.getOwnPropertyDescriptor(globalThis, n));
  const frames = new Map<number, (now: number) => void>();
  const bus = () => {
    const heard: Record<string, Set<() => void>> = {};
    return {
      addEventListener(type: string, f: () => void) { (heard[type] ??= new Set()).add(f); },
      removeEventListener(type: string, f: () => void) { heard[type]?.delete(f); },
      emit(type: string) { heard[type]?.forEach(f => f()); },
    };
  };
  const dialog = { ...bus(), open: false };
  const store = new Map<string, string>(saved ? [['pip-and-pine:memory-speed', saved]] : []);
  let id = 0, now = 0;
  const win = { ...bus(), requestAnimationFrame(f: (now: number) => void) { frames.set(++id, f); return id; },
    cancelAnimationFrame(n: number) { frames.delete(n); },
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } } };
  const create = () => new Stub();
  const doc = { ...bus(), hidden: false, createElement: create, createElementNS: create, querySelector: () => dialog };
  Object.defineProperty(globalThis, 'window', { value: win, configurable: true });
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true });
  function wait(ms: number) {
    for (let left = ms; left > 0; left -= 50) {
      now += Math.min(50, left);
      const due = [...frames.values()];
      frames.clear();
      due.forEach(f => f(now));
    }
  }
  try { run(table(mode, wait, win, doc, dialog, store)); } finally {
    names.forEach((n, i) => before[i] ? Object.defineProperty(globalThis, n, before[i]!) : Reflect.deleteProperty(globalThis, n));
  }
}
type Bus = { emit(type: string): void };
function table(mode: Mode, wait: (ms: number) => void, win: Bus, doc: Bus & { hidden: boolean },
  dialog: Bus & { open: boolean }, store: Map<string, string>) {
  const root = new Stub();
  let state: Memory = { ...pairs.initial(mode), deal };
  let session: Session | void;
  function render() {
    session?.destroy();
    session = pairs.render(root as unknown as HTMLElement, state, { mode, busy: false, dispatch(a: Flip) {
      const next = pairs.move(state, a);
      expect(next).not.toBe(state);
      state = next;
      render();
    } });
    // Let the clock take its first frame, which only sets the starting time.
    wait(1);
  }
  render();
  const flip = (i: number) => root.all().find(n => n.dataset.focus === `flip-${i}`)!.onclick!();
  return {
    root, win, doc, dialog, store, wait, flip, render,
    state: () => state,
    load(next: Memory) { state = next; render(); },
    leave() { session?.destroy(); session = undefined; },
    prompt: () => root.all().find(n => n.className === 'pc-prompt')!.textContent,
  };
}

test('a miss turns back by itself after three seconds by default and passes the turn', () => {
  for (const mode of pairs.modes) play(mode, t => {
    t.flip(0); t.flip(1);
    expect(t.root.all().some(n => n.textContent === 'Continue')).toBe(false);
    expect(t.prompt()).toContain(mode === 'together' ? 'Player 1 · No match. Player 2 is next.' : '1 try · No match.');
    t.wait(2900);
    expect(t.state().up).toEqual([0, 1]);
    t.wait(200);
    expect(t.state().up).toEqual([]);
    expect(t.prompt()).toBe(mode === 'together' ? 'Player 2 · Flip a card.' : '1 try · Flip a card.');
    // The clock is spent: the next pick stays up, and a match never starts one.
    t.flip(0); t.wait(10000);
    expect(t.state().up).toEqual([0]);
    t.flip(8); t.wait(10000);
    expect(t.state()).toMatchObject({ up: [], tries: 2 });
    expect(t.state().found[0]).toBe(mode === 'together' ? 1 : 0);
  });
});

test('the remembered speed sets the delay, and a change applies to the cards already showing', () => {
  for (const [saved, ms] of [['Slow', 3000], ['Medium', 2000], ['Fast', 1000], ['bogus', 3000]] as const)
    play('solo', t => {
      expect(delay()).toBe(ms);
      t.flip(0); t.flip(1);
      t.wait(ms - 100);
      expect(t.state().up).toHaveLength(2);
      t.wait(200);
      expect(t.state().up).toHaveLength(0);
    }, saved);
  play('solo', t => {
    const root = new Stub();
    pairs.preferences!(root as unknown as HTMLElement);
    const button = (name: string) => root.all().find(n => n.textContent === name && n.onclick)!;
    expect(button('Slow').attrs['aria-pressed']).toBe('true');
    t.flip(0); t.flip(1);
    t.wait(1500);
    button('Fast').onclick!();
    expect(button('Fast').attrs['aria-pressed']).toBe('true');
    expect(button('Slow').attrs['aria-pressed']).toBe('false');
    expect(t.store.get('pip-and-pine:memory-speed')).toBe('Fast');
    t.wait(100);
    expect(t.state().up).toHaveLength(0);
  });
});

test('the reveal waits out a dialog, a hidden page and a lost window', () => play('together', t => {
  t.flip(0); t.flip(1);
  const away: [() => void, () => void][] = [
    [() => { t.dialog.open = true; }, () => { t.dialog.open = false; t.dialog.emit('close'); }],
    [() => { t.doc.hidden = true; t.doc.emit('visibilitychange'); }, () => { t.doc.hidden = false; t.doc.emit('visibilitychange'); }],
    [() => t.win.emit('blur'), () => t.win.emit('focus')],
    [() => t.win.emit('pagehide'), () => t.win.emit('pageshow')],
  ];
  for (const [go, back] of away) {
    go(); t.wait(60000);
    expect(t.state().up).toHaveLength(2);
    back(); t.wait(100);
  }
  expect(t.state().up).toHaveLength(2);
  t.wait(3000);
  expect(t.state().up).toHaveLength(0);
}));

test('a save made mid-reveal reloads, shows the cards again and still passes the turn', () => play('together', t => {
  t.flip(0); t.flip(1);
  const saved = JSON.parse(JSON.stringify(t.state()));
  t.leave();
  t.wait(10000);
  expect(t.state().up).toHaveLength(2);
  expect(pairs.valid(saved, 'together')).toBe(true);
  t.load(saved);
  expect(t.prompt()).toContain('No match.');
  t.wait(3100);
  expect(t.state().up).toEqual([]);
  expect(pairs.turn(t.state())).toBe(1);
}));
