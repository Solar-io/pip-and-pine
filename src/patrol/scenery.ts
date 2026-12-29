import { line, oval, poly, type Ink } from '../action/kit';
import type { Outlook } from '../contract';
import { ground } from '../surround';
import { H, W } from './model';
import { bed, landmarks } from './scenery-atlas';
import { cut, light, slab, tau, tint } from './ink-brush';

// One repeat of the currently visible country, not a screen-sized picture of each mission.
// Terrain coordinates wrap vertically, including overhanging branches and cast shadows.
const period = 1920;
const palettes = [
  // channel, shallows, spray, cliff shade, cliff light, bank, sunlight
  ['#124059','#327d80','#9bd4bc','#232f3c','#a57e58','#376147','#a3b952'],
  ['#14304a','#27506a','#838d9a','#171e31','#605163','#3b4250','#bc8c56'],
  ['#124362','#4f8ea4','#c9eddb','#213456','#5087ab','#76a9bb','#daeedf'],
  ['#683e36','#9b5e3c','#e3a24e','#452939','#99503d','#be6d3b','#efb95e'],
  ['#113843','#396b64','#95b28b','#202639','#596058','#456740','#a5af69'],
  ['#641e29','#ca4521','#ffb931','#261e32','#69383a','#453342','#b3663b'],
  ['#23334b','#485472','#aab7be','#1b263a','#4a546d','#474d64','#949ab0'],
  ['#05586c','#23a39d','#ade2be','#62514b','#c49563','#deb876','#fff3ad'],
  ['#272d41','#4b5567','#afb9af','#1f2538','#576278','#69747e','#b1bba8'],
  ['#273147','#4e5d67','#a09473','#202133','#70504c','#675b55','#c6a064'],
];

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export type Dice = () => number;

export function at(c: Ink, x: number, y: number, draw: () => void) {
  c.save(); c.translate(x, y); draw(); c.restore();
}
function wrap(c: Ink, x: number, y: number, seed: number, draw: (d: Dice) => void) {
  at(c, x, y, () => draw(random(seed)));
  if (y < 200 || y > period - 200) at(c, x, y < 200 ? y + period : y - period, () => draw(random(seed)));
}

// Two unrelated contours cut into the sides of a winding channel. Sample the same
// function for the bed, surf, cliff faces, cap and the placement of small details.
function bank(y: number, side: number, world: number) {
  const a = y * tau / period, b = a + world * .83, k = side * 3.1 + world;
  return 101 + side * (60 * Math.cos(2 * b + .8) + 47 * Math.sin(3 * b - .6))
    + 29 * Math.sin(5 * b + k * .5) + 16 * Math.cos(11 * a - k)
    + 8 * Math.sin(27 * a + k) + 4 * Math.sin(71 * a + k) + 2 * Math.cos(131 * a);
}

