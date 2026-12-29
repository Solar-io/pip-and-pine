import assert from 'node:assert/strict';

// Recreate a public board with the 4 of spades selected and the 5 of hearts
// available. No labels, focus changes or styling should advertise that pairing.
export async function cardCheck(p, url, dir) {
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.setViewportSize({ width: 1230, height: 950 });
  const click = (s) => p.locator(s).first().click();
  const key = 'pip-and-pine:library:1';
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await read(), null);
  const up = [[48], [43], [6, 31, 4], [19], [15], [24], [30]];
  const rest = Array.from({ length: 52 }, (_, i) => i).filter((i) => i !== 42 && !up.flat().includes(i));
  const columns = up.map((cards, i) => ({ up: cards, down: rest.splice(0, [0, 1, 2, 3, 4, 4, 5][i]) }));
  const state = {
    stock: rest.slice(0, 20),
    waste: [...rest.slice(20), 42],
    columns,
    homes: [[], [], [], []],
  };
  const book = {
    format: 'pip-and-pine/1',
    mode: 'solo',
    slots: { 'solo:klondike': { state, at: 1, past: [] } },
  };
  await click('.ps-settings');
  await p.setInputFiles('#pick', {
    name: 'table.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(book)),
  });
  await click('#yes');
  const leave = async () => {
    await click('#library');
    await p.waitForSelector('.ps-shelf');
  };
  const noClue = async () => {
    assert.equal(await p.locator('.pc-legal, [aria-label^="Move to "], [aria-label*="makes 13"]').count(), 0);
    assert.doesNotMatch(
      await p.locator('#table').innerText(),
      /gold edge|gold destination|No destination|Play next|lit card/i,
    );
  };
  const capture = async (id) => {
    await p.mouse.move(0, 0);
    await p
      .locator('#table > *')
      .first()
      .screenshot({ path: `${dir}/${id}.png`, animations: 'disabled' });
  };
  await click('[data-id=klondike]');
  const five = p.locator('[data-focus="6-1"]');
  const look = () =>
    five.evaluate((el) => [
      el.className,
      el.getAttribute('aria-label'),
      getComputedStyle(el.firstElementChild).outline,
      getComputedStyle(el, '::after').content,
    ]);
  const before = await look();
  await click('[data-focus="7-1"]');
  await noClue();
  assert.deepEqual(await look(), before);
  assert.equal(await p.locator('.pc-selected').count(), 1);
  await capture('klondike');
  await click('[data-focus="8-1"]');
  assert.deepEqual((await read()).slots['solo:klondike'].state, state);
  await five.click();
  assert.deepEqual((await read()).slots['solo:klondike'].state.columns[6].up, [30, 42]);
  await click('#undo');
  assert.deepEqual((await read()).slots['solo:klondike'].state, state);
  await leave();
  for (const id of ['freecell', 'spider', 'golf', 'pyramid', 'tripeaks', 'color', 'eights']) {
    if (id === 'eights') await p.getByRole('button', { name: 'Together', exact: true }).click();
    await click(`[data-id="${id}"]`);
    await click('#play');
    if (id === 'eights') await click('#reveal');
    if (id === 'freecell') await click('[data-focus="0-1"]');
    if (id === 'spider') await click('[data-stack="0-0"]');
    if (id === 'pyramid') await click('.pc-deck');
    await noClue();
    await capture(id);
    await leave();
  }
  // Drawing with Enter should focus the new card, not a different card that sorts first.
  const stock = Array.from({ length: 52 }, (_, i) => i).filter((i) => ![0, 14, 28, 26].includes(i));
  const eights = { hands: [[14], [28]], discard: [0], stock: [...stock, 26], suit: 0, turn: 0 };
  const shared = {
    format: 'pip-and-pine/1',
    mode: 'together',
    slots: { 'together:eights': { state: eights, past: [], at: 1 } },
  };
  await click('.ps-settings');
  await p.setInputFiles('#pick', {
    name: 'hand.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(shared)),
  });
  await click('#yes');
  await click('[data-id=eights]');
  await click('#reveal');
  await p.locator('.pc-deck').focus();
  await p.keyboard.press('Enter');
  assert.match(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), /^A of hearts$/);
  await noClue();
  await p.keyboard.press('Enter');
  await p.waitForSelector('#reveal');
  assert.equal(await p.locator('.pc-hand').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Eight card tables checked, 4♠ → 5♥ stayed unmarked, legal play and undo passed');
}
