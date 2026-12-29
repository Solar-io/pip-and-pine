// A Playwright Page in a disposable profile. No real saves are allowed here.
import assert from 'node:assert/strict';
const key = 'pip-and-pine:library:1';
const classes = ['checkers', 'dots', 'gomoku', 'tictactoe', 'morris'];
const starters = {
  freecell: ['[data-focus="0-1"]', '[data-focus="8-1"]'],
  spider: ['.pc-action'],
  pyramid: ['.pc-deck'],
  tripeaks: ['.pc-deck'],
  pairs: ['[data-focus="flip-0"]', '[data-focus="flip-1"]'],
  blackjack: ['[data-focus="bj-bet-5"]'],
  lights: ['.ppz-grid button:nth-child(7)'],
  slide: ['.ppz-grid button:enabled'],
  pegs: ['button.ready', 'button.target'],
  mines: ['.ppz-grid button:nth-child(41)'],
  sudoku: ['.ppz-grid button:not(.given)', '.ppz-actions button:first-child'],
  pig: ['.pdi-actions button'],
  shut: ['.pdi-actions button'],
  yacht: ['.py-roll'],
};
export async function expanded(p, url, dir, capture = false) {
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const external = [];
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url());
  });
  const cd = await p.context().newCDPSession(p);
  await cd.send('Network.enable');
  await cd.send('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  });
  await p.setViewportSize({ width: 1380, height: 920 });
  await p.goto(url);
  await p.waitForSelector('.ps-game');
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await read(), null, 'Use a clean storage context');
  const click = (sel) => p.locator(sel).first().click({ timeout: 3500 });
  const tap = (sel) =>
    p
      .locator(sel)
      .first()
      .evaluate((b) => {
        if (b.disabled) throw Error('disabled ' + b.outerHTML.slice(0, 90));
        b.click();
      });
  const snap = (name, fullPage = false) =>
    p.screenshot({ path: `${dir}/${name}.jpg`, quality: 87, animations: 'disabled', fullPage });
  const width = async (w) => {
    await p.setViewportSize({ width: w, height: w < 500 ? 810 : 920 });
  };
  const fit = async (name) => {
    const [w, win] = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert(w <= win + 1, `${name} overflow ${w}/${win}`);
  };
  const mode = async (t) => p.getByRole('button', { name: t, exact: true }).click();
  const tile = (id) => `.ps-game[data-id="${id}"]`;
  const leave = async () => {
    await click('#library');
    await p.waitForSelector('.ps-shelf');
  };
  await snap('home');
  await snap('full', true);
  await fit('home');
  for (const w of [320, 390, 760, 1024, 1380]) {
    await width(w);
    await fit('library');
    if (w === 390) await snap('phone');
  }
  for (const [name, count] of [
    ['Card games', 15],
    ['Board games', 12],
    ['Puzzles', 9],
    ['Dice games', 5],
    ['Tower defense', 3],
    ['Arcade', 10],
    ['Tabletop', 7],
    ['All games', 64],
  ]) {
    await mode(name);
    assert.equal(await p.locator('.ps-game').count(), count, name);
  }
  await p.fill('[type=search]', 'solitaire');
  assert((await p.locator('.ps-game').count()) >= 5);
  await p.fill('[type=search]', 'missing title');
  await click('.pcat-empty button');
  const readIds = () => p.locator('.ps-game').evaluateAll((items) => items.map((t) => t.dataset.id));
  const solo = await readIds();
  await mode('Together');
  const together = await readIds();
  await snap('together');
  assert.equal(together.length, 30);
  for (const id of ['draw', 'holdem', 'stud']) assert(together.includes(id));
  assert.equal(new Set([...solo, ...together]).size, 64);
  console.log('shelves, categories, search and widths OK');
  for (const [kind, ids] of [
    ['together', together],
    ['solo', solo],
  ]) {
    if (kind === 'solo') await mode('Just me');
    for (const id of ids) {
      if (!classes.includes(id) && !(id in starters)) continue;
      if (capture && kind === 'solo' && together.includes(id)) continue;
      console.log('enter', kind, id);
      await width(capture ? 898 : 390);
      await click(tile(id));
      await p.waitForSelector('#play');
      if (!capture) {
        assert(await p.locator('.pp-shot img').evaluate((i) => i.naturalWidth > 0));
        await fit(`${id} preview`);
        await click('#learn');
        assert((await p.locator('.pp-steps li').count()) >= 2);
        await click('#understood');
      }
      await click('#play');
      await p.waitForSelector('#table > *');
      await fit(id);
      const active = async () => (await read()).slots[kind + ':' + id].state;
      const before = await active();
      if (classes.includes(id)) {
        const times = capture ? { checkers: 6, dots: 19, gomoku: 12, morris: 11, tictactoe: 5 }[id] : 1;
        for (let i = 0; i < times; i++) {
          if (!(await p.locator('.st-target').count())) await tap('.st-source');
          const targets = p.locator('.st-target');
          const n = await targets.count();
          if (!n) break;
          const at =
            id === 'gomoku'
              ? Math.floor(n / 2) + [0, -12, 1, -13, 13, 0, 12, 1, -14, 22, 25, -23][i]
              : Math.floor((i * 3 + 1) % n);
          await targets.nth(at).evaluate((b) => b.click());
        }
      } else {
        for (const sel of starters[id]) await tap(sel);
        if (id === 'blackjack') {
          assert.equal(await p.locator('.pd-blackjack .pc-back').count(), 1);
          assert.equal((await active()).hand.bet, 5);
          if (!capture) {
            await tap('[data-focus="bj-stand"]');
            assert.equal(await p.locator('[data-focus="bj-next"]:enabled').count(), 1);
            assert.equal(await p.locator('#rematch:visible').count(), 0);
          }
        }
        if (capture && id === 'yacht') {
          await tap('.pdi-roll button');
          await tap('.pdi-roll button:nth-child(3)');
        }
        if (capture && id === 'pig') {
          for (let i = 0; i < 4; i++) await tap('.pdi-actions button');
        }

        if (capture && id === 'sudoku') {
          assert.notDeepEqual(await active(), before, 'Sudoku entry');
          await tap('#undo');
          await tap('.ppz-grid button.given');
        }
        if (capture && id === 'mines') {
          await tap('.ppz-actions button:nth-child(2)');
          await tap('.ppz-grid button:enabled');
          await tap('.ppz-actions button:first-child');
        }
      }
      if (!(capture && id === 'sudoku'))
        assert.notDeepEqual(await active(), before, `${id} first move`);
      if (capture) {
        await p.mouse.move(0, 0);
        await p.waitForTimeout(180);
        await p
          .locator('#table > *')
          .first()
          .screenshot({ path: `${dir}/${id}.png`, animations: 'disabled' });
      } else {
        if (kind === 'solo' && (classes.includes(id) || id === 'pig' || id === 'yacht')) {
          if (id === 'pig' && !(await active()).seat) await tap('.pdi-actions button:last-child');
          if (id === 'yacht') await tap('button.py-row:enabled');
          if (id === 'checkers' && (await p.locator('.st-target:enabled').count())) await tap('.st-target');
          await p.waitForFunction(() => !!document.querySelector('#table button:enabled, #rematch'), null, {
            timeout: 12000,
          });
        }
        await fit(id);
        await snap(id + '-' + kind);
        await width(320);
        await fit(id);
        await width(390);
        const next = await active();
        const ended = await p.locator('#rematch').count();
        await p.reload();
        await p.waitForSelector('.ps-shelf');
        assert(!(await p.locator('#notice:visible').count()));
        assert.deepEqual(await active(), next, `${id} restored`);
        if (!ended) {
          assert(await p.locator(tile(id)).evaluate((b) => b.classList.contains('ps-saved')));
          await click(tile(id));
          await p.waitForSelector('#table > *');
          assert.deepEqual(await active(), next, `${id} resumed`);
          if (id === 'blackjack') {
            const stacks = await p.locator('.pd-blackjack .pc-stat').textContent();
            await tap('[data-focus="bj-next"]');
            assert.equal(await p.locator('.pd-blackjack .pc-stat').textContent(), stacks);
            assert.equal((await active()).hand, null);
            assert.equal(await p.locator('.pd-blackjack .pc-face').count(), 0);
          }
        } else continue;
      }
      await leave();
    }
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log('All new titles passed', Object.keys((await read()).slots).length, 'slots');
  await p.evaluate((k) => localStorage.removeItem(k), key);
}
