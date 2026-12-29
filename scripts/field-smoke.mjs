import assert from 'node:assert/strict';

export async function field(p, dir) {
  const tap = (s) => p.locator(s).first().tap();
  const menu = p.locator('.field-wheel');
  const action = (name) => menu.getByRole('button', { name }).tap();
  const canvas = p.locator('.arc-stage canvas');
  const shot = (name) => p.screenshot({ path: `${dir}/${name}.png` });
  for (const [id, width, height] of [
    ['quarry', 844, 390],
    ['quarry', 568, 320],
    ['pinewatch', 844, 390],
    ['lanes', 695, 322],
  ]) {
    await p.setViewportSize({ width, height });
    await tap(`[data-id=${id}]`);
    if (await p.locator('#play').count()) await tap('#play');
    await tap('.arc-cover');
    await p.waitForTimeout(120);
    const b = await canvas.boundingBox();
    console.log(id, width, b);
    await shot(`${id}-${width}`);
    assert(b.width * b.height >= width * height * 0.95, 'map must occupy the landscape viewport');
    assert(!(await p.locator('.field-orders').isVisible()));
    assert(!(await menu.isVisible()));
    const hit = (x, y) => p.touchscreen.tap(b.x + b.width * x, b.y + b.height * y);
    if (id === 'quarry') {
      const cell = (i) => hit((34 + (i % 11) * 57) / 640, (80 + Math.floor(i / 11) * 57) / 510);
      if (width === 844) {
        await cell(36);
        await p.waitForTimeout(140);
        await shot('offers');
        assert.match(await menu.innerText(), /11 → 13/);
        for (const name of ['Cannon', 'Mortar', 'Frost', 'Bolts'])
          assert(await menu.getByRole('button', { name: new RegExp(name + '.*35') }).isVisible());
        await action(/Wall.*10/);
        await shot('detour');
        assert(!(await menu.isVisible()));
        await cell(36);
        await shot('wall');
        await action(/Mortar.*25/);
        await cell(36);
        await shot('upgrade');
        await action(/Upgrade.*50/);
        await cell(36);
        await action(/Sell.*68/);
        await cell(36);
        await action(/Frost.*35/);
      }
      for (const i of [0, 10, 77, 87]) {
        await cell(i);
        const ok = await menu.locator('button').evaluateAll(
          (bs) =>
            bs.length >= 5 &&
            bs.every((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.width >= 44 &&
                r.height >= 44 &&
                r.left >= 0 &&
                r.top >= 0 &&
                r.right <= innerWidth + 1 &&
                r.bottom <= innerHeight + 1 &&
                el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
              );
            }),
        );
        assert(ok, 'choices reachable at ' + i);
        await action(/Close/);
      }
      if (width === 568) {
        await cell(49);
        await hit(0.06, 0.45);
        assert(!(await menu.isVisible()));
        await tap('.field-wave');
        await p.waitForTimeout(350);
        await shot('live');
        await cell(36);
        await action(/Rapid fire/);
        await p.waitForTimeout(100);
      }
    } else if (id === 'pinewatch') {
      await hit(97 / 640, 176 / 504);
      await action(/Frost.*65/);
      await tap('.field-wave');
    } else {
      await hit(0.22, 0.46);
      await action(/Wick/);
      await tap('.field-wave');
    }
    await tap('.arc-pause');
    const s = await p.evaluate(
      (id) => JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:' + id].state,
      id,
    );
    if (id === 'quarry') {
      assert.equal(s.weapons[36], 2);
      assert.equal(s.ore, 68);
      if (width === 568) assert(s.crank && s.charges===1);
    }
    if (id === 'pinewatch') assert.equal(s.towers[0].kind, 1);
    if (id === 'lanes') assert.equal(s.lamps[1].power, 2);
    if (width !== 844 || id !== 'quarry') assert(s.live);
    await tap('#library');
  }
}
