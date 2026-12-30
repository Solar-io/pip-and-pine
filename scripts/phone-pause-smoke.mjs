import assert from 'node:assert/strict';

// Caller supplies a touch-emulated Chromium page (isMobile, hasTouch) on the built app.
// Layout needs a real browser: nothing on a phone may scroll under a drag, and a game
// that pauses, or is turned mid-run, keeps its own picture on the whole screen.
const upright = { width: 393, height: 852 }, turned = { width: 852, height: 393 };
const tools = ['#library', '#how', '#new', '#sound', '#music', '#fullscreen'];

export async function phonePause(p, url, dir, { only } = {}) {
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints });
  const fresh = async (id, size) => {
    await p.setViewportSize(size);
    await p.goto(url);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await p.locator(`[data-id="${id}"]`).tap();
    await p.locator('#play').tap();
    await p.waitForSelector('#table > *');
  };
  const steady = async (label) => {
    const { width, height } = p.viewportSize();
    const at = { x: Math.round(width / 2), y: Math.round(height * 0.84), id: 1 };
    await touch('Start', at);
    for (let i = 1; i <= 8; i++) await touch('Move', { ...at, y: at.y - i * 26 });
    await touch('End');
    await p.waitForTimeout(250);
    const page = await p.evaluate(() => ({
      y: scrollY,
      over: document.scrollingElement.scrollHeight - innerHeight,
      wide: document.scrollingElement.scrollWidth - innerWidth,
    }));
    assert.deepEqual(page, { y: 0, over: 0, wide: 0 }, `${label} scrolls the page`);
  };
  const paused = async (label, resume) => {
    const view = await p.evaluate(({ tools, resume }) => {
      const covers = [...document.querySelectorAll('#table canvas')].some((c) => {
        const b = c.getBoundingClientRect();
        return b.left <= 0.5 && b.top <= 0.5 && b.right >= innerWidth - 0.5 && b.bottom >= innerHeight - 0.5;
      });
      const blocked = [...tools, resume].filter((s) => {
        const e = document.querySelector(s), b = e?.getBoundingClientRect();
        if (!b?.width) return true;
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return !hit || !(e.contains(hit) || hit.contains(e));
      });
      return { running: document.querySelector('.pw, .arc').dataset.running, covers, blocked };
    }, { tools, resume });
    assert.deepEqual(view, { running: 'false', covers: true, blocked: [] }, label);
    await steady(label);
  };
  const games = ['rally', 'glow', 'blocks', 'star', 'coil', 'reef', 'brook', 'fuse', 'climb', 'runner', 'lanes', 'quarry', 'pinewatch'];
  for (const id of only ?? games) {
    const watch = id === 'pinewatch', resume = watch ? '[data-order="resume"]' : '.arc-cover span';
    for (const [from, to] of [[upright, turned], [turned, upright]]) {
      const label = `${id} ${from.width}x${from.height}`;
      await fresh(id, from);
      if (watch) {
        await steady(`${label} campaign map`);
        await p.locator('[data-order="start"]').tap();
      } else if (!['lanes', 'quarry'].includes(id)) { // Those two open on the board.
        await paused(`${label} start`, resume);
        await p.locator(resume).tap();
      }
      await p.waitForTimeout(300);
      if (watch || ['lanes', 'quarry'].includes(id)) await steady(`${label} in play`);
      await p.setViewportSize(to);
      await p.waitForSelector(':is(.arc, .pw)[data-running="false"]', { state: 'attached' });
      await p.waitForTimeout(250);
      if (dir) await p.screenshot({ path: `${dir}/${id}-${to.width}-turned.png` });
      await paused(`${label} turned`, resume);
      await p.locator('#how').tap();
      await p.locator('#understood').tap();
      await p.locator(resume).tap();
      await p.waitForSelector(':is(.arc, .pw)[data-running="true"]', { state: 'attached' });
    }
  }
  assert.deepEqual(errors, []);
}
