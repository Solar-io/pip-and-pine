// Draws the cars for Overcrest with the game's own car renderer, for a person to look at.
//   bun scripts/overcrest-cars/draw.ts <folder>                       the pictures: a contact sheet and views of each batch of drafts
//   bun scripts/overcrest-cars/draw.ts <folder> 'sheet=contact&batch=0'  the five cars the game began with
//   bun scripts/overcrest-cars/draw.ts <folder> 'car=heron&as=heron'  one car from every side, while shaping it
// Uses its own headless Brave with a temporary profile, like overcrest-preview.ts; BRAVE overrides the binary.
// The page is served to this machine only, answers only to its own name, saves only with this run's token,
// and both the server and the browser stop when the pictures are done.
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, resolve } from 'node:path';

const [target, ...asked] = process.argv.slice(2);
if (!target) throw Error('Say which folder the pictures go in');
const folder = resolve(target), token = crypto.randomUUID();
await mkdir(folder, { recursive: true });
let finish: (error?: string) => void = () => {};
const server = Bun.serve({
  port: 0,
  hostname: '127.0.0.1',
  async fetch(request, { port }) {
    if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(request.headers.get('host') ?? '')) return new Response('No', { status: 403 });
    const { pathname } = new URL(request.url);
    if (request.method === 'POST') {
      if (request.headers.get('x-token') !== token) return new Response('No', { status: 403 });
      const name = basename(pathname);
      if (pathname === '/done') finish((await request.text()) || undefined);
      else if (pathname === '/save/' + name && /^[\w-]+\.(png|json)$/.test(name)) await Bun.write(`${folder}/${name}`, await request.arrayBuffer());
      else return new Response('No', { status: 400 });
      return new Response('Saved');
    }
    if (request.method !== 'GET' || pathname !== '/') return new Response('Not found', { status: 404 });
    const built = await Bun.build({ entrypoints: [import.meta.dir + '/page.ts'], target: 'browser', format: 'iife', define: { TOKEN: JSON.stringify(token) } });
    if (!built.success) return new Response(built.logs.join('\n'), { status: 500 });
    const script = (await built.outputs[0].text()).replaceAll('</script', '<\\/script');
    return new Response(`<!doctype html><meta charset=utf-8><title>Drawing</title><body><script>${script}</script>`, { headers: { 'content-type': 'text/html' } });
  },
});
const profile = await mkdtemp(tmpdir() + '/overcrest-cars-');
try {
  if (process.env.PROBE) {
    // For trying the locks by hand: serve for a few seconds and draw nothing.
    console.log(String(server.url));
    await Bun.sleep(8000);
  } else
    for (const query of asked.length ? asked : ['sheet=contact', 'sheet=views', 'sheet=contact&batch=2', 'sheet=views&batch=2']) {
      const done = new Promise<void>((ok, no) => (finish = (error) => (error ? no(Error(error)) : ok())));
      const brave = Bun.spawn(
        [process.env.BRAVE ?? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', `${server.url}?${query}`],
        { stdout: 'ignore', stderr: 'ignore' },
      );
      try {
        await Promise.race([done, Bun.sleep(90_000).then(() => { throw Error('No picture after 90 seconds: ' + query); })]);
        console.log('Drew', query);
      } finally {
        brave.kill();
        await brave.exited;
      }
    }
} finally {
  server.stop(true);
  await rm(profile, { recursive: true, force: true });
}
process.exit(0);
