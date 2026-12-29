import assert from 'node:assert/strict';

export async function sudokuCheck(p, dir) {
  await p.setViewportSize({ width: 390, height: 720 });
  const tap = (sel) => p.locator(sel).first().tap();
  await tap('[data-id=sudoku]');
  await tap('#play');
  // Known, valid puzzle: R1C4 has an 8 in its column but NOT its row or box.
  const digits = Array.from(
    '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
    Number,
  );
  await p.evaluate((digits) => {
    const key = 'pip-and-pine:library:1';
    const book = JSON.parse(localStorage.getItem(key));
    book.slots['solo:sudoku'].state = { givens: digits, digits };
    localStorage.setItem(key, JSON.stringify(book));
  }, digits);
  await p.reload();
  await tap('[data-id=sudoku]');
  const grid = p.locator('.ppz-sudoku .ppz-grid button');
  const pad = p.locator('.ppz-sudoku .ppz-actions button');
  assert.deepEqual((await grid.allTextContents()).map(Number), digits);
  const i = 3;
  const box = (n) => Math.floor(n / 27) * 3 + Math.floor((n % 9) / 3);
  const used = new Set(digits.filter((n, j) => n && (box(j) === box(i) || j < 9 || j % 9 === i)));
  const colors = await pad.evaluateAll((keys) =>
    keys.slice(0, 9).map((k) => getComputedStyle(k).backgroundColor),
  );
  assert.equal(new Set(colors).size, 9, 'nine stable digit colors');
  for (const [j, n] of digits.entries())
    if (n) {
      assert.equal(await grid.nth(j).evaluate((b) => getComputedStyle(b).backgroundColor), colors[n - 1]);
    }
  await grid.nth(i).tap();
  await tap('#sudoku-guides');
  await p.locator('.ppz-sudoku').screenshot({ path: `${dir}/sudoku.png` });
  assert.equal(await p.locator('.ppz-grid .peer').count(), 20, 'guide covers row, column and box');
  await tap('#sudoku-box');
  await p.screenshot({ path: `${dir}/column.png` });
  assert.equal(await pad.nth(7).isVisible(), false, 'R1C4 must hide the 8 in R5C4');
  assert.equal(await pad.nth(2).isVisible(), false, 'row-only 3');
  assert.equal(await pad.nth(8).isVisible(), false, 'box-only 9');
  for (let n = 1; n <= 9; n++) assert.equal(await pad.nth(n - 1).isVisible(), !used.has(n), 'candidate ' + n);
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [390, 720],
    [430, 932],
  ]) {
    await p.setViewportSize({ width, height });
    const bounds = await p.locator('.ppz-sudoku').boundingBox();
    assert(
      bounds.x >= -1 && bounds.x + bounds.width <= width + 1 && bounds.y + bounds.height <= height + 1,
      JSON.stringify(bounds),
    );
    await p.screenshot({ path: `${dir}/sudoku-${width}.png` });
  }
  const available = colors.findIndex((_, n) => !used.has(n + 1));
  await pad.nth(available).tap();
  assert.equal(await grid.nth(i).textContent(), String(available + 1));
  // A player entry in R1C4 also affects R1C3; erase must restore that choice.
  await grid.nth(2).tap();
  assert.equal(await pad.nth(available).isVisible(), false);
  await grid.nth(i).tap();
  await pad.nth(9).tap();
  assert.equal(await grid.nth(i).textContent(), '');
  await grid.nth(2).tap();
  assert.equal(await pad.nth(available).isVisible(), true);
  await tap('#undo');
  assert.equal(await grid.nth(i).textContent(), String(available + 1));
  await p.reload();
  await tap('[data-id=sudoku]');
  for (const sel of ['#sudoku-box', '#sudoku-guides'])
    assert.equal(await p.locator(sel).getAttribute('aria-pressed'), 'true');
  await grid.nth(i).tap();
  await tap('#sudoku-box');
  assert.equal(await p.locator('.ppz-actions button:visible').count(), 10);
  assert.equal(await p.locator('.ppz-grid .peer').count(), 20);
  await tap('#sudoku-guides');
  assert.equal(await p.locator('.ppz-grid .peer').count(), 0);
  await grid.nth(i).focus();
  await p.keyboard.press('Backspace');
  assert.equal(await grid.nth(i).textContent(), '');
  const saved = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem('pip-and-pine:library:1')).slots['solo:sudoku'].state);
  await grid.nth(i).tap();
  await tap('#sudoku-notes');
  await pad.nth(0).tap();
  await pad.nth(8).tap();
  assert.equal((await saved()).notes[i], 257);
  assert.equal((await saved()).digits[i], 0);
  await p.locator('.ppz-sudoku').screenshot({ path: `${dir}/pencil.png` });
  await p.reload();
  await tap('[data-id=sudoku]');
  await grid.nth(i).tap();
  assert.equal((await saved()).notes[i], 257);
  await p.keyboard.press('Backspace');
  assert.equal((await saved()).notes[i], 0);
  await tap('#undo');
  assert.equal((await saved()).notes[i], 257);
  await grid.nth(i).tap();
  if ((await p.locator('#sudoku-notes').getAttribute('aria-pressed')) === 'false')
    await p.keyboard.press('n');
  await p.keyboard.press('9');
  assert.equal((await saved()).notes[i], 1);
  await p.keyboard.press('n');
  await p.keyboard.press('6');
  assert.equal((await saved()).notes[i], 0);
  assert.equal((await saved()).digits[i], 6);
  await tap('#undo');
  assert.equal((await saved()).notes[i], 1);
  // A box-only 4, diagonally adjacent to R2C5, is invisible to axis-only guides.
  const puzzle = [
    '020700010',
    '079503806',
    '050400030',
    '300000000',
    '062000943',
    '701060000',
    '000080000',
    '600039000',
    '000207651',
  ]
    .join('')
    .split('')
    .map(Number);
  await p.evaluate((digits) => {
    const key = 'pip-and-pine:library:1';
    const book = JSON.parse(localStorage.getItem(key));
    book.slots['solo:sudoku'].state = { givens: digits, digits };
    localStorage.setItem(key, JSON.stringify(book));
  }, puzzle);
  await p.reload();
  await tap('[data-id=sudoku]');
  assert.deepEqual((await grid.allTextContents()).map(Number), puzzle);
  await grid.nth(13).tap();
  await tap('#sudoku-guides');
  await tap('#sudoku-box');
  assert.equal(await grid.nth(21).evaluate((cell) => cell.classList.contains('peer')), true);
  assert.deepEqual(
    await pad.evaluateAll((keys) =>
      keys
        .filter((k) => k.dataset.digit && getComputedStyle(k).visibility === 'visible')
        .map((k) => k.dataset.digit),
    ),
    ['1', '2'],
  );
  await p.screenshot({ path: `${dir}/box-only.png` });
  console.log(
    'Sudoku colors, guides, row/column/box filtering, placement, notes, erase, Undo, keyboard and reload passed',
  );
}
