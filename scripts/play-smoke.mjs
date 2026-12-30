// Use a fresh, offline profile. Exercise actual keyboard, mouse and touch handlers.
import assert from 'node:assert/strict';
export async function play(p, url, dir, selected, baseline = false) {
  const key = 'pip-and-pine:library:1';
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const session = await p.context().newCDPSession(p);
  await session.send('Network.enable');
  await session.send('Network.emulateNetworkConditions', {
    offline: true,
    downloadThroughput: 0,
    uploadThroughput: 0,
    latency: 0,
  });
  await p.setViewportSize({ width: 1220, height: 915 });
  await p.goto(url);
  await p.waitForSelector('.ps-shelf');
  const click = (sel) => p.locator(sel).first().click();
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await read(), null);
  for (const id of selected) {
    await click(`[data-id="${id}"]`);
    await click('#play');
    if (await p.locator('.arc-cover').isVisible()) await click('.arc-cover'); // New defense games open on the board.
    const state = async () => (await read()).slots['solo:' + id].state;
    const stop = async () => {
      await p.keyboard.press('Escape');
      await p.waitForSelector('.arc-cover:visible');
      return await state();
    };
    const keytap = async (keys) =>
      p.evaluate((keys) => {
        for (const code of keys)
          for (const type of ['keydown', 'keyup'])
            window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
      }, keys);
    if (id === 'brook') {
      await p.keyboard.down('ArrowRight');
      await p.waitForTimeout(48);
      await p.keyboard.up('ArrowRight');
      await p.waitForTimeout(460);
      const first = await stop();
      console.log('after brief hold', first.x);
      if (!baseline) assert.equal(first.x, 260);
      await click('.arc-cover');
      await keytap(['ArrowRight', 'ArrowLeft', 'ArrowLeft']);
      await p.waitForTimeout(700);
      const next = await stop();
      console.log('after three taps in one animation frame', next.x);
      if (!baseline) assert.equal(next.x, 220);
    } else if (id === 'coil') {
      await p.waitForTimeout(350);
      const first = await stop();
      await click('.arc-cover');
      await p.keyboard.press('ArrowUp');
      await p.waitForTimeout(350);
      const second = await stop();
      if (!baseline) {
        assert(first.swimmers[0].x > 1800);
        assert(second.swimmers[0].y < first.swimmers[0].y);
        assert(second.swimmers[0].trail[0] !== first.swimmers[0].trail[0]);
      }
    } else if (['pinewatch', 'lanes', 'quarry'].includes(id)) {
      await p.setViewportSize({ width: 911, height: 679 });
      const box = await p.locator('.arc-stage canvas').boundingBox();
      console.log(id, 'map width', box.width);
      assert(box.width >= 540 && box.y + box.height <= 679);
      await click('.arc-pace');
      assert.equal(await p.locator('.arc-pace').textContent(), '2×');
      if (id === 'pinewatch') {
        await p.keyboard.press('Space');
        await p.waitForTimeout(100);
        await p.keyboard.press('KeyX');
        await p.waitForTimeout(780);
        const fast = await stop();
        assert(fast.time > 1.1 && fast.live);
        await click('.arc-pace');
        await click('.arc-cover');
        await p.waitForTimeout(780);
        const normal = await stop();
        console.log('wave seconds at 2× and 1×', fast.time, normal.time - fast.time);
        assert(fast.time > 1.45 * (normal.time - fast.time));
        await click('.arc-cover');
        // Use the map's real cast command as soon as the first runner comes into range.
        for (let attempt = 0; attempt < 35; attempt++) {
          await p.keyboard.press('KeyX');
          await p.waitForTimeout(150);
          if ((await state()).signals === 0) break;
        }
        assert.equal((await state()).signals, 0, 'spent a tower signal');
      } else {
        await p.keyboard.press('Space');
        await p.waitForTimeout(100);
        if (id === 'quarry') {
          await p.keyboard.press('Space');
          await p.waitForTimeout(100);
        }
        await p.keyboard.press('KeyX');
        await p.waitForTimeout(920);
        await p.keyboard.press(id === 'lanes' ? 'KeyX' : 'Space');
        await p.waitForTimeout(90);
        const active = await stop();
        assert(active.live);
        if (id === 'lanes') assert(active.sweep && active.petals === 0, 'bloom in flight');
        if (id === 'quarry') assert(active.crank && active.charges === 1, 'overdrive active');
        await click('.arc-cover');
      }
      await p.screenshot({ path: `${dir}/${id}-wide.jpg`, quality: 93 });
      await p.setViewportSize({ width: 320, height: 680 });
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await stop();
    } else if (id === 'rally' && (await state()).version === 3) {
      await p.keyboard.press('ControlLeft');
      await p.waitForTimeout(1000);
      const hit = await stop();
      assert.equal(hit.rivals.length, 7);
      assert.equal(hit.item, null);
      assert(hit.rivals.some((r) => r.stun > 0 || r.threat > 0), 'Sting locks an opponent');
      await click('.arc-cover');
      await p.keyboard.down('ArrowLeft');
      await p.waitForTimeout(300);
      await p.keyboard.up('ArrowLeft');
      const turn = await stop();
      assert(turn.lane < hit.lane && turn.distance > hit.distance, 'steering reaches the race');
      await click('.arc-cover');
      await p.waitForTimeout(850);
      await p.locator('.arc-stage canvas').screenshot({ path: `${dir}/rally.png` });
      await stop();
    } else if (id === 'rally') {
      await p.keyboard.press('ControlLeft');
      await p.waitForTimeout(630);
      const hit = await stop();
      console.log(
        'rally impact',
        hit.action?.message,
        hit.action?.field.map((f) => f.stun),
      );
      if (!baseline) assert(hit.action.field.some((f) => f.stun > 0));
      await click('.arc-cover');
      await p.waitForFunction(
        () => document.querySelector('.arc-hud strong').textContent.includes('Air!'),
        null,
        { timeout: 6500 },
      );
      await p.waitForTimeout(225);
      await p.screenshot({ path: `${dir}/rally-jump.jpg`, quality: 93 });
      await p.locator('.arc-stage canvas').screenshot({ path: `${dir}/rally.png` });
      const flight = await stop();
      assert(flight.action.air > 0);
      console.log('rally airborne at', flight.distance);
      await click('.arc-cover');
      await p.waitForFunction(() => !document.querySelector('.arc-hud strong').textContent.includes('Air!'));
      // Clear the rock at 160 m before turning into the second bend.
      await p.waitForTimeout(855);
      await p.keyboard.down('ArrowDown');
      await p.keyboard.down('ArrowRight');
      await p.waitForTimeout(610);
      await p.keyboard.up('ArrowDown');
      await p.keyboard.up('ArrowRight');
      await p.waitForTimeout(90);
      const drift = await stop();
      console.log('corner release', drift.distance, drift.boost, drift.action.message);
      assert(drift.boost > 0 && drift.action.message === 'Drift boost');
    }
    await click('#library');
    await p.waitForSelector('.ps-game');
    await p.reload();
    await p.waitForSelector('.ps-shelf');
    assert.equal(await p.locator('#notice:visible').count(), 0);
  }
  assert.deepEqual(errors, []);
}

