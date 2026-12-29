// Caller supplies a page on the built app. Every game is opened and its header measured: no
// two header buttons may touch, no name or label may spill, and everything stays between the
// insets. A touch page (isMobile, hasTouch) is measured at the sizes of a phone held sideways,
// with the notch insets; a mouse page at desktop sizes, in the page and in full screen.
// Run both in Chromium and in WebKit: the two size the header differently.
import assert from 'node:assert/strict';

export const sideways = [[667, 375], [812, 375], [844, 390], [852, 393], [932, 430]];
export const windows = [[1024, 520], [1380, 920], [1920, 1080]];
const insets = { left: 47, right: 47, top: 0, bottom: 21 };

/** Boxes of the header's parts, and everything wrong with them. Runs in the page. */
function measure({ inset, faked }) {
  const box = (el) => el.getBoundingClientRect();
  const shown = (el) => box(el).width > 1 && box(el).height > 1 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el.closest('.pp-heading') ?? el).clipPath === 'none';
  const name = (el) => el.id || el.getAttribute('aria-label') || el.className || el.textContent.trim();
  const bar = document.querySelector('.pp-bar');
  // A game that covers the whole screen draws its own buttons over the header.
  const covered = (el) => {
    const b = box(el);
    const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return !!top && !bar.contains(top) && !top.closest('dialog');
  };
  const header = bar && !covered(bar.querySelector('#library')) ? bar : null;
  const parts = header
    ? [...header.querySelectorAll('button, .pp-heading h1, .pp-heading span')]
    : [...document.querySelectorAll('button')].filter((b) => !bar?.contains(b) && box(b).top < 80);
  const live = parts.filter(shown);
  const boxes = live.map((el) => {
    const b = box(el);
    return { name: name(el), x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
  });
  const issues = [];
  live.forEach((a, i) => {
    const p = box(a);
    live.slice(i + 1).forEach((c) => {
      const q = box(c);
      const x = Math.min(p.right, q.right) - Math.max(p.left, q.left);
      const y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
      if (x > 0.5 && y > 0.5) issues.push(`${name(a)} overlaps ${name(c)} by ${Math.round(x)}x${Math.round(y)}`);
    });
    // Faked insets reach the header only, not a full-screen game's own env() padding.
    if (header || !faked) if (p.left < inset.left - 0.5 || p.right > innerWidth - inset.right + 0.5) issues.push(`${name(a)} is outside the safe sides`);
    // A label wider than its button paints over the neighbour.
    for (const child of a.children) {
      const c = box(child);
      if (c.width > 1 && (c.left < p.left - 0.5 || c.right > p.right + 0.5)) issues.push(`${name(a)} label spills`);
    }
    if (a.scrollWidth > a.clientWidth + 1 && a.clientWidth) issues.push(`${name(a)} text spills by ${a.scrollWidth - a.clientWidth}`);
  });
  return { own: !header, boxes, issues };
}

export async function heads(page, url, { only, sizes, safe, dir, focus = false } = {}) {
  await page.goto(url);
  const mouse = await page.evaluate(() => matchMedia('(pointer: fine)').matches);
  sizes ??= mouse ? windows : sideways;
  safe ??= mouse ? { left: 0, right: 0, top: 0, bottom: 0 } : insets;
  // Only Chromium can fake the notch for env(); elsewhere set the properties the header reads from it.
  const chromium = page.context().browser()?.browserType().name() !== 'webkit';
  const cdp = chromium ? await page.context().newCDPSession(page) : null;
  const notch = `:root{--safe-top:${safe.top}px!important;--safe-bottom:${safe.bottom}px!important;--safe-side:${Math.max(safe.left, safe.right)}px!important}`;
  const results = [];
  for (const mode of ['Just me', 'Together']) {
    const open = async () => {
      await page.evaluate(() => localStorage.clear());
      await page.goto(url);
      await page.waitForSelector('.ps-shelf');
      if (!cdp) await page.addStyleTag({ content: notch });
      await page.locator('.ps-modes button', { hasText: mode }).click();
    };
    await cdp?.send('Emulation.setSafeAreaInsetsOverride', { insets: safe });
    await page.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
    await open();
    const ids = await page.locator('.ps-shelf [data-id]').evaluateAll((all) => [...new Set(all.map((el) => el.dataset.id))]);
    assert(ids.length, 'the shelf lists no games');
    for (const id of ids.filter((id) => !only || only.includes(id))) {
      await page.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
      await open();
      await page.locator(`.ps-shelf [data-id="${id}"]`).first().click();
      await page.locator('#play').click();
      await page.waitForSelector('#table > *');
      // The full-screen layout, without asking the browser for the real thing.
      if (focus) await page.evaluate(() => document.documentElement.classList.add('pp-focus'));
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(80);
        // The widest the header gets: the Skip button that shows during a rival's turn.
        await page.evaluate(() => {
          const slot = document.querySelector('#skip-slot');
          if (slot && !slot.children.length) slot.innerHTML = '<button class="pp-skip">Skip</button>';
        });
        results.push({ mode, id, size: `${width}x${height}`, ...(await page.evaluate(measure, { inset: safe, faked: !cdp })) });
        if (dir) await page.screenshot({ path: `${dir}/${mode}-${id}-${width}x${height}.png` });
      }
    }
  }
  return results;
}

export async function headSmoke(page, url, options) {
  const results = await heads(page, url, options);
  if (await page.evaluate(() => matchMedia('(pointer: fine)').matches)) results.push(...(await heads(page, url, { ...options, focus: true })));
  const bad = results.filter((r) => r.issues.length).map((r) => `${r.mode} ${r.id} ${r.size}: ${r.issues.join('; ')}`);
  assert.deepEqual(bad, [], bad.join('\n'));
  return results.length;
}
