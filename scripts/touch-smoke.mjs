import assert from 'node:assert/strict';

// Use touch events from Chromium, not constructed PointerEvents. Verify a change
// in the saved game, not just the pressed styling of an on-screen button.
export async function touch(p, url, dir) {
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  const tap = (sel) => p.locator(sel).first().tap();
  const finger = async (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const center = async (selector, id = 1) => {
    const b = await p.locator(selector).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  };
  const cases = {
    brook: (s) => s.x === 260,
    coil: (s) => s.swimmers[0].y < 1800 && s.swimmers[0].aim < -1.5,
    glow: (s) => s.moth.tile !== 84 || s.moth.dir === 1,
    blocks: (s) => s.rotation === 1,
    fuse: (s) => s.charges.some((c) => c.owner === 0),
    reef: (s) => s.ball.dy < 0,
    climb: (s) => s.jump > 0,
    star: (s) => s.x > 240 && s.bolts.length > 0,
    rally: (s) => s.lane > 0.05 && (s.version === 3 ? s.item : s.action.item) === null,
  };
  for (const [id, check] of Object.entries(cases)) {
    await p.setViewportSize({ width: 375, height: 667 });
    await tap(`[data-id="${id}"]`);
    await tap('#play');
    await p.evaluate(() =>
      Object.defineProperty(document.documentElement, 'requestFullscreen', {
        value: undefined,
        configurable: true,
      }),
    );
    await tap('#fullscreen');
    await tap('.arc-cover');
    const first = await center('.arc-stage canvas');
    const moved = { ...first, x: first.x + (id === 'coil' ? 0 : 54), y: first.y - (id === 'coil' ? 60 : 0) };
    await finger('touchStart', [first]);
    if (['brook', 'coil', 'glow', 'star', 'rally'].includes(id)) await finger('touchMove', [moved]);
    if (id === 'rally') {
      await finger('touchStart', [moved, await center('[data-key=b]', 2)]);
      await p.waitForTimeout(135);
      assert.equal(await p.locator('.arc-down').count(), 2, 'two independent thumbs');
    }
    if (id === 'star') await p.waitForTimeout(200);
    await finger('touchEnd', []);
    await p.waitForTimeout(id === 'climb' ? 90 : 310);
    assert.equal(await p.locator('.arc-down').count(), 0, 'released ' + id);
    await tap('.arc-pause');
    const state = await p.evaluate(
      (id) => JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:' + id].state,
      id,
    );
    assert(check(state), `${id} touch action did not reach game: ${JSON.stringify(state).slice(0, 240)}`);
    if (id === 'blocks') {
      await tap('.arc-cover');
      // A still thumb anywhere stores the rock: here on the scenery, clear of the field.
      await finger('touchStart', [{ x: 60, y: 640, id: 1 }]);
      await p.waitForTimeout(525);
      await finger('touchEnd', []);
      await tap('.arc-pause');
      const after = await p.evaluate(() => JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:blocks'].state);
      assert.equal(after.reserve, state.piece, 'a long press saves the falling rock');
      assert.equal(after.swapped, true);
    }
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [844, 390],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      const fit = await p.evaluate(() => {
        const controls = [...document.querySelectorAll('.arc-stage, .arc-pad button, .pp-play-tools button')];
        return {
          width: document.documentElement.scrollWidth,
          outside: controls
            .filter((el) => {
              const b = el.getBoundingClientRect();
              return b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1;
            })
            .map((el) => el.textContent),
        };
      });
      assert(fit.width <= width && !fit.outside.length, `${id} ${width}: ${JSON.stringify(fit)}`);
    }
    if (id === 'brook') await p.screenshot({ path: dir + '/brook.jpg', quality: 94 });
    await tap('#library');
    await p.waitForSelector('.ps-shelf');
    console.log(id, 'gesture and four layouts passed');
  }
  assert.deepEqual(errors, []);
}
