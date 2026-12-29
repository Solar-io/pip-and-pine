// A full match per revised title, starting on a fresh shelf, using only rendered controls.
import assert from 'node:assert/strict';
export async function longMatches(p, dir, traces, phone) {
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('pip-and-pine:library:1')));
  const hit = async (target) => {
    const b = typeof target === 'string' ? p.locator(target).first() : target;
    if (phone) await b.tap();
    else await b.click();
  };
  assert.equal(await read(), null);
  await hit(p.getByRole('button', { name: 'Together', exact: true }));
  for (const { id, seed, initial, moves, result, privateHands } of traces) {
    const tile = `.ps-game[data-id="${id}"]`;
    const current = async () => (await read()).slots['together:' + id].state;
    await hit(tile);
    await p.evaluate((seed) => {
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    }, seed);
    await hit('#play');
    assert.deepEqual(await current(), initial, `${id} initial deal`);
    for (const [index, move] of moves.entries()) {
      if (privateHands && await p.locator('#reveal').count()) await hit('#reveal');
      if (index === Math.floor(moves.length / 2)) {
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await p
          .locator('#table > *')
          .first()
          .screenshot({ path: `${dir}/${id}-middle.png`, animations: 'disabled' });
      }
      if (move.slider !== undefined) await p.locator('.qy-main input').fill(String(move.slider));
      for (const selector of move.clicks) await hit(selector);
      if (move.checkpoint) {
        assert.deepEqual(await current(), move.checkpoint, `${id} ${index + 1}`);
        console.log(id, index + 1, 'of', moves.length, 'matches engine');
        if (index === Math.floor(moves.length / 2)) {
          await hit('#library');
          await hit(tile);
          assert.deepEqual(await current(), move.checkpoint);
        }
      }
    }
    await p.waitForSelector('#rematch');
    assert.equal(await p.locator('#outcome strong').innerText(), result);
    await p.screenshot({ path: `${dir}/${id}-finish.png`, fullPage: true });
    if (privateHands) assert.equal(await p.locator('.rl-card,.rl-letter,.wl-letter,#reveal').count(), 0);
    await hit('#rematch');
    assert.equal(await p.locator('#rematch').count(), 0);
    assert.notDeepEqual(await current(), moves.at(-1).checkpoint);
    await hit('#library');
    await p.waitForSelector('.ps-shelf');
    console.log('Full match, shelf interruption, exact score, rematch:', id, result);
  }
}
