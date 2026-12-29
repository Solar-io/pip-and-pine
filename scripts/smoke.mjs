// Pass a dedicated, disposable Page and an isolated standalone file or staged HTTPS directory.
// The caller owns closing the page and configuring the download directory.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
export async function smoke(p, url, dir) {
  const mode = url.startsWith('file:') ? 'file' : 'host';
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  const requests = [];
  p.on('request', (r) => requests.push(r.url()));
  const cdp = await p.context().newCDPSession(p);
  const opts = { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 };
  await cdp.send('Network.enable');
  if (mode === 'file') await cdp.send('Network.emulateNetworkConditions', opts);
  await p.setViewportSize({ width: 1380, height: 920 });
  await p.goto(url);
  await p.waitForSelector('.ps-shelf');
  if (await p.evaluate(() => localStorage.getItem('pip-and-pine:library:1') !== null))
    throw Error('Use a clean storage context for this test.');
  const shot = async (n) =>
    p.screenshot({ path: `${dir}/${n}.jpg`, quality: 90, animations: 'disabled', fullPage: true });
  const click = async (sel) => p.locator(sel).first().click();
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('pip-and-pine:library:1')));
  const width = async (w, h) => {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(100);
  };
  const check = async () => {
    const measure = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert(measure[0] <= measure[1], String(measure));
  };
  const choose = async (label) => p.getByRole('button', { name: label, exact: true }).click();
  const leave = async () => {
    await click('#library');
    await p.waitForSelector('.ps-shelf');
  };
  const view = async (n) => {
    await choose('View game: ' + n);
    await p.waitForSelector('#play');
    assert(await p.locator('.pp-shot img').evaluate((i) => i.naturalWidth > 0));
    await check();
  };
  const enter = async (n) => {
    await view(n);
    await click('#play');
  };
  if (mode === 'host') {
    await p.waitForSelector('.ps-offline', { timeout: 11000 });
    await p.reload();
    await p.waitForSelector('.ps-offline');
    console.log('worker', await p.evaluate(() => navigator.serviceWorker.controller?.scriptURL));
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', opts);
    const check = await p.evaluate(async () => {
      try {
        await fetch('./not-in-cache?' + Date.now());
        return 'network available';
      } catch {
        return 'blocked';
      }
    });
    console.log('uncached control', check);
    assert.equal(check, 'blocked');
    const response = await p.reload();
    console.log('offline reload', response.status(), response.fromServiceWorker());
    assert(response.fromServiceWorker());
    await p.waitForSelector('.ps-offline');
    await click('.ps-settings');
    const download = p.waitForEvent('download');
    await click('#download');
    const dl = await download;
    await dl.saveAs(dir + '/host-download.html');
    assert.deepEqual(await fs.readFile(dir + '/host-download.html'), await fs.readFile('dist/index.html'));
    console.log('offline download exact');
    await click('#pp-close');
    await enter('Four in a Row');
    await click('[data-move="3"]');
    await p.waitForTimeout(850);
    await p.reload();
    await choose('Resume Four in a Row');
    assert.equal(await p.locator('.pp-hole .pp-token').count(), 2);
    await leave();
  } else {
    await shot('shelf');
    await check();
    await view('Reversi');
    await shot('preview');
    await click('#learn');
    await shot('rules');
    await click('#understood');
    await click('#pp-close');
    await width(390, 844);
    await shot('phone');
    await check();
    await choose('Together');
    await shot('together');
    await check();
    await view('Crazy Eights');
    await shot('eights-preview');
    await click('#play');
    assert.equal(await p.locator('.pc-hand').count(), 0);
    await shot('veil');
    await click('#reveal');
    await check();
    await shot('eights');
    for (let attempt = 0; attempt < 2 && await p.locator('.pc-hand').count(); attempt++) {
      const s = (await read()).slots['together:eights'].state;
      const hand = [...s.hands[s.turn]].sort((a,b) => a-b);
      const i = hand.findIndex(c => c % 13 === 7 || (s.discard.at(-1) % 13 !== 7 && c % 13 === s.discard.at(-1) % 13) || Math.floor(c/13) === s.suit);
      if (i < 0) await click('.pc-deck');
      else await p.locator('.pc-hand button').nth(i).click();
      if (await p.locator('.pc-choice').count()) await click('.pc-choice');
    }
    assert.equal(await p.locator('.pc-hand').count(), 0);
    assert.match(await p.locator('.pp-pass h2').textContent(), /2/);
    await click('#reveal');
    await p.reload();
    await choose('Resume Crazy Eights');
    await p.waitForSelector('#reveal');
    assert.equal(await p.locator('.pc-hand').count(), 0);
    await leave();
    console.log('handoff + reload');
    for (const [title, id] of [
      ['Four in a Row', 'four'],
      ['Reversi', 'reversi'],
      ['Mancala', 'kalah'],
    ]) {
      await enter(title);
      await click('#how');
      assert((await p.locator('.pp-steps li').count()) >= 2);
      await click('#understood');
      if (id === 'four') {
        for (const m of [0, 1, 0, 1, 0, 1, 0]) await click(`[data-move="${m}"]`);
        assert.match(await p.locator('#outcome').innerText(), /win/i);
        await shot('win');
        await click('#undo');
        await click('[data-move="0"]');
        await click('#rematch');
      }
      await click('.pp-board button:enabled');
      await check();
      await shot(id);
      await leave();
      await choose('Just me');
      await enter(title);
      await click('.pp-board button:enabled');
      await p.waitForTimeout(1300);
      await p.waitForSelector('.pp-board button:enabled');
      const before = (await read()).slots['solo:' + id];
      assert(before.state.history.length >= 2);
      await click('#undo');
      assert.equal((await read()).slots['solo:' + id].state.history.length, 0);
      await click('.pp-board button:enabled');
      await click('#undo');
      await p.waitForTimeout(700);
      assert.equal((await read()).slots['solo:' + id].state.history.length, 0);
      await leave();
      await choose('Together');
      console.log(title, 'local, CPU, undo, pending cancel');
    }
    await choose('Just me');
    for (const [title, id] of [
      ['Klondike', 'klondike'],
      ['Golf Solitaire', 'golf'],
    ]) {
      await enter(title);
      await click('.pc-deck');
      await check();
      await shot(id);
      await width(320, 640);
      await check();
      await width(390, 844);
      const r = await read();
      await p.reload();
      await choose('Resume ' + title);
      assert.deepEqual(await read(), r);
      await click('#undo');
      assert.equal((await read()).slots['solo:' + id].past.length, 0);
      await click('#new');
      await click('#yes');
      await leave();
      console.log(title, 'draw, resume, undo, new');
    }
    await width(1280, 860);
    await click('.ps-settings');
    await shot('settings');
    const backup = p.waitForEvent('download');
    await click('#backup');
    const dl = await backup;
    await dl.saveAs(dir + '/games.json');
    const data = await read();
    assert.equal(Object.keys(data.slots).length, 9);
    await p.evaluate(() => localStorage.removeItem('pip-and-pine:library:1'));
    await p.reload();
    await click('.ps-settings');
    await p.setInputFiles('#pick', {
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{}'),
    });
    await p.waitForSelector('#feedback:not(:empty)');
    assert.equal(await read(), null);
    await p.setInputFiles('#pick', {
      name: 'games.json',
      mimeType: 'application/json',
      buffer: await fs.readFile(dir + '/games.json'),
    });
    await click('#yes');
    assert.deepEqual(await read(), data);
    console.log('9 slots export, wipe, invalid rejected, import equal');
    data.slots['together:four'].at = 0;
    data.mode = 'together';
    await click('.ps-settings');
    await p.setInputFiles('#pick', {
      name: 'epoch.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
    });
    await click('#yes');
    await choose('Resume Four in a Row');
    assert.equal(await p.locator('.pp-hole .pp-token').count(), 1, 'zero timestamp still resumes the saved board');
    await leave();
    assert(!requests.some((uri) => /^https?:/.test(uri)));
    console.log('no external requests');
  }
  assert.deepEqual(errors, []);
}
