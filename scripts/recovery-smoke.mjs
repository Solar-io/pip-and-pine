import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

// Run in an isolated disposable context with an intact synthetic library.
export async function recovery(p, dir, library) {
  const key = 'pip-and-pine:library:1';
  const click = (sel) => p.locator(sel).first().click();
  const settings = () => click('.ps-settings');
  const raw = () => p.evaluate((k) => localStorage.getItem(k), key);
  const put = (text) => p.evaluate(([k, v]) => localStorage.setItem(k, v), [key, text]);
  const load = async (text) => { await put(text); await p.reload(); await p.waitForSelector('.ps-shelf'); };
  const pick = (data) => p.setInputFiles('#pick', {
    name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  });
  const download = async (sel) => {
    const event = p.waitForEvent('download');
    await click(sel);
    return fs.readFile(await (await event).path(), 'utf8');
  };
  const notice = () => p.locator('#notice').textContent();
  const broken = structuredClone(library);
  broken.slots['solo:sudoku'].state = null;
  const damaged = JSON.stringify(broken);
  const healthy = structuredClone(library);
  delete healthy.slots['solo:sudoku'];
  await load(damaged);
  console.log('startup', await notice());
  await p.screenshot({path: `${dir}/damage.png`});
  assert.equal(await raw(), damaged);
  await settings();
  const saved = JSON.parse(await download('#backup'));
  console.log('healthy slots exported', Object.keys(saved.slots).length);
  await pick(library); await click('#yes');
  console.log('import', await notice());
  assert.deepEqual(JSON.parse(await raw()), library, 'valid import must replace damaged storage');
  assert.deepEqual(saved, healthy);
  assert(await p.locator('#notice').isHidden());
  await load(damaged);
  assert.match(await notice(), /Sudoku/);
  await click('[data-id=klondike]'); await p.waitForSelector('.pc-klondike');
  await click('.pc-deck'); await click('#library'); await p.reload();
  const after = JSON.parse(await raw());
  assert(!after.slots['solo:sudoku']);
  assert.notDeepEqual(after.slots['solo:klondike'], healthy.slots['solo:klondike']);
  assert.deepEqual(after.slots['together:draw'], healthy.slots['together:draw']);
  await settings();
  assert.equal(await download('#original'), damaged);
  await pick(broken); await p.waitForSelector('#feedback:not(:empty)');
  assert.deepEqual(JSON.parse(await raw()), after);
  await click('#fresh'); await click('#cancel');
  assert.deepEqual(JSON.parse(await raw()), after);
  await settings(); await click('#fresh'); await click('#yes');
  assert.deepEqual(JSON.parse(await raw()), {...library, mode: 'solo', slots: {}});
  assert.equal(await p.evaluate(k => localStorage.getItem(k + ':original'), key), null);
  await load('{malformed'); await settings();
  assert.equal(await download('#original'), '{malformed');
  await pick(library); await click('#yes');
  assert.deepEqual(JSON.parse(await raw()), library);
  await load('not json'); await settings(); await click('#fresh'); await click('#yes');
  assert.deepEqual(JSON.parse(await raw()).slots, {});
  await p.evaluate(k => localStorage.setItem(k + ':original', 'earlier damage'), key);
  await load(damaged);
  await p.evaluate(k => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(name, value) {
      if (name === k) throw new DOMException('full', 'QuotaExceededError');
      return set.call(this, name, value);
    };
  }, key);
  await click('[data-id=klondike]'); await click('.pc-deck'); await click('#library');
  assert.equal(await raw(), damaged);
  const preserved = await p.evaluate(k => localStorage.getItem(k + ':original') === 'earlier damage', key);
  console.log('first recovery copy retained', preserved);
  await settings(); assert.equal(await download('#earlier'), 'earlier damage');
  assert.equal(await download('#original'), damaged);
  await p.evaluate(k => localStorage.removeItem(k + ':original'), key);
  await p.reload();
  if (library.slots['solo:spider']) {
    const large = structuredClone(library);
    large.slots['solo:spider'].state.extra = '';
    large.slots['solo:spider'].state.extra = 'x'.repeat(1999995 - Buffer.byteLength(JSON.stringify(large)));
    await load(JSON.stringify(large));
    await click('[data-id=klondike]'); await click('.pc-deck'); await click('#library');
    const count = Buffer.byteLength(await raw());
    console.log('near-limit save bytes', count);
    assert(count <= 2000000, 'a move must not write an unreadable library');
    await settings(); const portable = JSON.parse(await download('#backup'));
    assert(Buffer.byteLength(JSON.stringify(portable)) <= 2000000);
    assert.notDeepEqual(portable.slots['solo:klondike'].state, large.slots['solo:klondike'].state);
    await p.reload(); await settings(); await pick(portable); await click('#yes');
    assert(JSON.stringify(JSON.parse(await raw())) === JSON.stringify(portable));
  }
  assert(preserved, 'second damage must not overwrite the first recovery copy');
  // A full browser must not discard the only copy to make room for salvage.
  await load(damaged);
  await p.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v) {
      if (k.endsWith(':original')) throw new DOMException('full', 'QuotaExceededError');
      return set.call(this, k, v);
    };
  });
  await click('[data-id=klondike]'); await click('.pc-deck'); await click('#library');
  assert.equal(await raw(), damaged);
  assert.match(await notice(), /room/);
  await settings(); await pick(library); await click('#yes');
  assert.deepEqual(JSON.parse(await raw()), library);
  await load(damaged); await settings(); await pick(library);
  await p.waitForSelector('#yes'); await put('newer tab'); await click('#yes');
  assert.equal(await raw(), 'newer tab');
  assert.match(await notice(), /another tab/);
  console.log('PASS recovery, original export, strict import, cancellation, Start fresh and concurrent write');
}
