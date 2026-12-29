// Retakes art/previews/reef.webp. Run `bun scripts/build.ts --capture` first, then
// `bun scripts/reef-preview.ts`. Headless Brave, a temporary profile, never a real save.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { start, tick, type Sea } from '../src/action/reef-model';
import { casual } from '../tests/reef-bots';

// Late on the first page of the sea: a combo running, a gift falling clear of everything, the
// wings under it and most of the reef still up.
function posed(): Sea {
  for (let seed = 1; seed < 400; seed++) {
    const s = start(2, 2, 0, 0, 4, 12400),
      bot = casual(seed);
    for (let i = 0; i < 1500 && s.stage === 'play' && s.lives === 4; i++) {
      tick(s, bot(s), 1 / 60);
      const [gift, more] = s.drops;
      if (!gift || more || s.extra.length || s.narrow || s.combo < 4 || s.sink > 6) continue;
      const clear = gift.y > 340 && gift.y < 385 && Math.abs(s.ball.x - gift.x) > 90 && gift.x > 80 && gift.x < 400 && Math.abs(gift.x - s.x) > 60;
      if (clear && s.ball.dy > 0 && s.ball.y > 300 && s.ball.y < 400 && Math.abs(s.x - 240) < 120) return s;
    }
  }
  throw Error('No such moment on this reef.');
}
const s = posed();

const profile = await mkdtemp(tmpdir() + '/reef-preview-');
const brave = Bun.spawn(
  [process.env.BRAVE ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'],
  { stdout: 'ignore', stderr: 'ignore' },
);
try {
  let port = '';
  for (let i = 0; i < 100 && !port; i++) {
    await Bun.sleep(100);
    port = (await Bun.file(profile + '/DevToolsActivePort').text().catch(() => '')).split('\n')[0];
  }
  const pages = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
  const ws = new WebSocket(pages.find((p) => p.type === 'page')!.webSocketDebuggerUrl);
  await new Promise((done) => (ws.onopen = done));
  let id = 0;
  const waiting = new Map<number, (v: any) => void>();
  ws.onmessage = (e) => {
    const data = JSON.parse(String(e.data));
    waiting.get(data.id)?.(data.result);
  };
  const send = (method: string, params: object = {}) =>
    new Promise<any>((done) => {
      waiting.set(++id, done);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const run = async (expression: string) => {
    const { result } = await send('Runtime.evaluate', { expression, returnByValue: true });
    await Bun.sleep(700);
    return result.value;
  };
  const url = Bun.pathToFileURL('.scratch/capture/index.html').href;
  const library = { format: 'pip-and-pine/1', mode: 'solo', slots: { 'solo:reef': { state: s, past: [], at: Date.now() } } };
  await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 900, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url });
  await Bun.sleep(1500);
  await run(`localStorage['pip-and-pine:library:1'] = ${JSON.stringify(JSON.stringify(library))}; location.reload()`);
  await Bun.sleep(1500);
  await run(`document.querySelector('.ps-game[data-id="reef"]').click()`);
  const data: string = await run(`(() => {
    const out = Object.assign(document.createElement('canvas'), { width: 576, height: 672 }), c = out.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(document.querySelector('.arc canvas:not(.arc-scene)'), 0, 0, 576, 672);
    return out.toDataURL('image/webp', 0.84);
  })()`);
  await Bun.write('art/previews/reef.webp', Buffer.from(data.split(',')[1], 'base64'));
  ws.close();
} finally {
  brave.kill();
  await brave.exited;
  await rm(profile, { recursive: true, force: true });
}
