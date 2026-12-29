import { expect, test } from 'bun:test';
import type { Game, Mode, Session } from '../src/contract';
import { pig } from '../src/dice';
import { farkle, renderFarkle } from '../src/farkle';

class Part {
  className = '';
  textContent = '';
  children: Part[] = [];
  dataset: Record<string, string> = {};
  props: Record<string, string> = {};
  style = { setProperty: (k: string, v: string) => this.setAttribute(k, v) };
  disabled = false;
  onclick?: () => void;
  setAttribute(k: string, v: string) { this.props[k] = v; }
  removeAttribute(key: string) { delete this.props[key]; }
  append(...parts: Part[]) { this.children.push(...parts); }
  replaceChildren(...parts: Part[]) { this.children = parts; }
  querySelector(selector: string) {
    return this.all('pdi-on')[0]?.all(selector.split('.').at(-1)!)[0];
  }
  all(cls: string): Part[] {
    return [...(this.className.split(' ').includes(cls) ? [this] : []), ...this.children.flatMap(p => p.all(cls))];
  }
}
function table(game: Game, mode: Mode, check: (draw: (s: any) => Part, actions: unknown[]) => void) {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => new Part() } });
  const root = new Part();
  const actions: unknown[] = [];
  try {
    check((s) => {
      game.render(root as unknown as HTMLElement, s, {
        mode, busy: !!game.result(s, mode) || (mode === 'solo' && game.turn(s) === 1),
        dispatch: a => actions.push(a),
      });
      return root;
    }, actions);
  } finally {
    if (before) Object.defineProperty(globalThis, 'document', before);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}

