import assert from 'node:assert/strict';
// Pass a fresh touch-enabled page. Exercise the real browser, including the
// unsupported-fullscreen path without changing any production feature flags.
export async function mobile(p, url, dir) {
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const tap = (sel) => p.locator(sel).first().tap();
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(100);
  };
  const enter = async (id) => {
    await tap(`[data-id="${id}"]`);
    await tap('#play');
    await p.waitForSelector('#table > *');
  };
  const home = async () => {
    await tap('#library');
    await p.waitForSelector('.ps-shelf');
    assert(
      await p.evaluate(
        () => !document.fullscreenElement && !document.documentElement.classList.contains('pp-focus'),
      ),
    );
  };
  const snapshot = (name) => p.screenshot({ path: `${dir}/${name}.jpg`, quality: 94 });
  const fit = async (label) => {
    const issues = await p.evaluate(() => {
      const issues = [];
      if (document.documentElement.scrollWidth > innerWidth) issues.push('horizontal overflow');
      for (const el of document.querySelectorAll(
        '#fullscreen, #music, #sound, .arc-pause, .arc-pad button, .field-wave, .field-wheel button, .arc-stage canvas',
      )) {
        const b = el.getBoundingClientRect();
        if (!b.width || el.disabled) continue;
        if (b.x < -1 || b.right > innerWidth + 1 || b.y < -1 || b.bottom > innerHeight + 1)
          issues.push(
            `${el.id || el.textContent} outside: ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`,
          );
        if (el instanceof HTMLButtonElement && (b.width < 40 || b.height < 40))
          issues.push('small ' + el.textContent);
      }
      return issues;
    });
    assert.deepEqual(issues, [], label + ': ' + issues.join('; '));
  };
  await resize(390, 844);
  await enter('rally');
  assert(await p.locator('.arc-rotate').isVisible(), 'portrait suggests rotating the race');
  await snapshot('rotate');
  assert.equal(await p.locator('#fullscreen').count(), 1, 'full-screen control available');
  await tap('#fullscreen');
  await p.waitForSelector('html.pp-focus');
  const native = await p.evaluate(() => !!document.fullscreenElement);
  console.log('native entry', native);
  await tap('.arc-cover');
  await fit('vertical race');
  await snapshot('race-portrait');
  await resize(844, 390);
  await p.waitForSelector('.arc-cover:visible');
  assert(!(await p.locator('.arc-rotate').isVisible()));
  await tap('.arc-cover');
  await fit('horizontal race');
  await snapshot('race-landscape');
  await tap('.arc-pause');
  await tap('#how');
  await p.waitForSelector('dialog[open]');
  await tap('#understood');
  await tap('#fullscreen');
  await p.waitForSelector('html:not(.pp-focus)');
  if (native) await p.waitForFunction(() => !document.fullscreenElement);
  await resize(390, 844);
  await home();
  await p.evaluate(() =>
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      value: undefined,
      configurable: true,
    }),
  );
  await enter('brook');
  assert.equal(await p.locator('.arc-rotate').count(), 0);
  await tap('#fullscreen');
  await tap('.arc-cover');
  assert.equal(await p.evaluate(() => document.fullscreenElement), null);
  assert.equal(await p.locator('#fullscreen').getAttribute('aria-pressed'), 'true');
  await fit('fallback');
  const cdp = await p.context().newCDPSession(p);
  const swipe = async (dx, dy) => {
    const b = await p.locator('.arc-stage canvas').boundingBox();
    const x = b.x + b.width / 2,
      y = b.y + b.height / 2;
    for (const [type, points] of [
      ['touchStart', [{ x, y }]],
      ['touchMove', [{ x: x + dx, y: y + dy }]],
      ['touchEnd', []],
    ])
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  };
  await swipe(72, 0);
  await p.waitForTimeout(480);
  await tap('.arc-pause');
  const hop = await p.evaluate(
    () => JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:brook'].state,
  );
  assert.equal(hop.x, 260, 'one right swipe produces one hop');
  await home();
  await resize(320, 568);
  await enter('quarry'); // Pinewatch opens its own campaign: see passes-smoke
  await tap('#fullscreen');
  await tap('.arc-cover');
  await fit('small defense');
  await snapshot('tower-small');
  await resize(667, 375);
  await p.waitForSelector('.arc-cover:visible');
  await tap('.arc-cover');
  await fit('horizontal defense');
  await snapshot('tower-wide');
  await tap('.arc-pause');
  await home();
  await resize(375, 667);
  await enter('tictactoe');
  await tap('#fullscreen');
  await tap('[data-spot="0"]');
  await p.waitForSelector('[data-piece="2"]');
  await tap('#new');
  await tap('#yes');
  assert.equal(await p.locator('#fullscreen').getAttribute('aria-pressed'), 'true');
  await snapshot('board');
  await home();
  assert.deepEqual(errors, []);
  console.log('full screen, exit, fallback, touch swipe, rematch, home passed');
}
