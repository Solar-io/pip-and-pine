import assert from 'node:assert/strict';

// In an empty touch context, measure the rendered actor during a drag, not just the saved end point.
export async function direct(p, dir) {
  const session = await p.context().newCDPSession(p);
  const tap = (selector) => p.locator(selector).first().tap();
  const failures = [];
  for (const [id, width, height] of [
    ['lanes', 667, 375],
    ['quarry', 320, 568],
    ['rally', 844, 390],
    ['reef', 390, 844],
    ['reef', 320, 568],
    ['star', 844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await tap(`[data-id="${id}"]`);
    if (await p.locator('#play').count()) await tap('#play');
    if (await p.locator('.arc-cover').isVisible()) await tap('.arc-cover'); // New defense games open on the board.
    const canvas = p.locator('.arc-stage canvas');
    const box = await canvas.boundingBox();
    console.log(id, width, height, box);
    await p.screenshot({ path: `${dir}/${id}-${width}.png` });
    if (id === 'rally') assert(box.width >= 840 && box.height >= 386, 'panoramic race');
    if (id === 'quarry' || id === 'lanes') {
      const menu = p.locator('.field-wheel');
      const choose = (name) => menu.getByRole('button', { name }).tap();
      assert(!(await menu.isVisible()), 'menu hidden before selection');
      assert(!(await p.locator('.arc-pad').isVisible()), 'no duplicate defense controls');
      if (id === 'quarry') {
        const wall = () =>
          p.touchscreen.tap(box.x + (box.width * 205) / 640, box.y + (box.height * 251) / 510);
        await wall();
        await choose(/Wall.*10/);
        await wall();
        for (const weapon of ['Cannon', 'Mortar', 'Frost', 'Bolts']) {
          const button = menu.getByRole('button', { name: new RegExp(weapon + '.*25') });
          assert((await button.boundingBox()).height >= 44);
        }
        await choose(/Mortar/);
        await wall();
        assert.match(await menu.innerText(), /Mortar (Lv )?1/);
        await choose(/Close/);
      }
    }
    if (id === 'reef' || id === 'star') {
      const yActor = id === 'reef' ? 511 : 620;
      await canvas.evaluate((el, yActor) => {
        const ctx = el.getContext('2d'),
          translate = ctx.translate;
        ctx.translate = function (x, y) {
          if (y === yActor) el.dataset.actor = String(x);
          return translate.call(this, x, y);
        };
      }, yActor);
      await p.waitForSelector('.arc-stage canvas[data-actor]');
      const read = async () => (Number(await canvas.getAttribute('data-actor')) * box.width) / 480;
      const start = await read();
      const finger = (type, dx = 0) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints:
            type === 'touchEnd'
              ? []
              : [
                  {
                    id: 1,
                    x: Math.round(box.x + box.width * 0.35) + dx,
                    y: Math.round(box.y + box.height * 0.6),
                  },
                ],
        });
      await finger('touchStart');
      await finger('touchMove', 40);
      await p.waitForTimeout(160);
      const early = await read();
      await p.waitForTimeout(410);
      const late = await read();
      await finger('touchMove', 31);
      await finger('touchEnd');
      await p.waitForTimeout(200);
      const end = await read();
      const travel = [early - start, late - start, end - start];
      console.log(id, '40px, hold, reverse 9px and release:', travel);
      if (travel.some((v, i) => Math.abs(v - [40, 40, 31][i]) > 0.6)) failures.push({ id, width, travel });
    }
    await tap('.arc-pause');
    await tap('#library');
  }
  assert.deepEqual(failures, [], 'finger distance and actor distance must agree');
  for (const id of ['blocks', 'climb', 'fuse', 'brook', 'glow', 'coil']) {
    await p.setViewportSize({ width: 375, height: 667 });
    await tap(`[data-id="${id}"]`);
    await tap('#play');
    await tap('.arc-cover');
    const b = await p.locator('.arc-stage canvas').boundingBox();
    const x = Math.round(b.x + b.width / 2),
      y = Math.round(b.y + b.height / 2);
    const move = (type, dx = 0, dy = 0) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy, id: 1 }],
      });
    await move('touchStart');
    const corner = ['brook', 'coil', 'glow'].includes(id);
    if (id === 'brook') {
      // Left then up lands in the clear; right then up hits the first wagon.
      await move('touchMove', -40);
      await move('touchMove', -40, -40);
    } else if (id === 'coil') {
      await move('touchMove', 0, -40);
      await move('touchMove', 40, -40);
    } else {
      await move('touchMove', 40);
      if (corner) await move('touchMove', 40, -40);
    }
    await p.waitForTimeout(corner ? 560 : 470);
    await move('touchEnd');
    await tap('.arc-pause');
    const s = await p.evaluate(
      (id) => JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:' + id].state,
      id,
    );
    if (id === 'blocks') assert.equal(s.x, 3 + Math.round((40 * 414) / (32 * b.width)));
    if (id === 'climb') assert(Math.abs(((s.x - 44) * b.width) / 500 - 40) < 0.6);
    if (id === 'fuse') assert.equal(s.crew[0].tile, 15);
    if (id === 'brook') assert(s.x === 180 && s.row === 10, JSON.stringify(s).slice(0, 240));
    if (id === 'glow') assert(s.moth.dir === -13 && s.moth.tile % 13 === 7, JSON.stringify(s.moth));
    if (id === 'coil')
      assert(
        s.swimmers[0].angle < -0.3 && s.swimmers[0].angle > -1 && s.swimmers[0].y < 1800,
        JSON.stringify(s.swimmers[0]),
      );
    console.log(id, corner ? 'unbroken corner passed' : '40px then stationary hold passed');
    await tap('#library');
  }
}


