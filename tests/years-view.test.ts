import { expect, spyOn, test } from 'bun:test';
import * as sound from '../src/sound';
import type { Action, State } from '../src/years/types';
import { mountYears, preferences, settled } from '../src/years/view';
import { Node, onPage, type Page } from './harbor-dom';
import { engine, game, on, seeded } from './years-kit';

const drawn = new WeakMap<Node, number>(); // how often each canvas was painted
/** The page of the Harbor tests, with a canvas that accepts any drawing. */
const table = (run: (page: Page, root: HTMLElement) => void | Promise<void>) =>
  onPage(async (page, root) => {
    const wash = { addColorStop() {} };
    const does: Record<string, unknown> = { globalAlpha: 1, measureText: () => ({ width: 40 }), createLinearGradient: () => wash, createRadialGradient: () => wash, createPattern: () => wash };
    const brush = new Proxy(does, { get: (kept, key: string) => kept[key] ?? (() => {}) });
    const make = page.createElement;
    page.createElement = (tag) => {
      const node = Object.assign(make(tag), { clientWidth: 400, prepend });
      const getContext = () => (drawn.set(node, (drawn.get(node) ?? 0) + 1), brush);
      return tag === 'canvas' ? Object.assign(node, { getContext }) : node;
    };
    const fakes = { Path2D: class {}, HTMLButtonElement: class {} };
    Object.assign(globalThis, fakes);
    try {
      await run(page, root);
    } finally {
      for (const key of Object.keys(fakes)) Reflect.deleteProperty(globalThis, key);
    }
  });
