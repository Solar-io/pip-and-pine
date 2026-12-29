import { expect, test } from 'bun:test';
import { SETS } from '../src/harbor/board';
import { harborHouses } from '../src/harbor/game';
import type { State } from '../src/harbor/types';
import { mountHarbor } from '../src/harbor/view';
import { speed } from '../src/harbor/view/speed';
import { type Node, onPage } from './harbor-dom';
import { engine, faces, game, own } from './harbor-kit';

const KEY = 'pip-and-pine:harbor-speed';
const turn = () => {
  const s = own(game(4), 0, ...SETS[3]);
  s.stage = 'roll';
  return s;
};

test('Escape closes Properties after a mouse click has built a house', () =>
  onPage((page, root) => {
    const session = mountHarbor(root, turn(), () => {}, engine);
    page.button('Build').click();
    const sheet = () => page.body.querySelector('.hh-sheet');
    const add = page.body.querySelector('button[data-key="build16"]')!;
    expect(add.textContent).toBe('Add house$100');
    add.click();
    // Keel Road is now ahead of the others, so the button that had the focus is gone.
    expect(page.body.querySelector('button[data-key="build16"]')).toBeNull();
    expect(page.body.querySelector('button[data-key="sell16"]')).not.toBeNull();
    expect(sheet()!.contains(page.activeElement)).toBe(true);
    page.press('Escape');
    expect(sheet()).toBeNull();
    session.destroy();
  }));

test('a button that is still there keeps the focus when Properties redraws', () =>
  onPage((page, root) => {
    const s = turn();
    for (const i of SETS[3]) s.lots[i].houses = 1;
    s.lots[16].houses = 0;
    const session = mountHarbor(root, s, () => {}, engine);
    page.button('Build').click();
    page.body.querySelector('button[data-key="build16"]')!.click();
    expect(page.activeElement.dataset.key).toBe('build16');
    session.destroy();
  }));

const pressed = (root: Node) => root.querySelectorAll('button').filter((b) => b.attributes['aria-pressed'] === 'true').map((b) => b.textContent);

test('Settings offers the speed: Slow until the player picks another, which is kept', () =>
  onPage((page, root) => {
    const at = root as unknown as Node;
    expect(speed()).toBe(1.5);
    harborHouses.preferences!(root);
    expect(at.querySelectorAll('button').map((b) => b.textContent)).toEqual(['Slow', 'Normal', 'Fast']);
    expect(pressed(at)).toEqual(['Slow']);
    expect(page.store.has(KEY)).toBe(false); // looking is not choosing
    page.button('Fast').click();
    expect(pressed(at)).toEqual(['Fast']);
    expect(page.store.get(KEY)).toBe('0.45');
    for (const [kept, rate, name] of [['1', 1, 'Normal'], ['1.5', 1.5, 'Slow'], ['0.45', 0.45, 'Fast'], ['9', 1.5, 'Slow']] as const) {
      page.store.set(KEY, kept);
      expect(speed()).toBe(rate);
      harborHouses.preferences!(root);
      expect(pressed(at)).toEqual([name]);
    }
  }));

test('while a turn plays the card offers only Skip, and a new speed changes the wait, not the match', async () => {
  const waited: number[] = [];
  for (const pick of [undefined, 'Fast'])
    await onPage(async (page, root) => {
      const saves: State[] = [];
      const settings = page.createElement('div');
      page.body.append(settings);
      const session = mountHarbor(root, turn(), (next) => saves.push(structuredClone(next)), engine);
      const { random } = Math;
      Math.random = faces(2, 3); // to North Ferry, which is for sale
      try {
        page.button('Roll the dice').click();
      } finally {
        Math.random = random;
      }
      const acts = () => page.body.querySelector('.hh-acts')!.querySelectorAll('button').map((b) => b.textContent);
      expect(acts()).toEqual(['Skip']);
      expect(saves).toHaveLength(1);
      if (pick) {
        session.pause();
        await page.pass(3000);
        expect(acts()).toEqual(['Skip']); // held, as behind the app's window
        harborHouses.preferences!(settings as unknown as HTMLElement);
        page.button(pick).click();
        (root as unknown as Node).fire('pointerdown'); // and going again
      }
      let ms = 0;
      while (acts()[0] === 'Skip' && ms < 30_000) {
        await page.pass(50);
        ms += 50;
      }
      expect(acts()[0]).toBe('Buy for $200leaves you $1,300');
      expect(saves).toHaveLength(1); // the roll was saved once, before it played
      waited.push(ms);
      session.destroy();
    });
  expect(waited[1]).toBeLessThan(waited[0]);
});
