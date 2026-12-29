import { expect, test } from 'bun:test';
import { engine } from '../src/post/engine';
import type { State } from '../src/post/types';
import { mountPost } from '../src/post/view';
import { onPage } from './harbor-dom';
import { holding, keys, placed } from './post-kit';

async function table(state: State, run: (saved: State[], pass: (ms: number) => Promise<void>) => Promise<void>) {
  await onPage(async (page, root) => {
    // The mountain is painted on canvases, which this page does not draw.
    const ink: any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : ink), apply: () => ink, set: () => true });
    Object.assign(page.window, { scrollBy() {} });
    page.window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    const make = page.createElement;
    page.createElement = (tag) => {
      const node = Object.assign(make(tag), { prepend() {}, matches: () => false }, tag === 'canvas' ? { getContext: () => ink } : {});
      Object.assign(node.classList, { contains: (name: string) => node.has(name) });
      return node;
    };
    Object.assign(globalThis, { HTMLButtonElement: class {}, getComputedStyle: () => ({ position: 'static', getPropertyValue: () => '' }) });
    const saved: State[] = [];
    const session = mountPost(root, state, (s) => void saved.push(s), engine);
    await run(saved, (ms) => page.pass(ms));
    session.destroy();
    Reflect.deleteProperty(globalThis, 'HTMLButtonElement');
  });
}

test('a lone move is shown for a moment, then made', async () => {
  const s = holding([[0, 0, 0], [0, 0, 0]], '2');
  expect(keys(s)).toHaveLength(1);
  await table(s, async (saved, pass) => {
    await pass(1000); // Slow, the default, shows it for a second and a half
    expect(saved).toHaveLength(0);
    await pass(800);
    expect(saved[0].players[0].pawns).toContain(1);
  });
});

test('with more than one move, it waits for the player', async () => {
  const s = holding([[10, 20, 0], [0, 0, 0]], '2');
  expect(keys(s).length).toBeGreaterThan(1);
  await table(s, async (saved, pass) => {
    await pass(6000);
    expect(saved).toHaveLength(0);
  });
});

test('Draw is the only choice, so the card is drawn after the same moment', async () => {
  await table(placed([[10, 20, 0], [0, 0, 0]], '5'), async (saved, pass) => {
    await pass(1000);
    expect(saved).toHaveLength(0);
    await pass(800);
    expect(saved[0].card).toBe('5');
  });
});