function coast(c: Ink, world: number, side: number, d: Dice, margin = 0) {
  const p = palettes[world], height = [21,13,42,54,29,34,66,7,16,35][world];
  const x = (y: number) => bank(y, side, world);
  c.save();
  if (side < 0) { c.translate(W, 0); c.scale(-1, 1); }
  function layer(offset: number, down: number, color: string) {
    c.beginPath(); c.moveTo(-150 - margin, -3);
    for (let y = -3; y <= period + 3; y += 3) c.lineTo(x(y - down) + offset, y);
    c.lineTo(-150 - margin, period + 3); c.closePath(); c.fillStyle = color; c.fill();
  }
  for (let i = 4; i > 0; i--) layer(13 * i, height, p[1] + '3c');
  layer(6, height, p[2] + '7a');
  layer(3, height, p[3]);
  for (let y = -height; y < period; y += 4) {
    const a = x(y), b = x(y + 4), lit = (a - b) * side > 0;
    poly(c, lit ? p[4] : p[3], a - 2, y, b, y + 4, b + 2, y + height + 4, a + 1, y + height);
    line(c, d() < .5 ? '#13162658' : '#ffe6b227', 1 + 2 * d(), a, y, a + 2, y + height * d());
    if (d() < .55) line(c, p[2] + '85', 1.3, a + 4, y + height, a + 4 + d() * 13, y + height + 1);
  }
  layer(1, 0, p[6]); layer(-3, -2, p[5]);
  if (margin) hinterland(c, world, side, margin);
  for (let i = 0; i < 1600; i++) {
    const y = d() * period, u = x(y) * d();
    if (u <= 0) continue;
    oval(c, u, y, 2 + d() * 12, d() * 4, (d() < .5 ? p[6] : p[3]) + '47', undefined, 0, -.4);
  }
  for (let i = 0; i < 145; i++) {
    const y = d() * period, u = x(y) - 6;
    wrap(c, u + (d() < .65 ? -d() * 42 : 19 + d() * 24), y, i + side * 222, dice => {
      const w = 3 + 11 * dice(), h = w * .76;
      oval(c, 2, 3, w * 1.2, h, '#10152659');
      cut(c, p[3], p[4], .9, -w, 1, -w * .54, -h, w * .45, -h, w, 0, w * .34, h, -w * .64, h);
      poly(c, p[4], -w, 1, -w * .55, -h, w * .45, -h, w * .7, -1, -w * .42, h * .4);
      line(c, p[6] + 'a0', 1, -w, 1, -w * .55, -h, w * .28, -h);
    });
  }
  if (world === 0 || world === 4) {
    for (let y = 6; y < period; y += 6 + d() * 10) {
      const u = x(y) - 13 - d() * 116;
      if (u > -10) wrap(c, u, y, Math.floor(99999 * d()), dice => fir(c, dice, .6 + dice() * .85));
    }
  }
  c.restore();
}

// The country behind the banks, seen only beside the field in landscape. It has its own
// dice, so the banks and landmarks inside the field are laid exactly as they always were.
function hinterland(c: Ink, world: number, side: number, margin: number) {
  const p = palettes[world], d = random(977 + world * 7 + side), area = margin * period / 1e5;
  const wooded = world === 0 || world === 4;
  for (let i = 0; i < 150 * area; i++) {
    oval(c, -d() * margin, d() * period, 8 + d() * 34, 3 + d() * 11, (d() < .45 ? p[6] : p[3]) + '3d', undefined, 0, -.4);
  }
  // Long broken ledges keep open country from reading as one flat sheet.
  for (let i = 0; i < 9 * area; i++) {
    const u = -20 - d() * margin, y = 40 + d() * (period - 80), w = 34 + d() * 90, h = 5 + d() * 16;
    poly(c, p[3] + 'b0', u - w, y + h, u - w * .4, y - h * .2, u + w * .3, y + h * .3, u + w, y, u + w * .8, y + h * 1.6, u - w * .5, y + h * 1.9);
    poly(c, p[wooded ? 5 : 4] + 'c0', u - w, y + h * .4, u - w * .4, y - h, u + w * .3, y - h * .5, u + w, y - h * .2, u + w * .3, y + h * .5, u - w * .4, y + h * .4);
    line(c, p[6] + '8a', 1.4, u - w, y + h * .4, u - w * .4, y - h, u + w * .3, y - h * .5, u + w, y - h * .2);
  }
  for (let i = 0; i < (wooded ? 14 : 34) * area; i++) {
    wrap(c, -14 - d() * margin, d() * period, Math.floor(99999 * d()), dice => {
      const w = 5 + 19 * dice() ** 2, h = w * .76;
      oval(c, 2, 3, w * 1.2, h, '#10152659');
      cut(c, p[3], p[4], .9, -w, 1, -w * .54, -h, w * .45, -h, w, 0, w * .34, h, -w * .64, h);
      poly(c, p[4], -w, 1, -w * .55, -h, w * .45, -h, w * .7, -1, -w * .42, h * .4);
      line(c, p[6] + 'a0', 1, -w, 1, -w * .55, -h, w * .28, -h);
    });
  }
  if (wooded) for (let y = 0; y < period; y += period / (52 * area)) {
    // Thickest beside the water; clearings open up farther back.
    const u = -16 - margin * d() ** 1.35;
    wrap(c, u, y, Math.floor(99999 * d()), dice => fir(c, dice, .8 + dice() * .9));
  }
}