// Exercise the real presentation, not a second implementation of its phases.
function pine(run: (h: ReturnType<typeof harness>) => void) {
  const original = Object.getOwnPropertyDescriptors(globalThis);
  const h = harness();
  try {
    for (const [k, value] of Object.entries(h.browser)) Object.defineProperty(globalThis, k, { configurable: true, value });
    run(h);
  } finally {
    h.stop();
    for (const k of Object.keys(h.browser)) {
      if (original[k]) Object.defineProperty(globalThis, k, original[k]);
      else Reflect.deleteProperty(globalThis, k);
    }
  }
}
function harness() {
  const root = new Part(), page = new EventTarget(), win = new EventTarget(), dialog = Object.assign(new EventTarget(), { open: false });
  const frames = new Map<number, FrameRequestCallback>();
  const actions: unknown[] = [];
  let now = 0, id = 0, session: Session | void;
  const browser = {
    document: Object.assign(page, { createElement: () => new Part(), hidden: false, querySelector: () => dialog }),
    window: Object.assign(win, {
      requestAnimationFrame(fn: FrameRequestCallback) { frames.set(++id, fn); return id; },
      cancelAnimationFrame(key: number) { frames.delete(key); },
    }),
  };
  function tick(ms: number) {
    const end = now + ms;
    while (now < end) {
      now = Math.min(now + 20, end);
      const tasks = [...frames.values()];
      frames.clear();
      tasks.forEach(fn => fn(now));
      expect(frames.size).toBeLessThanOrEqual(1);
    }
  }
  return {
    browser, root, tick, actions, frames, dialog,
    draw(s: ReturnType<typeof farkle.initial>, restored = false) {
      session?.destroy();
      session = farkle.render(root as unknown as HTMLElement, s, {
        mode: 'solo', restored, busy: s.turn === 1, dispatch: a => actions.push(a),
      });
    },
    pause: () => session?.pause(), stop: () => session?.destroy(),
    phase: () => root.all('fk')[0].dataset.phase,
    status: () => root.all('dt-status')[0].textContent,
    dice: () => root.all('fk-dice')[0].children,
  };
}
const pineTurn = { ...farkle.initial('solo'), turn: 1 as const };
const rolled = { ...pineTurn, dice: [5, 3, 3, 4, 2, 1] };
test('Farkle: cast once, hold unmarked faces, explain the exact keep before committing', () => {
  pine(h => {
    h.draw(pineTurn);
    h.draw(rolled);
    expect(h.root.all('dt-throw')[0].dataset.from).toBe('1');
    expect(h.root.all('dt-pick')).toHaveLength(0);
    h.tick(600);
    expect(h.phase()).toBe('read');
    expect(h.dice().every(d => d.disabled && d.props['aria-pressed'] === 'false')).toBeTrue();
    h.tick(1120);
    expect(h.phase()).toBe('read');
    h.tick(200);
    expect(h.phase()).toBe('keep');
    expect(h.root.all('dt-pick').map(p => p.props['aria-label'])).toEqual(['Die 1: 5', 'Die 6: 1']);
    expect(h.status()).toMatch(/Pine.*5.*1.*150.*150/);
    h.tick(940);
    expect(h.actions).toEqual([]);
    h.tick(600);
    expect(h.actions).toEqual([[0, 5]]);
    expect(h.frames.size).toBe(0);
  });
});
test('Farkle: do not reveal a Pine bust until after the same stationary hold', () => {
  pine(h => {
    const kept = farkle.move(rolled, [0, 5]);
    h.draw(kept);
    h.draw({ ...farkle.initial('solo'), bust: true, miss: [4, 2, 3, 6] });
    expect(h.root.all('dt-throw')[0].dataset.from).toBe('1');
    expect(h.root.all('pdi-on')[0].dataset.seat).toBe('1');
    h.tick(1700);
    expect(h.phase()).toBe('read');
    expect(h.root.all('dt-miss')).toHaveLength(0);
    expect(h.status()).not.toMatch(/Farkle|lost|Next/);
    expect(h.root.all('dt-note')[0].textContent).toBe('150 at risk');
    expect(h.root.all('pdi-actions')[0].children.map(b => b.textContent)).toEqual(['Keep dice']);
    expect(h.root.all('dt-turn')[0].textContent).not.toMatch(/over/);
    expect(h.dice().every(d => d.disabled)).toBeTrue();
    h.tick(240);
    expect(h.phase()).toBe('loss');
    expect(h.status()).toMatch(/Pine.*150.*lost/);
    expect(h.root.all('fk-loss')[0].textContent).toContain('150');
    expect(h.actions).toEqual([]);
  });
});
test('Farkle: a hot reroll clears the rack and keeps the human recap even on a miss', () => {
  pine(h => {
    const points: [number, number] = [0, 650];
    const hot = { ...farkle.initial('solo'), points, bank: 1500, kept: [1,2,3,4,5,6], rest: [],
      lastPine: { kind: 'bank' as const, amount: 650 } };
    h.draw(hot);
    const recap = h.root.all('fk-last')[0].textContent;
    h.draw({ ...pineTurn, points, bust: true, miss: [2,2,3,4,6,6] });
    h.tick(700);
    expect(h.phase()).toBe('read');
    expect(h.root.all('dt-slot').every(slot => slot.children.length === 0)).toBeTrue();
    expect(h.root.all('fk-last')[0]?.textContent).toBe(recap);
  });
});

test('Farkle: restored throw skips cast, pauses without catch-up, stale frames cannot keep', () => {
  pine(h => {
    h.draw(rolled, true);
    expect(h.phase()).toBe('read');
    expect(h.root.all('dt-throw')).toHaveLength(0);
    h.tick(700);
    const old = [...h.frames.values()][0];
    h.pause();
    h.tick(6000);
    h.dialog.dispatchEvent(new Event('close'));
    h.tick(360);
    expect(h.phase()).toBe('read');
    h.tick(400);
    expect(h.phase()).toBe('keep');
    h.browser.window.dispatchEvent(new Event('pagehide'));
    h.tick(4000);
    h.browser.document.hidden = true;
    h.browser.window.dispatchEvent(new Event('pageshow'));
    h.tick(2000);
    expect(h.actions).toEqual([]);
    h.browser.document.hidden = false;
    h.browser.document.dispatchEvent(new Event('visibilitychange'));
    h.tick(500);
    expect(h.actions).toEqual([]);
    h.stop();
    old(50000);
    h.tick(5000);
    expect(h.actions).toEqual([]);
    expect(h.frames.size).toBe(0);
  });
});
test('Farkle: restored winning decision announces amount and projected score before bank', () => {
  pine(h => {
    h.draw({ ...pineTurn, points: [0, 4950], bank: 100, remaining: 5 }, true);
    expect(h.phase()).toBe('bank');
    expect(h.status()).toMatch(/Pine.*bank.*100.*5,050/i);
    expect(h.root.all('dt-won')).toHaveLength(0);
    h.tick(1000);
    expect(h.actions).toEqual([]);
    h.tick(600);
    expect(h.actions).toEqual(['bank']);
  });
});

