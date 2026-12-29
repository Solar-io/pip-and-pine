import assert from 'node:assert/strict';
export async function shared(p, url, dir) {
  const key = 'pip-and-pine:library:1',
    issues = [];
  p.on('pageerror', (e) => issues.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(url);
  await p.waitForSelector('.ps-game');
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await read(), null);
  const click = (sel) => p.locator(sel).first().click({ timeout: 4500 });
  await p.getByRole('button', { name: 'Together', exact: true }).click();
  for (const id of ['chess', 'backgammon', 'fleet', 'farkle', 'peaks']) {
    const tile = `.ps-game[data-id="${id}"]`;
    await click(tile);
    await click('#play');
    const load = async () => (await read()).slots['together:' + id].state;
    const before = await load();
    if (id === 'chess')
      for (const pos of ['e2', 'e4', 'e7', 'e5', 'g1', 'f3']) await click(`[data-spot="${pos}"]`);
    if (id === 'backgammon') {
      await click('[data-action=roll]');
      await click('.cl-point.cl-source');
      await click('.cl-point.cl-target');
    }
    if (id === 'fleet') {
      assert.equal(await p.locator('.pf-home').count(), 0);
      await click('#reveal');
      for (const seat of [0, 1]) {
        const first = await load();
        assert.equal(first.seat, seat);
        await click('#randomize');
        const second = await load();
        assert.notDeepEqual(first.fleets[seat], second.fleets[seat]);
        assert.deepEqual(first.fleets[1 - seat], second.fleets[1 - seat]);
        await click('#ready');
        assert.equal(await p.locator('.pf-home').count(), 0);
        await click('#reveal');
      }
      assert.equal(await p.locator('#randomize').count(), 0);
      await click('.pf-target button');
      assert.equal(await p.locator('.pf-home').count(), 0);
      assert.match(await p.locator('.pp-pass h2').innerText(), /2/);
      await click('#reveal');
      assert.equal(await p.locator('.pf-home').count(), 1);
      await p.evaluate(() => window.dispatchEvent(new Event('blur')));
      assert.equal(await p.locator('.pf-home').count(), 0);
    }
    if (id === 'peaks') {
      await click('.py-roll');
      await click('.pdi-roll button');
      await click('.py-roll');
      await click('button.py-row:enabled');
      assert.equal((await load()).turn, 1);
    }
    if (id === 'farkle') await click('.fk .pdi-actions button');
    const after = await load();
    assert.notDeepEqual(after, before, id);
    await p.screenshot({ path: `${dir}/${id}-shared.jpg`, quality: 90 });
    await p.reload();
    await click(tile);
    await p.waitForSelector('#table > *');
    assert.deepEqual(await load(), after);
    if (id === 'fleet') assert.equal(await p.locator('.pf-home').count(), 0);
    await click('#library');
    await p.waitForSelector('.ps-game');
    console.log(id, 'local mode resumed');
  }
  assert.deepEqual(issues, []);
}
