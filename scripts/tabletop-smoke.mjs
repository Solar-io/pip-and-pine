// Call with a disposable Page already on the offline shelf. Use hasTouch and isMobile for phone.
import assert from 'node:assert/strict';

const titles = {
  years: 'Orchard Years',
  ribbon: 'Ribbon Woods',
  harbor: 'Harbor Houses',
  pebble: 'Pebble Dash',
  post: 'Switchback Post',
  dewdrop: 'Dewdrop Words',
  loom: 'Letter Loom',
};
const ids = Object.keys(titles);
const key = 'pip-and-pine:library:1';
const secret = (id) => id === 'loom';
const tile = (id) => `.ps-game[data-id="${id}"]`;

// Orchard Years: set off, take College Hill, spin once and skip through the rivals.
async function yearsTurn({ p, hit, current }) {
  await hit('.oy button.oy-go');
  await hit('.oy-acts button:has-text("College Hill")');
  await hit('.oy-acts button.oy-go');
  const skip = p.locator('.oy-acts button', { hasText: /^Skip$/ });
  // Until it is your decision again. A mailbox card of your own waits to be read.
  while ((await current()).seat !== 0 || (await skip.count())) {
    const next = (await skip.count()) ? skip : p.locator('.oy-acts button.oy-go');
    await next.click({ timeout: 1000 }).catch(() => {});
    await p.waitForTimeout(100);
  }
}
async function dragWord(p, phone) {
  const grid = p.locator('.wd-grid');
  await grid.scrollIntoViewIfNeeded();
  const points = await grid.locator('button').evaluateAll((tiles) =>
    tiles.slice(0, 4).map((t) => {
      const r = t.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }),
  );
  if (phone) {
    const cdp = await p.context().newCDPSession(p);
    const finger = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await finger('touchStart', [points[0]]);
    for (const next of points.slice(1)) await finger('touchMove', [next]);
    await finger('touchEnd', []);
    await cdp.detach();
  } else {
    await p.mouse.move(points[0].x, points[0].y);
    await p.mouse.down();
    for (const next of points.slice(1)) await p.mouse.move(next.x, next.y, { steps: 3 });
    await p.mouse.up();
  }
}
async function hunt({ p, hit, current, phone, capture }) {
  await hit('.wd-start');
  for (const n of [0, 1]) await hit(`.wd-tile[data-spot="${n}"]`);
  await hit('.wd-undo');
  assert.equal(await p.locator('.wd-trail').innerText(), (await current()).board[0]);
  await hit('.wd-clear');
  await dragWord(p, phone);
  assert.deepEqual((await current()).finds, [[0, 1, 2, 3]]);
  assert.equal(await p.locator('.wd-drop').getAttribute('data-spot'), '8');
  if (capture) {
    // Leave a second real word selected when the opening row contains one.
    const subword = { PINE: 'PIN', WIND: 'WIN', SAND: 'AND', FERN: 'ERN', LEAF: 'LEA', STAR: 'TAR' };
    const first = (await current()).board.slice(0, 4);
    const offset = first.indexOf(subword[first]);
    if (offset !== -1) for (const n of [0, 1, 2]) await hit(`.wd-tile[data-spot="${n + offset}"]`);
    return;
  }
  await hit('#how');
  const paused = await current();
  assert.equal(paused.phase, 'paused');
  assert(paused.left > 0 && paused.left < 120000);
  await hit('#understood');
  await hit('.wd-start');
  await p.waitForTimeout(150);
  await hit('#library');
  await p.waitForSelector('.ps-shelf');
  assert.equal((await current()).phase, 'paused');
  assert((await current()).left < paused.left);
  await hit(tile('dewdrop'));
  await p.waitForSelector('.wd-start');
}
async function finishHunt({ p, hit, current }) {
  await hit('.wd-start');
  await hit('.wd-finish');
  await hit('.wd-finish');
  await p.waitForSelector('#rematch');
  assert((await p.locator('.wd-list').innerText()).includes((await current()).board.slice(0, 4)));
  await hit('#rematch');
  await hit('.wd-practice');
  const first = p.locator('.wd-tile').first();
  await first.focus();
  for (let i = 0; i < 4; i++) {
    if (i) await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Space');
  }
  await hit('.wd-gather');
  assert.equal((await current()).phase, 'practice');
  assert.deepEqual((await current()).finds, [[0, 1, 2, 3]]);
}
async function passTurn({ hit }) {
  await hit('.wl-pass');
  await hit('.wl-pass');
}
const harborButton = (text) => `.hh-acts button:has-text("${text}")`;
async function harborTurn({ p, hit }) {
  await hit('.hh-go');
  await hit(harborButton('Roll the dice'));
  await p.waitForSelector('.hh-acts button.hh-go:enabled');
}
async function firstTurn(id, a) {
  const { p, hit, current, capture } = a;
  if (id === 'dewdrop') return hunt(a);
  if (id === 'loom') {
    const open = await current();
    assert.equal(open.hands[0].length, 7);
    assert.equal(await p.locator('.wl-cell').count(), 225);
    await hit('.wl-zoom');
    assert.equal(await p.locator('.wl-cell').count(), 49);
    for (const region of [0, 8, 4]) {
      await hit(`.wl-patch[data-region="${region}"]`);
      const spot = region === 0 ? 0 : region === 8 ? 224 : 112;
      assert(await p.locator(`.wl-cell[data-spot="${spot}"]`).isVisible());
    }
    for (const direction of ['up', 'left', 'right', 'down']) await hit(`.wl-${direction}`);
    await hit('.wl-cell[data-spot="111"]');
    for (let i = 0; i < 4; i++) await hit(`.wl-letter[data-slot="${i}"]`);
    const points = Number((await p.locator('.wl-weave').innerText()).split('+')[1]);
    assert(points > 0);
    assert((await p.locator('#wl-check').innerText()).includes(open.hands[0].slice(0, 4)));
    await hit('.wl-zoom');
    await hit('.wl-weave');
    await p.waitForSelector('.wl-pass:enabled');
    const s = await current();
    assert.equal(s.moves.length, 2);
    assert.equal(s.score[0], points);
    assert.equal(s.hands[0].length, 7);
    assert.equal(s.board.slice(111, 115), open.hands[0].slice(0, 4));
    return;
  }
  if (id === 'years') await yearsTurn(a);
  else if (id === 'ribbon') {
    await hit('.rw-go');
    await p.waitForSelector('.rw-deck.rw-ready');
    await hit('.rw-deck');
    // Ready again only once every rival has played.
    await p.waitForSelector('.rw-deck.rw-ready', { timeout: 60_000 });
  } else if (id === 'pebble') {
    await hit('[data-move=roll]');
    await hit('.rl-moves [data-move]');
    await p.waitForSelector('[data-move=roll]:enabled');
    if (capture) await hit('[data-move=roll]');
  } else if (id === 'post') {
    await hit('.sp-setup .sp-go');
    await hit('.sp-deck:enabled');
    await p.waitForSelector('.sp-deck:enabled, .sp-grid button:enabled', { timeout: 60_000 });
  } else await harborTurn(a);
  const state = await current();
  if (id === 'pebble') assert(state.news);
  else assert(state.log.length >= 2, `${id} CPU reply`);
  if ('seat' in state) assert.equal(state.seat, 0);
}