function fir(c: Ink, d: Dice, size: number) {
  c.scale(size, size);
  oval(c, 9, 4, 17, 6, '#0a1d28a1', undefined, 0, .47);
  line(c, '#35252a', 3, 0, 0, 0, -21);
  const sun = d() < .22 ? '#c09645' : '#91b750';
  for (let i = 0; i < 5; i++) {
    const w = 15 - i * 2.4, y = -6 - i * 7;
    poly(c, '#112f32', -w, y, 0, y - 16, w, y - 2, w * .64, y - 1, w * .8, y + 3, 1, y + 6, -w * .7, y + 3, -w * .44, y - 1);
    poly(c, '#2c5a3b', -w, y, 0, y - 16, .5 * w, y - 1, 0, y - 3, -3, y + 2, -5, y - 2);
    for (let j = 0; j < 5; j++) {
      const u = -d() * w;
      line(c, sun + '9e', 1.35, u, y + d() * 3 - 4, u * .52, y - 6 - d() * 5);
    }
  }
}

function terrain(c: Ink, world: number, margin = 0) {
  const d = random(389 + world), p = palettes[world];
  slab(c, tint(c, 0, 0, W, 0, p[1], p[0], p[0], p[1]), 0, 0, W, period);
  for (let i = 0; i < 180; i++) {
    const x = d() * W, y = d() * period;
    wrap(c, x, y, i, dice => light(c, 0, 0, 24 + 95 * dice(), p[1] + '48'));
  }
  for (let i = 0; i < 4300; i++) {
    const x = d() * W, y = d() * period;
    slab(c, i % 3 ? p[2] + '25' : '#11142932', x, y, d() * 15 + 1, .5 + 1.4 * d());
  }
  bed(c, world, d);
  for (const side of [-1, 1]) coast(c, world, side, d, margin);
  landmarks(c, world, d);
  // Broken flecks of pigment keep further-away planes from looking like flat vectors.
  for (let i = 0; i < 21000; i++) slab(c, i % 2 ? '#fff6d118' : '#0811281e', d() * W, d() * period, 1 + d() * 2, 1);
  slab(c, tint(c, 0, 0, W, 0, '#0c213442', '#0c213412', '#0c213412', '#0c213442'), 0, 0, W, period);
  if (margin) {
    for (const x of [-margin, W]) {
      for (let i = 0; i < margin * 18; i++) slab(c, i % 2 ? '#fff6d118' : '#0811281e', x + d() * margin, d() * period, 1 + d() * 2, 1);
      slab(c, '#0c213442', x, 0, margin, period);
    }
  }
}

// A small reusable veil, rather than a second terrain sheet. The key light hits
// the upper left of each tuft; the underside carries reflected ground colour.
function cloud(world: number) {
  const image = document.createElement('canvas');
  image.width = 260; image.height = 160;
  const c = image.getContext('2d');
  if (!c) return;
  const d = random(136 + world), dust = world === 3 || world === 5;
  for (let i = 0; i < 35; i++) {
    const x = 48 + d() * 164, y = 78 + (d() - .5) * 52 - Math.sin(x / 47) * 11;
    const r = 22 + d() * 23;
    light(c, x + 8, y + 12, r, '#12203983');
    light(c, x, y, r * .94, dust ? '#e5a463af' : '#b4d3d4a9');
    light(c, x - 5, y - 8, r * .67, dust ? '#ffe6b291' : '#fffbe999');
  }
  return image;
}

