// Retakes art/previews/fuse.webp. Run `bun scripts/build.ts --capture` first, then
// `bun scripts/fuse-preview.ts`. Headless Brave, a temporary profile, never a real save.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { prizesOn, step, tournament, type Yard } from '../src/action/fuse-model';
import { hunter } from '../tests/fuse-kit';

// Halfway through the first yard: everybody still up, a pot going off, others lit, and a
// couple of prizes lying in the open.
function posed(): Yard {
  let best: Yard | undefined,
    most = 0;
  for (let seed = 1; seed < 160; seed++) {
    const s = tournament({ seed }),
      bot = hunter(seed);
    for (let i = 0; i < 3000 && !s.over; i++) {
      step(s, bot(s), 1 / 60);
      const steps = s.crew.flatMap((a, x) => s.crew.slice(x + 1).map((b) => (a && b ? Math.abs((a.tile % 13) - (b.tile % 13)) + Math.abs(Math.floor(a.tile / 13) - Math.floor(b.tile / 13)) : 0)));
      const fire = s.flame.filter((f) => f > 0.2).length,
        prizes = prizesOn(s).length;
      if (Math.min(...steps) < 4 || fire < 5 || fire > 12 || !prizes || !s.charges.length) continue;
      const score = Math.min(prizes, 4) * 2 + Math.min(s.charges.length, 3) * 2 + (fire > 6 ? 1 : 0) + (s.yard.split('+').length > 14 ? 1 : 0);
      if (score > most) [best, most] = [structuredClone(s), score];
    }
  }
  if (!best) throw Error('No such moment in this yard.');
  return best;
}
const s = posed();

const profile = await mkdtemp(tmpdir() + '/fuse-preview-');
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
  const library = { format: 'pip-and-pine/1', mode: 'solo', slots: { 'solo:fuse': { state: s, past: [], at: Date.now() } } };
  await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 900, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url });
  await Bun.sleep(1500);
  await run(`localStorage['pip-and-pine:library:1'] = ${JSON.stringify(JSON.stringify(library))}; location.reload()`);
  await Bun.sleep(1500);
  await run(`document.querySelector('.ps-game[data-id="fuse"]').click()`);
  const data: string = await run(`(() => {
    const out = Object.assign(document.createElement('canvas'), { width: 576, height: 576 }), c = out.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(document.querySelector('.arc canvas:not(.arc-scene)'), 0, 0, 576, 576);
    return out.toDataURL('image/webp', 0.84);
  })()`);
  await Bun.write('art/previews/fuse.webp', Buffer.from(data.split(',')[1], 'base64'));
  ws.close();
} finally {
  brave.kill();
  await brave.exited;
  await rm(profile, { recursive: true, force: true });
}