export async function tabletop(p, dir, { phone = false, capture = false, near }) {
  const errors = [];
  p.on('pageerror', (error) => errors.push(error.message));
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await read(), null, 'Use a fresh profile');
  const hit = async (target) => {
    const button = typeof target === 'string' ? p.locator(target).first() : target;
    if (phone) await button.tap();
    else await button.click();
  };
  const leave = async () => {
    await hit('#library');
    await p.waitForSelector('.ps-shelf');
  };
  const fit = async (which) => {
    const result = await p.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      view: innerWidth,
      clipped: [...document.querySelectorAll('#table button:enabled')]
        .filter((b) => {
          const box = b.getBoundingClientRect();
          return box.width && (box.left < -1 || box.right > innerWidth + 1);
        })
        .map((b) => b.className),
    }));
    assert(result.width <= result.view && !result.clipped.length, `${which}: ${JSON.stringify(result)}`);
    assert.equal(await p.locator('#notice:visible').count(), 0, which);
  };
  const veil = async () => {
    await p.waitForSelector('#reveal');
    assert.equal(await p.locator('#table > :not(.pp-pass), #table .pp-pass button:not(#reveal)').count(), 0);
    assert.match(await p.locator('.pp-pass h2').innerText(), /Player [12]/);
  };
  const screenshot = (name) =>
    p.screenshot({ path: `${dir}/${name}.png`, animations: 'disabled', fullPage: true });
  async function open(id) {
    await hit(tile(id));
    await p.waitForSelector('#play');
    assert.equal(await p.locator('#pp-title').textContent(), titles[id]);
    if (!capture) {
      assert(await p.locator('.pp-shot img').evaluate((i) => i.decode().then(() => i.naturalWidth > 240)));
      await hit('#learn');
      assert((await p.locator('.pp-steps li').count()) >= 2);
      await hit('#understood');
    }
    await hit('#play');
    await p.waitForSelector('#table > *');
    assert.equal(await p.locator('#undo, #reveal').count(), 0, `${id} solo`);
    await fit(id);
  }
  if (capture) await p.setViewportSize({ width: 880, height: 920 });
  assert.equal(await p.locator('.ps-game').count(), 64);
  await hit('[data-category="Tabletop"]');
  assert.deepEqual(await p.locator('.ps-game').evaluateAll((bs) => bs.map((b) => b.dataset.id)), ids);
  await fit('Tabletop');
  await screenshot('shelf');
  for (const id of ids) {
    await open(id);
    const current = async () => (await read()).slots['solo:' + id].state;
    const original = await current();
    const actions = { p, hit, current, phone, capture, screenshot };
    await firstTurn(id, actions);
    const after = await current();
    assert.notDeepEqual(after, original, `${id} move`);
    if (capture) {
      await p.mouse.move(0, 0);
      await p
        .locator('#table > *')
        .first()
        .screenshot({ path: `${dir}/${id}.png`, animations: 'disabled' });
    } else {
      await fit(id + ' advanced');
      await screenshot(id);
      if (phone) {
        await p.setViewportSize({ width: 320, height: 640 });
        await fit(id + ' 320');
        await p.setViewportSize({ width: 360, height: 760 });
      }
      await p.reload();
      await p.waitForSelector(tile(id) + '.ps-saved');
      await hit(tile(id));
      await p.waitForSelector('#table > *');
      assert.deepEqual(await current(), after, id + ' reload');
      assert.equal(await p.locator('#reveal').count(), 0);
      if (id === 'dewdrop') await finishHunt(actions);
    }
    await leave();
    console.log(id, capture ? 'preview' : 'advanced and reloaded');
  }
  if (capture) return;
  await hit(p.getByRole('button', { name: 'Together', exact: true }));
  assert.equal(await p.locator('.ps-game').count(), 30);
  await hit('[data-category="Tabletop"]');
  assert.equal(await p.locator('.ps-game').count(), 6);
  await hit(tile('harbor'));
  await hit('#play');
  // Harbor Houses: two pieces, one roll, and the same dice after a reload.
  for (const piece of ['Gull', 'Crab']) await hit(p.locator('.hh-setup button[aria-pressed]', { hasText: piece }));
  await harborTurn({ p, hit });
  const rolled = (await read()).slots['together:harbor'].state;
  await p.reload();
  await hit(tile('harbor'));
  await p.waitForSelector('.hh-acts button.hh-go:enabled');
  assert.deepEqual((await read()).slots['together:harbor'].state, rolled);
  await hit('.hh-log footer button');
  await hit(p.getByRole('button', { name: 'Concede', exact: true }));
  await p.waitForSelector('#rematch');
  assert.match(await p.locator('#outcome').innerText(), /won the match/);
  await p.reload();
  await hit(tile('harbor'));
  assert.match(await p.locator('#outcome').innerText(), /won the match/);
  await hit('#rematch');
  assert.equal((await read()).slots['together:harbor'].state.record.games, 1);
  await leave();
  console.log('Harbor roll survived reload; conceded match stayed finished');
  for (const id of ['loom']) {
    await hit(tile(id));
    await hit('#play');
    await veil();
    await hit('#reveal');
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    await veil();
    await hit('#reveal');
    await passTurn({ hit });
    await veil();
    assert.match(await p.locator('.pp-pass h2').innerText(), /Player 2/);
    await hit('#reveal');
    await p.reload();
    await hit(tile(id));
    await veil();
    assert.match(await p.locator('.pp-pass h2').innerText(), /Player 2/);
    await leave();
    console.log(id, 'private on entry, blur, transfer and reload');
  }
  const importBook = async (book) => {
    await hit('.ps-settings');
    await p.setInputFiles('#pick', {
      name: 'positions.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(book)),
    });
  };
  const before = await read();
  const invalid = structuredClone(near.book);
  invalid.slots['together:loom'].state = null;
  await importBook(invalid);
  await p.waitForFunction(() => document.querySelector('#feedback')?.textContent.includes('Invalid'));
  assert.deepEqual(await read(), before);
  await hit('#pp-close');
  for (const fixture of [near.crossing, near.wild]) {
    const cloth = structuredClone(near.book);
    cloth.slots['together:loom'].state = fixture.state;
    await importBook(cloth);
    await hit('#yes');
    await hit(tile('loom'));
    await veil();
    await hit('#reveal');
    for (const selector of fixture.clicks) await hit(selector);
    await veil();
    const woven = (await read()).slots['together:loom'].state;
    assert.deepEqual(woven.moves.at(-1), fixture.action);
    for (const t of fixture.action.tiles) assert.equal(woven.board[t.at], t.letter);
    await leave();
  }
  console.log('Contested crossing and a persistent wild through a private handoff');
  await importBook(near.book);
  await hit('#yes');
  assert.deepEqual(await read(), near.book);
  for (const id of ids.filter((id) => id !== 'dewdrop')) {
    await hit(tile(id));
    if (secret(id)) {
      await veil();
      await hit('#reveal');
    }
    for (const selector of near.clicks[id]) await hit(selector);
    await p.waitForSelector('#rematch');
    assert((await p.locator('#outcome strong').innerText()).length > 2);
    if (secret(id)) {
      assert.equal(await p.locator('.wl-grid').count(), 1, id + ' final board');
      assert.equal(await p.locator('#reveal, .wl-rack, .rl-card, #table button:enabled').count(), 0);
    }
    await fit(id + ' finish');
    await screenshot(id + '-result');
    await hit('#rematch');
    if (secret(id)) await veil();
    assert.equal(await p.locator('#rematch').count(), 0);
    const reset = (await read()).slots['together:' + id];
    assert.notDeepEqual(reset.state, near.book.slots['together:' + id].state);
    assert.deepEqual(reset.past, []);
    await leave();
    console.log(id, 'finish and rematch');
  }
  // Resume a checkpoint with less than a second remaining. The clock must not
  // start on import, and expiry must not reach the rematch through a stale timer.
  await hit(p.getByRole('button', { name: 'Just me', exact: true }));
  await hit(tile('dewdrop'));
  await hit('#play');
  await hit('.wd-start');
  await hit('.wd-pause');
  await leave();
  const short = await read();
  short.slots['solo:dewdrop'].state.left = 650;
  await importBook(short);
  await hit('#yes');
  await hit(tile('dewdrop'));
  await p.waitForTimeout(750);
  await hit('.wd-start');
  await p.waitForSelector('#rematch');
  assert.equal((await read()).slots['solo:dewdrop'].state.left, 0);
  await hit('#rematch');
  await p.waitForTimeout(250);
  assert.equal((await read()).slots['solo:dewdrop'].state.phase, 'ready');
  console.log('Paused through import, timed expiry and clean restart');
  assert.deepEqual(errors, []);
}