// Paint one repeat, with a copied edge row for bilinear filtering across either end.
function print(world: number, margin: number) {
  const tile = document.createElement('canvas');
  const w = tile.width = W + 2 * margin;
  tile.height = period + 2;
  const ctx = tile.getContext('2d');
  if (!ctx) return;
  ctx.save(); ctx.translate(margin, 1); terrain(ctx, world, margin); ctx.restore();
  ctx.drawImage(tile, 0, period, w, 1, 0, 0, w, 1);
  ctx.drawImage(tile, 0, 1, w, 1, 0, period + 1, w, 1);
  return tile;
}
let plate: { world: number; tile: HTMLCanvasElement; veil?: HTMLCanvasElement } | undefined;
let country: { world: number; margin: number; tile: HTMLCanvasElement } | undefined;
function landscape(world: number) {
  if (plate?.world === world) return plate;
  if (typeof document === 'undefined') return;
  const tile = print(world, 0);
  if (!tile) return;
  plate = { world, tile, veil: cloud(world) };
  return plate;
}
function drift(c: Ink, art: HTMLCanvasElement, world: number, x: number, y: number, i: number) {
  const w = i % 2 ? 312 : 202;
  c.globalAlpha = (.17 + .25 * Math.min(1, ((x - 240) / 226) ** 2)) * (world === 6 ? 1.3 : 1);
  c.drawImage(art, x - w / 2, y - w * .30, w, w * .60);
}
function speck(c: Ink, world: number, x: number, y: number, i: number) {
  if (world === 6) line(c, '#cbf7ff69', 1.1, x, y, x - 4, y + 15);
  else if (world === 5) line(c, '#ffae3e9e', 1.5, x, H - y, x + 2, H - y + 5);
  else line(c, '#ffeec352', 1, x, y, x - 1, y + 1 + (i % 5));
}

/** The same country on every side of the field, moving in step with it. */
export function horizon(c: Ink, world: number, t: number, v: Outlook) {
  const need = Math.ceil(Math.max(0, -v.left, v.right - W));
  let art = landscape(world), margin = 0, tile = art?.tile;
  if (!art || !tile) return ground(c, v, palettes[world][5]);
  if (need > 1) {
    // Wide paper only while the phone lies on its side. 840 covers the longest phones.
    if (country?.world !== world || country.margin < Math.min(need, 840)) {
      margin = Math.min(840, 80 * Math.ceil(need / 80));
      const wide = print(world, margin);
      country = wide && { world, margin, tile: wide };
    }
    if (country) ({ tile, margin } = country);
    if (need > margin) ground(c, v, palettes[world][5]);
  } else country = undefined;
  const offset = (t * 50) % period;
  for (let y = offset - period * Math.ceil((offset - v.top) / period); y < v.bottom; y += period)
    c.drawImage(tile, -margin, y - 1);
  if (art.veil) {
    c.save();
    for (let i = 0; i < 11; i++) {
      const x = (i * 151) % 680 - 100 + 31 * Math.cos(t * .36 + i);
      const y = ((i * 251 + t * (i % 2 ? 79 : 105)) % 1110) - 175;
      for (let u = x - 680 * Math.ceil((x - v.left) / 680); u < v.right + 160; u += 680)
        for (const w of v.bottom > 935 ? [y, y + 1110] : [y]) drift(c, art.veil, world, u, w, i);
    }
    c.restore();
  }
  for (let i = 0; i < 52; i++) {
    const x = i * 89 % W, y = ((i * 151 + t * (111 + i % 3 * 37)) % 800) - 20;
    for (let u = x - W * Math.ceil((x - v.left) / W); u < v.right; u += W)
      for (const w of [y - 800, y, y + 800]) if (w > v.top - 20 && w < v.bottom) speck(c, world, u, w, i);
  }
}

export function scenery(c: Ink, world: number, t: number) {
  const art = landscape(world), p = palettes[world], offset = (t * 50) % period;
  if (art) {
    // Overlap the filtered wrap edges. Keep subpixel motion even at high refresh.
    if (offset < H + 1) c.drawImage(art.tile, 0, offset - 1);
    if (offset > 0) c.drawImage(art.tile, 0, offset - period - 1);
  } else {
    slab(c, p[0], 0, 0, W, H);
    for (let y = 0; y < H; y += 6) for (const k of [-1, 1]) slab(c, p[5], k > 0 ? 0 : W, y, k * bank(y - offset, k, world), 6);
  }
  if (art?.veil) {
    c.save();
    for (let i = 0; i < 11; i++) {
      const x = (i * 151) % 680 - 100 + 31 * Math.cos(t * .36 + i);
      const y = ((i * 251 + t * (i % 2 ? 79 : 105)) % 1110) - 175;
      drift(c, art.veil, world, x, y, i);
    }
    c.restore();
  }
  for (let i = 0; i < 52; i++) speck(c, world, i * 89 % W, ((i * 151 + t * (111 + i % 3 * 37)) % 800) - 20, i);
}