function prepend(this: Node, ...nodes: Node[]) {
  this.replaceChildren(...nodes, ...this.children);
}
const text = (page: Page, selector: string) => page.body.querySelector(selector)?.textContent ?? '';
const acts = (page: Page) => page.body.querySelectorAll('.oy-btn').map((b) => b.textContent);
const cash = (page: Page) => page.body.querySelectorAll('.oy-seat').map((card) => card.children.find((c) => c.tag === 'b')!.textContent);
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
const money = (s: State) => s.players.map((p) => usd(p.cash));
const LEFTOVER = /undefined|NaN|\bnull\b|\[object/;

/** The rules with a seeded wheel, and a note of everything decided and saved. */
function record(seed = 1) {
  const random = seeded(seed);
  const saves: { state: State; finished: boolean }[] = [];
  const actions: Action[] = [];
  return {
    saves,
    actions,
    save: (state: State, finished: boolean) => void saves.push({ state: structuredClone(state), finished }),
    rules: {
      ...engine,
      choose: (s: State) => engine.choose(s, random),
      act(s: State, a: Action) {
        actions.push(a);
        return engine.act(s, a, random);
      },
    },
  };
}
async function until(page: Page, ready: () => boolean, most = 60_000) {
  for (let ms = 0; ms < most; ms += 50) {
    if (ready()) return ms;
    await page.pass(50);
  }
  throw Error(`still waiting: ${text(page, '.oy-say')} [${acts(page)}]`);
}
/** Your spin at the start of a turn, with a payday but no stop and no mailbox in reach. */
const mine = () => on(50, 3);

test('a spin is saved before anything on the table moves, and the table then catches up', () =>
  table(async (page, root) => {
    const r = record();
    const s = mine();
    const session = mountYears(root, s, r.save, r.rules);
    expect(acts(page)).toEqual(['Spin']);
    page.button('Spin').click();
    expect(r.saves).toHaveLength(1);
    expect(r.saves[0].finished).toBe(false);
    expect(cash(page)).toEqual(money(s));
    expect(acts(page)).toEqual(['Skip']);
    await until(page, () => cash(page)[0] === usd(r.saves[0].state.players[0].cash));
    session.destroy();
  }));

test('a match played by its buttons ends once, with the standings the rules worked out', () =>
  table(async (page, root) => {
    page.store.set('pip-and-pine:harbor-speed', '0.45');
    const asked = new Set<string>();
    for (const mode of ['solo', 'together'] as const) {
      const r = record(2);
      const session = mountYears(root, game(4, mode), r.save, r.rules);
      for (let presses = 0; !r.saves.at(-1)?.finished; presses++) {
        if (presses > 30_000) throw Error('the match never ended');
        const choice = page.body.querySelectorAll('button.oy-pick:not(:disabled)');
        const buttons = page.body.querySelectorAll('.oy-btn');
        const next = choice[0] ?? buttons.find((b) => b.has('oy-go')) ?? buttons[0];
        // Your own turns play out in full.
        if (next && (next.textContent !== 'Skip' || !page.body.querySelectorAll('.oy-seat')[0].has('oy-now'))) {
          asked.add(next.has('oy-pick') ? 'card' : next.has('oy-rival') ? 'rival' : next.textContent.split(' ')[0]);
          next.click();
        }
        expect(page.body.textContent).not.toMatch(LEFTOVER);
        await page.pass(50);
      }
      const { state } = r.saves.at(-1)!;
      expect(r.saves.filter((x) => x.finished)).toHaveLength(1);
      expect(r.saves).toHaveLength(r.actions.length + 1); // every decision, and the end
      expect(r.saves.at(-2)!.state).toEqual(state);
      expect(cash(page)).toEqual(money(state));
      expect(text(page, '.oy-say')).toContain(usd(state.players[state.winners[0]].cash));
      expect(acts(page)).toEqual([]);
      session.destroy();
    }
    for (const kind of ['card', 'rival', 'Spin', 'Skip', 'Collect', 'Pay']) expect([...asked]).toContain(kind);
  }), 30_000);

test('a reload in the middle of a turn opens on the board as it was saved', () =>
  table(async (page, root) => {
    const r = record();
    const first = mountYears(root, mine(), r.save, r.rules);
    page.button('Spin').click();
    await page.pass(400);
    first.destroy();
    const [{ state }] = r.saves;
    await page.pass(20_000);
    expect(r.saves).toHaveLength(1); // the table that was left plays no further
    const again = mountYears(root, state, r.save, r.rules);
    expect(cash(page)).toEqual(money(state));
    again.destroy();
  }));

test('Skip ends the turn it is pressed in, and the next one plays at its own pace', () =>
  table(async (page, root) => {
    const r = record();
    const session = mountYears(root, mine(), r.save, r.rules);
    page.button('Spin').click();
    await page.pass(200);
    page.button('Skip').click();
    await page.pass(100);
    const { state } = r.saves[0];
    expect(state.seat).toBe(1);
    expect(text(page, '.oy-say')).toStartWith('Marlowe’s turn');
    expect(cash(page)).toEqual(money(state));
    const saved = r.saves.length;
    await page.pass(500);
    expect(r.saves.length - saved).toBeLessThan(2);
    session.destroy();
  }));

test('a pause holds the turn still, and looking around does too', () =>
  table(async (page, root) => {
    const r = record();
    const session = mountYears(root, mine(), r.save, r.rules);
    page.button('Spin').click();
    await page.pass(300);
    session.pause();
    const still = async () => {
      const before = page.body.querySelector('.oy-dock')!.textContent;
      await page.pass(8000);
      expect(page.body.querySelector('.oy-dock')!.textContent).toBe(before);
    };
    await still();
    (root as unknown as Node).fire('pointerdown');
    await page.pass(100);
    page.body.querySelectorAll('.oy-seat')[1].click(); // whose wagon is that?
    expect(text(page, '.oy-peek')).toContain('Marlowe’s wagon');
    await still();
    page.body.querySelector('.oy-close')!.click();
    expect(page.body.querySelector('.oy-peek')!.hidden).toBe(true);
    page.body.querySelector('.oy-tool')!.click(); // the whole road
    expect(page.body.querySelector('.oy-table')!.has('oy-mapped')).toBe(true);
    await still();
    page.body.querySelector('.oy-tool')!.click();
    await until(page, () => text(page, '.oy-say').startsWith('Marlowe'));
    session.destroy();
  }));

test('your own card waits until you have read it', () =>
  table(async (page, root) => {
    const at = engine.spaces.findIndex((s) => s.kind === 'card');
    const s = on(engine.spaces.findIndex((x) => x.next.includes(at)), 3);
    const card = engine.cards.findIndex((c) => c.effect.do === 'money' && c.effect.amount > 0);
    s.deck = [card, ...s.deck.filter((x) => x !== card)];
    const r = record();
    const session = mountYears(root, s, r.save, { ...r.rules, act: (x, a) => engine.act(x, a, () => 0.01) });
    page.button('Spin').click();
    await until(page, () => acts(page)[0]?.startsWith('Collect'));
    await page.pass(30_000);
    expect(text(page, '.oy-letter')).toContain('Mailbox');
    expect(cash(page)[0]).not.toBe(usd(r.saves[0].state.players[0].cash));
    page.button('Collect').click();
    await until(page, () => cash(page)[0] === usd(r.saves[0].state.players[0].cash));
    session.destroy();
  }));

test('the road is walked with the arrow keys and left with Escape', () =>
  table((page, root) => {
    const session = mountYears(root, game(3), () => {}, engine);
    const road = page.body.querySelector('.oy-road')! as Node & { onkeydown(e: object): void };
    const key = (name: string) => road.onkeydown({ key: name, preventDefault() {} });
    const seen = ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowUp'].map((k) => (key(k), text(page, '.oy-peek')));
    expect(new Set(seen).size).toBe(3); // on, on, back to the first, and over to the other road
    expect(seen[2]).toBe(seen[0]);
    (page.body.querySelector('.oy-table') as Node & { onkeydown(e: object): void }).onkeydown({ key: 'Escape' });
    expect(page.body.querySelector('.oy-peek')!.hidden).toBe(true);
    session.destroy();
  }));

test('the focus follows the question: first card, then Skip, then Spin', () =>
  table(async (page, root) => {
    const session = mountYears(root, game(3), () => {}, record().rules);
    page.button('Market Road').click();
    await until(page, () => !!page.body.querySelector('button.oy-pick'));
    expect(page.activeElement).toBe(page.body.querySelector('button.oy-pick')!);
    page.activeElement.click();
    expect(page.activeElement.textContent).toBe('Skip');
    await until(page, () => acts(page)[0] === 'Spin');
    expect(page.activeElement.textContent).toBe('Spin');
    session.destroy();
  }));

test('setup: your wagon and one to three rivals, or two to four people', () =>
  table((page, root) => {
    let saved: State | undefined;
    const pick = (name: string) => page.body.querySelector('.oy-grid')!.children.find((b) => b.textContent.startsWith(name))!.click();
    let session = mountYears(root, engine.create('solo'), (s) => { saved = s; }, engine);
    pick('Owl');
    page.button('1').click();
    page.button('Start').click();
    expect(saved!.players).toHaveLength(2);
    expect(saved!.players[0].piece).toBe('owl');
    expect(page.body.querySelectorAll('.oy-seat')).toHaveLength(2);
    session.destroy();

    session = mountYears(root, engine.create('together'), (s) => { saved = s; }, engine);
    expect(page.button('Pick at least two').disabled).toBe(true);
    for (const name of ['Frog', 'Fox', 'Badger', 'Fox']) pick(name); // Fox changes seats
    pick('Fox');
    page.button('Start').click();
    expect(saved!.players.map((p) => p.piece)).toEqual(['frog', 'badger', 'fox']);
    session.destroy();
  }));

test('a finished match opens on its standings without being saved again', () =>
  table((page, root) => {
    const random = seeded(9);
    let s = game(3);
    while (s.stage !== 'done') s = engine.act(s, engine.choose(s, random), random).state;
    let saves = 0;
    const session = mountYears(root, s, () => saves++, engine);
    expect(saves).toBe(0);
    expect(text(page, '.oy-final')).toContain(usd(Math.max(...s.players.map((p) => p.cash))));
    session.destroy();
  }));

test('a settled table can be drawn for every stage, with nothing to press', () =>
  table(async (page, root) => {
    const random = seeded(3);
    const drawn = new Set<string>();
    let s = game(4);
    for (;;) {
      if (!drawn.has(s.stage)) {
        drawn.add(s.stage);
        const session = settled(root, s, engine);
        const before = page.body.textContent;
        expect(before).not.toMatch(LEFTOVER);
        expect(cash(page)).toEqual(money(s));
        expect(acts(page)).toEqual([]);
        await page.pass(3000);
        expect(page.body.textContent).toBe(before);
        session.destroy();
      }
      if (s.stage === 'done') break;
      s = engine.act(s, engine.choose(s, random), random).state;
    }
    expect([...drawn].sort()).toEqual(['career', 'done', 'house', 'pick', 'road', 'spin']);
  }));

test('every picture is drawn again when the browser hands its canvas back empty', () =>
  table((page, root) => {
    for (const s of [engine.create('solo'), game(3)]) {
      const session = mountYears(root, s, () => {}, engine);
      const views = page.body.querySelectorAll('canvas');
      expect(views.length).toBeGreaterThan(6);
      for (const view of views) {
        const before = drawn.get(view) ?? 0;
        view.fire('contextrestored');
        expect(drawn.get(view) ?? 0).toBe(before + 1);
      }
      session.destroy();
    }
  }));

test('turns play at the speed kept in Settings, Slow until another is chosen', async () => {
  const took: number[] = [];
  for (const speed of ['', 'Fast'])
    await table(async (page, root) => {
      if (speed) {
        preferences(root);
        page.button(speed).click();
      }
      const session = mountYears(root, mine(), () => {}, record().rules);
      page.button('Spin').click();
      took.push(await until(page, () => text(page, '.oy-say').startsWith('Marlowe')));
      session.destroy();
    });
  expect(took[1]).toBeLessThan(took[0] / 2);
});

test('each move is heard as it is shown, and Skip does not burst what was not shown', () =>
  table(async (page, root) => {
    const heard: unknown[] = [];
    const spy = spyOn(sound, 'tableSound').mockImplementation((_id, cue) => void heard.push(cue));
    try {
      const r = record();
      const session = mountYears(root, mine(), r.save, r.rules);
      page.button('Spin').click();
      expect(heard).toEqual(['wheel']); // the wagon has not moved, so neither has its sound
      await until(page, () => heard.includes('land'));
      expect(heard.indexOf('hop')).toBeGreaterThan(0);
      expect(heard.indexOf('hop')).toBeLessThan(heard.indexOf('land'));
      session.destroy();

      heard.length = 0;
      const skipped = mountYears(root, mine(), r.save, r.rules);
      page.button('Spin').click();
      await page.pass(200);
      page.button('Skip').click();
      await page.pass(100);
      expect(text(page, '.oy-say')).toStartWith('Marlowe’s turn');
      expect(heard).toEqual(['wheel']);
      skipped.destroy();
    } finally {
      spy.mockRestore();
    }
  }));
