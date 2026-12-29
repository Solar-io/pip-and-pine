import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
export async function boss(p, url, dir) {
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
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(url);
  const key = 'pip-and-pine:library:1';
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await read(), null);
  await p.locator('.ps-settings').click();
  await p.setInputFiles('#pick', {
    name: 'test.json',
    mimeType: 'application/json',
    buffer: await fs.readFile('.scratch/ten.json'),
  });
  await p.locator('#yes').click();
  await p.getByRole('button', { name: 'Resume Pinewatch' }).click();
  await p.locator('.arc-cover').click();
  await p.waitForFunction(
    (k) =>
      JSON.parse(localStorage.getItem(k)).slots['solo:pinewatch'].state.enemies.some((m) => m.kind === 3),
    key,
    { timeout: 9000 },
  );
  const s = (await read()).slots['solo:pinewatch'].state;
  console.log(
    'disconnected',
    !(await p.evaluate(() => navigator.onLine)),
    'boss active',
    s.enemies.length,
    'on wave',
    s.wave,
  );
  assert(s.wave === 10 && s.enemies.length >= 17 && !(await p.evaluate(() => navigator.onLine)));
  await p.screenshot({ path: dir + '/boss.jpg', quality: 92 });
  await p.locator('.arc-stage canvas').screenshot({ path: dir + '/boss.png' });
  await p.locator('.arc-pause').click();
  await p.locator('#how').click();
  const old = await read();
  await p.waitForTimeout(1200);
  assert.deepEqual(await read(), old);
  await p.locator('#understood').click();
  await p.locator('.arc-cover').click();
  await p.waitForSelector('#rematch', { timeout: 56000 });
  const result = await p.locator('#outcome').innerText();
  console.log(result);
  assert.match(result, /defended/);
  await p.locator('#rematch').click();
  await p.waitForTimeout(1300);
  const campaign = (await read()).slots['solo:pinewatch'].state;
  assert.equal(campaign.version, 2);
  assert.equal(campaign.screen, 'atlas');
  assert.equal(campaign.battle, null);
  assert.deepEqual(errors, []);
}
