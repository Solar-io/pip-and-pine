// Retakes art/previews/mudpie.webp: `bun scripts/mudpie-preview.ts [seconds] [round] [file]`. The game's own painter draws a
// real race, driven by one of the test drivers. Uses its own headless Brave with a temporary profile; BRAVE overrides the binary.
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';

const page = `
import { frame } from '../src/mudpie/layout';
import { initial, lineUp, tick, track } from '../src/mudpie/model';
import { mountPaint } from '../src/mudpie/paint';
import { plans } from '../src/mudpie/tracks';
import { hands } from '../src/mudpie/drive';
import { steady } from '../tests/mudpie-bots';
(window as any).shoot = (round: number, seconds: number) => {
  const s = initial();
  s.round = round;
  lineUp(s);
  const race = s.race!, drive = steady(2), paint = mountPaint(plans[round].id, track(s), false);
  const [w, h, ratio] = [1440, 900, 1.5];
  paint.resize(frame(w, h, { top: 0, right: 0, bottom: 0, left: 0 }, false), ratio);
  while (race.time < seconds && s.race) {
    tick(s, s.count > 0 ? hands() : drive(s));
    if (s.count <= 0) paint.note(race);
  }
  const canvas = document.createElement('canvas');
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  paint.draw(canvas.getContext('2d')!, race, seconds, 1, { aim: null, nitro: false, still: false, names: false });
  const view = frame(w, h, { top: 0, right: 0, bottom: 0, left: 0 }, false);
  const you = race.trucks[0], tall = 760, wide = 608;
  const x = Math.max(0, Math.min(w - wide, view.x(you) - wide * 0.5)), y = Math.max(0, Math.min(h - tall, view.y(you) - tall * 0.5));
  const out = document.createElement('canvas');
  out.width = 540;
  out.height = 675;
  const c = out.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  c.drawImage(canvas, x * ratio, y * ratio, wide * ratio, tall * ratio, 0, 0, 540, 675);
  document.body.style.margin = '0';
  document.body.replaceChildren(out);
  return race.trucks.map((t) => Math.round(t.progress)).join() + ' ' + you.drifting;
};`;
await mkdir('.scratch', { recursive: true });
await Bun.write('.scratch/mudpie-page.ts', page);
const built = await Bun.build({ entrypoints: ['.scratch/mudpie-page.ts'], target: 'browser', format: 'iife' });
await Bun.write('.scratch/mudpie-page.html', `<!doctype html><body></body><script>${(await built.outputs[0].text()).replaceAll('</script', '<\\/script')}</script>`);
const profile = await mkdtemp(tmpdir() + '/mudpie-preview-');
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
  await send('Emulation.setDeviceMetricsOverride', { width: 540, height: 675, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: Bun.pathToFileURL('.scratch/mudpie-page.html').href });
  await Bun.sleep(1000);
  const seen = await send('Runtime.evaluate', { expression: `shoot(${Number(Bun.argv[3] ?? 1)}, ${Number(Bun.argv[2] ?? 8.6)})`, returnByValue: true });
  console.log(seen.result.value ?? seen.exceptionDetails);
  await Bun.sleep(200);
  const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 86 });
  await Bun.write(Bun.argv[4] ?? 'art/previews/mudpie.webp', Buffer.from(data, 'base64'));
  ws.close();
} finally {
  brave.kill();
  await brave.exited;
  await rm(profile, { recursive: true, force: true });
}
