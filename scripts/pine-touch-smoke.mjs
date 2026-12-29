// Caller supplies a fresh offline Playwright page and its CDP session. Only
// synthetic v1 saves; after import all moves go through the rendered controls.
import assert from 'node:assert/strict';

function positions() {
  // A repeatable mixed deck keeps sample positions varied across the table.
  const deck = () => Array.from({ length: 52 }, (_, i) => (i * 23 + 17) % 52);
  const up = [[6, 31, 4], [20], [0], [19], [15], [24], [30]];
  const rest = deck().filter(i => !up.flat().includes(i) && i !== 42);
  const columns = up.map((cards, i) => ({ up: cards, down: rest.splice(0, i) }));
  const freecell = [...up.map(a => a.slice()), [], ...Array.from({ length: 8 }, () => [])];
  deck().filter(i => !up.flat().includes(i)).forEach((n, i) => freecell[i % 8].unshift(n));
  const shown = [[6, 5, 4], [7], [3], [10], [11], [5], [8], [4], [9], [1]];
  const stock = Array.from({ length: 104 }, (_, i) => i % 13);
  for (const n of shown.flat()) stock.splice(stock.indexOf(n), 1);
  const cols = shown.map((cards, i) => ({ shown: cards, hidden: stock.splice(0, i < 2 ? 5 : 4) }));
  const golf = deck().filter(i => i !== 5 && i !== 4);
  golf.splice(4, 0, 4);
  const hill = (start, cards) => {
    const deal = deck().filter(n => !cards.includes(n));
    deal.splice(start, 0, ...cards);
    return { deal, plays: [] };
  };
  const states = {
    klondike: { columns, stock: rest, waste: [42], homes: [[], [], [], []] },
    freecell, spider: { cols, stock, sets: 0 },
    golf: { columns: up.map(() => golf.splice(0, 5)), stock: golf, waste: [5] },
    pyramid: hill(21, [3, 21, 12, 1, 6, 28, 44, 10]),
    tripeaks: hill(18, [6, 5, 4, 0, 11, 15, 10, 42, 50, 26, 7]),
    mines: { bombs: [], open: [], flags: [], flagging: false },
  };
  const slots = {};
  for (const [id, state] of Object.entries(states)) slots[`solo:${id}`] = { at: 1, past: [], state };
  return { format: 'pip-and-pine/1', mode: 'solo', slots };
}

