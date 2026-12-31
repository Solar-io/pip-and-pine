import { CARS as RACERS } from '../../src/overcrest/cars';
import { wheelMesh } from '../../src/overcrest/render/bodies';
import { DRAFTS } from '../../src/overcrest/render/drafts';
import { DRAFTS_TWO } from '../../src/overcrest/render/drafts-two';
import { Studio, type Camera, type Sitter } from './studio';

const CREAM = '#fdfcf9', INK = '#1b1a16', SOFT = '#6d685c', PAPERS = ['#f3e7d3', '#e6ecdf', '#dfeaea', '#f4e2d8'];
const FACE = "'Avenir Next', 'Helvetica Neue', Arial, sans-serif";
// Where to stand. Long lenses, as car photographers use.
const orbit = (turn: number, height: number, far: number): Camera => ({ from: [Math.sin(turn) * far, height, -Math.cos(turn) * far] });
const front = orbit(0.72, 2.7, 12.5), rear = orbit(Math.PI - 0.52, 3.3, 11.5), side = orbit(Math.PI / 2, 0.75, 26);

// Batch 0 is the five cars the game began with, straight from the fleet.
const FIRST = Object.values(RACERS).map((c) => ({ body: c.body as string, name: c.name, kind: '', paint: c.paint, trim: c.trim }));
const ALL = [...DRAFTS, ...DRAFTS_TWO], WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const q = new URLSearchParams(location.search), batch = q.get('batch') ?? '1', CARS = batch === '0' ? FIRST : batch === '2' ? DRAFTS_TWO : DRAFTS, tail = batch === '1' ? '' : '-' + batch;
const bodies = Object.fromEntries(ALL.map((d) => [d.body, d.build()]));
const studio = new Studio(bodies);
const sheet = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  document.body.append(canvas);
  const c = canvas.getContext('2d')!;
  c.fillStyle = CREAM;
  c.fillRect(0, 0, w, h);
  return c;
};
const card = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, 36);
  c.fill();
};
declare const TOKEN: string; // this run's own, from draw.ts
async function send(name: string, body: BodyInit, to = '/save/') {
  const answer = await fetch(to + name, { method: 'POST', body, headers: { 'x-token': TOKEN } });
  if (!answer.ok) throw Error('Not saved: ' + name);
}
async function save(c: CanvasRenderingContext2D, name: string) {
  const blob = await new Promise<Blob>((done) => c.canvas.toBlob((b) => done(b!), 'image/png'));
  await send(name, blob);
}
const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = 'left') => {
  c.font = `${weight} ${size}px ${FACE}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.fillText(s, x, y);
};

async function contact() {
  const W = 980, H = 640, G = 40, M = 60, top = 190, odd = CARS.length % 2, tall = 760; // an odd one out opens the sheet, full width
  const c = sheet(M * 2 + W * 2 + G, top + (odd ? tall + G : 0) + (H + G) * ((CARS.length - odd) / 2) + M - G);
  text(c, `Overcrest: ${WORDS[CARS.length]} ${{ 0: 'original', 2: 'more' }[batch] ?? 'new'} cars`, M, 96, 60, 700, INK);
  text(c, batch === '0' ? 'Drawn with the game’s own renderer.' : 'Draft for approval, drawn with the game’s own renderer. Names are working names.', M, 146, 30, 500, SOFT);
  CARS.forEach((d, i) => {
    const wide = odd && !i, k = i - odd, x = wide ? M : M + (k % 2) * (W + G), y = wide ? top : top + (odd ? tall + G : 0) + Math.floor(k / 2) * (H + G), w = wide ? W * 2 + G : W, h = wide ? tall : H;
    card(c, x, y, w, h, PAPERS[(i + Math.floor(i / 2)) % 4]);
    studio.shoot(c, { shape: d.body, paint: d.paint, trim: d.trim }, front, x, y + 16, w, h - 110, { steer: 0.2, fill: 0.82 });
    text(c, d.name, x + 40, y + h - 42, 44, 700, INK);
    text(c, d.kind, x + w - 40, y + h - 44, 28, 500, SOFT, 'right');
  });
  await save(c, `contact-sheet${tail}.png`);
}
async function views() {
  const W = 980, H = 520, G = 40, M = 60, top = 190, c = sheet(M * 2 + W * 2 + G, top + (H + G) * CARS.length + M - G);
  text(c, 'Overcrest: side, and from behind as you race', M, 96, 60, 700, INK);
  text(c, `The same ${WORDS[CARS.length]} cars. The rear view is the one players see most.`, M, 146, 30, 500, SOFT);
  CARS.forEach((d, i) => {
    const y = top + i * (H + G), who = { shape: d.body, paint: d.paint, trim: d.trim };
    card(c, M, y, W * 2 + G, H, PAPERS[i % 4]);
    studio.shoot(c, who, side, M, y + 10, W, H - 60, { fill: 0.84, abeam: true });
    studio.shoot(c, who, rear, M + W + G, y, W, H, { fill: 0.75, back: true });
    text(c, d.name, M + 40, y + H - 38, 40, 700, INK);
  });
  await save(c, `views${tail}.png`);
}
async function review(names: string[]) {
  const W = 960, H = 600, rows = names.length * 3, c = sheet(W * 2, H * rows);
  names.forEach((name, i) => {
    const d = [...FIRST, ...ALL].find((v) => v.body === name), who: Sitter = d ? { shape: name, paint: d.paint, trim: d.trim } : { shape: name, paint: q.get('paint') ?? '#2b73b8', trim: '#fff3d6' };
    [front, side, rear, orbit(0.12, 1.3, 13), orbit(Math.PI - 0.02, 2.7, 9), orbit(1.2, 8, 9)].forEach((cam, k) => {
      c.fillStyle = PAPERS[(i + k) % 4];
      c.fillRect((k % 2) * W, (i * 3 + (k >> 1)) * H, W, H);
      studio.shoot(c, who, cam, (k % 2) * W, (i * 3 + (k >> 1)) * H, W, H, { steer: k ? 0 : 0.2, fill: 0.86, back: k === 2 || k === 4 });
    });
  });
  await save(c, (q.get('as') ?? 'review') + '.png');
}
async function counts() {
  const one = wheelMesh().idx.length / 3, out: Record<string, number> = {};
  for (const [name, b] of Object.entries(studio.fleet.bodies)) out[name] = b.mesh.idx.length / 3 + (b.wheels ? b.wheels.reduce((s, w) => s + (b.kinds![w.kind].idx.length / 3) * 2, 0) : one * 4);
  await send('triangles.json', JSON.stringify(out, null, 1));
}
(async () => {
  try {
    const which = q.get('sheet');
    if (which === 'contact') await contact();
    else if (which === 'views') await views();
    else await review((q.get('car') ?? CARS.map((d) => d.body).join()).split(','));
    await counts();
    await send('done', '', '/');
  } catch (e) {
    await send('done', String(e), '/');
  }
})();
