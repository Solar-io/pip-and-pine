// Retakes art/previews/rumble.webp from a real race: `bun scripts/build.ts --capture && bun scripts/rumble-preview.ts`.
// The stand-in driver from the tests races until it is upside down over the pack; that save is then opened in the app.
// Uses its own headless Brave with a temporary profile; BRAVE overrides the binary.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { games } from '../src/catalog';
import { checkpoint, create, empty } from '../src/library';
import { eventOf, ME } from '../src/rumble/career';
import { startHeat, tick } from '../src/rumble/race';
import { initial, settle, snapshot } from '../src/rumble/state';
import { people, person } from '../tests/rumble-bots';

const [id, seeds] = ['cinder-1', 60];
const state = initial();
for (const e of ['marlow-1', 'marlow-2', 'marlow-3', 'calloway-1', 'calloway-2', 'calloway-3']) settle(state, eventOf(e)!, 1, 0);
state.raced = 9;
state.paint = 0;
const event = eventOf(id)!;
let best = 0;
for (let seed = 1; seed < seeds; seed++) {
  const heat = startHeat(event, state.upgrades);
  const drive = person(people.ace, seed);
  for (let n = 0; n < 60 * 45; n++) {
    tick(event, heat, drive(event, heat, n));
    const me = heat.race.trucks[ME];
    if (!me.air || me.z < 2.6 || Math.abs(me.pitch - 1.15) > 0.25 || Math.abs(me.spin) > 0.1) continue;
    // Rivals in front of the player, none of them in front of the camera.
    const rel = heat.race.trucks.filter((_, i) => i !== ME).map((t) => {
      const x = t.x - me.x, y = t.y - me.y;
      return { ahead: x * Math.cos(me.heading) + y * Math.sin(me.heading), side: Math.abs(y * Math.cos(me.heading) - x * Math.sin(me.heading)) };
    });
    if (rel.some((r) => r.ahead > -14 && r.ahead < 4 && r.side < 6)) continue;
    const seen = rel.filter((r) => r.ahead > 5 && r.ahead < 30 && r.side < 9).length;
    if (seen > best) {
      best = seen;
      state.heat = structuredClone(heat);
    }
  }
}
const book = empty();
const game = games.find((g) => g.id === 'rumble')!;
book.slots['solo:rumble'] = checkpoint(game, create(game, 'solo'), snapshot(state));

const profile = await mkdtemp(tmpdir() + '/rumble-preview-');
const brave = Bun.spawn(
  [process.env.BRAVE ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank'],
  { stdout: 'ignore', stderr: 'ignore' },
);
try {
  let port = '';
  for (let i = 0; i < 100 && !port; i++) {
    await Bun.sleep(100);
    port = (await Bun.file(profile + '/DevToolsActivePort').text().catch(() => '')).split('\n')[0];
  }
  await Bun.sleep(400);
  const pages = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
  const ws = new WebSocket(pages.find((p) => p.type === 'page')!.webSocketDebuggerUrl);
  await new Promise((done) => (ws.onopen = done));
  let n = 0;
  const waiting = new Map<number, (v: any) => void>();
  ws.onmessage = (m) => {
    const data = JSON.parse(String(m.data));
    waiting.get(data.id)?.(data.result);
  };
  const send = (method: string, params: object = {}) =>
    new Promise<any>((done) => {
      waiting.set(++n, done);
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const run = async (expression: string, wait = 600) => {
    await send('Runtime.evaluate', { expression });
    await Bun.sleep(wait);
  };
  await send('Emulation.setDeviceMetricsOverride', { width: 540, height: 675, deviceScaleFactor: 1, mobile: false });
  const url = Bun.pathToFileURL('.scratch/capture/index.html').href;
  await send('Page.navigate', { url });
  await Bun.sleep(1200);
  await run(`localStorage.setItem('pip-and-pine:library:1', ${JSON.stringify(JSON.stringify(book))})`);
  await send('Page.reload');
  await Bun.sleep(1500);
  await run(`document.querySelector('.ps-game[data-id="rumble"]').click()`);
  await run(`document.querySelector('#play').click()`, 1500);
  // Still paused on that very moment: lift the panel off and show the race's own instruments.
  await run(`document.querySelector('.rb-layer').style.display = 'none'; document.querySelector('.rumble').dataset.view = 'race'`);
  const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 88 });
  await Bun.write('art/previews/rumble.webp', Buffer.from(data, 'base64'));
  console.log('rivals in shot', best);
  ws.close();
} finally {
  brave.kill();
  await brave.exited;
  await rm(profile, { recursive: true, force: true });
}
