import { mkdir, copyFile } from 'node:fs/promises';
import { sections } from '../src/contract';
import pkg from '../package.json';
import { scalable } from './scale';
const capture = Bun.argv.includes('--capture');
const review = Bun.argv.includes('--harbor');
// Registration and release authorization live outside the game repository.
// Never read deployment settings for a normal, capture or single-game build.
const official = Bun.argv.includes('--reports');
function reportSettings() {
  const { REPORT_ENDPOINT: endpoint, REPORT_PUBKEY: publicKey, REPORT_KEY_ID: id,
    REPORT_HMAC: signingKey, REPORT_CLIENT: client, REPORT_COMMIT: commit, REPORT_SITE: site } = process.env;
  const keyId = Number(id);
  if (review || capture || !client || !endpoint || !site || !commit || !/^[a-f0-9]{7,40}$/.test(commit) ||
      !/^https:\/\/[^\s?#]+$/.test(endpoint) || !/^https:\/\/[^\s?#]+\/$/.test(site) ||
      !publicKey || !/^[A-Za-z0-9+/]{43}=$/.test(publicKey) || !signingKey || !/^[a-f0-9]{64}$/i.test(signingKey) ||
      !Number.isInteger(keyId) || keyId < 1 || keyId > 255)
    throw Error('Official reports require the approved client, site, commit and complete intake settings.');
  for (const url of [new URL(site), new URL(endpoint)]) {
    if (url.username || url.password) throw Error('Report URLs must not include credentials.');
  }
  // The shared arrival trigger accepts underscores, not hyphens. Save IDs are independent.
  return { client, site, config: { app: 'pip_and_pine', appVersion: pkg.version, commit, endpoint, publicKey, keyId, signingKey } };
}
const reports = official ? reportSettings() : null;
const title = review ? 'Harbor Houses · Review' : 'Pip & Pine';
const pictures: Record<string, string> = {};
for (const id of review ? ['harbor'] : Object.values(sections).flat()) {
  const file = Bun.file(`art/previews/${id}.webp`);
  if (capture) pictures[id] = 'data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27/%3E';
  else pictures[id] = `data:image/webp;base64,${Buffer.from(await file.arrayBuffer()).toString('base64')}`;
}
const bundled = await Bun.build({
  entrypoints: ['src/main.ts'],
  target: 'browser',
  format: 'iife',
  minify: true,
  define: {
    REPORT_CONFIG: JSON.stringify(reports?.config ?? null),
    REPORT_SITE: JSON.stringify(reports?.site ?? ''),
    PREVIEWS: JSON.stringify(pictures),
    VERSION: JSON.stringify(review ? pkg.version + ' · Harbor review' : pkg.version),
    HARBOR_REVIEW: String(review),
  },
  // Leave the held games and their dictionaries out of the single-file playtest.
  plugins: reports ? [{
    name: 'official-reports',
    setup(build) {
      build.onResolve({ filter: /^\.\/reports$/ }, () => ({ path: reports.client }));
    },
  }] : review
    ? [
        {
          name: 'harbor-only',
          setup(build) {
            build.onLoad({ filter: /\/src\/catalog\.ts$/ }, () => ({
              contents: "import { harborHouses } from './harbor/game'; export const games = [harborHouses];",
              loader: 'ts',
            }));
          },
        },
      ]
    : [],
});
if (!bundled.success || bundled.outputs.length !== 1) throw Error('Build failed: ' + bundled.logs.join('\n'));
// Sheets a touch tablet draws larger. The arcade, the shelf and the three flooded card
// tables size themselves.
const tables = new Set(`main seats cards boards puzzles deck strategy classics tiles deals extra fleet farkle journeys
  relays pebble/pebble familiar wordplay sudoku harbor/harbor ribbon/ribbon post/post years/years stage scenery/scenery scenery/cards scenery/boards scenery/puzzles scenery/dice-words`.split(/\s+/));
const css = (
  await Promise.all(
    [
      'main',
      'seats',
      'shelf',
      'sections',
      'cards',
      'boards',
      'puzzles',
      'deck',
      'strategy',
      'classics',
      'tiles',
      'deals',
      'big-table',
      'tricks/tricks',
      'dominoes/dominoes',
      'cabinet',
      'duo-pads',
      'action/glow-map',
      'action/reef-map',
      'climb-picker',
      'tiles/stack-picker',
      'extra',
      'fleet',
      'farkle',
      'journeys',
      'relays',
      'pebble/pebble',
      'familiar',
      'wordplay',
      'mobile',
      'phone-play',
      'patrol/hangar',
      'field-wheel',
      'waves',
      'passes',
      'sudoku',
      'race/arena/river',
      'runner',
      'angler/angler',
      'angler/shop',
      'angler/wall',
      'thumbs',
      'action/fuse-card',
      'tablet',
      'harbor/harbor',
      'ribbon/ribbon',
      'post/post',
      'years/years',
      'side/host',
      'side/side',
      'mudpie/mudpie',
      'side/gun/gun',
      'side/rush/rush',
      'rumble/rumble',
      'fighter/fighter',
      'stage',
      'scenery/scenery',
      'scenery/cards',
      'scenery/boards',
      'scenery/puzzles',
      'scenery/dice-words',
      'overcrest/overcrest',
    ].map(async (p) => {
      const text = await Bun.file(`src/${p}.css`).text();
      return tables.has(p) ? scalable(text) : text;
    }),
  )
).join('\n');
// Link previews. Chat apps need an absolute address; the page itself never loads the picture.
const summary = `${Object.keys(pictures).length} games to play offline, by yourself or together on one screen.`;
const social = Object.entries({
  'og:type': 'website',
  'og:url': 'https://pip-n-pine.com/',
  'og:title': title,
  'og:description': summary,
  'og:image': 'https://pip-n-pine.com/share.jpg',
  'og:image:width': '1200',
  'og:image:height': '630',
  'twitter:card': 'summary_large_image',
}).map(([name, value]) => `<meta ${name.startsWith('og:') ? 'property' : 'name'}="${name}" content="${value.replace(/&/g, '&amp;')}">`).join('');
const js = (await bundled.outputs[0].text()).replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="theme-color" content="#faf5e9"><meta name="description" content="${review ? 'Harbor Houses' : Object.keys(pictures).length + ' games'} to play offline, by yourself or together on one screen."><title>${title}</title>${review ? '' : social}
<link rel="icon" href="data:image/png;base64,${Buffer.from(await Bun.file('art/icon-192.png').arrayBuffer()).toString('base64')}">
<script>if(${!review}&&location.protocol!=='file:'){const link=document.createElement('link');link.rel='manifest';link.href='./manifest.webmanifest';document.head.append(link)}</script>
<style>${css}</style></head><body><div id="notice" role="status" hidden></div><div class="pp-edge" aria-hidden="true"></div><main id="app"></main><dialog aria-labelledby="pp-title"></dialog><noscript>Please enable JavaScript to play.</noscript><script${official ? ' type="module"' : ''}>${js}</script></body></html>`;
const dir = review
  ? capture
    ? '.scratch/harbor-capture'
    : '.scratch/harbor-review'
  : capture
    ? '.scratch/capture'
    : official ? '.scratch/official' : 'dist';
await mkdir(dir, { recursive: true });
if (review) {
  await Bun.write(`${dir}/Harbor-Houses.html`, html);
  console.log(dir, title, Buffer.byteLength(html), 'bytes');
  process.exit(0);
}
const icons = [192, 512].map((size) => ({
  src: `icon-${size}.png`,
  sizes: `${size}x${size}`,
  type: 'image/png',
}));
const manifest = JSON.stringify({
  name: 'Pip & Pine',
  short_name: 'Pip & Pine',
  start_url: './',
  scope: './',
  display: 'standalone',
  display_override: ['fullscreen', 'standalone'],
  theme_color: '#faf5e9',
  background_color: '#faf5e9',
  icons,
});
const hash = new Bun.CryptoHasher('sha256').update(html).update(manifest);
for (const { src } of icons) {
  await copyFile('art/' + src, `${dir}/${src}`);
  hash.update(await Bun.file('art/' + src).arrayBuffer());
}
// Only link previews fetch it, so it stays out of the offline cache.
await copyFile('art/share.jpg', `${dir}/share.jpg`);
const source = await Bun.file('src/sw.js').text();
const revision = hash.update(source).digest('hex').slice(0, 16);
await Bun.write(`${dir}/index.html`, html);
await Bun.write(`${dir}/manifest.webmanifest`, manifest);
await Bun.write(`${dir}/sw.js`, source.replace('__VERSION__', revision));
console.log(dir, revision, Buffer.byteLength(html), 'bytes');
