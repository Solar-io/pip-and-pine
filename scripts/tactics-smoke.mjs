import assert from 'node:assert/strict';

export async function tactics(p, dir) {
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const click = (selector) => p.locator(selector).first().click();
  const press = async (key) => {
    await p.keyboard.press(key);
    await p.waitForTimeout(75);
  };
  const tap = async (x, y) => {
    const c = p.locator('.arc-stage canvas'),
      b = await c.boundingBox();
    const [w, h] = await c.evaluate((canvas) => [640, canvas.height / 2]);
    await p.touchscreen.tap(b.x + (b.width * x) / w, b.y + (b.height * y) / h);
  };
  const key = 'pip-and-pine:library:1';
  const state = async (id) =>
    p.evaluate(([k, id]) => JSON.parse(localStorage.getItem(k)).slots['solo:' + id].state, [key, id]);
  const pause = async (id) => {
    await click('.arc-pause');
    return state(id);
  };
  const enter = async (id) => {
    await click(`[data-id="${id}"]`);
    assert(await p.locator('.pp-details .pp-trial').isVisible());
    await click('#play');
    await click('.arc-cover');
  };
  const leave = async () => {
    if(await p.locator('.arc-live').count()) await click('.arc-pause');
    await click('#library');
    await p.waitForSelector('.ps-game');
  };
  const shot = async (id) => p.screenshot({ path: `${dir}/${id}.jpg`, quality: 94 });
  await p.setViewportSize({ width: 911, height: 679 });
  await enter('pinewatch');
  await press('Space');
  await press('Space');
  await press('ArrowDown');
  const ordered = await pause('pinewatch');
  assert.equal(ordered.towers[2].order, 1);
  await click('.arc-cover');
  await tap(223,323);
  await p.getByRole('button',{name:/Volley/}).tap();
  await click('.field-wave');
  await p.waitForTimeout(2600);
  await shot('orders');
  const split = await pause('pinewatch');
  assert.equal(split.towers[2].order, 2);
  assert(split.live);
  await leave();
  console.log('tower orders: keyboard hunt → touch split');
  await enter('lanes');
  await press('KeyX');
  await p.waitForTimeout(1800);
  await press('KeyX');
  await p.waitForTimeout(330);
  await press('ArrowDown');
  await press('KeyX');
  const bent = await pause('lanes');
  assert(bent.sweep?.bent && bent.sweep.row === bent.row);
  await click('.arc-cover');
  await shot('bend');
  await leave();
  console.log('Bloom changed lanes');
  await enter('quarry');
  // Deliberately send all these events before a paint: a shortcut must see the
  // destination of the preceding move, never the previous selected tower.
  await p.evaluate(() => {
    for (const code of ['Space', 'Digit1', 'ArrowRight', 'Space', 'ArrowLeft', 'ArrowRight', 'KeyV'])
      for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code }));
  });
  await p.waitForTimeout(300);
  const sale = await pause('quarry');
  assert.deepEqual(sale.grid.slice(36, 38), [2, 0]);
  assert.equal(sale.ore, 83);
  await click('.arc-cover');
  await press('ArrowLeft');
  await press('KeyV');
  await tap(205, 137);
  await p.getByRole('button',{name:/Arm seam/}).tap();
  const armed = await pause('quarry');
  assert.equal(armed.trap, 14);
  await p.reload();
  await click('[data-id=quarry]');
  await click('.arc-cover');
  await shot('crystal');
  await press('KeyX');
  await p.waitForTimeout(2700);
  const fired = await pause('quarry');
  assert(fired.live && fired.trap === undefined);
  await leave();
  console.log('saved crystal seam activated on crossing');
  assert.deepEqual(errors, []);
}