// Pass the previous release's complete v1 library to a fresh touch page.
export async function checkSavedHelp(p, previous) {
  const tap = (selector) => p.locator(selector).first().tap();
  await tap('.ps-settings');
  await p.setInputFiles('#pick', {
    name: 'previous.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(previous)),
  });
  await tap('#yes');
  const errors = [];
  for (const [id, oldRules, newRules, oldHint] of [
    ['coil', /queue two turns/i, /Quiet, Swift or Wild/, /corners/i],
    ['rally', /Amber arches mark optional cuts/, /four-race|Single to switch to Cup/, /arches/i],
    ['star', /three waves/i, /Scout, Pilot or Ace/, /hold/i],
  ]) {
    await tap(`[data-id="${id}"]`);
    for (const fresh of [false, true]) {
      if (fresh) {
        await tap('#new');
        await tap('#yes');
      }
      await tap('#how');
      const steps = await p.locator('.pp-steps').innerText();
      const hint = await p.locator('.pp-touch-guide').innerText();
      console.log(id, fresh ? 'new' : 'restored', hint, steps.slice(0, 65));
      if (!(fresh ? newRules : oldRules).test(steps) || (!fresh && !oldHint.test(hint))) errors.push(id);
      await tap('#understood');
    }
    await tap('#library');
  }
  assert.deepEqual(errors, [], 'saved and new controls must match the running game');
}
