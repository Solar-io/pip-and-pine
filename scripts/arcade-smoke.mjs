import assert from 'node:assert/strict';
const key = 'pip-and-pine:library:1';
export async function cabinets(p, url, dir, ids, capture = false) {
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  });
  const size = (width) => p.setViewportSize({ width, height: width < 500 ? 844 : 940 });
  await size(1380);
  await p.goto(url);
  await p.waitForSelector('.ps-game');
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await read(), null);
  const click = (sel) => p.locator(sel).first().click({ timeout: 4000 });
  const tap = (sel) =>
    p
      .locator(sel)
      .first()
      .evaluate((b) => {
        if (b.disabled) throw Error('disabled ' + b.outerHTML.slice(0, 80));
        b.click();
      });
  const fit = async (id) => {
    const [a, b] = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    assert(a <= b, `${id} ${a} > ${b}`);
  };
  const box = (id) => `.ps-game[data-id="${id}"]`;
  const snap = (name, fullPage = false) =>
    p.screenshot({ path: `${dir}/${name}.jpg`, quality: 90, fullPage, animations: 'disabled' });
  const leave = async () => {
    await click('#library');
    await p.waitForSelector('.ps-game');
  };
  await snap('portal');
  await snap('long', true);
  await click('[data-category="Tower defense"]');
  await snap('towers');
  await fit('towers');
  await click('[data-category="All games"]');
  const pad = async (k) => {
    const b = p.locator(`[data-key="${k}"]`);
    if (await b.count()) {
      await b.click();
      await p.waitForTimeout(70);
    }
  };
  const pointing = async (x, y) => {
    const canvas = p.locator('.arc-stage canvas');
    const r = await canvas.boundingBox();
    const [w, h] = await canvas.evaluate((c) => [c.closest('.arc').dataset.game==='lanes'?660:640, c.height / 2]);
    await p.mouse.click(r.x + (x * r.width) / w, r.y + (y * r.height) / h);
  };
  for (const id of ids) {
    console.log('Testing', id);
    await size(capture ? 970 : 390);
    await click(box(id));
    await p.waitForSelector('#play');
    await fit(id + ' preview');
    if (!capture) {
      assert(await p.locator('.pp-shot img').evaluate((img) => img.naturalWidth > 0));
      await click('#learn');
      assert((await p.locator('.pp-steps li').count()) >= 2);
      await click('#understood');
    }
    await click('#play');
    await p.waitForSelector('#table > *');
    await fit(id);
    const initial = await read();
    const before = initial.slots['solo:' + id];
    if (await p.locator('.arc').count()) {
      if (id === 'lanes' || id === 'quarry') assert(!(await p.locator('.arc-cover').isVisible()), id + ' opens on the board');
      else {
        assert.equal(await p.locator('.arc').getAttribute('data-running'), 'false');
        await click('.arc-cover');
      }
      await p.waitForTimeout(100);
      if (id === 'pinewatch') {
        await pointing(223,323);
        await click('.field-item[aria-label^=Archer]');
        await pointing(354,369);
        await click('.field-item[aria-label^=Ember]');
        await click('.field-wave');
      } else if (id === 'lanes') {
        await pointing(63,120);
        await click('.field-item[aria-label^=Brighter]');
        await click('.field-wave');
      } else if (id === 'quarry') {
        await pointing(205,251);
        await click('.field-item[aria-label^=Mortar]');
        await pointing(313,307);
        await click('.field-item[aria-label^=Cannon]');
        await click('.field-wave');
      } else if (id === 'brook') {
        await pad('up');
        await pad('up');
      } else if (id === 'blocks') {
        await pad('up');
        await pad('down');
        await pad('a');
      } else {
        await p.keyboard.down('ArrowRight');
        await p.keyboard.down('Space');
        await p.waitForTimeout(350);
        await p.keyboard.up('Space');
        await p.keyboard.up('ArrowRight');
      }
      await p.waitForTimeout(
        capture ? (id === 'pinewatch' || id === 'lanes' || id === 'quarry' ? 4000 : 430) : 350,
      );
      if (capture) {
        await p.locator('.arc-stage canvas').screenshot({ path: `${dir}/${id}.png`, animations: 'disabled' });
      } else {
        await snap(id);
        if(await p.locator('.arc-live.arc-defense').count())await click('.arc-pause');
        await click('#how');
        assert.equal(await p.locator('.arc').getAttribute('data-running'), 'false');
        await click('#understood');
        assert(await p.locator('.arc-cover').isVisible());
        await size(320);
        await fit(id);
        await size(390);
        await click('.arc-cover');
        await p.waitForTimeout(240);
        await p.keyboard.press('Escape');
        await p.waitForSelector('.arc-cover:visible');
      }
    } else {
      if (id === 'fleet') {
        await click('#randomize');
        await click('#ready');
        await tap('.pf-target button:enabled');
        await p.waitForTimeout(750);
      }
      if (id === 'peaks') await click('.py-roll');
      if (id === 'farkle') await click('.fk .pdi-actions button');
      if (id === 'chess') {
        await tap('[data-spot="e2"]');
        await tap('[data-spot="e4"]');
        await p.waitForTimeout(1000);
      }
      if (id === 'backgammon') {
        await click('[data-action="roll"]');
        await p.waitForTimeout(1700);
      }
      if (id === 'mahjong') {
        await click('#table .cl-action');
        await tap('.cl-suggest[aria-pressed=false]');
      }
      if (id === 'cove') await tap('[data-cell="0"]');
      if (id === 'jewels') {
        await tap('[data-cell="1"]');
        await tap('[data-cell="8"]');
      }
      if (id === 'orchard') {
        for (let i = 0; i < 5; i++) await tap(`[data-cell="${i}"]`);
        await tap('.pt-pick');
      }
      if (['draw', 'holdem', 'stud'].includes(id)) {
        await tap('[data-focus="check"]');
        await p.waitForTimeout(760);
        if (await p.locator('[data-focus="call"]:enabled').count()) {
          await tap('[data-focus="call"]');
          await p.waitForTimeout(700);
        }
      }
      if (id === 'color') {
        const cards = before.state.deal, top = cards[12];
        const legal = cards.slice(0, 6).find(c => c >= 36 || Math.floor(c/9) === Math.floor(top/9) || c%9 === top%9);
        await tap(legal === undefined ? '[data-focus="draw"]' : `[data-focus="play-${legal}"]`);
        if (await p.locator('.dl-swatch').count()) await tap('.dl-swatch');
        await p.waitForTimeout(800);
      }
      if (capture) {
        await p
          .locator('#table > *')
          .first()
          .screenshot({ path: `${dir}/${id}.png`, animations: 'disabled' });
      } else {
        await snap(id);
        await size(320);
        await fit(id);
        await size(390);
      }
    }
    await leave();
    const state = (await read()).slots['solo:' + id];
    assert.notDeepEqual(before.state, state.state, `${id} did not advance`);
    if (!capture) {
      await p.reload();
      await p.waitForSelector('.ps-game');
      assert.equal(await p.locator('#notice:visible').count(), 0);
      assert.deepEqual((await read()).slots['solo:' + id], state);
      assert(await p.locator(box(id)).evaluate((b) => b.classList.contains('ps-saved')));
      await click(box(id));
      await p.waitForSelector('#table > *');
      if (await p.locator('.arc').count()) assert(await p.locator('.arc-cover').isVisible());
      await leave();
    }
    assert.deepEqual(errors, []);
  }
  console.log('passed offline', ids.length);
}
