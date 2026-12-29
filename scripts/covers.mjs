// Run against an isolated copy created by the --capture build. Pass an already
// connected Playwright Page; never use real game saves or personal hands.
export async function capture(page, url, output) {
  await page.setViewportSize({ width: 890, height: 890 });
  await page.goto(url);
  await page.evaluate(() => localStorage.removeItem('pip-and-pine:library:1'));
  await page.reload();
  const click = (sel) => page.locator(sel).first().click({ timeout: 2800 });
  const mode = async (label) => page.getByRole('button', { name: label, exact: true }).click();
  async function enter(name) {
    await page.getByRole('button', { name: 'View game: ' + name, exact: true }).click();
    await click('#play');
  }
  async function snap(id) {
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    const surface = page.locator('.pp-board,.pc-table');
    await surface.screenshot({ path: `${output}/${id}.png`, animations: 'disabled' });
    console.log('captured', id, await surface.boundingBox());
    await click('#library');
    await page.waitForSelector('.ps-shelf');
  }
  await mode('Together');
  await enter('Four in a Row');
  for (const col of [3, 4, 2, 3, 1, 0, 4, 5, 3, 4, 3, 3, 2, 2, 5, 5, 1, 2, 5, 6])
    await click(`[data-move="${col}"]`);
  await snap('four');
  await enter('Reversi');
  for (let i = 0; i < 25; i++) {
    const buttons = page.locator('.pp-board button:enabled');
    await buttons.nth((i * 7 + 3) % (await buttons.count())).click();
  }
  await snap('reversi');
  await enter('Mancala');
  for (let i = 0; i < 10; i++) {
    const buttons = page.locator('.pp-board button:enabled');
    await buttons.nth((i * 3 + 2) % (await buttons.count())).click();
  }
  await snap('kalah');
  await enter('Crazy Eights');
  await click('#reveal');
  await snap('eights');
  await mode('Just me');
  await enter('Golf Solitaire');
  for (let i = 0; i < 8; i++)
    await click((await page.locator('.pc-legal').count()) ? '.pc-legal' : '.pc-deck');
  await snap('golf');
  await enter('Klondike');
  for (let i = 0; i < 20; i++) {
    const pick = await page.evaluate(() => {
      for (const slot of document.querySelectorAll(
        '.pc-column button:enabled, .pc-control[data-focus="7-1"]:enabled',
      )) {
        document.querySelector(`[data-focus="${slot.dataset.focus}"]`).click();
        const move = document.querySelector('.pc-legal');
        if (move) {
          move.click();
          return true;
        }
      }
      return false;
    });
    if (!pick) await click('.pc-deck');
  }
  await snap('klondike');
}
