// Pass a dedicated offline Page, a fresh output directory and visible-traces.ts output.
// 'full' compresses reading time only. 'timing', 'interrupt' and 'capture' use real frames.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

export async function visible(p, dir, runs, { phone, task }) {
  const key = 'pip-and-pine:library:1';
  const book = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const hit = selector => p.locator(selector).first()[phone ? 'tap' : 'click']();
  const open = id => hit(`.ps-game[data-id="${id}"]`);
  const click = async step => { for (const selector of step.clicks) await hit(selector); };
  const reload = async id => {
    const before = await book();
    await p.reload();
    await p.waitForSelector('.ps-modes');
    assert.equal(await p.locator('#notice:visible').count(), 0);
    assert.deepEqual(await book(), before);
    await open(id);
  };
  const fit = async id => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id);
  const table = p.locator('#table > *').first();
  const ready = () => p.waitForSelector('#table > :not([data-beat]) button:enabled, #rematch', { timeout: 30000 });
  const pendingRead = id => p.waitForFunction(id => {
    const s = JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots[`solo:${id}`].state;
    return document.querySelector('#table > [data-beat=read]') && !!(s.die || s.rolls || s.card != null);
  }, id);
  const frame = phase => p.waitForSelector(`#table > [data-beat="${phase}"]`, { timeout: 15000 });
  const shot = async name => {
    await fit(name);
    await p.mouse.move(0, 0);
    // A quick CPU choice can replace the table before a locator shot stabilizes.
    // Preserve the viewport at that instant; timing comes from the mutation log.
    if (task !== 'capture' && await table.getAttribute('data-beat'))
      await p.screenshot({ path: `${dir}/${name}.png` });
    else await table.screenshot({ path: `${dir}/${name}.png`, animations: 'disabled' });
  };
  assert.equal(await book(), null);
  const results = [];
  if (task === 'six') {
    const fix = (...faces) => p.evaluate(faces => {
      const normal = Math.random;
      Math.random = () => faces.length ? (faces.shift() - 0.5) / 6 : normal();
    }, faces);
    for (const mode of ['solo', 'together']) {
      const state = async () => (await book()).slots[`${mode}:pebble`].state;
      if (mode === 'together') await hit('.ps-modes button:last-child');
      await open('pebble');
      await hit('#play');
      const move = async (face, actor) => {
        await fix(face);
        await hit('[data-move="roll"]');
        assert.equal((await state()).die, face);
        await hit('[data-move="A"]');
        const s = await state();
        assert.equal(s.seat, face === 6 ? actor : 1 - actor);
        assert.equal(s.die, 0);
        return s;
      };
      await move(6, 0);
      await reload('pebble');
      await move(6, 0);
      await move(3, 0);
      if (mode === 'solo') {
        await fix(6);
        await frame('result');
        const once = await state();
        assert.equal(once.seat, 1);
        assert.equal(once.die, 0);
        assert.match(once.news, /Blue rolled 6/);
        await shot('six');
        await reload('pebble');
        await fix(6, 2);
        await pendingRead('pebble');
        assert.deepEqual((await state()).teams, once.teams);
        assert.equal((await state()).die, 6);
        await frame('result');
        const twice = await state();
        assert.equal(twice.seat, 1);
        assert.notDeepEqual(twice.teams, once.teams);
        await ready();
        assert.match((await state()).news, /Blue rolled 2/);
      } else {
        await move(6, 1);
        await reload('pebble');
        await move(6, 1);
        await move(2, 1);
      }
      assert.equal((await state()).seat, 0);
      results.push({ mode, rolls: [6, 6, 3, 6, 6, 2], final: await state() });
      await hit('#library');
      await p.waitForSelector('.ps-modes');
    }
    return results;
  }
  if (task === 'legacy' || task === 'original') {
    const restore = async data => {
      await hit('.ps-settings');
      await p.setInputFiles('#pick', { name: 'old.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
      await hit('#yes');
      assert.deepEqual(await book(), data);
    };
    assert.equal(Object.keys(runs.slots).length, 83);
    await restore(runs);
    if (task === 'original') {
      for (const id of ['pebble']) {
        await open(id);
        await p.waitForSelector('.ft-original');
        assert.equal(await table.getAttribute('data-beat'), null);
        await ready();
        assert.equal((await book()).slots[`solo:${id}`].state.log.length, 2);
        assert.equal(await table.getAttribute('data-beat'), null);
        await hit('#library');
        await p.waitForSelector('.ps-modes');
      }
      return { original: 1 };
    }
    await open('pebble');
    await pendingRead('pebble');
    const pending = (await book()).slots['solo:pebble'].state;
    assert.equal(pending.seat, 1, 'old six must not give an extra roll retrospectively');
    assert(pending.die);
    await hit('#library');
    await hit('.ps-settings');
    const pendingFile = p.waitForEvent('download');
    await hit('#backup');
    const file = await pendingFile;
    const chunks = [];
    for await (const c of await file.createReadStream()) chunks.push(c);
    const data = JSON.parse(Buffer.concat(chunks).toString());
    assert.deepEqual(data, await book());
    await p.evaluate(k => localStorage.removeItem(k), key);
    await p.reload();
    assert.equal(await book(), null);
    await restore(data);
    return { oldSlots: Object.keys(data.slots).length, pending };
  }
  for (const { id, seed, mode, initial, steps, result } of runs) {
    const slot = `${mode}:${id}`;
    const state = async () => (await book()).slots[slot].state;
    if (mode === 'together') await hit('.ps-modes button:last-child');
    await open(id);
    await p.locator('.pp-shot img').evaluate(img => img.decode());
    await hit('#learn');
    await hit('#understood');
    await p.evaluate(({ seed, slot, key, fast }) => {
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
      const set = window.nativeSet ??= Storage.prototype.setItem;
      window.writes = [];
      Storage.prototype.setItem = function (k, value) {
        if (k === key) window.writes.push(JSON.parse(value).slots[slot].state);
        set.call(this, k, value);
      };
      if (fast && !window.flushBeats) {
        // Advance only the game's RAF callbacks. Leave browser input and paint clocks alone.
        const queue = new Map();
        let token = 0, ms = 0;
        window.requestAnimationFrame = cb => { queue.set(++token, cb); return token; };
        window.cancelAnimationFrame = n => queue.delete(n);
        window.flushBeats = () => {
          const active = () => document.querySelector('#table > [data-beat]') && !document.querySelector('#rematch');
          for (let i = 0; i < 3000 && active(); i++) {
            const current = Array.from(queue.values());
            queue.clear();
            ms += 80;
            for (const cb of current) cb(ms);
          }
          if (active()) throw Error('Stuck CPU');
        };
      }
    }, { seed, slot, key, fast: task === 'full' });
    await hit('#play');
    assert.deepEqual(await state(), initial, slot);
    await fit(id);
    if (task === 'full' || task === 'live') {
      let clicks = 0;
      for (const [i, step] of steps.entries()) {
        if (step.cpu) continue;
        for (const selector of step.clicks) {
          // A replacement move button may land at the old pointer's edge;
          // move clear of its hover lift before the next physical click.
          if (!phone) await p.mouse.move(0, 0);
          await hit(selector);
          clicks++;
        }
        if (task === 'live') await ready();
        else await p.evaluate(() => window.flushBeats());
        if (!steps[i + 1]?.cpu) assert.deepEqual(await state(), step.state, `${slot} ${i}`);
      }
      assert.equal(await p.locator('#outcome strong').innerText(), result);
      const writes = await p.evaluate(() => window.writes);
      assert.equal(writes.length, 1 + steps.length, slot);
      for (const [i, step] of steps.entries()) assert.deepEqual(writes[i + 1], step.state, `${slot} move ${i}`);
      if (id === 'pebble') {
        const winning = steps.at(-1).state;
        assert.match(winning.news, /rolled 6 .*Home/);
        assert.doesNotMatch(await table.innerText(), /roll(?:s)? again/i);
        assert.equal(await p.locator('[data-move="roll"]').count(), 0);
      }
      await shot(`${mode}-${id}-finish`);
      await hit('#rematch');
      assert.equal(await p.locator('#rematch').count(), 0);
      results.push({ slot, result, clicks, writes: writes.length });
    } else {
      const cpu = steps.findIndex(s => s.cpu);
      for (const step of steps.slice(0, cpu - 1)) await click(step);
      await p.evaluate(() => {
        window.beats = [];
        const position = () => {
          const board = document.querySelector('#table > *');
          const top = el => el.getBoundingClientRect().top + scrollY;
          return [top(board), top(board.querySelector('.rl-map') ?? board)];
        };
        window.positions = [position()];
        new MutationObserver(() => {
          const t = document.querySelector('#table > *');
          if (!t) return;
          window.positions.push(position());
          const phase = t.dataset.beat || 'ready';
          const line = t.innerText.slice(0, 320);
          const prev = window.beats.at(-1);
          if (prev?.phase === phase && prev.line === line) return;
          const leak = t.querySelector('.pp-strip .pc-card');
          window.beats.push({ phase, line, at: performance.now(), leak: !!leak, live: t.querySelectorAll('button:enabled').length });
        }).observe(document.querySelector('#table'), { attributes: true, childList: true, subtree: true });
      });
      await click(steps[cpu - 1]);
      const end = steps.findIndex((s, i) => i > cpu && !s.cpu) - 1;
      if (task === 'layout') {
        await p.waitForSelector('.pp-skip');
        await fit(id);
        const bounds = await p.locator('.pp-skip').boundingBox();
        assert(bounds.x >= 0 && bounds.x + bounds.width <= p.viewportSize().width + 1);
        assert(bounds.width >= 42 && bounds.height >= 44);
        await ready();
        await p.waitForSelector('.pp-skip', { state: 'detached' });
        const positions = await p.evaluate(() => window.positions);
        const shifts = [0, 1].map(i => {
          const y = positions.map(row => row[i]);
          return Math.max(...y) - Math.min(...y);
        });
        assert.deepEqual(await state(), steps[end].state, slot);
        results.push({slot, shifts});
      } else if (task === 'skip') {
        const skip = p.locator('.pp-skip');
        await skip.waitFor();
        const at = Date.now();
        if (!phone) await skip.press('Enter');
        else if (id === 'pebble') await hit('.rl-report');
        else await skip.tap();
        await ready();
        const elapsed = Date.now() - at;
        assert(elapsed < 1400, `${id} skip ${elapsed} ms`);
        assert.equal(await skip.count(), 0);
        assert.deepEqual(await state(), steps[end].state, slot);
        const writes = await p.evaluate(() => window.writes);
        assert.equal(writes.length, end + 2);
        for (let i = 0; i <= end; i++) assert.deepEqual(writes[i + 1], steps[i].state, `${slot} skip ${i}`);
        await p.waitForTimeout(450);
        assert.deepEqual(await state(), steps[end].state, 'a stale timer made a second move');
        results.push({slot, elapsed, writes:writes.length});
      } else if (task === 'interrupt') {
        const freeze = async (pause, resume) => {
          await pause();
          await p.waitForSelector('#table > [data-paused="true"]');
          const before = await state();
          const text = await table.innerText();
          await p.waitForTimeout(1800);
          assert.deepEqual(await state(), before);
          assert.equal(await table.innerText(), text);
          await resume();
        };
        await freeze(() => hit('#how'), () => p.keyboard.press('Escape'));
        await freeze(() => p.evaluate(() => window.dispatchEvent(new Event('blur'))),
          () => p.evaluate(() => window.dispatchEvent(new Event('focus'))));
        await freeze(() => p.evaluate(() => {
          Object.defineProperty(document, 'hidden', { configurable: true, value: true });
          document.dispatchEvent(new Event('visibilitychange'));
        }), () => p.evaluate(() => {
          delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        }));
        await freeze(() => p.evaluate(() => window.dispatchEvent(new Event('pagehide'))),
          () => p.evaluate(() => window.dispatchEvent(new Event('pageshow'))));
        if (id === 'color') await frame('choice');
        else await pendingRead(id);
        const pending = await state();
        await hit('#library');
        await p.waitForTimeout(1800);
        assert.deepEqual(await state(), pending);
        await open(id);
        if (id !== 'color') {
          assert.equal(await table.getAttribute('data-beat'), 'read', 'same-session return must not skip the read');
          await p.waitForTimeout(200);
          assert.equal(await table.getAttribute('data-beat'), 'read');
        }
        assert.deepEqual(await state(), pending);
        await reload(id);
        await frame('result');
        assert.deepEqual(await state(), steps[end].state, slot);
        await reload(id);
        await ready();
        assert.deepEqual(await state(), steps[end].state, slot);
        await click(steps[end + 1]);
        await hit('#new');
        await hit('#yes');
        const start = await state();
        await p.waitForTimeout(1600);
        assert.deepEqual(await state(), start);
        results.push({ slot, pause: true, pending: true, restored: true });
      } else {
        if (id !== 'color') {
          await pendingRead(id);
          await frame('choice');
          await shot(id);
        }
        await frame('result');
        if (id === 'color') await shot(id);
        await ready();
        const beats = await p.evaluate(() => window.beats);
        await fs.writeFile(`${dir}/${id}.json`, JSON.stringify(beats, null, 2));
        assert.deepEqual(await state(), steps[end].state, slot);
        assert.equal(await p.evaluate(() => window.writes.length), end + 2);
        for (const [i, beat] of beats.entries()) {
          if (beat.phase === 'ready') continue;
          assert.equal(beat.live, 0);
          assert.equal(beat.leak, false);
          const elapsed = beats[i + 1].at - beat.at;
          const race = id === 'pebble';
          if (beat.phase === 'choice') assert(elapsed >= (id === 'color' ? 1200 : race ? 385 : 300), `${id} choice ${elapsed}`);
          if (beat.phase === 'result') assert(elapsed >= (id === 'color' ? 1450 : race ? 650 : 850), `${id} result ${elapsed}`);
          if (beat.phase === 'read' && id !== 'color' && beats[i + 1].phase === 'choice') assert(elapsed >= (race ? 500 : 450), `${id} read ${elapsed}`);
        }
        assert(beats.some(b => b.phase === 'choice'));
        assert(beats.some(b => b.phase === 'result'));
        const recap = await table.innerText();
        await reload(id);
        assert.equal(await table.innerText(), recap);
        await shot(`${id}-recap`);
        if (id !== 'color') {
          await click(steps[end + 1]);
          await shot(`${id}-playing`);
        }
        results.push({ slot, phases: beats.map((b, i) => [b.phase, Math.round((beats[i + 1]?.at ?? b.at) - b.at)]) });
      }
    }
    console.log(JSON.stringify(results.at(-1)));
    await hit('#library');
    await p.waitForSelector('.ps-modes');
  }
  if (task === 'layout') for (const r of results) assert(Math.max(...r.shifts) < 1, `${r.slot} shifted ${r.shifts} px`);
  return results;
}
