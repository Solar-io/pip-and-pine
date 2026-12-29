import assert from 'node:assert/strict';
export async function feel(p, url, dir, baseline = false) {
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
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(url);
  await p.waitForSelector('.ps-shelf');
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await read(), null);
  const click = (sel) => p.locator(sel).first().click();
  const enter = async (id) => {
    await click(`[data-id="${id}"]`);
    await click('#play');
    await p.waitForSelector('#table > *');
  };
  const leave = async () => {
    await click('#library');
    await p.waitForSelector('.ps-game');
  };
  await enter('tictactoe');
  const elapsed = await p.evaluate(async () => {
    const start = performance.now();
    document.querySelector('[data-spot="0"]').click();
    while (!document.querySelector('[data-spot][data-piece="2"]') && performance.now() - start < 2000)
      await new Promise((resolve) => requestAnimationFrame(resolve));
    return Math.round(performance.now() - start);
  });
  console.log('Tic Tac Toe opponent reply', elapsed, 'ms');
  if (!baseline) assert(elapsed < 380);
  await leave();
  await enter('jewels');
  const gem = (i) => p.locator(`[data-cell="${i}"]`);
  const a = await gem(1).boundingBox(),
    b = await gem(8).boundingBox();
  const x = a.x + a.width / 2,
    y = a.y + a.height / 2;
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x, b.y + b.height / 2, { steps: 6 });
  await p.mouse.up();
  const swaps = async () => 20 - (await read()).slots['solo:jewels'].state.moves;
  console.log('Gem Falls swaps after single drag', await swaps());
  if (!baseline) {
    assert.equal(await swaps(), 1);
    await click('#undo');
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    const touch = (type, y) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      });
    await touch('touchStart', y);
    await touch('touchMove', b.y + b.height / 2);
    await touch('touchEnd');
    await p.waitForTimeout(160);
    assert.equal(await swaps(), 1);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await click('#undo');
    await gem(1).click();
    await gem(8).click();
    assert.equal(await swaps(), 1);
    console.log('touch swipe + tap fallback ok');
  }
  await leave();
  await enter('fleet');
  console.log(
    'Fleet controls',
    await p
      .locator('.pf-chart button')
      .allTextContents()
      .then((a) => a.slice(0, 3)),
  );
  if (!baseline) {
    const own = async () => (await read()).slots['solo:fleet'].state;
    const first = await own();
    assert.equal(await p.locator('.pf-target').count(), 0);
    await click('#randomize');
    const next = await own();
    assert.notDeepEqual(first.fleets[0], next.fleets[0]);
    assert.deepEqual(first.fleets[1], next.fleets[1]);
    await p.screenshot({ path: dir + '/setup.jpg', quality: 92 });
    await p.reload();
    await click('[data-id=fleet]');
    assert.deepEqual(await own(), next);
    await click('#ready');
    await click('.pf-target button');
    await p.waitForTimeout(850);
    assert.equal((await own()).shots[1].length, 1);
    assert.equal(await p.locator('#randomize').count(), 0);
    console.log('fleet randomize, reload, lock and fire ok');
  }
  await leave();
  assert.deepEqual(errors, []);
}
