import { expect, test } from 'bun:test';
import { onPage } from './harbor-dom';
import { pebbleDash as game } from '../src/pebble/game';
import { settled } from '../src/pebble/view';
import { engine } from '../src/pebble/engine';
import type { State } from '../src/pebble/types';

for (const mode of ['solo', 'together'] as const)
  test(`${mode}: a whole match on the fake page, saved before it plays`, () =>
    onPage(async (page, root) => {
      const saves: { s: State; done: boolean }[] = [];
      let s = game.initial(mode) as State;
      const live = game.mountSession!(root, s, (snap, done) => { s = structuredClone(snap) as State; expect(game.valid(s, mode)).toBe(true); saves.push({ s, done }); });
      if (mode === 'together') for (const c of ['Otter', 'Snail']) page.button(c).click();
      page.button('Start the race').click();
      expect(s.stage).toBe('roll');
      let guard = 0;
      while (s.stage !== 'done' && guard++ < 3000) {
        const all = page.body.all();
        const dome = all.find((n) => n.has('pb-dome'))!;
        const can = all.find((n) => n.has('pb-can') && !n.disabled);
        const before = saves.length;
        if (!dome.disabled) dome.click(); else if (can) can.click();
        else { const skip = all.find((n) => n.textContent.startsWith('Skip') && n.tag === 'button'); if (skip) skip.click(); await page.pass(200); continue; }
        expect(saves.length).toBe(before + 1); // at once, before any frame
      }
      for (let i = 0; i < 200 && !saves.at(-1)!.done; i++) await page.pass(200);
      expect(saves.at(-1)!.done).toBe(true);
      expect(saves.filter((x) => x.done).length).toBe(1);
      live.destroy();
      expect(root.children.length).toBe(0);
      const card = settled(root, s, () => {});
      expect(page.body.textContent).toContain('won the');
      card?.destroy();
    }));
test('settled setup and mid-match', () => onPage((page, root) => {
  let sent: any; settled(root, engine.create('solo'), (a) => (sent = a)); page.button('Start the race').click();
  expect(sent.type).toBe('begin'); expect(engine.problem(engine.create('solo'), sent)).toBe(null);
  const s = engine.act(engine.create('solo'), sent).state; const v = settled(root, s, () => {}); expect(page.body.textContent).toContain('Your turn'); v?.destroy();
}));
