import assert from 'node:assert/strict';

// Caller supplies a fresh offline page on the shelf. No clocks or game state
// are modified; time each dodge from the distance displayed on screen.
export async function runBridge(p, dir, { phone, capture = false, old }) {
  const key = 'pip-and-pine:library:1', tile = '.ps-game[data-id="runner"]';
  const book = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const saved = async () => (await book()).slots['solo:runner'].state;
  const hit = selector => phone ? p.locator(selector).tap() : p.locator(selector).click();
  const snap = name => p.screenshot({ path: `${dir}/${name}.png` });
  const load = async data => {
    await hit('.ps-settings');
    await p.locator('#pick').setInputFiles({ name: 'old.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  };
  const cd = await p.context().newCDPSession(p);
  const swipe = async (dx, dy) => {
    const { width, height } = p.viewportSize();
    const touch = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y, id: 1 }] : [] });
    await touch('touchStart', width / 2, height * .64);
    await touch('touchMove', width / 2 + dx, height * .64 + dy);
    await touch('touchEnd');
  };
  const at = m => p.waitForFunction(target => {
    const text = document.querySelector('.arc-hud strong')?.textContent;
    return Number(text?.match(/(\d+) m/)?.[1]) >= target || !!document.querySelector('#rematch');
  }, m, { timeout: 25000 });
  const active = '.arc[data-running=true] canvas';
  assert.equal(await p.locator('.ps-game').count(), 69);
  if (old) {
    await load(old);
    await hit('#yes');
    assert.deepEqual(await book(), old);
  }
  await p.locator(tile).scrollIntoViewIfNeeded();
  await p.locator(tile).screenshot({ path: `${dir}/box.png` });
  await hit(tile);
  if (!capture) assert(await p.locator('.pp-shot img').evaluate(async img => { await img.decode(); return img.naturalWidth > 250; }));
  await hit('#learn');
  assert.match(await p.locator('.pp-steps').innerText(), /Ridge/);
  await hit('#understood');
  await hit('#play');
  await snap('picker');
  for (const [name, pace] of [['Gale', 2], ['Gust', 1], ['Breeze', 0]]) {
    await hit(`.run-card button:text-is("${name}")`);
    assert.equal((await saved()).pace, pace);
  }
  await hit('#sound');
  await hit('#music');
  await hit('.arc-cover');
  const b = await p.locator(active).boundingBox(), view = p.viewportSize();
  assert(Math.abs(b.width - view.width) < 2 && Math.abs(b.height - view.height) < 2, JSON.stringify({ b, view }));
  await at(6);
  if (phone) await swipe(-59, 0); else await p.keyboard.press('ArrowLeft');
  await at(12);
  await hit('.arc-pause');
  const pre = await saved();
  assert.equal(pre.lane, -1);
  await hit('#how');
  await hit('#understood');
  await hit('#new');
  await hit('#cancel');
  await p.reload();
  await hit(tile);
  assert.match(await p.locator('.arc-cover').innerText(), /Resume/);
  assert.deepEqual(await saved(), pre);
  await hit('.arc-cover');
  if (phone) await swipe(56, 0); else await p.keyboard.press('d');
  await at(36);
  await snap('road');
  if (capture) {
    await p.locator('.arc-stage canvas').evaluate(c => c.toDataURL('image/png')).then(async url => {
      const { writeFile } = await import('node:fs/promises');
      await writeFile(`${dir}/preview.png`, Buffer.from(url.split(',')[1], 'base64'));
    });
    return { b, pre: pre.distance };
  }
  await at(51);
  if (phone) await swipe(0, -62); else await p.keyboard.press('Space');
  await at(76);
  if (phone) await swipe(0, 58); else await p.keyboard.press('ArrowDown');
  await at(85);
  if (phone) await swipe(-58, 0);
  await at(91);
  await snap('fork');
  await at(104);
  if (phone) await hit('.arc-pause'); else await p.keyboard.press('Escape');
  const branch = await saved();
  assert.equal(branch.forks, 1, JSON.stringify(branch));
  assert.equal(branch.road, phone ? 'grove' : 'ridge');
  assert.equal(branch.shield, phone);
  await hit('.arc-cover');
  await p.locator('#rematch').waitFor({ timeout: 35000 });
  await snap('finish');
  const crash = await p.evaluate(() => {
    const box = s => { const e = document.querySelector(s), b = e?.getBoundingClientRect(); return b?.width && getComputedStyle(e).display !== 'none' ? b : null; };
    const parts = ['.pp-bar', '.pp-result', '.pp-trial', '.run-card', '.run-missions'].map(s => [s, box(s)]).filter(([, b]) => b);
    const road = box('.arc-stage canvas');
    return {
      full: road.left <= 0 && road.top <= 0 && road.right >= innerWidth && road.bottom >= innerHeight,
      covered: parts.flatMap(([a, x], i) => parts.slice(i + 1).filter(([, y]) => x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom).map(([b]) => `${a} ${b}`)),
      out: document.elementFromPoint(box('#library').x + 20, box('#library').y + 20)?.closest('#library')?.id,
    };
  });
  assert.deepEqual(crash, { full: !!phone, covered: [], out: 'library' }, 'the crash screen keeps the road, its cards apart and Games in reach');
  const end = await saved();
  assert(end.crash && end.best[0] === end.score);
  await hit('#rematch');
  await p.locator(active).waitFor();
  await at(3);
  await hit('.arc-pause');
  const again = await saved();
  assert(again.distance > 0 && again.distance < 55 && again.best[0] === end.score);
  await hit('#new');
  await hit('#yes');
  await hit('.run-card button:text-is("Gale")');
  assert.deepEqual((await saved()).best, end.best);
  await hit('#library');
  if (old) {
    const before = await book();
    const original = structuredClone(before);
    delete original.slots['solo:runner'];
    assert.deepEqual(original, old);
    const bad = structuredClone(before);
    bad.slots['solo:runner'].state.rows[0].lanes[0] = 'invalid';
    await load(bad);
    await p.locator('#feedback').filter({ hasText: 'No games changed' }).waitFor();
    assert.deepEqual(await book(), before);
    await hit('#pp-close');
    await load(before);
    await hit('#yes');
    assert.deepEqual(await book(), before);
  }
  return { b, resumeAt: pre.distance, route: branch.road, finish: end.distance, score: end.score, retryAt: again.distance, slots: Object.keys((await book()).slots).length };
}
