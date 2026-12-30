import assert from 'node:assert/strict';

// Caller supplies a touch-emulated Chromium page (isMobile, hasTouch) on the built app.
// On a tablet every arcade game owns the whole screen, draws no arrow keys, and is played
// with the fingers alone. Each game below is started, moved by one gesture and paused, and
// the saved round must show what the gesture did.
export const tablets = { 'iPad upright': [1032, 1290], 'iPad turned': [1376, 954], 'iPad mini upright': [744, 1133], 'iPad mini turned': [1133, 744] };

export async function tabletPlay(p, url, dir, { only, sizes = tablets } = {}) {
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints });
  let w, h;
  const at = (x, y) => ({ x: Math.round(x * w), y: Math.round(y * h) });
  const tap = async (x, y) => { await touch('Start', at(x, y)); await touch('End'); await p.waitForTimeout(60); };
  /** Put a finger down, move it by whole pixels and, unless it stays, lift it. */
  const drag = async (x, y, dx, dy, stay = 0) => {
    const from = at(x, y);
    await touch('Start', from);
    for (let i = 1; i <= 10; i++) { await touch('Move', { x: from.x + (dx * i) / 10, y: from.y + (dy * i) / 10 }); await p.waitForTimeout(16); }
    if (stay) await p.waitForTimeout(stay);
    await touch('End');
    await p.waitForTimeout(60);
  };
  const press = (selector) => p.locator(selector).first().tap();
  const wait = (ms) => p.waitForTimeout(ms);
  const state = (id) => p.evaluate((id) => JSON.parse(localStorage['pip-and-pine:library:1']).slots[`solo:${id}`].state, id);
  const pause = { arc: '.arc-pause', pw: '[data-order="pause"]', mudpie: '.mp-stop', rumble: '.rb-pause, [aria-label="Pause"]' };

  // [play by hand, what the saved round must then say]
  const plays = {
    angler: [() => drag(0.5, 0.6, 150, 0), (s, was) => s.boat > was.boat + 40],
    blocks: [async () => { await drag(0.12, 0.5, 130, 0); }, (s) => s.x > 3],
    brook: [() => tap(0.5, 0.95), (s, was) => s.row === was.row - 1 || s.lives < was.lives],
    climb: [() => drag(0.5, 0.5, 180, 0, 400), (s, was) => s.x > was.x + 20],
    coil: [() => drag(0.4, 0.7, 0, -90, 300), (s) => s.swimmers[0].aim < -1],
    fuse: [() => tap(0.5, 0.5), (s) => s.charges.length + s.flame.filter(Boolean).length > 0],
    glow: [() => drag(0.1, 0.9, -80, 0), (s, was) => s.moth.tile !== was.moth.tile || s.moth.dir !== 0],
    reef: [async () => { await drag(0.2, 0.9, 120, 0); await tap(0.8, 0.9); }, (s, was) => s.x > was.x + 30 && s.ball.dy !== 0],
    runner: [() => drag(0.5, 0.6, -70, 0), (s) => s.lane === -1 || s.lane === 0 && s.x < 0],
    star: [async () => { await drag(0.5, 0.5, 90, 0); await press('.arc-actions [data-key="a"]'); }, (s, was) => s.x > was.x + 20 && s.boost > 0],
    rally: [
      async () => {
        const steer = { ...at(0.18, 0.88), id: 1 };
        const drift = await p.locator('.arc-pad [data-key="down"]').boundingBox();
        const thumb = { x: drift.x + drift.width / 2, y: drift.y + drift.height / 2, id: 2 };
        await touch('Start', steer);
        await touch('Move', { ...steer, x: steer.x - 60 });
        await touch('Start', { ...steer, x: steer.x - 60 }, thumb);
        await wait(700);
        assert(await p.locator('.arc-pad [data-key="down"].arc-down').count(), 'Drift is held');
        await touch('End');
      },
      (s) => s.lane < -0.1 && s.distance > 0,
    ],
    lanes: [async () => { await press('.arc canvas'); await press('.field-item:enabled'); }, (s, was) => s.oil < was.oil],
    quarry: [
      async () => {
        const map = await p.locator('.arc-stage canvas').boundingBox();
        await tap((map.x + map.width * 0.23) / w, (map.y + map.height * 0.3) / h);
        await press('.field-item:enabled');
      },
      (s, was) => s.ore < was.ore,
    ],
    pinewatch: [async () => { await press('.pw-hit[data-site="1"]'); await press('.pw-choices button:enabled'); }, (s) => s.battle.towers.some(Boolean)],
    // The upright circuit is turned a quarter, so up on the glass is west on the field.
    mudpie: [() => (h > w ? drag(0.25, 0.85, 0, -70, 1400) : drag(0.2, 0.7, -70, 0, 1400)), (s) => Math.cos(s.race.trucks[0].heading) < -0.5],
    rumble: [() => drag(0.2, 0.85, -60, 0, 1200), (s) => Math.abs(s.heat.race.trucks.find((t) => !t.ai).heading) > 0.4],
  };
  const starts = { pinewatch: '[data-order="start"]', mudpie: '.mp-primary', rumble: '.rb-primary' };
  const result = {};
  for (const id of only ?? Object.keys(plays)) {
    for (const [name, [width, height]] of Object.entries(sizes)) {
      const label = `${id}, ${name}`;
      [w, h] = [width, height];
      await p.setViewportSize({ width, height });
      await p.goto(url);
      await p.evaluate(() => localStorage.clear());
      await p.reload();
      await p.locator(`[data-id="${id}"]`).first().tap();
      await p.locator('#play').tap();
      const own = id === 'mudpie' || id === 'rumble', watch = id === 'pinewatch', board = id === 'lanes' || id === 'quarry';
      const start = starts[id] ?? '.arc-cover span';
      await p.waitForSelector(board ? '.arc-live' : start); // Lantern Lines and Quarry Keep open on the board.
      const view = async (when) => {
        await wait(250);
        const seen = await p.evaluate(() => {
          const shown = (b) => {
            for (let e = b; e; e = e.parentElement) {
              const s = getComputedStyle(e);
              if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0' || s.clipPath.startsWith('inset(50')) return false;
            }
            return true;
          };
          const covers = [...document.querySelectorAll('#table canvas')].some((c) => {
            const b = c.getBoundingClientRect();
            return b.left <= 0.5 && b.top <= 0.5 && b.right >= innerWidth - 0.5 && b.bottom >= innerHeight - 0.5;
          });
          const arrows = [...document.querySelectorAll('.arc-directions button')].filter((b) => shown(b) && b.textContent && getComputedStyle(b).fontSize !== '0px').length;
          const { scrollHeight, scrollWidth } = document.scrollingElement;
          return { covers, arrows, over: scrollHeight - innerHeight, wide: scrollWidth - innerWidth };
        });
        assert.deepEqual(seen, { covers: true, arrows: 0, over: 0, wide: 0 }, `${label} ${when}`);
      };
      if (watch) assert.equal(await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight), 0, `${label} campaign map scrolls`);
      else await view('before a run');
      if (dir) await p.screenshot({ path: `${dir}/${id}-${width}-start.png` });
      const halt = own ? pause[id] : watch ? pause.pw : pause.arc;
      if (!board) await press(start);
      const was = await state(id);
      if (own) await wait(4500); // the starting lights
      await view('in play');
      // What a thumb has to reach stays beside the edge it holds.
      const patches = await p.evaluate(() => [...document.querySelectorAll('.arc-touch .arc-pad button')].filter((b) => getComputedStyle(b).opacity === '1' && getComputedStyle(b).pointerEvents !== 'none' && b.offsetWidth > 60).map((b) => {
        const r = b.getBoundingClientRect();
        return { key: b.dataset.key, wide: r.width, side: Math.min(innerWidth - r.right, r.left), foot: innerHeight - r.bottom };
      }));
      for (const { key, wide, side, foot } of patches) assert(wide <= 360 && side < 230 && foot < 230, `${label}: ${key} is out of a thumb's reach`);
      const [play, happened] = plays[id];
      await play();
      if (dir) await p.screenshot({ path: `${dir}/${id}-${width}-play.png` });
      await press(halt);
      await wait(200);
      const now = await state(id);
      assert(happened(now, was), `${label}: the gesture did nothing`);
      if (own) { (result[id] ??= []).push(name); continue; }
      // Turned mid-run it pauses, keeps the whole screen and plays on.
      const again = watch ? '[data-order="resume"]' : '.arc-cover span';
      await view('paused');
      await press(again);
      await p.waitForSelector(':is(.arc, .pw)[data-running="true"]', { state: 'attached' });
      await p.setViewportSize({ width: height, height: width });
      await p.waitForSelector(':is(.arc, .pw)[data-running="false"]', { state: 'attached' });
      await view('turned');
      await press(again);
      await p.waitForSelector(':is(.arc, .pw)[data-running="true"]', { state: 'attached' });
      await view('resumed');
      (result[id] ??= []).push(name);
    }
  }
  assert.deepEqual(errors, []);
  return result;
}