export async function gestures(p, dir, { phone, capture, cdp, legacy }) {
  const book = positions();
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('pip-and-pine:library:1')));
  const hit = selector => phone ? p.tap(selector) : p.click(selector);
  const key = async selector => { await p.focus(selector); await p.keyboard.press('Enter'); };
  const focus = id => `[data-focus="${id}"]`;
  const card = i => focus(`card-${i}`);
  const cell = i => `.ppz-grid button:nth-child(${i + 1})`;
  const home = async () => { await hit('#library'); await p.waitForSelector('.ps-shelf'); };
  const open = async id => {
    await hit(`.ps-game[data-id="${id}"]`);
    await p.waitForSelector('#table > *');
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(await p.locator('.pc-drag-layer, .pc-origin, .pc-legal').count(), 0);
  };
  const shot = async id => {
    if (!phone) await p.mouse.move(1, 1);
    await p.locator('#table > *').screenshot({ path: `${dir}/${id}.png`, animations: 'disabled' });
  };
  const center = async selector => {
    const b = await p.locator(selector).boundingBox();
    assert(b, selector);
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    assert(await p.evaluate(({ x, y, selector }) => {
      const hit = document.elementFromPoint(x, y);
      return !!hit?.closest(selector) || (hit?.matches('.ppz-grid') && document.querySelector(selector)?.matches('.flag:disabled'));
    }, { x, y, selector }),
      `unreachable ${selector} at ${x},${y}`);
    return { x, y };
  };
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints });
  const start = async a => {
    if (phone) return touch('Start', a);
    await p.mouse.move(a.x, a.y); await p.mouse.down();
  };
  const move = b => phone ? touch('Move', b) : p.mouse.move(b.x, b.y);
  const end = async () => {
    if (phone) await touch('End'); else await p.mouse.up();
    await p.waitForTimeout(55);
  };
  const abort = async () => {
    if (phone) await touch('Cancel'); else { await p.keyboard.press('Escape'); await end(); }
  };
  const blur = () => p.evaluate(() => window.dispatchEvent(new Event('blur')));
  const drag = async (source, target, count = 1, interrupt = '') => {
    const a = await center(source), b = await center(target);
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const before = await p.locator(target).getAttribute('aria-label');
    await start(a); await move(mid);
    const overlay = p.locator('.pc-lift');
    await overlay.waitFor({ state: 'visible' });
    assert.equal(await overlay.locator('.pc-face').count(), count);
    const box = await overlay.boundingBox();
    await move(b);
    await p.waitForFunction(({ x, y }) => {
      const r = document.querySelector('.pc-lift')?.getBoundingClientRect();
      return r && Math.abs(r.x - x) < 2 && Math.abs(r.y - y) < 2;
    }, { x: box.x + b.x - mid.x, y: box.y + b.y - mid.y });
    assert.equal(await p.locator(target).getAttribute('aria-label'), before);
    assert.equal(await p.locator('.pc-legal, [aria-label^="Move to "]').count(), 0);
    if (interrupt === 'cancel') await abort();
    else if (interrupt === 'reload') { await p.reload(); await end(); }
    else {
      if (interrupt === 'blur') await blur();
      if (interrupt === 'scroll') await p.evaluate(() => window.dispatchEvent(new Event('scroll')));
      await end();
    }
    assert.equal(await p.locator('.pc-drag-layer, .pc-origin, .pc-selected').count(), 0);
  };
  assert.equal(await read(), null);
  assert.equal(await p.evaluate(() => navigator.onLine), false);
  const load = async data => {
    await hit('.ps-settings');
    await p.setInputFiles('#pick', { name: 'tables.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
    await hit('#yes');
    assert.deepEqual(await read(), data);
  };
  if (!capture) {
    for (const slot of Object.keys(book.slots)) {
      const id = slot.slice(5);
      await hit(`.ps-game[data-id="${id}"]`);
      await p.waitForFunction(() => document.querySelector('.pp-shot img')?.naturalWidth > 0);
      await hit('#learn');
      assert.match(await p.locator('dialog').innerText(), id === 'mines' ? /hold/i : /drag/i);
      await hit('#understood');
      await hit('#play');
      await home();
    }
  }
  if (legacy) {
    await load(legacy);
    book.slots = { ...legacy.slots, ...book.slots };
    console.log('imported old library', Object.keys(legacy.slots).length);
  }
  await load(book);
  const tables = [
    ['klondike', focus('0-3'), focus('1-1'), 3, s => s.columns[1].up.join() === '20,6,31,4'],
    ['freecell', focus('0-3'), focus('1-1'), 3, s => s[1].slice(-4).join() === '20,6,31,4'],
    ['spider', '[data-stack="0-0"]', '[data-stack="1-0"]', 3, s => s.cols[1].shown.join() === '7,6,5,4'],
    ['golf', focus('g0'), '.pc-discard', 1, s => s.waste.join() === '5,4'],
    ['pyramid', card(21), card(22), 1, s => s.plays[0].join() === '21,22'],
    ['tripeaks', card(18), card(28), 1, s => s.plays[0].join() === '18'],
  ];
  for (const [id, from, to, n, check] of tables) {
    const saved = async () => (await read()).slots[`solo:${id}`];
    const original = book.slots[`solo:${id}`];
    await open(id);
    if (!capture) {
      await drag(from, '.pc-status', n);
      assert.deepEqual(await saved(), original);
      if (id === 'klondike') {
        for (const stop of ['cancel', 'blur', 'scroll', 'reload']) {
          await drag(from, to, n, stop);
          if (stop === 'reload') await open(id);
          assert.deepEqual(await saved(), original);
        }
        await drag(from, focus('3-1'), n); // rank doesn't fit
        assert.deepEqual(await saved(), original);
        await hit(from); await hit(from);
        assert.deepEqual(await saved(), original);
      }
    }
    await drag(from, to, n);
    const changed = await saved();
    assert(check(changed.state), id);
    assert.deepEqual(changed.past, [original.state]);
    await shot(id);
    if (!capture) {
      await p.reload(); await open(id);
      assert.deepEqual(await saved(), changed);
      await hit('#undo');
      assert.deepEqual((await saved()).state, original.state);
      const play = phone ? hit : key;
      await play(from);
      if (n > 1 || id === 'pyramid') await play(to);
      assert.deepEqual((await saved()).state, changed.state, `${id} tap/key`);
      await hit('#undo');
      if (id === 'freecell') {
        if (phone) {
          const size = p.viewportSize();
          await p.setViewportSize({ width: size.width, height: 300 });
          const a = await center('.pc-status');
          await start(a);
          for (const dy of [15, 40, 70, 90]) await move({ x: a.x, y: a.y - dy });
          await end();
          await p.waitForFunction(() => scrollY > 0);
          assert.deepEqual((await saved()).state, original.state);
          await p.setViewportSize(size);
          await p.evaluate(() => scrollTo(0, 0));
          await p.waitForTimeout(150);
        }
        await drag(focus('0-1'), focus('8-1'));
        assert.deepEqual((await saved()).state[8], [4]);
      } else if (id === 'klondike') {
        await drag(focus('2-1'), focus('8-1'));
        await drag(focus('7-1'), focus('6-1'));
        assert.deepEqual((await saved()).state.homes[0], [0]);
        assert.deepEqual((await saved()).state.columns[6].up, [30, 42]);
      } else if (id === 'pyramid') {
        await drag(card(23), '.pd-kings');
        await hit('.pc-deck'); await drag(card(28), card(24));
        assert.deepEqual((await saved()).state.plays, [[23], 'draw', [28, 24]]);
      } else if (id === 'tripeaks') {
        await drag(card(18), card(28)); await drag(card(19), card(18));
        assert.deepEqual((await saved()).state.plays, [[18], [19]]);
      }
    }
    console.log(id, 'ok');
    await home();
  }
  await open('mines');
  const field = async () => (await read()).slots['solo:mines'].state;
  const initial = await field();
  const hold = async (selector, stop = '') => {
    const a = await center(selector);
    await start(a);
    if (stop === 'cancel') await abort();
    if (stop === 'blur') await blur();
    if (stop === 'background') {
      // Focus emulation can keep an automated tab visible even when frozen.
      // Deliver the hidden signal to the live host, not directly to a game.
      await p.evaluate(() => {
        Object.defineProperty(document, 'hidden', { value: true, configurable: true });
        try { document.dispatchEvent(new Event('visibilitychange')); }
        finally { delete document.hidden; }
      });
    }
    if (stop === 'away') { await move(await center(cell(42))); await move(a); }
    if (stop === 'slop') await move({ x: a.x + 2, y: a.y - 2 });
    await p.waitForTimeout(680);
    if (stop !== 'cancel') await end();
  };
  if (!capture) {
    for (const stop of ['cancel', 'blur', 'away', 'background']) {
      await hold(cell(40), stop);
      assert.deepEqual(await field(), initial, `mines ${stop}`);
    }
    await hold(cell(40), 'slop');
    assert.deepEqual(await field(), { ...initial, flags: [40] });
    await p.reload(); await open('mines');
    await hold(cell(40));
    assert.deepEqual(await field(), initial);
    const flag = '.ppz-actions button:last-child';
    await key(flag); await key(cell(40));
    assert.deepEqual(await field(), { ...initial, flags: [40], flagging: true });
    await hold(cell(40));
    assert.deepEqual(await field(), { ...initial, flagging: true });
    await hit(cell(40)); await hit(cell(40)); await hit('.ppz-actions button:first-child');
    assert.deepEqual(await field(), initial);
  }
  await hold(cell(2));
  await hit(cell(40));
  const dug = await field();
  assert.deepEqual(dug.flags, [2]);
  assert(dug.open.includes(40) && !dug.open.includes(2) && !dug.bombs.includes(40));
  await shot('mines');
  console.log('mines ok');
  if (capture) return;
  await home();
  const played = await read();
  await hit('.ps-settings');
  const downloading = p.waitForEvent('download');
  await hit('#backup');
  const stream = await (await downloading).createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const backup = JSON.parse(Buffer.concat(chunks).toString());
  assert.deepEqual(backup, played);
  await p.evaluate(() => localStorage.removeItem('pip-and-pine:library:1'));
  await p.reload();
  assert.equal(await read(), null);
  await load(backup);
  console.log('export, wipe, import incl. hill history ok');
}


// Start with a clean shelf and a fresh profile. Use the real mode picker before digging.
export async function mineLevels(p, dir, phone) {
  const hit = (selector) => p.locator(selector).first()[phone ? 'tap' : 'click']();
  const open = () => hit('[data-id="mines"]');
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:mines'].state);
  if (phone) await p.setViewportSize({ width: 320, height: 568 });
  await open();
  await hit('#play');
  for (const count of [10, 14, 18]) {
    if (count !== 10) {
      await hit('#new');
      await hit('#yes');
    }
    const option = `[data-mines="${count}"]`;
    if (phone) await hit(option);
    else await p.locator(option).press('Enter');
    assert.equal(await p.locator(option).getAttribute('aria-pressed'), 'true');
    assert.equal((await saved()).mineCount ?? 10, count);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (phone) {
      const bounds = await p.locator('.ppz-mines').boundingBox();
      assert(bounds.y + bounds.height <= 568, `Dig and Flag must fit: ${JSON.stringify(bounds)}`);
      assert((await p.locator('.pp-heading h1').boundingBox()).height < 30, 'avoid a split title');
    }
    await p.screenshot({path: `${dir}/mine-${count}.png`});
    await p.reload();
    await open();
    assert.equal(await p.locator(option).getAttribute('aria-pressed'), 'true');
    await hit('.ppz-grid button:nth-child(41)');
    const s = await saved();
    assert.equal(s.bombs.length, count);
    assert.equal(await p.locator('.ppz-mine-levels').count(), 0);
    for (const i of [30,31,32,39,40,41,48,49,50]) assert(s.open.includes(i));
    await p.reload();
    await open();
    assert.deepEqual(await saved(), s);
    assert.equal(await p.locator('.ppz-mine-levels').count(), 0);
    if (count === 14) await p.locator('.ppz-mines').screenshot({path: `${dir}/mines.png`});
  }
  console.log('Mines: all three densities, keyboard/touch choice, locked opening and reload');
}