test('Farkle: human recap survives a restored selection without blocking or replaying', () => {
  pine(h => {
    const human = { ...rolled, turn: 0 as const, points: [0, 1050] as [number, number] };
    h.draw({ ...human, lastPine: { kind: 'bank', amount: 550 } }, true);
    expect(h.root.all('fk-last')[0].textContent).toMatch(/Pine.*banked 550.*1,050/);
    expect(h.root.all('dt-throw')).toHaveLength(0);
    expect(h.dice().every(d => !d.disabled)).toBeTrue();
    h.draw({ ...human, lastPine: { kind: 'bust', amount: 0 } }, true);
    expect(h.root.all('fk-last')[0].textContent).toMatch(/Pine.*Farkle!.*0 lost.*1,050/);
    expect(h.frames.size).toBe(0);
  });
});
test('Farkle: each reroll gets a fresh cast and read; visible blur suspends until focus', () => {
  pine(h => {
    const kept = farkle.move(rolled, [0, 5]);
    h.draw(kept);
    expect(h.phase()).toBe('roll');
    expect(h.status()).toContain('150');
    h.browser.window.dispatchEvent(new Event('blur'));
    h.tick(3500);
    expect(h.actions).toEqual([]);
    expect(h.root.all('fk')[0].dataset.paused).toBe('true');
    h.browser.window.dispatchEvent(new Event('focus'));
    h.tick(1400);
    expect(h.actions).toEqual(['roll']);
    h.draw({ ...kept, rest: undefined, dice: [4, 1, 2, 6] });
    expect(h.phase()).toBe('cast');
    h.tick(1760);
    expect(h.phase()).toBe('read');
    expect(h.root.all('dt-pick')).toHaveLength(0);
    h.tick(250);
    expect(h.status()).toMatch(/100.*250/);
    h.tick(1600);
    expect(h.actions).toEqual(['roll', [1]]);
  });
});

test('Farkle: focus, visibility and rules must all clear; interrupted cast does not catch up', () => {
  pine(h => {
    const { window: win, document: doc } = h.browser;
    h.draw(pineTurn);
    h.draw(rolled);
    h.tick(220);
    win.dispatchEvent(new Event('blur'));
    h.pause();
    h.dialog.open = true;
    win.dispatchEvent(new Event('focus'));
    h.tick(4000);
    expect(h.phase()).toBe('cast');
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    win.dispatchEvent(new Event('blur'));
    h.dialog.open = false;
    h.dialog.dispatchEvent(new Event('close'));
    h.tick(5000);
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    h.tick(5000);
    expect(h.frames.size).toBe(0);
    win.dispatchEvent(new Event('focus'));
    win.dispatchEvent(new Event('focus'));
    h.tick(240);
    expect(h.phase()).toBe('cast');
    h.tick(240);
    expect(h.phase()).toBe('read');
    h.tick(1200);
    expect(h.phase()).toBe('read');
    h.tick(1700);
    expect(h.actions).toEqual([[0, 5]]);
  });
});

