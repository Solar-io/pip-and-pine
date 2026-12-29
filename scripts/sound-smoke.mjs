import assert from 'node:assert/strict';

// Run on a fresh, disconnected standalone file. Use a real AudioContext but route
// to an analyser rather than the machine's speakers. Check actual signal and mute.
export async function sound(p, url) {
  const pref = 'pip-and-pine:sound';
  const old = await p.evaluate((k) => localStorage.getItem(k), pref);
  assert.equal(old, null);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor(...args) {
        super(...args);
        window.device = this;
      }
    };
    window.peaks = [];
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest instanceof AudioDestinationNode) {
        if (!window.meter) {
          // A detached analyser retains its last samples. Keep one silent test
          // output running when either instrument bus disconnects on mute.
          const meter = this.context.createAnalyser();
          meter.fftSize = 4096;
          window.meter = meter;
          const silence = this.context.createConstantSource();
          silence.offset.value = 0;
          connect.call(silence, meter);
          silence.start();
          const sink = this.context.createGain();
          sink.gain.value = 0;
          connect.call(meter, sink);
          connect.call(sink, dest);
          const samples = new Float32Array(meter.fftSize);
          setInterval(() => {
            // A suspended Web Audio clock freezes the last buffer, not audible output.
            if (meter.context.state !== 'running') return;
            meter.getFloatTimeDomainData(samples);
            window.peaks.push(samples.reduce((max, x) => Math.max(max, Math.abs(x)), 0));
          }, 18);
        }
        return connect.call(this, window.meter);
      }
      return connect.call(this, dest, ...args);
    };
  });
  await p.goto(url);
  const click = (s) => p.locator(s).first().click();
  const enter = async (id) => {
    await click(`[data-id="${id}"]`);
    await click('#play');
  };
  const clear = () =>
    p.evaluate(() => {
      window.peaks = [];
    });
  const peak = async (name, audible) => {
    await p.waitForTimeout(380);
    const x = await p.evaluate(() => Math.max(0, ...window.peaks));
    console.log(name, x);
    assert(audible ? x > 0.002 : x === 0, name);
  };
  try {
    await enter('rally');
    assert.equal(await p.locator('#sound').getAttribute('aria-pressed'), 'false');
    await click('.arc-cover');
    await peak('default muted', false);
    await click('#sound');
    await p.waitForTimeout(300);
    await clear();
    await peak('motor', true);
    await click('#sound');
    await p.waitForTimeout(250);
    await clear();
    await peak('motor muted', false);
    await click('#music');
    await p.waitForFunction(() => window.device.state === 'running');
    await p.waitForTimeout(180);
    await clear();
    await peak('music alone', true);
    assert.equal(await p.locator('#sound').getAttribute('aria-pressed'), 'false');
    await click('.arc-pause');
    await p.waitForTimeout(350);
    await clear();
    await peak('paused score', false);
    await click('.arc-cover');
    await peak('score resumed', true);
    await click('#library');
    await p.waitForTimeout(320);
    await clear();
    await peak('shelf silent', false);
    await p.reload();
    await enter('pig');
    assert.equal(await p.locator('#music').getAttribute('aria-pressed'), 'true');
    await peak('table music after reload', true);
    await click('#music');
    await p.waitForTimeout(360);
    await clear();
    await peak('independent music mute', false);
    await click('#sound');
    await p.waitForTimeout(290);
    await clear();
    await click('.pdi-actions button');
    await peak('roll', true);
    await p.reload();
    await enter('pairs');
    assert.equal(await p.locator('#sound').getAttribute('aria-pressed'), 'true');
    await p.waitForFunction(() => window.device?.state === 'running' && window.device.currentTime > 0.1);
    await clear();
    await click('#table button:enabled');
    await peak('cards after reload', true);
    await click('#library');
    await enter('pinewatch');
    await click('.arc-cover');
    await p.keyboard.press('Space');
    await p.waitForTimeout(100);
    await clear();
    await p.keyboard.press('KeyX');
    await p.waitForFunction(() => window.peaks.some((x) => x > 0.002), null, { timeout: 8500 });
    await peak('defense impact', true);
    await click('#library');
    await p.getByRole('button', { name: 'Together', exact: true }).click();
    await enter('four');
    await click('#music');
    await click('#sound');
    await p.waitForTimeout(320);
    await clear();
    await peak('music while effects muted', true);
    for (const col of [0, 1, 0, 1, 0, 1, 0]) await click(`[data-move="${col}"]`);
    await p.waitForSelector('#rematch');
    await p.waitForTimeout(320);
    await clear();
    await peak('game over', false);
    await click('#undo');
    await clear();
    await peak('score resumes after undoing a win', true);
    assert.deepEqual(errors, []);
  } finally {
    await p.evaluate((k) => {
      localStorage.removeItem(k);
      localStorage.removeItem('pip-and-pine:music');
    }, pref);
  }
}
