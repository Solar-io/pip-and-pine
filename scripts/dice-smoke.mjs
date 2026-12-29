import assert from 'node:assert/strict';

// Fix only the next physical roll in a disposable test tab. All choices, CPU timers,
// scoring, screen updates, backup handling and gestures still go through the real shell.
export async function dice(p, url, dir) {
  const key = 'pip-and-pine:library:1';
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(url);
  const click = (sel) => p.locator(sel).first().click();
  const enter = async (id) => {
    await click(`[data-id="${id}"]`);
    await click('#play');
  };
  const fixed = (faces) =>
    p.evaluate((faces) => {
      const original = Math.random;
      Math.random = () => {
        const face = faces.shift();
        if (!faces.length) Math.random = original;
        return (face - 0.5) / 6;
      };
    }, faces);
  const roll = '.dt .pdi-actions button';
  const phase = (name) => p.waitForSelector(`.fk[data-phase="${name}"]`);
  const status = () => p.locator('.fk .dt-status').innerText();
  const read = async (id) =>
    p.evaluate(([key, id]) => JSON.parse(localStorage.getItem(key)).slots['solo:' + id].state, [key, id]);
  await p.setViewportSize({ width: 390, height: 844 });
  await enter('farkle');
  assert.equal(await p.locator('.dt-seat').count(), 2);
  assert.equal(await p.locator('.dt-tray').count(), 2);
  await fixed([2, 2, 3, 4, 6, 6, 1, 1, 1, 5, 2, 3]);
  await click(roll);
  const start = Date.now();
  assert.equal((await read('farkle')).bust, true);
  assert.equal(await p.locator('.dt-field').getAttribute('data-from'), '0');
  await phase('read');
  assert.equal(await p.locator('.dt-miss, .fk-loss').count(), 0);
  assert.equal(await p.locator('.fk button:enabled').count(), 0);
  await phase('loss');
  assert.equal(await p.locator('.dt-seat.pdi-on').getAttribute('data-seat'), '0');
  assert.match(await p.locator('.fk-loss').innerText(), /Farkle!.*No points lost/);
  assert.deepEqual(
    await p
      .locator('.dt-field .pdi-die')
      .evaluateAll((a) => a.map((d) => Number(d.getAttribute('aria-label')))),
    [2, 2, 3, 4, 6, 6],
  );
  await p.screenshot({ path: dir + '/bust.jpg', quality: 96 });
  await p.waitForSelector('[data-seat="1"].pdi-on');
  assert.equal(await p.locator('.fk-loss').count(), 0);
  assert.match(await p.locator('#outcome').textContent(), /Farkle!.*No points lost.*Next: Pine/);
  assert.match(await p.locator('.dt-status').textContent(), /No points lost/);
  await p.waitForSelector('.dt-throw[data-from="1"]');
  const elapsed = Date.now() - start;
  console.log('first opposing throw after', elapsed, 'ms');
  assert(elapsed >= 4000);
  assert.deepEqual((await read('farkle')).dice, [1, 1, 1, 5, 2, 3]);
  await phase('read');
  const readAt = Date.now();
  assert.equal(await p.locator('.dt-throw, .dt-pick, .fk-dice [aria-pressed="true"]').count(), 0);
  assert.equal(await p.locator('.fk button:enabled').count(), 0);
  assert.equal(await p.locator('.fk [role="status"]').count(), 0);
  assert.equal(await p.locator('#outcome').textContent(), await status());
  assert.match(await status(), /Pine rolled 1, 1, 1, 5, 2, 3/);
  await phase('keep');
  const keepAt = Date.now();
  console.log('unmarked stationary dice', keepAt - readAt, 'ms');
  assert(keepAt - readAt >= 1200);
  assert.equal(await p.locator('.fk-dice .dt-pick[aria-pressed="true"]').count(), 4);
  assert.match(await status(), /Pine keeps 1.*1.*1.*5.*1,050.*1,050/);
  assert.equal((await read('farkle')).bank, 0);
  await click('#how');
  await p.waitForSelector('.fk[data-phase="keep"][data-paused="true"]');
  await p.waitForTimeout(1700);
  assert.equal((await read('farkle')).bank, 0);
  await click('#understood');
  await p.waitForSelector('.fk[data-phase="keep"][data-paused="false"]');
  await p.screenshot({ path: dir + '/opponent.jpg', quality: 96 });
  await p.waitForFunction(
    (k) => JSON.parse(localStorage.getItem(k)).slots['solo:farkle'].state.bank === 1050,
    key,
  );
  await phase('bank');
  assert.match(await status(), /Pine will bank 1,050.*1,050 total/);
  assert.equal((await read('farkle')).points[1], 0);
  assert.equal(await p.locator('[data-seat="1"] .dt-tray .pdi-die').count(), 4);
  await p.waitForFunction(
    (k) => JSON.parse(localStorage.getItem(k)).slots['solo:farkle'].state.points[1] === 1050,
    key,
  );
  const lastBank = await p.locator('.fk-last').innerText();
  assert.match(lastBank, /Pine.*banked 1,050.*Score 1,050/);
  await fixed([1, 3, 6, 5, 2, 5]);
  await click(roll);
  await phase('ready');
  const saved = await read('farkle');
  assert.deepEqual(saved.dice, [1, 3, 6, 5, 2, 5]);
  await p.setViewportSize({ width: 950, height: 870 });
  await p.locator('.dt').screenshot({ path: dir + '/farkle.png', animations: 'disabled' });
  await p.reload();
  await click('[data-id="farkle"]');
  assert.equal(await p.locator('.dt-throw').count(), 0);
  assert.deepEqual(await read('farkle'), saved);
  assert.equal(await p.locator('.fk-last').innerText(), lastBank);
  // Repeat with real points at stake, then leave during the hold. Neither
  // the handoff nor the opponent timer should fire after we leave the table.
  await click('.fk-dice button:first-child');
  await click(roll);
  assert.equal((await read('farkle')).bank, 100);
  await fixed([2, 2, 3, 4, 6]);
  await click(roll);
  await phase('loss');
  assert.match(await p.locator('.fk-loss').innerText(), /100 lost/);
  assert(await p.locator('.pdi-actions button').first().isDisabled());
  const passed = await read('farkle');
  await p.screenshot({ path: dir + '/loss.jpg', quality: 96 });
  await click('#library');
  await enter('pig');
  await fixed([4, 6, 5]);
  for (let i = 0; i < 3; i++) {
    await click(roll);
    await p.waitForTimeout(500);
  }
  assert.equal((await read('pig')).round, 15);
  await p.locator('.dt').screenshot({ path: dir + '/pig.png', animations: 'disabled' });
  await click('.dt .pdi-actions button:last-child');
  await fixed([1]);
  await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).slots['solo:pig'].state.last === 1, key);
  assert.deepEqual(await read('farkle'), passed);
  assert.equal(await p.locator('.dt-field').getAttribute('data-from'), '1');
  await p.setViewportSize({ width: 320, height: 680 });
  await p.waitForTimeout(580);
  await p.screenshot({ path: dir + '/pig-small.jpg', quality: 95 });
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await click('#library');
  const book = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  book.slots['solo:farkle'].state = {
    points: [4800, 4950],
    bank: 100,
    remaining: 5,
    turn: 1,
    dice: [],
    bust: false,
  };
  await click('.ps-settings');
  await p.setInputFiles('#pick', {
    name: 'finish.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(book)),
  });
  await click('#yes');
  await click('[data-id="farkle"]');
  await phase('bank');
  assert.match(await status(), /Pine will bank 100.*5,050 to win/);
  assert.equal(await p.locator('#rematch').count(), 0);
  await p.waitForSelector('#rematch');
  assert.equal(await p.locator('.dt-won').getAttribute('data-seat'), '1');
  assert.equal(await p.locator('.dt-seat.pdi-on').count(), 1);
  await p.screenshot({ path: dir + '/winner.jpg', quality: 94 });
  console.log('Farkle bust, CPU pick/bank, resume, winner and Pig trail passed');
  assert.deepEqual(errors, []);
}
