// Retakes art/previews/rush.webp from real play: `bun scripts/build.ts --capture && bun scripts/rush-preview.ts`.
// Uses its own headless Brave with a temporary profile; BRAVE overrides the binary.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { levels } from '../src/side/rush/levels';

const profile = await mkdtemp(tmpdir() + '/rush-preview-');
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
    await Bun.sleep(500);
  };
  const press = (label: string) => run(`[...document.querySelectorAll('.side button')].find(b => b.textContent.startsWith('${label}')).click()`);
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 540, height: 675, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: Bun.pathToFileURL('.scratch/capture/index.html').href });
  await Bun.sleep(1500);
  await run(`localStorage.clear(); document.querySelector('.ps-game[data-id="rush"]').click()`);
  await run(`document.querySelector('#play').click()`);
  // Carry on from the last post before Snapper: the save the app has just written, moved along.
  const act = levels[1];
  const { result } = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `Object.entries(localStorage).filter(([, text]) => text.includes('rush-1')).map(([key, text]) => {
      const save = JSON.parse(text);
      const move = (o) => {
        if (!o || typeof o !== 'object') return;
        if (o.kind === 'rush-1') Object.assign(o, { records: { ${levels[0].id}: { time: 3600, pearls: 40, big: 7 } }, run: { act: '${act.id}', post: ${act.posts.length - 1}, time: 2400, big: 3, helped: false } });
        else Object.values(o).forEach(move);
      };
      move(save);
      return [key, JSON.stringify(save)];
    })`,
  });
  const saves = result.value as [string, string][];
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `for (const [key, text] of ${JSON.stringify(saves)}) localStorage.setItem(key, text);` });
  await send('Page.reload');
  await Bun.sleep(1500);
  await run(`document.querySelector('.side') || document.querySelector('.ps-game[data-id="rush"]').click()`);
  await run(`document.querySelector('.side') || document.querySelector('#play').click()`);
  await press('Carry on');
  // Run up to it, and be over the top as it comes.
  const hold = (type: string, code: string) => send('Runtime.evaluate', { expression: `window.dispatchEvent(new KeyboardEvent('${type}', { code: '${code}' }))` });
  await hold('keydown', 'ArrowRight');
  await Bun.sleep(1500);
  await hold('keyup', 'ArrowRight');
  await Bun.sleep(520);
  await hold('keydown', 'Space');
  await Bun.sleep(420);
  const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 88 });
  await Bun.write('art/previews/rush.webp', Buffer.from(data, 'base64'));
  ws.close();
} finally {
  brave.kill();
  await brave.exited;
  await rm(profile, { recursive: true, force: true });
}
