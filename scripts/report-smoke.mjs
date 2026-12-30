// Run only in a fresh context with service workers blocked and a synthetic
// --reports build for these .invalid URLs. Never submit to a real intake here.
import assert from 'node:assert/strict';

export async function reportSmoke(page, html) {
  const site = 'https://play.example.invalid/';
  const endpoint = 'https://intake.example.invalid/v1/reports';
  const errors = [];
  const sent = [];
  const notes = 'Synthetic account-free report';
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = request.url();
    if (url === site || url === 'https://copy.example.invalid/')
      return route.fulfill({ contentType: 'text/html', body: html });
    if (url.endsWith('/manifest.webmanifest')) return route.fulfill({ json: {} });
    // The anonymous play count, on the official site only.
    if (url.startsWith(site + 'count?')) return route.fulfill({ status: 204 });
    if (url !== endpoint) {
      errors.push('unexpected request');
      return route.abort();
    }
    const headers = {
      'access-control-allow-origin': new URL(site).origin,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type,x-report-app,x-report-timestamp,x-report-signature',
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const data = request.postDataBuffer();
    const fields = request.headers();
    sent.push({ method: request.method(), app: fields['x-report-app'],
      envelope: data?.subarray(0, 4).toString(), plaintext: data?.includes(Buffer.from(notes)),
      userCredentials: Boolean(fields.authorization || fields.cookie) });
    return route.fulfill({ status: 201, headers, json: { id: `fixture-${sent.length}` } });
  });
  // The ladybird on the shelf, and the button in Settings, open the same form.
  const open = async (settings = false) => {
    if (!settings) return page.locator('.ps-report').click();
    await page.locator('.ps-settings').click();
    await page.locator('#report').click();
  };
  await page.goto(site);
  assert(await page.locator('.ps-game').count() >= 64);
  for (const [i, kind] of ['bug', 'feature'].entries()) {
    await open(i > 0);
    const form = page.locator('.rpt');
    assert.equal(await form.locator('h2').textContent(), 'Report a problem or idea (Pip & Pine)');
    const shown = await form.locator('.rpt-attached').innerText();
    for (const field of ['notes', 'type', 'category', 'version', 'build', 'date and time', 'browser', 'operating system'])
      assert(shown.toLowerCase().includes(field), `Missing disclosure: ${field}`);
    await form.locator('[name=kind]').selectOption(kind);
    await form.locator('[name=notes]').fill('  ');
    await form.getByRole('button', { name: 'Send', exact: true }).click();
    assert.match(await form.locator('.rpt-status').innerText(), /Describe/);
    assert.equal(sent.length, i);
    assert.equal(await form.locator('[name=email]').inputValue(), '');
    assert.equal(await form.locator('[name=email]').getAttribute('required'), null);
    assert.equal(await form.locator('input[type=password], canvas, img').count(), 0);
    await form.locator('[name=notes]').fill(notes);
    assert.equal(sent.length, i);
    await form.getByRole('button', { name: 'Send', exact: true }).click();
    await form.getByText(`Sent. Your report ID is fixture-${i + 1}.`).waitFor();
    assert.deepEqual(sent[i], { method: 'POST', app: 'pip_and_pine', envelope: 'RPT1', plaintext: false, userCredentials: false });
    await form.getByRole('button', { name: 'Close', exact: true }).click();
  }
  // Notes typed over a paused game belong to the note: P does not start the game again.
  await page.locator('[data-id="pinewatch"]').click();
  await page.locator('#play').click();
  await page.locator('[data-order="start"]').click();
  await page.locator('[data-order="pause"]').click();
  await page.locator('.pw-report').click();
  await page.locator('.rpt [name=notes]').pressSequentially('Stop, x');
  assert.equal(await page.locator('.rpt [name=notes]').inputValue(), 'Stop, x');
  assert.equal(await page.locator('.pw').getAttribute('data-running'), 'false');
  await page.locator('.rpt').getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.keyboard.press('p');
  assert.equal(await page.locator('.pw').getAttribute('data-running'), 'true');
  await page.locator('[data-order="pause"]').click();
  await page.goto('https://copy.example.invalid/');
  await open();
  assert.equal(await page.locator('dialog a').getAttribute('href'), site);
  assert.equal(await page.locator('.rpt').count(), 0);
  assert.equal(sent.length, 2);
  assert.deepEqual(errors, []);
}
