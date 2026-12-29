// Retakes art/previews/thunderbell.webp from real play: `bun scripts/build.ts --capture && bun scripts/thunderbell-preview.ts`.
// Uses its own headless Brave with a temporary profile; BRAVE overrides the binary.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';

const profile = await mkdtemp(tmpdir() + '/thunderbell-preview-');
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
  ws.onmessage = (m) => {
    const data = JSON.parse(String(m.data));
    waiting.get(data.id)?.(data.result);
  };
  const send = (method: string, params: object = {}) =>
    new Promise<any>((done) => {
      waiting.set(++id, done);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const run = async (expression: string) => {
    await send('Runtime.evaluate', { expression });
    await Bun.sleep(400);
  };
  const key = (type: string, code: string) => send('Runtime.evaluate', { expression: `window.dispatchEvent(new KeyboardEvent('${type}', { code: '${code}' }))` });
  await send('Emulation.setDeviceMetricsOverride', { width: 540, height: 675, deviceScaleFactor: 1, mobile: false });
  // A mouse, so no thumb marks in the picture.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'hover' }, { name: 'pointer', value: 'fine' }] });
  await send('Page.navigate', { url: Bun.pathToFileURL('.scratch/capture/index.html').href });
  await Bun.sleep(1500);
  await run(`localStorage.clear(); document.querySelector('.ps-game[data-id="thunderbell"]').click()`);
  await run(`document.querySelector('#play').click()`);
  await run(`document.querySelector('.tb-card[data-fighter="marlow"]').click()`);
  await run(`document.querySelector('.side-cover .side-primary').click()`);
  await Bun.sleep(1600); // "Round 1" and "Fight!"
  // Throw the lamp from where the round starts, so there is clear air between the two.
  await key('keydown', 'KeyU');
  await Bun.sleep(80);
  await key('keyup', 'KeyU');
  await Bun.sleep(380);
  const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 88 });
  await Bun.write('art/previews/thunderbell.webp', Buffer.from(data, 'base64'));
  ws.close();
} finally {
  brave.kill();
  await brave.exited;
  await rm(profile, { recursive: true, force: true });
}
