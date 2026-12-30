import assert from 'node:assert/strict';

// Fresh offline page. Use wall-clock measurements: 2× combat must not speed up planning.
// One Start begins a game; the next waves follow by themselves until Auto is turned off.
export async function waves(p, dir, phone = false) {
  const click = async (sel) => (phone ? p.locator(sel).first().tap() : p.locator(sel).first().click());
  const shot = (name) => p.screenshot({ path: `${dir}/${name}.png` });
  const auto = p.locator('.field-auto');
  const wave = p.locator('.field-wave');
  const count = p.locator('.wave-count');
  const status = p.locator('.arc-hud strong');
  const board = p.locator('.arc-stage canvas');
  for (const [id, wait, build, at] of [
    ['quarry', 10, /Cannon/, [205 / 640, 251 / 510]],
    ['lanes', 5, /Brighter/, [0.22, 0.46]],
  ]) {
    const width = phone ? (id === 'quarry' ? 568 : 844) : 1300;
    const height = phone ? (id === 'quarry' ? 320 : 390) : 860;
    await p.setViewportSize({ width, height });
    await click(`[data-id=${id}]`);
    await click('#play');
    await p.waitForSelector('.arc-live');
    assert(!(await p.locator('.arc-cover').isVisible()), 'a new game opens on the board');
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
    assert.equal(await auto.getAttribute('aria-pressed'), 'true');
    await click('.arc-pace');
    const r = await board.boundingBox();
    const position = { x: r.width * at[0], y: r.height * at[1] };
    if (phone) await board.tap({ position });
    else await board.click({ position });
    const pick = p.locator('.field-wheel').getByRole('button', { name: build });
    if (phone) await pick.tap();
    else await pick.click();
    // Building is not starting: the first wave waits for the player.
    await p.waitForTimeout(wait * 1000 + 700);
    assert(!(await count.isVisible()), 'nothing counts before Start');
    assert.match(await wave.innerText(), /Start/);
    assert.match(await status.textContent(), /(Wave|Night) 1/);
    await click('.field-wave');
    await p.waitForTimeout(1150);
    await shot(`${id}-attack`);
    assert(!(await count.isVisible()), 'never countdown in combat');
    await count.waitFor({ timeout: 40000 });
    const start = Date.now();
    await shot(`${id}-countdown`);
    await p.waitForTimeout(1300);
    await click('.arc-pause');
    await p.waitForTimeout(4100);
    await click('.arc-cover');
    assert(await count.isVisible(), 'pause cannot consume countdown');
    await count.waitFor({ state: 'hidden', timeout: wait * 1000 + 1500 });
    const elapsed = Date.now() - start;
    console.log(id, 'countdown (including pause)', elapsed);
    assert(elapsed >= (wait + 4) * 1000 - 400);
    assert.match(await status.textContent(), /(Wave|Night) 2/);
    await p.waitForTimeout(1450);
    await shot(`${id}-next`);
    // Turned off, the game waits for Start again.
    await click('.field-auto');
    if (id === 'quarry') {
      await p.waitForFunction(() => /Start/.test(document.querySelector('.field-wave')?.textContent), null, {
        timeout: 40000,
      });
      const rest = await status.textContent();
      await p.waitForTimeout(wait * 1000 + 700);
      assert(!(await count.isVisible()));
      assert.equal(await status.textContent(), rest, 'manual waits after a completed wave');
      assert.match(await wave.innerText(), /Start/);
    }
    await click('.arc-pause');
    // The choice is the player's, on this device: the other game opens with it too.
    await p.reload();
    await click(`[data-id=${id === 'quarry' ? 'lanes' : 'quarry'}]`);
    await click('#play');
    await p.waitForSelector('.arc-live');
    assert.equal(await auto.getAttribute('aria-pressed'), 'false', 'Auto stays off in the next game');
    await p.evaluate(() => localStorage.clear());
    await p.reload();
  }
}
