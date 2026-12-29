// Retakes art/previews/glow.webp. Run `bun scripts/build.ts --capture` first, then
// `bun scripts/glow-preview.ts`. Headless Brave, a temporary profile, never a real save.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { maze, start, wx, wy } from '../src/action/glow-model';
import { careful, step } from '../tests/glow-bot';

// All four hunters awake, near the moth and clear of each other among the turning gates.
function posed() {
  for (let wait = 0; wait < 200; wait++) {
    const s = start(13, 13, 0, 31200),
      m = maze[s.level];
    for (let i = 0; i < wait; i++) step(s, {});
    for (let i = 0; i < 900 && s.stage === 'play'; i++) {
      step(s, careful(s));
      const [moth, ...rest] = [s.moth, ...s.shades].map((w) => [wx(m, w), wy(m, w)]);
      const near = rest.every(([x, y]) => Math.hypot(x - moth[0], y - moth[1]) < 300),
        apart = rest.every(([x, y], j) => [moth, ...rest.slice(0, j)].every(([u, v]) => Math.hypot(x - u, y - v) > 66));
      if (i > 240 && !s.halo && !s.safe && !s.caught && !s.bonus.life && near && apart) return s;
    }
  }
  throw Error('No such moment in this maze.');
}
const s = posed();

const profile = await mkdtemp(tmpdir() + '/glow-preview-');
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
  const library = { format: 'pip-and-pine/1', mode: 'solo', slots: { 'solo:glow': { state: s, past: [], at: Date.now() } } };
  await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 900, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url });
  await Bun.sleep(1500);
  await run(`localStorage['pip-and-pine:library:1'] = ${JSON.stringify(JSON.stringify(library))}; location.reload()`);
  await Bun.sleep(1500);
  await run(`document.querySelector('.ps-game[data-id="glow"]').click()`);
  const data: string = await run(`(() => {
    const out = Object.assign(document.createElement('canvas'), { width: 720, height: 720 }), c = out.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(document.querySelector('.arc canvas:not(.arc-scene)'), 0, 0, 720, 720);
    return out.toDataURL('image/webp', 0.84);
  })()`);
  await Bun.write('art/previews/glow.webp', Buffer.from(data.split(',')[1], 'base64'));
  ws.close();
} finally {
  brave.kill();
  await brave.exited;
  await rm(profile, { recursive: true, force: true });
}
