import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

// Pass a disposable offline page and a synthetic prior-release backup. Prove
// all twelve old tables can draw, take input, pause, reload and continue.
export async function resumeFields(p, dir, fixture) {
  const key = 'pip-and-pine:library:1';
  const issues = [];
  p.on('pageerror', (e) => issues.push(e.message));
  const click = (s) => p.locator(s).first().click();
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await read(), null);
  const old = await fs.readFile(fixture);
  await click('.ps-settings');
  await p.setInputFiles('#pick', { name: 'legacy.json', mimeType: 'application/json', buffer: old });
  await click('#yes');
  assert.deepEqual(await read(), JSON.parse(old));
  for (const id of [
    'rally',
    'coil',
    'brook',
    'climb',
    'glow',
    'blocks',
    'fuse',
    'reef',
    'star',
    'pinewatch',
    'lanes',
    'quarry',
  ]) {
    const slot = 'solo:' + id;
    const before = (await read()).slots[slot];
    await p.setViewportSize({ width: 900, height: 850 });
    await click(`[data-id="${id}"]`);
    await p.waitForSelector('.arc-cover');
    assert.deepEqual((await read()).slots[slot], before);
    await click('#how');
    assert.match(await p.locator('dialog .pp-trial').innerText(), /★/);
    await click('#understood');
    await click('.arc-cover');
    await p.keyboard.down('ArrowRight');
    await p.waitForTimeout(135);
    await p.keyboard.up('ArrowRight');
    await p.waitForTimeout(245);
    await click('.arc-pause');
    const paused = (await read()).slots[slot];
    assert(paused.at > before.at, id + ' did not save');
    await p.reload();
    await p.waitForSelector('.ps-shelf');
    assert.equal(await p.locator('#notice:visible').count(), 0, id + ' reload warning');
    assert.deepEqual((await read()).slots[slot], paused);
    await click(`[data-id="${id}"]`);
    await click('.arc-cover');
    await p.waitForTimeout(120);
    await p.locator('.arc-stage canvas').screenshot({ path: `${dir}/${id}.png` });
    if(await p.locator('.arc-live.arc-defense').count()) await click('.arc-pause');
    await click('#library');
    await p.waitForSelector('.ps-shelf');
    assert.deepEqual(issues, []);
    console.log('old state resumed', id);
  }
  const saved = await read();
  assert.equal(Object.keys(saved.slots).length, 66);
  assert.deepEqual(saved.slots['solo:farkle'], JSON.parse(old).slots['solo:farkle']);
}
