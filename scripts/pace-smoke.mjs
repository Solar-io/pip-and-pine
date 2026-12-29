// Supply a fresh offline Page, an empty output directory and synthetic saves only.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

export async function pace(p, dir, { phone, task, old, trace, still = false }) {
  const key = 'pip-and-pine:library:1';
  const book = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const state = async (id = 'farkle') => (await book()).slots[`solo:${id}`].state;
  const click = (sel) => p.locator(sel).first()[phone ? 'tap' : 'click']();
  const open = (id) => click(`[data-id="${id}"]`);
  const shop = async () => {
    await click('#library');
    await p.waitForSelector('.ps-modes');
  };
  const restart = async () => {
    await click('#new');
    await click('#yes');
  };
  const fit = async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const fresh = async (id) => {
    await open(id);
    await p.locator('.pp-shot img').evaluate((img) => img.decode());
    await click('#learn');
    await click('#understood');
    await click('#play');
    await fit();
  };
  const roll = '.fk .pdi-actions button:first-child';
  const bank = '.fk .pdi-actions button:last-child';
  const fixed = (faces) =>
    p.evaluate((faces) => {
      const orig = Math.random;
      Math.random = () => {
        const d = faces.shift();
        if (!faces.length) Math.random = orig;
        return (d - 0.5) / 6;
      };
    }, faces);
  const change = async (data, invalid = false) => {
    await click('.ps-settings');
    await p.setInputFiles('#pick', {
      name: 'sample.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    });
    if (invalid) {
      await p.waitForSelector('#feedback:text("No games changed")');
      await click('#pp-close');
    } else await click('#yes');
  };
  const startLog = () =>
    p.evaluate(() => {
      window.steps = [];
      const at = performance.now();
      const sample = (event = '') => {
        const text = (sel) => document.querySelector(sel)?.textContent;
        const row = {
          ms: Math.round(performance.now() - at),
          event,
          status: text('.dt-status'),
          loss: text('.fk-loss'),
          active: document.querySelector('.pdi-on')?.dataset.seat,
          score: text('[data-seat="1"] .dt-score strong'),
          tray: text('[data-seat="1"] .dt-note'),
          faces: [...document.querySelectorAll('.fk-dice .pdi-die')]
            .map((d) => d.getAttribute('aria-label'))
            .join(''),
          picked: document.querySelectorAll('.fk-dice [aria-pressed=true]').length,
        };
        window.steps.push(row);
      };
      new MutationObserver(() => sample()).observe(document.querySelector('#table'), {
        childList: true,
        subtree: true,
        attributes: true,
      });
      for (const type of ['animationstart', 'animationend'])
        document.addEventListener(type, (e) => sample(type + ':' + e.animationName));
    });
  const finishLog = async () => {
    const steps = await p.evaluate(() => window.steps);
    await fs.writeFile(dir + '/phases.json', JSON.stringify(steps, null, 2));
    return steps;
  };
  const score = (n) =>
    p.waitForFunction(
      ([k, n]) => JSON.parse(localStorage.getItem(k)).slots['solo:farkle'].state.points[1] === n,
      [key, n],
    );
  const miss = [2, 2, 3, 4, 6, 6],
    keep = [1, 1, 1, 5, 2, 3];
  assert.equal(await book(), null);
  if (task === 'timing' || task === 'capture') {
    await fresh('farkle');
    await startLog();
    await fixed([...miss, ...keep]);
    await click(roll);
    await p.waitForSelector('.dt-throw[data-from="1"]');
    await p.waitForSelector('.fk-dice [aria-pressed=true]');
    await fit();
    await p.locator('.fk').screenshot({ path: dir + '/farkle.png' });
    await score(1050);
    const steps = await finishLog();
    const results = steps.filter((s) => s.faces === '111523');
    const picked = results.find((s) => s.picked);
    const settled = results.filter((s) => !s.picked && s.event.startsWith('animationend:')).at(-1);
    const gap = picked.ms - (settled ?? results[0]).ms;
    console.log('unmarked still ms', gap, 'first highlighted', picked.status);
    assert.ok(gap >= 1150, 'Pine must leave unmarked dice still for a full reading beat');
    if (!still) assert.ok(settled, 'CPU throw animated');
    assert.equal(picked.picked, 4);
    assert.equal(picked.score, '0');
    assert.match(picked.status, /1.*1.*1.*5.*1,050/);
    const rack = steps.find((s) => s.status?.includes('bank 1,050') && !s.picked);
    assert.ok(rack.ms - picked.ms >= 950, 'explain before committing keep');
    assert.ok(steps.find((s) => s.score === '1,050').ms - rack.ms >= 950, 'announce before banking');
    const recap = await p.locator('.fk-last').innerText();
    assert.match(recap, /banked 1,050/);
    await fixed([1, 2, 2, 3, 3, 6]);
    await click(roll);
    await click('.fk-dice button');
    await click(roll);
    assert.equal(await p.locator('.fk-last').innerText(), recap);
    await p.reload();
    await open('farkle');
    assert.equal(await p.locator('.fk-last').innerText(), recap);
    await restart();
    assert.equal(await p.locator('.fk-last').count(), 0);
    return { gap, picked, rack, recap };
  }
  if (task === 'legacy') {
    await change(old);
    assert.deepEqual(await book(), old);
    const broken = structuredClone(old);
    broken.slots['solo:brook'].state.queue = [1, 2];
    await change(broken, true);
    assert.deepEqual(await book(), old);
    await click('.ps-settings');
    const pending = p.waitForEvent('download');
    await click('#backup');
    const download = await pending;
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const exported = JSON.parse(Buffer.concat(chunks).toString());
    assert.deepEqual(exported, old);
    await click('#pp-close');
    await p.evaluate((k) => localStorage.removeItem(k), key);
    await p.reload();
    assert.equal(await book(), null);
    await change(exported);
    assert.deepEqual(await book(), old);
    await open('farkle');
    assert.equal(await p.locator('.dt-throw').count(), 0);
    assert.deepEqual(await state(), old.slots['solo:farkle'].state);
    await score(1050);
    await shop();
    await open('brook');
    assert.deepEqual(await state('brook'), old.slots['solo:brook'].state);
    await click('#how');
    assert.match(await p.locator('dialog').innerText(), /4 lives/);
    await click('#understood');
    await click('.arc-cover');
    await p.waitForTimeout(200);
    await click('.arc-pause');
    const rider = await state('brook');
    assert.equal(rider.lives, 5);
    assert.equal(rider.row, 3);
    await p.reload();
    await open('brook');
    assert.deepEqual(await state('brook'), rider);
    await restart();
    const clean = await state('brook');
    assert.equal(clean.row, 11);
    assert.equal(clean.time, 0);
    await click('#how');
    assert.match(await p.locator('dialog').innerText(), /level 3/);
    await click('#understood');
    for (const [id, slot] of Object.entries(old.slots))
      if (!['solo:farkle', 'solo:brook'].includes(id)) assert.deepEqual((await book()).slots[id], slot);
    return { slots: Object.keys(old.slots).length, rider, clean };
  }
  if (task === 'match') {
    await fresh('farkle');
    await startLog();
    // From an empty table to game over. Control the faces, not the actions or timer.
    const straight = [1, 2, 3, 4, 5, 6];
    for (const total of [0, 1500, 3000, 4500, 5550]) {
      const faces = total === 0 ? [1, 2, 3, 4, 6, 2, 2, 2, 3, 4, 6] : total === 5550 ? keep : straight;
      await fixed([5, 2, 3, 4, 6, 2, ...faces]);
      await click(roll);
      await click('.fk-dice button');
      await click(roll);
      await click(bank);
      if (!total) {
        await p.waitForSelector('.dt-throw[data-from="1"]');
        await p.waitForSelector('.fk-loss', { timeout: 15000 });
        assert.match(await p.locator('.fk-loss').innerText(), /100/);
        assert.equal(await p.locator('.pdi-on').getAttribute('data-seat'), '1');
        await p.waitForSelector('.fk .pdi-actions button:enabled');
        assert.deepEqual((await state()).miss, [2, 2, 3, 4, 6]);
        assert.match(await p.locator('.fk-last').innerText(), /100 lost/);
      } else await score(total);
      await fit();
    }
    await p.waitForSelector('#rematch');
    const end = await state();
    assert.deepEqual(end.points, [250, 5550]);
    assert.equal(await p.locator('.dt-won').getAttribute('data-seat'), '1');
    await p.screenshot({ path: dir + '/win.png' });
    const turns = await finishLog();
    const reads = turns.filter((s) => s.status?.startsWith('Pine rolled') && !s.event);
    assert.equal(reads.length, 6); // Opening keep and bust, three hot rolls and a winning keep.
    for (const reading of reads) {
      assert.equal(reading.picked, 0);
      assert.ok(!reading.loss);
      const choice = turns.find((s) => s.ms > reading.ms && s.status !== reading.status);
      assert.ok(choice.ms - reading.ms >= 1200, JSON.stringify({ reading, choice }));
      assert.equal(choice.faces, reading.faces);
      assert.equal(choice.score, reading.score);
      assert.ok(choice.picked || choice.loss);
    }
    const finished = await book();
    await click('#rematch');
    assert.deepEqual((await state()).points, [0, 0]);
    await shop();
    await change(finished);
    assert.deepEqual(await book(), finished);
    await p.reload();
    assert.deepEqual(await state(), end);
    // Finished games without records offer fresh play rather than a resume link.
    await fresh('farkle');
    assert.deepEqual((await state()).points, [0, 0]);
    await shop();
    await click('.ps-modes button:last-child');
    await fresh('farkle');
    await fixed([...miss, ...keep]);
    await click(roll);
    await p.waitForSelector('[data-seat="1"].pdi-on');
    await click(roll);
    await p.waitForTimeout(2300);
    const together = (await book()).slots['together:farkle'].state;
    assert.deepEqual(together.dice, keep);
    assert.equal(together.turn, 1);
    return { end, together, events: turns.length };
  }
  if (task === 'interrupt' || task === 'hidden') {
    await fresh('farkle');
    await fixed([...miss, ...keep]);
    await click(roll);
    await p.waitForSelector('.dt-throw[data-from="1"]');
    const held = await state();
    assert.deepEqual(held.dice, keep);
    if (task === 'interrupt') {
      await click('#how');
      await p.waitForTimeout(3600);
      assert.deepEqual(await state(), held);
      await p.keyboard.press('Escape');
      await p.waitForSelector('dialog', { state: 'hidden' });
    }
    if (task === 'interrupt') {
      const session = await p.context().newCDPSession(p);
      await session.send('Emulation.setFocusEmulationEnabled', { enabled: false });
      await p.bringToFront();
      const second = await p.context().newPage();
      try {
        await second.bringToFront();
        await p.waitForFunction(() => !document.hasFocus(), null, { polling: 100 });
        await p.waitForTimeout(4400);
        assert.deepEqual(await state(), held);
      } finally {
        await second.close();
        await p.bringToFront();
        await session.send('Emulation.setFocusEmulationEnabled', { enabled: true });
      }
    }
    // Some automation profiles emulate an always-visible document even if the tab loses focus.
    // Exercise the visibility event independently; do not mistake focus loss for hiding.
    await p.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await p.waitForTimeout(4600);
    assert.deepEqual(await state(), held);
    await p.evaluate(() => {
      delete document.hidden;
      delete document.visibilityState;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await p.waitForSelector('.fk-dice [aria-pressed=true]');
    await click('#new');
    await p.waitForTimeout(2400);
    assert.deepEqual(await state(), held);
    await click('#cancel');
    await score(1050);
    await fixed([...miss, ...keep]);
    await click(roll);
    await p.waitForSelector('.dt-throw[data-from="1"]');
    const saved = await state();
    await p.reload();
    await open('farkle');
    assert.deepEqual(await state(), saved);
    assert.equal(await p.locator('.dt-throw').count(), 0);
    await score(2100);
    await fixed([...miss, ...keep]);
    await click(roll);
    await p.waitForSelector('.dt-throw[data-from="1"]');
    await restart();
    const clean = await state();
    assert.deepEqual(clean.points, [0, 0]);
    await p.waitForTimeout(4200);
    assert.deepEqual(await state(), clean);
    await fixed([...miss, ...keep]);
    await click(roll);
    await p.waitForSelector('.dt-throw[data-from="1"]');
    const leaving = await state();
    await shop();
    await p.waitForTimeout(4200);
    assert.deepEqual(await state(), leaving);
    return { held, saved, clean, leaving };
  }
  if (task === 'direct') {
    await fresh('brook');
    await click('.arc-cover');
    if (phone) {
      const session = await p.context().newCDPSession(p);
      const b = await p.locator('.arc-stage canvas').boundingBox();
      const x = Math.round(b.x + b.width / 2),
        y = Math.round(b.y + b.height / 2);
      const drag = (type, dx = 0, dy = 0) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy, id: 1 }],
        });
      await drag('touchStart');
      await drag('touchMove', -40);
      await drag('touchMove', -40, -40);
      await drag('touchEnd');
    } else {
      await p.keyboard.press('ArrowLeft');
      await p.keyboard.press('ArrowUp');
    }
    await p.waitForTimeout(480);
    await fit();
    await p.screenshot({ path: dir + '/moving.png' });
    if (phone) await click('.arc-pause');
    else await p.keyboard.press('Escape');
    const stopped = await state('brook');
    assert.equal(stopped.row, 10);
    assert.equal(stopped.x, 180);
    await p.waitForTimeout(1300);
    assert.deepEqual(await state('brook'), stopped);
    await p.reload();
    await open('brook');
    await p.waitForSelector('.arc-cover');
    assert.deepEqual(await state('brook'), stopped);
    await click('.arc-cover');
    await p.waitForTimeout(180);
    if (phone) await click('.arc-pause');
    await click('#how');
    const rules = await state('brook');
    await p.waitForTimeout(1200);
    await click('#understood');
    assert.deepEqual(await state('brook'), rules);
    assert.ok(rules.remaining < stopped.remaining);
    await restart();
    const clean = await state('brook');
    assert.equal(clean.lives, 3);
    assert.equal(clean.level, 1);
    return { stopped, rules, clean };
  }
  if (task === 'route') {
    // Advance the animation clock deterministically; no gameplay state injection.
    // Input: the 60 Hz tap trace from bun scripts/brook-balance.ts --trace.
    await fresh('brook');
    const startClock = () =>
      p.evaluate(() => {
        const queue = new Map();
        let id = 0,
          tick = 0;
        const at = performance.now();
        const old = window.requestAnimationFrame,
          cancel = window.cancelAnimationFrame;
        window.requestAnimationFrame = (f) => {
          queue.set(++id, f);
          return id;
        };
        window.cancelAnimationFrame = (id) => queue.delete(id);
        Object.defineProperty(performance, 'now', {
          configurable: true,
          value: () => at + (tick * 1000) / 60,
        });
        window.advance = (n) => {
          while (n > 0 && queue.size) {
            const d = Math.min(n, 5);
            tick += d;
            n -= d;
            const callbacks = [...queue.values()];
            queue.clear();
            for (const f of callbacks) f(performance.now() + 0.01);
          }
        };
        window.realTime = () => {
          window.requestAnimationFrame = old;
          window.cancelAnimationFrame = cancel;
          delete performance.now;
        };
        document.querySelector('.arc-cover').click();
      });
    const events = [];
    let captured = false,
      resumed = false;
    await startClock();
    const touch = phone ? await p.context().newCDPSession(p) : null;
    await p.evaluate((n) => window.advance(n), trace.taps[0][0]);
    for (const [i, [frame, dirKey]] of trace.taps.entries()) {
      const next = trace.taps[i + 1]?.[0] ?? trace.frame;
      const n = next - frame;
      if (!resumed && frame >= trace.stamps[2]) {
        await p.evaluate(() => {
          document.querySelector('.arc-pause').click();
          window.realTime();
        });
        const halfway = await state('brook');
        assert.equal(halfway.level, 2);
        await p.reload();
        await open('brook');
        assert.deepEqual(await state('brook'), halfway);
        await startClock();
        resumed = true;
      }
      if (touch) {
        const b = await p.locator(`[data-key="${dirKey}"]`).boundingBox();
        const pt = { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), id: 1 };
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else await p.keyboard.press('Arrow' + dirKey[0].toUpperCase() + dirKey.slice(1));
      const hud = await p.evaluate((n) => {
        window.advance(n);
        return document.querySelector('.arc-hud strong').textContent;
      }, n);
      if (hud !== events.at(-1)) events.push(hud);
      if (!captured && next >= trace.stamps[2] - 80 && dirKey === 'up') {
        await p.screenshot({ path: dir + '/brook.png', clip: await p.locator('.arc-stage canvas').boundingBox() });
        captured = true;
      }
    }
    await p.evaluate(() => document.querySelector('.arc-pause').click());
    const milestone = await state('brook');
    assert.equal(milestone.level, 3);
    assert.ok(milestone.lives > 0);
    assert.equal(await p.locator('#rematch').count(), 0);
    await p.evaluate(() => {
      document.querySelector('.arc-cover').click();
      window.advance(60 * 240);
      window.realTime();
    });
    await p.waitForSelector('#rematch');
    const end = await state('brook');
    assert.equal(end.lives, 0);
    assert.equal(end.level, 3);
    assert.equal(await p.locator('#outcome .pp-trial').getAttribute('data-earned'), 'true');
    await p.screenshot({ path: dir + '/end.png' });
    const finished = await book();
    await click('#rematch');
    assert.equal((await state('brook')).level, 1);
    assert.equal((await state('brook')).lives, 3);
    await shop();
    const badge = p.locator('[data-id="brook"] .ps-record');
    const checkBest = async () => {
      assert.equal(await badge.getAttribute('data-gold'), 'true');
      assert.match(await badge.innerText(), /★ Best 6 delivered/);
    };
    await checkBest();
    await p.reload();
    await checkBest();
    await p.screenshot({ path: dir + '/shelf-record.png' });
    const restarted = await book();
    assert.equal(restarted.slots['solo:brook'].record.gold, true);
    await change(restarted);
    await checkBest();
    await change(finished);
    await p.reload();
    assert.deepEqual(await book(), finished);
    await fresh('brook');
    assert.equal((await state('brook')).level, 1);
    return { events, milestone, end };
  }
  throw Error('Unknown test ' + task);
}