test('Farkle: one live region, no catch-up after a stalled frame, no delayed handoff after destruction', () => {
  pine(h => {
    const root = h.root as unknown as HTMLElement;
    const audible = new Part() as unknown as HTMLElement;
    const passes: string[] = [];
    const context = { mode: 'solo' as const, busy: true, dispatch: () => { throw Error('locked'); } };
    const shell = { audible, pass: (summary: string) => passes.push(summary) };
    const kept = farkle.move(rolled, [0, 5]);
    h.draw(kept);
    h.stop();
    const bust = { ...farkle.initial('solo'), bust: true, miss: [4, 2, 3, 6] };
    const mounted = renderFarkle(root, bust, context, shell)!;
    expect(h.root.all('dt-status')[0].props.role).toBeUndefined();
    expect(audible.textContent).toBe(h.status());
    h.tick(1980);
    expect(h.phase()).toBe('loss');
    expect(audible.textContent).toMatch(/Pine.*150.*lost/);
    h.tick(1100);
    expect(passes).toEqual([]);
    const late = [...h.frames.values()][0];
    mounted.destroy();
    h.draw(farkle.initial('solo'));
    late(50000);
    h.tick(6000);
    expect(passes).toEqual([]);
    expect(h.phase()).toBe('ready');
  });
});

test('Farkle: a physical roll is sampled and stored once, even after a long frame and resume', () => {
  pine(h => {
    const random = Math.random;
    let calls = 0;
    try {
      Math.random = () => (rolled.dice[calls++] - 0.5) / 6;
      const saved = farkle.move(pineTurn, 'roll');
      expect(calls).toBe(6);
      h.draw(pineTurn);
      h.draw(saved);
      h.tick(120);
      const stalled = [...h.frames.values()][0];
      h.frames.clear();
      stalled(60000);
      expect(h.phase()).toBe('cast');
      h.draw(JSON.parse(JSON.stringify(saved)), true);
      h.tick(1200);
      expect(h.phase()).toBe('read');
      h.tick(1900);
      expect(h.actions).toEqual([[0, 5]]);
      expect(calls).toBe(6);
      expect(saved.dice).toEqual(rolled.dice);
    } finally { Math.random = random; }
  });
});

test('Farkle hotseat keeps are selectable, with no computer preview and no false winner', () => {
  const turn = { ...farkle.initial('together'), turn: 1 as const, dice: [3, 4, 5, 2, 3, 1] };
  table(farkle, 'together', (draw, actions) => {
    const root = draw(turn);
    const keep = root.all('pdi-actions')[0].children[0];
    expect(root.all('dt-pick')).toHaveLength(0);
    root.all('fk-dice')[0].children[2].onclick!();
    expect(keep.textContent).toBe('Keep 50');
    keep.onclick!();
    expect(actions).toEqual([[2]]);
    const end = farkle.move({ ...farkle.move(turn, [2]), points: [0, 4950] }, 'bank');
    expect(draw(end).all('pdi-on')[0].dataset.seat).toBe('1');
    expect(root.all('dt-won')[0].all('dt-player')[0].textContent).toBe('Player 2');
  });
});

test('Pig rolls and holds in hotseat, retains the one on handoff, marks the winner instead of the next player', () => {
  table(pig, 'together', (draw, actions) => {
    const first = pig.initial('together');
    draw(first).all('pdi-actions')[0].children[0].onclick!();
    const one = draw({ ...first, seat: 1, last: 1 });
    expect(one.all('dt-throw')[0].dataset.from).toBe('0');
    expect(one.all('dt-miss')[0].all('pip')).toHaveLength(1);
    const round = { ...first, scores: [12, 97] as [number, number], seat: 1 as const, round: 4, last: 4 };
    const second = draw(round);
    expect(second.all('dt-throw')[0].dataset.from).toBe('1');
    second.all('pdi-actions')[0].children[1].onclick!();
    expect(actions).toEqual(['roll', 'hold']);
    const done = draw(pig.move(round, 'hold'));
    expect(done.all('pdi-on')[0].dataset.seat).toBe('1');
    expect(done.all('pdi-actions')[0].children.every(b => b.disabled)).toBe(true);
  });
});
