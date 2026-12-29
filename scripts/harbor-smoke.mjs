// Walk a built Harbor Houses in a disposable Playwright page: never one holding real saves.
// Pass the page already showing the built app (normal or --harbor) with an empty library.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function harborSmoke(p, dir, { phone = false, old = {} } = {}) {
  const errors = [];
  p.on('pageerror', (error) => errors.push(error.message));
  const review = (await p.locator('.pp-review').count()) > 0;
  const key = review ? 'pip-and-pine:harbor-review:1' : 'pip-and-pine:library:1';
  const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const slot = async (mode) => (await read()).slots[mode + ':harbor'].state;
  const hit = async (target) => {
    const button = typeof target === 'string' ? p.locator(target).first() : target;
    if (phone) await button.tap();
    else await button.click();
  };
  const named = (name) => p.getByRole('button', { name }).first();
  const act = (text) => `.hh-acts button:has-text("${text}")`;
  const shot = (name) => p.screenshot({ path: `${dir}/${name}.png`, animations: 'disabled' });
  const fit = async (label) => {
    const [view, width] = await p.evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
    assert(width <= view, `${label}: ${width} wider than ${view}`);
    assert.equal(await p.locator('#notice:visible').count(), 0, label);
  };
  const shelf = async () => {
    await hit('#library');
    await p.waitForSelector('.ps-shelf');
  };
  const enter = async () => {
    await hit('.ps-game[data-id="harbor"]');
    await p.waitForSelector('.hh, .hh-retired, #play');
    if (await p.locator('#play').count()) await hit('#play');
    await p.waitForSelector('.hh, .hh-retired');
  };
  // A person has something to choose, and no rival is playing.
  const asked = () => p.waitForSelector('.hh-acts button.hh-go:enabled', { timeout: 60_000 });

  assert.equal(await read(), null, 'Use a fresh profile');
  await hit('.ps-game[data-id="harbor"]');
  assert.equal(await p.locator('#pp-title').innerText(), 'Harbor Houses');
  assert(await p.locator('.pp-shot img').evaluate((i) => i.decode().then(() => i.naturalWidth > 240)));
  await shot('preview');
  await hit('#learn');
  const help = await p.locator('.pp-steps').innerText();
  for (const line of ['match ends after 60 rounds with two players, 42 with three or 35 with four', 'you go bankrupt', 'never run out', 'not auctioned', '$1,575', 'Slow speed until you pick'])
    assert(help.includes(line), 'How to play: ' + line);
  await hit('#understood');
  await hit('#play');

  // Solo: set up, roll, end the turn and reload while a rival is playing.
  await p.waitForSelector('.hh-setup');
  await shot('solo-setup');
  // Settings: Slow until chosen, reachable before the match and during a turn.
  const speed = () => p.locator('.hh-prefs [aria-pressed="true"]').innerText();
  await hit('#options');
  assert.equal(await speed(), 'Slow');
  await shot('settings');
  await hit('#done');
  await hit('.hh-go');
  await hit(act('Roll the dice'));
  assert.deepEqual(await p.locator('.hh-acts button').allInnerTexts(), ['Skip']);
  const rolled = await slot('solo');
  await hit('#options');
  await hit(p.locator('.hh-prefs button', { hasText: 'Fast' }));
  await p.waitForTimeout(1500);
  assert.deepEqual(await p.locator('.hh-acts button').allInnerTexts(), ['Skip'], 'the turn waits behind Settings');
  await hit('#done');
  await asked();
  assert.deepEqual(await slot('solo'), rolled, 'Settings rolls nothing again');
  await fit('solo table');
  await shot('solo-table');
  for (let i = 0; i < 12 && (await slot('solo')).seat === 0; i++) {
    const s = await slot('solo');
    if (s.stage === 'buy') await hit(act('Auction'));
    else if (s.stage === 'auction') await hit(act('Pass'));
    else await hit(act(s.stage === 'roll' ? 'Roll' : 'End turn'));
    await p.waitForTimeout(150);
    if ((await slot('solo')).seat !== 0) break;
    await asked();
  }
  // Hold the rival's turn where it is, as leaving the window does, so the read cannot race it.
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  const mid = await slot('solo');
  assert.notEqual(mid.seat, 0, 'a rival is due');
  await p.reload();
  // The save written before the animation is what comes back.
  const reloaded = await slot('solo');
  assert.deepEqual(reloaded, mid, 'same match and dice after the reload');
  await enter();
  await asked();
  assert.equal((await slot('solo')).seat, 0, 'rivals finish after reload');
  await hit('#options');
  assert.equal(await speed(), 'Fast', 'the speed is kept');
  await hit('#done');
  await shot('solo-after-reload');
  await shelf();

  // Together: choose two pieces, roll, and reload before deciding.
  await hit(named('Together'));
  await enter();
  await p.waitForSelector('.hh-setup');
  for (const piece of ['Gull', 'Crab']) await hit(p.locator('.hh-setup button[aria-pressed]', { hasText: piece }));
  await hit('.hh-go');
  await hit(act('Roll the dice'));
  await asked();
  const before = await slot('together');
  assert(before.dice);
  await shot('together-table');
  await p.reload();
  await enter();
  await asked();
  assert.deepEqual(await slot('together'), before, 'same match, same dice');
  await hit(named('Concede match'));
  await hit(named(/^Concede$/));
  await p.waitForSelector('#rematch');
  assert.match(await p.locator('#outcome').innerText(), /won the match/);
  await shot('together-over');
  await hit('#rematch');
  await p.waitForSelector('.hh-setup');
  assert.equal((await slot('together')).record.games, 1);
  await shelf();

  // Backups made by each earlier edition, beside whatever else is saved.
  const download = async () => {
    await hit('.ps-settings');
    const ready = p.waitForEvent('download');
    await hit('#backup');
    await (await ready).saveAs(`${dir}/backup.json`);
    await hit('#pp-close');
    return JSON.parse(await readFile(`${dir}/backup.json`, 'utf8'));
  };
  const exported = await download();
  const current = review ? exported.harborReview : exported;
  for (const [label, { mode, state }] of Object.entries(old)) {
    const book = structuredClone(current);
    book.mode = mode;
    book.slots[mode + ':harbor'] = { state, past: [], at: 9 };
    const kept = Object.keys(book.slots).filter((k) => k !== mode + ':harbor');
    await hit('.ps-settings');
    await p.setInputFiles('#pick', {
      name: 'old.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(review ? { harborReview: book } : book)),
    });
    await hit('#yes');
    await p.waitForSelector('.ps-shelf');
    const loaded = await read();
    for (const k of kept) assert.deepEqual(loaded.slots[k].state, book.slots[k].state, `${label}: ${k}`);
    await enter();
    assert.match(await p.locator('#outcome').innerText(), /Harbor Houses has new rules/, label);
    await p.waitForSelector('.hh-retired');
    await shot('old-' + label.replace(/\W+/g, '-'));
    await hit('#rematch');
    await p.waitForSelector('.hh-setup');
    await shelf();
  }
  assert.deepEqual(errors, []);
}
