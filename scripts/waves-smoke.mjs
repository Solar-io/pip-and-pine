import assert from 'node:assert/strict';

// Fresh offline page. Use wall-clock measurements: 2× combat must not speed up planning.
export async function waves(p, dir, phone = false) {
  const click = async (sel) => (phone ? p.locator(sel).first().tap() : p.locator(sel).first().click());
  const shot = (name) => p.screenshot({ path: `${dir}/${name}.png` });
  const auto = p.locator('.field-auto');
  const wave = p.locator('.field-wave');
  const board = p.locator('.arc-stage canvas');
  for (const id of ['quarry', 'pinewatch', 'lanes']) {
    const width = phone ? (id === 'quarry' ? 568 : 844) : 1300;
    const height = phone ? (id === 'quarry' ? 320 : 390) : 860;
    await p.setViewportSize({ width, height });
    await click(`[data-id=${id}]`);
    await click('#play');
    await click('.arc-cover');
    const b = await board.boundingBox();
    console.log(id, 'play area', b);
    await shot(`${id}-ready`);
    if (!phone) {
      assert(
        b.width < width - 100 && b.height < height - 50 && (await p.locator('#fullscreen').isVisible()),
        'desktop starts windowed',
      );
      await click('#fullscreen');
      await p.waitForSelector('html.pp-focus');
      await p.waitForTimeout(350);
      assert((await board.boundingBox()).width >= width - 2, 'desktop expands');
      await shot(`${id}-full`);
      await click('.field-exit');
      await p.waitForSelector('html:not(.pp-focus)');
      await p.waitForTimeout(250);
      assert(Math.abs((await board.boundingBox()).width - b.width) < 2, 'window size restored');
    } else assert(b.width >= width - 1);
    assert.equal(await auto.getAttribute('aria-pressed'), 'false');
    await click('.arc-pace');
    if (id === 'pinewatch') {
      await click('.field-auto');
      await p.waitForTimeout(250);
      assert(!(await p.locator('.wave-count').isVisible()), 'wait for first tower');
      const r = await board.boundingBox();
      const pos = { x: (r.width * 223) / 640, y: (r.height * 323) / 504 };
      if (phone) await board.tap({ position: pos });
      else await board.click({ position: pos });
      await click('.field-item[aria-label^=Archer]');
      await p.waitForSelector('.wave-count');
      await click('.field-auto');
    }
    if (id === 'quarry') {
      // Without a defense all five scouts escape, and there is no next wave.
      const r = await board.boundingBox();
      const pos = { x: (r.width * 205) / 640, y: (r.height * 251) / 510 };
      if (phone) await board.tap({ position: pos });
      else await board.click({ position: pos });
      await click('.field-item[aria-label^=Cannon]');
      await click('.field-auto');
      await p.waitForSelector('.wave-count');
      await p.waitForTimeout(1150);
      await click('.field-auto');
      assert(!(await p.locator('.wave-count').isVisible()));
      await p.waitForTimeout(4200);
      assert.match(await wave.innerText(), /1/);
      assert.match(await p.locator('.arc-hud strong').textContent(), /Wave 0/);
    }
    if (id !== 'quarry') {
      await click('.field-wave');
      await p.waitForTimeout(1150);
      await shot(`${id}-attack`);
      await click('.field-auto');
      assert(!(await p.locator('.wave-count').isVisible()), 'never countdown in combat');
      await p.waitForSelector('.wave-count', { timeout: 35000 });
    } else await click('.field-auto');
    await p.waitForSelector('.wave-count');
    const start = Date.now();
    await shot(`${id}-countdown`);
    if (id === 'quarry') {
      await p.waitForTimeout(1300);
      await click('.arc-pause');
      await p.waitForTimeout(4100);
      await click('.arc-cover');
      assert(await p.locator('.wave-count').isVisible(), 'pause cannot consume countdown');
    }
    await p.waitForSelector('.wave-count', { state: 'hidden', timeout: 7500 });
    const elapsed = Date.now() - start;
    console.log(id, 'countdown (including pause)', elapsed);
    assert(elapsed >= (id === 'quarry' ? 8800 : 4750));
    assert.match(
      await p.locator('.arc-hud strong').textContent(),
      id === 'quarry' ? /Wave 1/ : /(Wave|Night) 2/,
    );
    await p.waitForTimeout(1450);
    await shot(`${id}-next`);
    await click('.field-auto');
    if (id === 'quarry') {
      await p.waitForFunction(() => document.querySelector('.field-wave')?.textContent.includes('2'), null, {
        timeout: 24000,
      });
      await p.waitForTimeout(5200);
      assert.match(
        await p.locator('.arc-hud strong').textContent(),
        /Wave 1/,
        'manual waits after a completed wave',
      );
      await click('.field-wave');
      assert.match(await p.locator('.arc-hud strong').textContent(), /Wave 2/);
    }
    await click('.arc-pause');
    await click('#library');
  }
}
