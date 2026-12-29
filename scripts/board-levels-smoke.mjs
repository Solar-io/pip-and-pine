// Use a new offline Page. Only the opening seed is fixed for full match replay.
import assert from 'node:assert/strict';

export async function boardLevels(p, dir, { phone, legacy, traces }) {
  const hit = s => phone ? p.tap(s) : p.click(s);
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('pip-and-pine:library:1')));
  const slot = async id => (await read()).slots['solo:' + id];
  const open = id => hit(`.ps-game[data-id="${id}"]`);
  const home = () => hit('#library');
  const picker = '.pp-board-level select';
  const locked = '.pp-board-level strong';
  const upload = data => p.setInputFiles('#pick', {
    name: 'boards.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  });
  async function load(data) {
    await hit('.ps-settings');
    await upload(data);
    await hit('#yes');
    assert.deepEqual(await read(), data);
  }
  const shot = name => p.screenshot({ path: `${dir}/${name}.png`, animations: 'disabled' });
  const checkWidth = async id => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), id);
  const set = async level => {
    await p.focus(picker);
    await p.selectOption(picker, level);
    assert.equal(await p.inputValue(picker), level);
    assert(await p.evaluate(s => document.activeElement.matches(s), picker));
  };
  async function play(id, a, forced) {
    const spot = i => hit(`#table button[data-spot="${i}"]`);
    if (id === 'four' || id === 'reversi') return hit(`button[data-move="${a}"]`);
    if (id === 'chess') {
      await spot(a.slice(0, 2));
      await spot(a.slice(2, 4));
      if (a.length === 5) {
        const title = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[a[4]];
        await hit(`button[aria-label="Promote to ${title}"]`);
      }
      return;
    }
    const stride = id === 'checkers' ? 64 : id === 'morris' ? 24 : 0;
    if (stride && a >= stride) {
      if (forced == null) await spot(Math.floor(a / stride) - 1);
      await spot(a % stride);
    } else await spot(a);
  }
  assert.equal(await read(), null);
  assert.equal(await p.evaluate(() => navigator.onLine), false);
  assert.equal(Object.keys(legacy.slots).length, 83);
  assert.equal(new Set(traces.map(t => t.id)).size, 7);
  const openings = structuredClone(legacy);
  for (const { id, seed } of traces) {
    await open(id);
    await p.waitForFunction(() => document.querySelector('.pp-shot img')?.naturalWidth > 0);
    await hit('#learn');
    assert.match(await p.innerText('dialog'), /Easy, Normal or Hard/);
    await hit('#understood');
    await hit('#play');
    assert.equal(await p.inputValue(picker), 'easy');
    assert.deepEqual(await p.locator(picker + ' option').allTextContents(), ['Easy', 'Normal', 'Hard']);
    await checkWidth(id);
    await set('normal');
    await shot(id + '-start');
    const start = await slot(id);
    assert.equal(start.state.level, 'normal');
    await p.reload();
    await open(id);
    assert.deepEqual(await slot(id), start);
    await set('hard');
    if (id === 'four') {
      await play(id, 3);
      await hit('#undo');
      await p.waitForTimeout(750);
      assert.equal(await p.inputValue(picker), 'hard');
      assert.deepEqual((await slot(id)).state.history, []);
      await play(id, 3);
      await p.waitForFunction(() => document.querySelectorAll('.pp-hole .pp-token').length === 2);
      assert.deepEqual((await slot(id)).state.history, [3, 3]);
      await p.reload();
      await open(id);
      assert.equal(await p.innerText(locked), 'Hard');
      await hit('#new');
      await hit('#cancel');
      assert.deepEqual((await slot(id)).state.history, [3, 3]);
      await hit('#new');
      await hit('#yes');
      assert.equal(await p.inputValue(picker), 'easy');
    } else await set('easy');
    const r = await slot(id);
    openings.slots['solo:' + id] = { ...r, state: { ...r.state, seed }, past: [] };
    await home();
  }
  await load(legacy);
  for (const { id } of traces) {
    await open(id);
    assert.equal(await p.innerText(locked), 'Hard');
    await home();
  }
  assert.deepEqual(await read(), legacy);
  await hit('.ps-modes button:last-child');
  for (const { id } of traces) {
    await open(id);
    await p.waitForSelector('#table > *');
    assert.equal(await p.locator('.pp-board-level').count(), 0);
    await home();
  }
  await hit('.ps-modes button:first-child');
  assert.deepEqual(await read(), legacy);
  console.log('new games, pending undo, resume, all 83 untagged slots and seven Together tables ok');
  await load(openings);
  for (const { id, level, plays, result } of traces) {
    await open(id);
    if (level !== 'easy') await set(level);
    let history = id === 'chess' ? '' : [];
    for (const { seat, a } of plays) {
      if (!seat) await play(id, a, (await slot(id)).state.forced);
      history = history.concat(a);
      if (seat) await p.waitForFunction(({ id, length }) =>
        JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:' + id].state.history.length >= length,
        { id, length: history.length });
      const state = (await slot(id)).state;
      assert.deepEqual(state.history.slice(0, history.length), history, id);
      assert.equal(state.level, level);
    }
    assert.equal(await p.innerText('#outcome strong'), result);
    await checkWidth(id);
    await shot(id + '-end');
    await hit('#rematch');
    assert.equal(await p.inputValue(picker), 'easy');
    assert.equal((await slot(id)).state.history.length, 0);
    assert.deepEqual((await slot(id)).past, []);
    await set('normal');
    await home();
    console.log(id, level, plays.length, result, 'rematch ok');
  }
  const played = await read();
  await hit('.ps-settings');
  const bad = structuredClone(played);
  bad.slots['solo:chess'].state.level = 'bogus';
  await upload(bad);
  await p.waitForFunction(() => document.querySelector('#feedback')?.textContent.includes('No games changed'));
  assert.deepEqual(await read(), played);
  const pending = p.waitForEvent('download');
  await hit('#backup');
  const stream = await (await pending).createReadStream(), chunks = [];
  for await (const part of stream) chunks.push(part);
  const book = JSON.parse(Buffer.concat(chunks).toString());
  assert.deepEqual(book, played);
  await p.evaluate(() => localStorage.removeItem('pip-and-pine:library:1'));
  await p.reload();
  assert.equal(await read(), null);
  await load(book);
  await open('chess');
  assert.equal(await p.inputValue(picker), 'normal');
  console.log('malformed input isolated; 83 slots including strengths exported, wiped and restored');
}
