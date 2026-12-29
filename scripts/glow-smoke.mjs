import assert from 'node:assert/strict';

// Caller supplies a touch-emulated Chromium page (isMobile, hasTouch) on the built app and
// `done`, a finished Glow Grove save. The last screen keeps the whole phone, offers the maze
// map, and a maze picked there is a live game again with nothing of the old progress lost.
export async function glowMap(p, url, done) {
  const slot = () => p.evaluate(() => JSON.parse(localStorage['pip-and-pine:library:1']).slots['solo:glow'].state);
  await p.goto(url);
  await p.evaluate((state) => {
    localStorage.clear();
    const slots = { 'solo:glow': { state, past: [], at: Date.now() } };
    localStorage['pip-and-pine:library:1'] = JSON.stringify({ format: 'pip-and-pine/1', mode: 'solo', slots });
  }, done);
  await p.reload();
  await p.locator('[data-id="glow"]').tap();
  await p.waitForSelector('.arc-live.arc-over');
  await p.locator('.glow-open').tap();
  const sizes = await p.locator('dialog[open] button').evaluateAll((all) => all.map((b) => b.getBoundingClientRect()).map((r) => Math.min(r.width, r.height)));
  assert.equal(sizes.length, 31);
  assert(Math.min(...sizes) >= 44, 'every maze is an easy touch target');
  await p.locator('[data-maze="2"]').tap();
  await p.waitForSelector('.arc-live:not(.arc-over) .arc-cover[hidden]', { state: 'attached' });
  assert.equal(await p.locator('.pp-room').count() > 0, true);
  const { level, cleared, stage } = await slot();
  assert.deepEqual({ level, cleared, stage }, { level: 2, cleared: 30, stage: 'play' });
}
