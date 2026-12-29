// Caller supplies an isolated offline page. All decisions use the actual game controls.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function chips(p, dir, { phone, mode, legacy }) {
  const key = 'pip-and-pine:library:1';
  const read = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const hit = async target => {
    const control = typeof target === 'string' ? p.locator(target) : target;
    await (phone ? control.tap() : control.click());
  };
  const box = id => `.ps-game[data-id="${id}"]`;
  const btn = action => `[data-focus="${action}"]:enabled`;
  const act = action => hit(btn(action));
  const has = selector => p.locator(selector).count();
  const home = async () => { await hit('#library'); await p.waitForSelector('.ps-game'); };
  const shot = name => p.locator('#table > *').screenshot({ path: `${dir}/${name}.png`, animations: 'disabled' });
  const fit = async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
    [...document.querySelectorAll('#table button')].every(b => b.getBoundingClientRect().right <= innerWidth + 1)));
  const reveal = async () => {
    if (await has('#reveal')) {
      assert.equal(await has('#table .pc-card'), 0);
      await hit('#reveal');
    }
  };
  const resume = async id => {
    const before = await read();
    await p.reload();
    await hit(box(id));
    assert.deepEqual(await read(), before);
    if (before.mode === 'together') assert.equal(await has('#reveal'), 1);
    await reveal();
  };
  const load = async (book, valid = true) => {
    await hit('.ps-settings');
    await p.setInputFiles('#pick', { name: 'chip.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(book)) });
    if (valid) {
      await hit('#yes');
      assert.deepEqual(await read(), book);
    } else {
      await p.waitForSelector('#feedback:not(:empty)');
      await hit('#pp-close');
    }
  };
  const roundTrip = async () => {
    const book = await read();
    await hit('.ps-settings');
    const pending = p.waitForEvent('download');
    await hit('#backup');
    const file = await pending;
    await file.saveAs(`${dir}/games.json`);
    const backup = JSON.parse(await readFile(`${dir}/games.json`, 'utf8'));
    assert.deepEqual(book, backup);
    await p.evaluate(k => localStorage.removeItem(k), key);
    await p.reload();
    assert.equal(await read(), null);
    await load(backup);
  };
  assert.equal(await p.evaluate(() => navigator.onLine), false);
  const poker = ['draw', 'holdem', 'stud'];
  if (mode === 'legacy') {
    assert.equal(Object.keys(legacy.slots).length, 79);
    await load(legacy);
    await hit(box('draw'));
    await act('swap-0'); await act('exchange');
    await p.waitForSelector(`${btn('check')},${btn('call')}`);
    await hit('#how'); assert.match(await p.locator('dialog').innerText(), /old rules/); await hit('#understood');
    await resume('draw');
    await act(await has(btn('call')) ? 'call' : 'check');
    await p.waitForSelector(`#rematch,${btn('call')}`);
    if (await has(btn('call'))) await act('call');
    await hit('#rematch');
    await p.waitForSelector(btn('big'));
    await home();
    const after = await read();
    for (const k in after.slots) if (k !== 'solo:draw') assert.deepEqual(after.slots[k], legacy.slots[k]);
    console.log('0.9.2: 79 slots, old Draw exchange → finish → chip rematch, 78 untouched');
    return;
  }
  await hit(box('blackjack')); await hit('#play');
  await act('bj-bet-5'); await fit();
  assert.equal(await has('.pd-blackjack .pc-back'), 1);
  await shot('blackjack');
  if (mode !== 'capture') {
    await resume('blackjack');
    await act('bj-stand');
    const balances = await p.locator('.pc-stat').textContent();
    await resume('blackjack');
    await act('bj-next');
    assert.equal(await p.locator('.pc-stat').textContent(), balances);
    for (const action of ['double', 'hit']) {
      let taken = false;
      for (let n = 0; n < 6 && !taken; n++) {
        await act(action === 'double' ? 'bj-bet-2' : 'bj-bet-1');
        if (await has(btn('bj-' + action))) { await act('bj-' + action); taken = true; }
        if (await has(btn('bj-stand'))) await act('bj-stand');
        await act('bj-next');
      }
      assert(taken);
    }
    for (let n = 0; n < 20 && !await has('#rematch'); n++) {
      await act('bj-bet-max'); await act('bj-stand');
      if (await has(btn('bj-next'))) await act('bj-next');
    }
    await hit('#rematch');
    assert.match(await p.locator('.pc-stat').textContent(), /You 20 · Dealer 20/);
    console.log('blackjack: settle, next, double, hit, bankruptcy and rematch');
  }
  await home();
  for (const id of poker) {
    await hit(box(id));
    await hit('#play');
    await hit('#how'); await hit('#understood');
    if (id === 'draw' && !phone) { await p.locator(btn('check')).focus(); await p.keyboard.press('Enter'); }
    else await act('check');
    await p.waitForSelector('#table button:enabled');
    if (await has(btn('call'))) await act('call');
    await p.waitForSelector('#table button:enabled');
    if (id === 'draw') {
      await act('swap-1'); await p.keyboard.press('Escape');
      assert.equal(await has('.pc-selected'), 0);
      await act('swap-0'); await act('swap-2');
    }
    await fit(); await shot(id);
    if (mode !== 'capture') {
      if (id === 'draw') await act('exchange');
      for (let i = 0; i < 15; i++) {
        await p.waitForSelector('#table button:enabled,#rematch');
        if (await has(btn('next')) || await has('#rematch')) break;
        await act(await has(btn('call')) ? 'call' : 'check');
      }
      await p.waitForSelector(btn('next')); await resume(id);
      await act('next');
      await p.waitForSelector('#table button:enabled');
      assert.equal((await read()).slots[`solo:${id}`].state.hand, 2);
    }
    await home();
    console.log('solo', id);
  }
  if (mode === 'capture') return;
  await hit(p.getByRole('button', { name: 'Together', exact: true }));
  for (const id of poker) {
    await hit(box(id)); await hit('#play'); await reveal();
    await act('bet');
    assert.equal(await has('#reveal'), 1);
    await reveal();
    if (id === 'draw') {
      assert.equal(await has('.pc-back'), 5);
      await p.evaluate(() => window.dispatchEvent(new Event('blur')));
      assert.equal(await has('#table .pc-card'), 0); await reveal();
      await act('raise'); await reveal(); await resume(id);
    }
    await act('fold'); await reveal();
    if (id !== 'stud') assert.equal(await has('.pc-face'), 0);
    await resume(id); await fit();
    if (id === 'draw') {
      await shot('fold'); await home();
      const original = await read(), bad = structuredClone(original);
      bad.slots['together:draw'].state.stack = -1;
      await load(bad, false); assert.deepEqual(await read(), original);
      await roundTrip(); await hit(box(id)); await reveal();
    }
    await act('next'); assert.equal(await has('#reveal'), 1); await reveal();
    const stack = (await read()).slots[`together:${id}`].state.stack;
    assert.equal(stack, id === 'draw' ? 17 : 21);
    await act('check'); await reveal(); await act('check'); await reveal();
    if (id === 'draw') {
      await act('swap-2'); await act('exchange'); await reveal(); await act('exchange'); await reveal();
    }
    for (let i = 0; i < 9 && await has(btn('check')); i++) { await act('check'); await reveal(); }
    await p.waitForSelector(btn('next')); await fit();
    if (id === 'draw') assert.equal(await has('.pc-face'), 10);
    await hit('#new'); await hit('#yes'); await reveal();
    // Play from a fresh deal to bankruptcy through the same controls as two players.
    let moves = 0;
    for (; moves < 240 && !await has('#rematch'); moves++) {
      const action = await p.locator('#table button:enabled').evaluateAll(nodes => {
        const keys = nodes.map(b => b.dataset.focus);
        return ['next', 'exchange', 'raise', 'call', 'big', 'bet'].find(k => keys.includes(k));
      });
      assert(action);
      await act(action); await reveal();
    }
    assert.equal(await has('#rematch'), 1);
    assert.equal(await has('#table .pc-card'), 0);
    for (const line of await p.locator('.dl-five').allTextContents()) assert.match(line, /(?:[AKQJ2-9]|10)(?: (?:[AKQJ2-9]|10)){4}$/);
    await shot(id + '-end'); await hit('#rematch'); await reveal();
    assert.equal((await read()).slots[`together:${id}`].state.stack, 20);
    await home();
    console.log('covered hotseat', id, 'fold and showdown, complete match + rematch', moves);
  }
}
