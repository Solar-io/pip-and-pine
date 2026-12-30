// Pass an isolated offline Playwright page on a fresh shelf, never a player's library.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

export async function run(p, dir, { phone, task, load, read, open }) {
  const installClock = async () => {
    await p.evaluate(() => {
      const callbacks = new Map();
      let next = 0,
        frame = 0;
      const start = performance.now();
      window.requestAnimationFrame = (fn) => {
        callbacks.set(++next, fn);
        return next;
      };
      window.cancelAnimationFrame = (id) => callbacks.delete(id);
      Object.defineProperty(performance, 'now', { value: () => start + frame * (1000 / 60) });
      window.advance = (n) => {
        while (n > 0) {
          const delta = Math.min(5, n);
          frame += delta;
          n -= delta;
          const list = [...callbacks.values()];
          callbacks.clear();
          for (const cb of list) cb(performance.now() + 0.001);
        }
      };
    });
  };
  const hit = async (selector) => {
    const target = p.locator(selector).first();
    if (phone) await target.tap();
    else await target.click();
  };
  const order = (name) => `[data-order="${name}"]`;
  const act = (name) => hit(order(name));
  const shot = (name) => p.screenshot({ path: `${dir}/${name}.png` });
  const campaign = async () => (await read()).slots['solo:pinewatch'].state;
  const battle = async () => (await campaign()).battle;
  const board = p.locator('#table canvas').first();
  const point = async (x, y) => {
    const r = await board.boundingBox();
    assert(r);
    const px = r.x + (r.width * x) / 880,
      py = r.y + (r.height * y) / 490;
    if (phone) await p.touchscreen.tap(px, py);
    else await p.mouse.click(px, py);
  };
  const aim = async (power, x, y) => {
    await act(power);
    await point(x, y); // One tap on the road casts, places or sends; there is no confirm step.
  };
  const fits = async (label) => {
    const v = await p.evaluate(() => {
      const { innerWidth: w, innerHeight: h } = window;
      const buttons = [...document.querySelectorAll('#table button')].filter(
        (b) => b.offsetWidth && b.offsetHeight && !b.disabled,
      );
      const outside = buttons
        .filter((b) => {
          const r = b.getBoundingClientRect();
          return r.x < -1 || r.right > w + 1 || r.y < -1 || r.bottom > h + 1;
        })
        .map((b) => b.getAttribute('aria-label') || b.innerText);
      return { w, h, scroll: document.documentElement.scrollWidth, outside };
    });
    console.log(label, v, await board.boundingBox());
    assert(v.scroll <= v.w + 1);
    assert.deepEqual(v.outside, []);
  };
  const toolbar = async () => {
    if (!(await p.locator('#library').isVisible())) await act('pause');
  };
  const back = async () => {
    await toolbar();
    await hit('#library');
    await p.waitForSelector('.ps-shelf');
  };
  const reload = async () => {
    await p.reload();
    await p.waitForSelector('.ps-shelf');
    await open();
  };
  const restore = async (name) => {
    await load(await fs.readFile(`.scratch/passes/${name}.json`));
    await open();
  };
  if (task === 'keyboard') {
    await open();
    await hit('#play');
    await act('start');
    const keys = async (...names) => {
      for (const name of names) await p.keyboard.press(name);
    };
    await keys('ArrowRight', 'Enter', 'Enter');
    const built = await battle();
    assert.equal(built.towers.filter(Boolean).length, 1);
    const site = built.towers.findIndex(Boolean);
    assert.equal(built.towers[site].kind, 'Archer');
    await keys('h', 'ArrowRight', 'Enter');
    assert.equal((await battle()).hero.at[0], built.hero.at[0] + 20);
    await keys('h', 'Escape');
    assert.equal((await battle()).gold, built.gold);
    await hit(`[data-site="${site}"]`);
    await act('target');
    await act('close');
    assert.equal((await battle()).towers[site].priority, 'Strong');
    await hit(`[data-site="${site}"]`);
    await act('sell');
    assert.equal((await battle()).towers[site], null);
    await hit('[data-site="3"]');
    await act('Frost');
    await keys('x', 'a', 'a', 'w');
    await p.waitForTimeout(650);
    await keys('1', 'c', 'b', 'Enter', 'p');
    const frozen = await battle();
    assert(frozen.live && frozen.cooldown.Block > 0);
    assert.equal(frozen.cooldown.Flare, 0);
    await keys('p', 'f');
    await p.waitForSelector(order('resume'));
    await keys('p');
    await hit('#fullscreen');
    await act('exit');
    await p.waitForSelector('html:not(.pp-focus)');
    await keys('p');
    await shot('keyboard');
    console.log('keyboard, priority, sell, forecast, fullscreen exit passed');
    return;
  }
  if (task.startsWith('replay')) {
    // Drive the real UI at fixed virtual frame timestamps. This changes the
    // browser clock only; all commands still go through visible controls.
    const trace = JSON.parse(
      await fs.readFile(`.scratch/passes/replay-${task.includes('kiln') ? 'kiln' : 'recover'}.json`, 'utf8'),
    );
    await open();
    await hit('#play');
    await installClock();
    await act('start');
    const step = (n) => p.evaluate((n) => window.advance(n), n);
    let frame = 0,
      skipped = 0;
    async function finishWave() {
      let b = await battle();
      for (let n = 0; b.live && n < 50; n++) {
        await step(90);
        b = await battle();
      }
      assert(!b.live);
      console.log('wave', b.wave, b.lives, 'hearts', b.kills, 'kills', b.gold, 'gold');
      if (b.wave === 1 && !task.includes('kiln')) {
        assert(b.lives > 0 && b.lives < b.maxLives);
        await shot('early-breach');
      }
      if (b.wave === 6) await shot('midway');
      return b;
    }
    for (const { cmd: c, tick, label, wave } of trace) {
      if (tick < 0 || c.type === 'launch') {
        if ((await battle()).live) await finishWave();
        if (c.type === 'launch') {
          await act('wave');
          frame = 0;
          assert.equal((await battle()).wave, wave);
          continue;
        }
      } else {
        await step(Math.max(0, tick - frame));
        frame = Math.max(frame, tick);
        // Real pixel rounding shifts intercepts and therefore wave lengths. Wait
        // out a short remaining cooldown; never force an unavailable action.
        const button = p.locator(order(c.type === 'move' ? 'Hero' : c.type === 'block' ? 'Block' : c.power));
        for (let i = 0; i < 6 && (await battle()).live && (await button.isDisabled()); i++) {
          await step(10);
          frame += 10;
        }
        if (!(await battle()).live || (await button.isDisabled())) {
          console.log('skipped', wave, tick, c.type);
          skipped++;
          continue;
        }
      }
      if ('site' in c) {
        await hit(`[data-site="${c.site}"]`);
        await act(c.type === 'build' ? c.kind : c.type === 'upgrade' ? label : c.type);
        if (c.type === 'target') await act('close');
      } else {
        const [x, y] = c.at;
        await aim(
          c.type === 'move' ? 'Hero' : c.type === 'block' ? 'Block' : c.power,
          Math.min(877, Math.max(3, x)),
          Math.min(487, Math.max(3, y)),
        );
      }
      if (wave === 12 && tick === 541) await shot('crown');
    }
    const b = await finishWave();
    await shot('outcome');
    assert.equal(b.result, 'won');
    assert.equal((await campaign()).records[0].Normal.lives, b.lives);
    console.log('12 waves from empty shelf via', trace.length - skipped, 'orders; simulated frame clock');
    return;
  }
  if (task.startsWith('aim') || task.startsWith('block')) {
    await open();
    await hit('#play');
    await installClock();
    const step = (n) => p.evaluate((n) => window.advance(n), n);
    await act('start');
    await hit('[data-site="12"]');
    await act('Archer');
    await act('wave');
    await step(75);
    if (task.startsWith('block')) {
      if (task.includes('fast')) await act('speed');
      await act('Block');
      if (task.includes('tap')) await point(100, 107);
      if (task.includes('key')) await p.keyboard.press('ArrowLeft');
      await step(task.includes('quick') ? 30 : 90); // Real aiming time, independent of map speed.
      if (!task.includes('tap')) await p.keyboard.press('Enter');
      const placement = (await battle()).blocks[0].at;
      console.log('Road position', placement);
      if (task.includes('tap') || task.includes('key')) {
        const x = task.includes('tap') ? 100 : 150.6;
        assert(Math.hypot(placement[0] - x, placement[1] - 107) < 2, 'manual Block aim must stay put');
        return;
      }
      await step(68);
      await act('pause');
      const held = await battle();
      assert(held.blocks[0].hp < 120, 'the scout reached the barricade');
      await act('resume');
      await step(10);
      await act('pause');
      const next = await battle();
      assert.equal(next.enemies[0].id, held.enemies[0].id);
      assert.equal(next.enemies[0].distance, held.enemies[0].distance);
      assert(next.blocks[0].hp < held.blocks[0].hp);
      console.log('Block held scout', held.blocks[0], next.blocks[0]);
      return;
    }
    await act('Briar');
    await shot('lead');
    await p.keyboard.press('Enter');
    const b = await battle();
    const lead = b.enemies[0];
    console.log(
      'lead',
      lead.id,
      lead.distance,
      lead.root,
      'damage area',
      b.effects.find((f) => f.kind === 'Briar')?.to,
    );
    assert(lead.root > 0, 'default aim catches the leader');
    await act('Flare');
    await shot('override');
    await point(660, 270);
    const next = await battle(),
      flare = next.effects.find((f) => f.kind === 'Flare');
    assert(!!flare && Math.hypot(flare.to[0] - 660, flare.to[1] - 270) < 5);
    assert.equal(lead.id, next.enemies[0].id);
    assert(next.cooldown.Flare > 0);
    await act('forecast');
    await act('resume');
    await act('pause');
    console.log('manual override', flare.to);
    return;
  }
  if (task.startsWith('coverage')) {
    if (task.includes('small')) await p.setViewportSize({ width: 568, height: 320 });
    for (let map = 0; map < 5; map++) {
      await restore('field-' + map);
      await act('resume');
      await p.waitForTimeout(180);
      const check = await p.evaluate(() => {
        const r = document.querySelector('#table canvas').getBoundingClientRect();
        const visible =
          (Math.min(innerWidth, r.right) - Math.max(0, r.x)) *
          (Math.min(innerHeight, r.bottom) - Math.max(0, r.y));
        const sites = [...document.querySelectorAll('[data-site]')].map((el) => {
          const box = el.getBoundingClientRect(),
            x = box.x + box.width / 2,
            y = box.y + box.height / 2;
          const top = document.elementFromPoint(x, y);
          return {
            site: el.dataset.site,
            x,
            y,
            hit: top?.closest('[data-site]') === el,
            over: top?.closest('button')?.getAttribute('data-order'),
          };
        });
        return { width: r.width, height: r.height, coverage: visible / (innerWidth * innerHeight), sites };
      });
      const { sites, ...metrics } = check;
      console.log(
        'coverage',
        map,
        metrics,
        'covered sites',
        sites.filter((s) => !s.hit),
      );
      await shot('edge-' + map);
      assert(metrics.coverage >= 0.95, 'landscape terrain covers at least 95% of viewport');
      assert.equal(sites.length, 13);
      assert(
        sites.every((s) => s.hit),
        'site centers unobstructed',
      );
      for (const site of new Set(
        ['x', 'y'].flatMap((axis) => {
          const sorted = [...sites].sort((a, b) => a[axis] - b[axis]);
          return [sorted[0], sorted.at(-1)];
        }),
      )) {
        await p.touchscreen.tap(site.x, site.y);
        await p.waitForSelector(order('close'));
        await fits('edge site ' + site.site);
        await act('close');
      }
      await act('pause');
      await back();
    }
    return;
  }
  if (task.startsWith('finish')) {
    for (const scenario of ['loss', 'breach', 'recovery', 'last']) {
      await restore(scenario);
      const before = await campaign();
      const live = before.battle;
      assert(live.live && !live.result);
      if (scenario === 'recovery') assert(live.lives < live.maxLives);
      await act('resume');
      await act('speed');
      await shot(scenario + '-live');
      await p.waitForSelector(order('retry'), { timeout: 30000 });
      const end = await campaign();
      assert.equal(end.screen, 'debrief');
      const lost = scenario === 'loss' || scenario === 'breach';
      assert.equal(end.battle.result, lost ? 'lost' : 'won');
      if (scenario === 'breach') {
        assert.equal(live.lives, 12);
        assert.equal(end.battle.lives, 0);
        assert.equal(end.battle.crownEscaped, true);
        assert.equal(await p.locator('.pw-result h2').textContent(), 'The Crown escaped');
        assert.equal(await p.locator('.pw-result .pw-stars').count(), 0);
        assert.equal(await p.locator(order('next')).count(), 0);
        assert.deepEqual(end.records, before.records);
      }
      console.log(scenario, end.map, end.battle.lives, end.records);
      await shot(scenario + '-end');
      await reload();
      assert.deepEqual(await campaign(), end);
      if (scenario === 'recovery') {
        assert(end.records[0].Normal.stars > 0);
        await act('next');
        assert.equal((await battle()).map, 1);
        await toolbar();
        await hit('#new');
        await hit('#cancel');
        assert.equal((await battle()).map, 1);
        await hit('#new');
        await hit('#yes');
        assert.equal((await campaign()).screen, 'atlas');
        assert.deepEqual((await campaign()).records, end.records);
      } else if (lost) {
        await act('retry');
        assert.equal((await battle()).wave, 0);
        assert.equal((await battle()).map, 0);
      } else {
        assert.equal(end.map, 4);
        assert(end.records.every((row) => Object.keys(row).length > 0));
        await act('atlas');
        await hit('[data-pass="0"]');
        await act('start');
        assert.equal((await battle()).map, 0);
      }
      await back();
    }
    return;
  }
  if (task === 'capture' || task === 'landscapes') {
    for (const i of task === 'capture' ? [0] : [0, 1, 2, 3, 4]) {
      await restore('field-' + i);
      await act('resume');
      await p.waitForTimeout(300);
      await shot('map-' + i);
      await board.screenshot({ path: `${dir}/field-${i}.png` });
      await act('pause');
      await back();
    }
    return;
  }
  await hit('.ps-game[data-id="pinewatch"]');
  await hit('#learn');
  assert.match(await p.locator('dialog').innerText(), /ranger/i);
  await hit('#understood');
  await hit('#play');
  await p.waitForSelector(order('start'));
  assert.equal((await campaign()).screen, 'atlas');
  await shot('atlas');
  for (const d of ['Hard', 'Easy', 'Normal']) {
    await hit(`[data-difficulty="${d}"]`);
    assert.equal((await campaign()).difficulty, d);
  }
  await hit('[data-pass="0"]');
  await act('start');
  await board.waitFor();
  await shot('ready');
  await fits('opening');
  if (!phone) {
    const r = await board.boundingBox();
    assert(r.width < 1200);
    await hit('#fullscreen');
    await p.waitForSelector('html.pp-focus');
    await p.waitForTimeout(330);
    await shot('fullscreen');
    const big = await board.boundingBox();
    console.log('full screen', big);
    assert(big.width > r.width);
    await p.keyboard.press('Escape');
    await p.waitForSelector('html:not(.pp-focus)');
    await p.waitForTimeout(350);
    assert(Math.abs((await board.boundingBox()).width - r.width) < 2);
  }
  await act('speed');
  assert.equal(await p.locator(order('auto')).getAttribute('aria-pressed'), 'true');
  await p.waitForTimeout(300);
  assert.equal((await battle()).wave, 0);
  await point(288, 175);
  await shot('wheel');
  await fits('wheel');
  await act('Archer');
  assert.equal((await battle()).towers[3].kind, 'Archer');
  await point(288, 175);
  await act('Needle');
  const before = await battle();
  assert.equal(before.towers[3].branch, 0);
  assert.equal(before.towers.filter(Boolean).length, 1);
  await aim('Hero', 218, 220);
  const moved = await battle();
  assert.equal(before.gold, moved.gold);
  assert(Math.abs(moved.hero.at[0] - 218) < 5);
  if (task.startsWith('clock')) {
    // Auto is on, but the first wave waits for Start. The next one follows by itself.
    await p.waitForTimeout(5700);
    assert.equal((await battle()).wave, 0);
    await act('wave');
    const counting = () => /\ds/.test(document.querySelector('[data-order="wave"]')?.textContent);
    await p.waitForFunction(counting, null, { timeout: 90000 });
    const start = Date.now();
    assert.equal((await battle()).wave, 1);
    await p.waitForTimeout(1200);
    await act('pause');
    await p.waitForTimeout(4100);
    assert.equal((await battle()).wave, 1);
    await act('resume');
    await p.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:pinewatch'].state.battle
          .wave === 2,
      null,
      { timeout: 7000 },
    );
    const elapsed = Date.now() - start;
    console.log('Auto including pause', elapsed);
    assert(elapsed >= 8600 && elapsed < 11000);
    return;
  }
  if (!phone) await p.keyboard.press('w');
  else await act('wave');
  await p.waitForTimeout(650);
  assert((await battle()).live);
  await act('Flare');
  await shot('aim');
  await fits('aim');
  await act('cancel');
  assert.equal((await battle()).cooldown.Flare, 0);
  await aim('Block', 218, 150);
  assert((await battle()).cooldown.Block > 0);
  for (const name of ['Flare', 'Squall', 'Briar']) {
    await aim(name, 218, 150);
    assert((await battle()).cooldown[name] > 0);
  }
  await shot('combat');
  await act('pause');
  const paused = await campaign();
  await p.waitForTimeout(1100);
  assert.deepEqual(await campaign(), paused);
  // Phones use the whole screen for combat. Pause restores the shell toolbar.
  if (!phone) await act('resume');
  await hit('#how');
  const checkpoint = await campaign();
  await p.waitForTimeout(1050);
  assert.deepEqual(await campaign(), checkpoint);
  await hit('#understood');
  await reload();
  assert.deepEqual(await campaign(), checkpoint);
  await act('resume');
  await act('pause');
  await back();
  const saved = await read();
  await hit('.ps-settings');
  const download = p.waitForEvent('download');
  await hit('#backup');
  const f = await download;
  const bytes = await fs.readFile(await f.path());
  assert.deepEqual(JSON.parse(bytes), saved);
  const broken = structuredClone(saved);
  broken.slots['solo:pinewatch'].state.battle.hero = null;
  await p.setInputFiles('#pick', {
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(broken)),
  });
  await p.waitForSelector('#feedback:not(:empty)');
  assert.match(await p.locator('#feedback').innerText(), /No games changed/);
  assert.deepEqual(await read(), saved);
  await hit('#pp-close');
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForSelector('.ps-shelf');
  assert.equal(await read(), null);
  await load(bytes);
  await open();
  await act('resume');
  assert.equal((await battle()).towers[3].branch, 0);
  await shot('restored');
  console.log(
    'real pointer input, branch, hero, wave, block, three powers, cancel, pause, rules, reload, export/wipe/import passed',
  );
}