// Start on a new shelf in a touch-enabled browser. Measure the painted aspect,
// not just the surrounding stage, and hit-test all floating controls.
export async function uprightRally(p, dir) {
  const tap = selector => p.locator(selector).first().tap();
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:rally'].state);
  await p.setViewportSize({width:393, height:659});
  await tap('[data-id=rally]'); await tap('#play');
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
  for (const [width,height] of [[393,659],[320,568],[390,844],[430,932],[768,1024]]) {
    await p.setViewportSize({width,height});
    await tap('.arc-cover');await p.waitForSelector('.arc[data-running=true]');
    await p.waitForTimeout(320);
    const field = await p.locator('.arc-stage canvas').evaluate(c => {
      const b = c.getBoundingClientRect();
      return {w:b.width,h:b.height,ratio:c.width/c.height,coverage:b.height/innerHeight};
    });
    console.log(width,height,field);
    await p.screenshot({path:`${dir}/upright-${width}.png`});
    assert(field.coverage >= .75,'upright race must occupy at least 75% of the viewport height');
    assert(Math.abs(field.w/field.h - field.ratio) < .003, 'undistorted camera');
    const targets = await p.evaluate(() => ['.arc-pause','[data-key=down]','[data-key=a]','[data-key=b]'].map(selector => {
      const button=document.querySelector(selector), b=button.getBoundingClientRect();
      const x=b.x+b.width/2,y=b.y+b.height/2;
      return {x,y,hit:button.contains(document.elementFromPoint(x,y)),w:b.width,h:b.height};
    }));
    assert(targets.every(t=>t.hit && t.w>=42 && t.h>=42),JSON.stringify(targets));
    const wheel=await p.locator('.rally-stick').boundingBox();assert(wheel);
    if (width===393) {
      const left={id:1,x:wheel.x+wheel.width/2,y:wheel.y+wheel.height/2};
      const right={...left,x:left.x+26};
      await touch('touchStart',left);await touch('touchMove',right);
      await touch('touchStart',right,{id:2,x:targets[3].x,y:targets[3].y});
      await p.waitForTimeout(230);await touch('touchEnd');
    }
    await tap('.arc-pause');
    const paused=await state();
    if (width===393) { assert(paused.lane>0);assert.equal(paused.item,null); }
    await p.reload();await tap('[data-id=rally]');assert.deepEqual(await state(),paused);
  }
}
