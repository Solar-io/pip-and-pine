// The sea. One picture for each group of reefs, running from the sky down past the bed. The
// field shows a window of it and the page around the field shows the rest, so everything that
// can be seen in both is placed by where it is in the water, never by the size of the page.
import type { Outlook } from '../../contract';
import { crescent, dusk } from '../../surround';
import { box, gleam, line, oval, poly, type Ink } from '../kit';
import { at, curve, hash, look, stamp, strand, type Look, type Place } from './look';
import {
  blossom, boat, boulder, brain, branch, breaker, crystals, eels, fan, frond, grass, gull, hermit, jar, jelly, manta, moongate, otter, palm, sleeper, star, table,
  toro, tubes, worms, wreck,
} from './props';

const W = 480,
  H = 560;
type Page = {
  c: Ink;
  k: Look;
  v: Outlook;
  /** How much of the page is above the water, beside the field and under it. */
  high: number;
  side: number;
  low: number;
};
const page = (c: Ink, k: Look, v: Outlook): Page => ({ c, k, v, high: Math.max(0, -v.top), side: Math.max(0, -v.left), low: Math.max(0, v.bottom - H) });

/** Every `gap` across the page, counted from the field's own corner. */
function across({ v }: Page, gap: number, draw: (x: number, i: number) => void, spare = 1) {
  for (let i = Math.floor(v.left / gap) - spare; i * gap < v.right + spare * gap; i++) draw(i * gap, i);
}
const swell = (x: number, high: number, long: number, phase: number) => high * Math.sin(x / long + phase) + high * 0.4 * Math.sin(x / (long * 0.37) + phase * 2.3);
/** A soft hill, filled down to the bottom of the page. */
function hill({ c, v }: Page, y: number, high: number, long: number, phase: number, color: string) {
  const from = Math.floor(v.left / 12) * 12 - 12;
  c.beginPath();
  c.moveTo(from, v.bottom + 4);
  for (let x = from; x <= v.right + 14; x += 12) c.lineTo(x, y + swell(x, high, long, phase));
  c.lineTo(v.right + 14, v.bottom + 4);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function sky({ c, k, v, high }: Page) {
  if (!high) return;
  const g = c.createLinearGradient(0, v.top, 0, 0);
  k.sky.forEach((color, i) => g.addColorStop(i / 2, color));
  c.fillStyle = g;
  c.fillRect(v.left - 2, v.top - 2, v.right - v.left + 4, high + 4);
}
function water({ c, k, v }: Page) {
  const g = c.createLinearGradient(0, 0, 0, H);
  k.water.forEach((color, i) => g.addColorStop([0, 0.2, 0.6, 1][i], color));
  c.fillStyle = g;
  c.fillRect(v.left - 2, 0, v.right - v.left + 4, v.bottom + 2);
}
/** Where the sky meets the sea: a scalloped edge and a few long glints under it. */
function surface(q: Page, foam: string) {
  const { c, k, v } = q;
  across(q, 34, (x, i) => {
    oval(c, x, 1, 20, 4.4 + hash(i) * 2, k.water[0]);
    if (i % 2) line(c, foam, 2.2, x - 12, 0, x - 3, -2.4, x + 9, -0.4);
  });
  for (const [y, gap, long] of [[11, 92, 40], [20, 130, 26]]) across(q, gap, (x, i) => line(c, foam + (y < 15 ? 'a0' : '60'), 2.2, x + hash(i, y) * 40, y, x + hash(i, y) * 40 + long * (0.5 + hash(i, y + 1)), y));
  c.fillStyle = foam + '30';
  c.fillRect(v.left - 2, 0, v.right - v.left + 4, 5);
}
/** Rows of sea bed from far to near. What stands on each is placed by row and by column. */
function bed(q: Page, colors: readonly string[], edge: string, gap: number, plant: (x: number, y: number, s: number, i: number, row: number) => void, dim = 0) {
  const { c, k, v } = q;
  let y = 512;
  for (let row = 0; y < q.v.bottom + 30; row++) {
    const high = 5 + row * 0.9,
      long = 64 + row * 13,
      phase = row * 2.3 + 0.8,
      color = colors[Math.min(row, colors.length - 1)],
      s = 0.42 + row * 0.13;
    hill(q, y - 2.4, high, long, phase, edge);
    hill(q, y, high, long, phase, color);
    across(q, gap * s, (x, i) => {
      const u = x + hash(i, row * 7) * gap * s * 0.6,
        w = y + 7 * s + swell(u, high, long, phase) + hash(i, row * 7 + 1) * 10 * s;
      plant(u, w, s, i, row);
    });
    y += 26 + row * 7;
    if (row !== 2 || !dim) continue;
    // Behind your wings the bed is only a background: nothing there may look like a danger or a gift.
    const g = c.createLinearGradient(0, 480, 0, 584);
    for (const [stop, a] of [[0, 0], [0.4, dim], [0.72, dim], [1, 0]]) g.addColorStop(stop, `rgba(${k.veil},${a})`);
    c.fillStyle = g;
    c.fillRect(v.left - 2, 480, v.right - v.left + 4, 104);
  }
}
/** Two good places for something large: beside the field on a wide page, under it on a tall one. */
function heroes(q: Page) {
  const { v, side, low } = q;
  if (side > 60) {
    const s = Math.min(2.1, 0.5 + side / 210);
    return { spots: [[v.left * 0.52, Math.min(v.bottom - 30, H - 34)], [W + (v.right - W) * 0.5, Math.min(v.bottom - 30, H - 34)]], s, wide: true };
  }
  if (low > 90) return { spots: [[98, H + low * 0.52], [392, H + low * 0.56]], s: Math.min(1.9, 0.5 + low / 190), wide: false };
  return null;
}
/** A long low cloud. */
function cloud(c: Ink, x: number, y: number, w: number, color: string) {
  for (const [dx, dy, f] of [[0, 0, 1], [w * 0.24, -6, 0.5], [-w * 0.2, -4, 0.4]]) box(c, x + dx - (w * f) / 2, y + dy, w * f, 9, 4.5, color);
}

const scenes: Record<Place, (q: Page) => void> = {
  // A warm morning over white sand.
  shoals(q) {
    const { c, k, high } = q;
    sky(q);
    if (high) {
      const sun = -Math.max(34, Math.min(118, high * 0.46));
      for (const [r, a] of [[74, '2e'], [54, '48'], [38, '70']] as const) oval(c, 350, sun, r, r, '#fff6c8' + a);
      oval(c, 350, sun, 26, 26, '#fff3b0');
      across(q, 150, (x, i) => cloud(c, x + 40 + hash(i) * 40, -high * (0.3 + hash(i, 1) * 0.5) - 16, 74 + hash(i, 2) * 50, '#ffffffb8'));
      for (const [x, y] of [[176, -96], [204, -112], [150, -120]]) at(c, x, Math.max(y, -high * 0.7), 0.6, () => gull(c, '#ffffff'));
      for (const [x, w, h] of [[60, 104, 34], [414, 74, 22]]) {
        curve(c, '#6db9ae', x - w, 4, x - w * 0.6, -h * 0.5, x - w * 0.4, -h, x, -h, x + w * 0.4, -h, x + w * 0.7, -h * 0.5, x + w, 4);
        curve(c, '#f7dfa4', x - w, 4, x - w * 0.7, -6, x + w * 0.7, -6, x + w, 4);
      }
      for (const [x, y, s] of [[36, -26, 0.92], [70, -32, 1.1], [92, -24, 0.76], [404, -18, 0.8], [428, -18, 0.62]]) at(c, x, y, s, () => palm(c, '#86643e', '#2f8a66', '#5fb87c'));
      at(c, 232, -7, 0.86, () => boat(c, '#fff5d9', '#ffb35c', '#8a4b2c'));
    }
    water(q);
    surface(q, '#ffffff');
    // Sandstone arches standing on the far shelf, with coral along their backs.
    across(q, 236, (x, i) => {
      const u = x + 46 + hash(i, 3) * 60,
        y = 372 + hash(i, 4) * 26;
      strand(c, k.haze[0] + '9c', 38, u - 46, 580, u - 52, y + 30, u - 44, y - 22, u + 12, y - 26, u + 74, y - 30, u + 78, y + 34, u + 72, 580);
      for (let j = 0; j < 6; j++) at(c, u - 38 + j * 21, y - 38 + Math.abs(j - 2.4) * 5, 0.42, () => (j % 2 ? branch(c, k.haze[0] + 'c8', k.haze[0] + 'c8') : fan(c, k.haze[0] + 'c8', k.haze[1])));
    });
    hill(q, 470, 12, 80, 0.7, k.haze[1] + 'b0');
    across(q, 62, (x, i) => {
      const y = 474 + swell(x, 12, 80, 0.7);
      at(c, x + hash(i, 5) * 26, y + 4, 0.62 + hash(i, 6) * 0.42, () => [() => table(c, k.haze[2], k.haze[1], k.haze[2]), () => branch(c, k.haze[2], k.haze[1], 5), () => brain(c, k.haze[2], k.haze[1], k.haze[2]), () => tubes(c, k.haze[2], k.haze[1], '#0e6b85')][Math.floor(hash(i, 7) * 4)]());
    });
    bed(q, [k.bed[0], '#8fbf9d', k.bed[1], '#d9c890', k.bed[2], '#efcf8e', '#e8c381', '#dfb673'], '#ffffff48', 58, (x, y, s, i, row) => {
      const roll = hash(i, row * 11 + 2);
      if (row > 2 && hash(i, row + 50) > 0.4) strand(c, '#c99c5c5e', 2, x - 22 * s, y + 16 * s, x - 8 * s, y + 11 * s, x + 6 * s, y + 20 * s, x + 24 * s, y + 14 * s);
      if (row < 2) return void (roll < 0.5 && at(c, x, y, s * 1.2, () => grass(c, '#2f8f86', '#55ad94')));
      if (roll < 0.2) at(c, x, y, s, () => branch(c, '#ee6a52', '#ffc9a6'));
      else if (roll < 0.34) at(c, x, y, s, () => fan(c, '#dc6484', '#ffbcc6'));
      else if (roll < 0.48) at(c, x, y + 4 * s, s, () => star(c, '#ff7f4f', '#ffe3ad'), hash(i, 9) * 2);
      else if (roll < 0.6) at(c, x, y, s, () => brain(c, '#f0a45c', '#ffd9a0', '#b8653a'));
      else if (roll < 0.72) at(c, x, y, s, () => grass(c, '#2f8f77', '#6fbf86'));
      else if (roll < 0.8) for (const [dx, dy] of [[0, 0], [9, 4], [-7, 6]]) oval(c, x + dx * s, y + dy * s, 3.4 * s, 2.4 * s, '#fff3d6');
    });
    const big = heroes(q);
    if (!big) return;
    const [[a, y], [b, z]] = big.spots;
    at(c, a - 34 * big.s, y - 6, big.s * 0.95, () => tubes(c, '#f3ad46', '#ffe39a', '#b8702a'));
    at(c, a + 26 * big.s, y, big.s, () => branch(c, '#ee6a52', '#ffc9a6'));
    at(c, a - 2 * big.s, y + 10 * big.s, big.s * 0.9, () => brain(c, '#e58fb0', '#ffd3dc', '#9c4a72'));
    at(c, b - 16 * big.s, y + (z - y) + 6, big.s * 1.15, () => jar(c));
    at(c, b + 30 * big.s, z - 14 * big.s, big.s * 0.9, () => fan(c, '#dc6484', '#ffbcc6'));
    at(c, b - 44 * big.s, z + 16 * big.s, big.s * 0.9, () => star(c, '#ff7f4f', '#ffe3ad'), 0.4);
    // Parrotfish cruise past at arm's length.
    if (big.wide) for (const [x, u, f, d] of [[a - 30, 196, 2.6, 1], [a + 62, 250, 1.9, 1], [b + 26, 176, 2.3, -1], [b - 52, 236, 1.7, -1], [b + 70, 262, 1.5, -1]]) at(c, x, u, f, () => (c.scale(d, 1), parrot(c)));
  },

  // A forest of kelp, gold at the top and green underneath.
  kelp(q) {
    const { c, k, high, low, side } = q;
    sky(q);
    if (high) {
      for (const [r, a] of [[96, '28'], [68, '40'], [46, '70']] as const) oval(c, 128, -high * 0.36, r, r, '#fffbe0' + a);
      oval(c, 128, -high * 0.36, 30, 30, '#fffbe6');
      for (const [y, h, long, phase, color] of [[-24, 16, 90, 0.4, '#c9c98f'], [-10, 11, 70, 2, '#a5b679']] as const) hill(q, y, h, long, phase, color);
      across(q, 17, (x, i) => {
        const y = -8 + swell(x, 11, 70, 2),
          h = 16 + hash(i, 2) * 22;
        poly(c, '#7f9a62', x - 7, y + 4, x, y - h, x + 7, y + 4);
      });
      across(q, 170, (x, i) => cloud(c, x + hash(i) * 70, -high * 0.62 + hash(i, 1) * 40, 120, '#fff7d85c'));
    }
    water(q);
    surface(q, '#fff6cf');
    if (high) at(c, 330, -9, 1.02, () => otter(c));
    // Three depths of forest. The nearest trunks sway, and are drawn with what moves.
    across(q, 44, (x, i) => {
      const u = x + hash(i, 2) * 24;
      strand(c, k.haze[0] + 'a0', 5 + hash(i, 3) * 6, u, 570, u + 14, 380, u - 18, 200, u + 8 * (i % 2 ? 1 : -1), 4);
      for (let j = 0; j < 9; j++) oval(c, u + (j % 2 ? 11 : -11), 30 + j * 58 + hash(i, j) * 30, 11, 4.6, k.haze[0] + 'a0', undefined, 0, j % 2 ? -0.4 : 0.4);
    });
    // An arch of old kelp grown together.
    across(q, 330, (x, i) => {
      const u = x + 62 + hash(i, 4) * 40;
      strand(c, k.haze[1] + 'c0', 30, u, 590, u - 26, 420, u - 4, 300, u + 90, 292, u + 184, 300, u + 206, 420, u + 180, 590);
      strand(c, k.haze[2] + 'a0', 8, u + 6, 590, u - 16, 430, u + 8, 312, u + 92, 304, u + 172, 312, u + 190, 430, u + 170, 590);
      for (let j = 0; j < 8; j++) at(c, u + 4 + j * 25, 302 + Math.abs(j - 3.5) * 9, 0.62, () => curve(c, k.haze[1] + 'd0', 0, 0, -12, 16, -10, 40, 2, 56, 8, 40, 10, 16, 0, 0));
    });
    hill(q, 486, 14, 72, 1.8, k.haze[2]);
    bed(q, [k.bed[0], '#285a40', k.bed[1], '#20473d', '#1d413b', k.bed[2], '#163531', '#132d2b'], '#8fae4530', 52, (x, y, s, i, row) => {
      const roll = hash(i, row * 11 + 2);
      if (roll < 0.34) at(c, x, y, s * 1.15, () => grass(c, '#3f7d3e', '#8faa44', 0.12));
      else if (roll < 0.46) at(c, x, y, s, () => boulder(c, '#5d7458', '#8a9c6c', '#1b3530'));
      else if (row > 1 && roll < 0.58) at(c, x, y, s, () => branch(c, '#e08a3f', '#ffd08a'));
      else if (row > 1 && roll < 0.68) at(c, x, y + 3 * s, s, () => star(c, '#e9a13d', '#fff0bd'), hash(i, 9) * 2);
      else if (row > 2 && roll < 0.78) at(c, x, y, s * 1.1, () => frond(c, 52, '#4b7a35', '#a8a63f', 5, 0.6));
    }, 0.12);
    if (low > 90 && side < 60) for (const [x, h, w] of [[14, 200, 1.4], [466, 230, 1.5], [440, 130, 1]]) at(c, x, q.v.bottom + 6, 1, () => frond(c, Math.min(low * 1.05, h), '#3f6a2f', '#b9a83c', x < 240 ? 16 : -16, w));
    const big = heroes(q);
    if (!big) return;
    const [[a, y], [b, z]] = big.spots;
    at(c, a, y, big.s * 1.25, () => boulder(c, '#6d8260', '#9fb074', '#1b3530'));
    at(c, a + 4, y - 26 * big.s, big.s * 1.05, () => hermit(c));
    at(c, b, z, big.s * 1.1, () => boulder(c, '#6d8260', '#9fb074', '#1b3530'));
    at(c, b - 10 * big.s, z - 20 * big.s, big.s * 0.8, () => branch(c, '#e08a3f', '#ffd08a'));
    at(c, b + 22 * big.s, z - 6 * big.s, big.s * 0.9, () => star(c, '#e9a13d', '#fff0bd'), 0.5);
  },

  // Sunset over old lava, and beds and beds of urchins.
  urchins(q) {
    const { c, k, high } = q;
    sky(q);
    if (high) {
      for (const [r, a] of [[104, '22'], [78, '34'], [56, '52']] as const) oval(c, 300, -8, r, r, '#ffe2a0' + a);
      oval(c, 300, -8, 38, 38, '#ffedb8');
      across(q, 132, (x, i) => cloud(c, x + hash(i) * 60, -high * (0.24 + hash(i, 1) * 0.6), 80 + hash(i, 2) * 70, i % 2 ? '#ffb27e6a' : '#f58a7c5a'));
      // Sea stacks, the nearest darkest.
      for (const [x, h, w, color] of [[190, 40, 20, '#c2616a'], [420, 58, 30, '#a84c62'], [66, 92, 40, '#7c3657'], [122, 46, 22, '#7c3657']] as const) {
        poly(c, color, x - w, 4, x - w * 0.8, -h * 0.5, x - w * 0.55, -h * 0.92, x - w * 0.1, -h, x + w * 0.4, -h * 0.9, x + w * 0.62, -h * 0.4, x + w, 4);
        poly(c, '#ffb27e4a', x + w * 0.1, -h * 0.98, x + w * 0.4, -h * 0.9, x + w * 0.62, -h * 0.4, x + w, 4, x + w * 0.5, 4, x + w * 0.3, -h * 0.4);
      }
      for (const [x, y] of [[238, -74], [262, -84]]) at(c, x, Math.max(y, -high * 0.7), 0.56, () => gull(c, '#5a2c4c'));
    }
    water(q);
    surface(q, '#ffe6c0');
    // Pillow lava in the distance, and a chimney that still breathes.
    across(q, 88, (x, i) => {
      const u = x + hash(i, 2) * 40,
        h = 90 + hash(i, 3) * 150;
      poly(c, k.haze[0] + '80', u - 40, 580, u - 30, 580 - h * 0.6, u - 16, 580 - h, u + 14, 580 - h * 0.96, u + 30, 580 - h * 0.5, u + 44, 580);
    });
    hill(q, 452, 20, 58, 0.3, k.haze[1] + 'd0');
    across(q, 74, (x, i) => {
      const y = 456 + swell(x, 20, 58, 0.3);
      at(c, x, y, 0.8 + hash(i, 5) * 0.5, () => (hash(i, 6) < 0.5 ? sleeper(c, k.haze[2], k.haze[2], k.haze[1]) : tubes(c, k.haze[2], k.haze[1], '#4d2145')));
    });
    hill(q, 492, 12, 74, 2, k.haze[2]);
    bed(q, [k.bed[0], '#512443', k.bed[1], '#3f1d3b', '#381a36', k.bed[2], '#2a142c', '#231126'], '#f58a7c34', 56, (x, y, s, i, row) => {
      const roll = hash(i, row * 11 + 2);
      const rosy = row > 2 && i % 3 === 0;
      if (roll < 0.36) at(c, x, y, s * 0.95, () => sleeper(c, rosy ? '#e2557a' : '#1c0d26', rosy ? '#a83460' : '#43205a', rosy ? '#e2708f' : '#6d4190'));
      else if (roll < 0.5) at(c, x, y, s, () => eels(c, '#ffc08a', '#c4574f'));
      else if (roll < 0.6) at(c, x, y, s, () => tubes(c, '#f28a52', '#ffd09a', '#7a2f45'));
      else if (roll < 0.7) at(c, x, y, s, () => boulder(c, '#774061', '#a9647a', '#2a1230'));
      else if (row > 2 && roll < 0.8) at(c, x, y, s, () => star(c, '#ff9a4d', '#fff0c4'), hash(i, 9) * 2);
    }, 0.4);
    const big = heroes(q);
    if (!big) return;
    const [[a, y], [b, z]] = big.spots;
    at(c, a, y + 6, big.s * 1.3, () => boulder(c, '#774061', '#a9647a', '#241028'));
    at(c, a - 2, y - 24 * big.s, big.s * 1.15, () => sleeper(c, '#1c0d26', '#4c2466', '#7a4a9c'));
    at(c, a + 34 * big.s, y + 12 * big.s, big.s * 0.8, () => sleeper(c, '#e2557a', '#a83460', '#e2708f'));
    at(c, b - 20 * big.s, z + 4, big.s * 1.1, () => tubes(c, '#f28a52', '#ffd09a', '#7a2f45'));
    at(c, b + 24 * big.s, z + 8, big.s * 1.05, () => eels(c, '#ffc08a', '#c4574f'));
  },

  // A drowned garden, raked by nobody, with the lamps still lit.
  stones(q) {
    const { c, k, high } = q;
    sky(q);
    if (high) {
      oval(c, 250, -high * 0.5, 34, 34, '#fffdf0a8');
      for (const [y, h, long, phase, color] of [[-58, 24, 66, 1, '#b7cbc4'], [-32, 20, 52, 3.2, '#93b3ab'], [-8, 9, 84, 0.2, '#6f988f']] as const) hill(q, y, h, long, phase, color);
      for (const [y, w] of [[-52, 200], [-28, 260]]) across(q, 330, (x, i) => cloud(c, x + 90 + hash(i, y) * 110, y, w, '#f8f4e2a0'));
      at(c, 392, 0, 0.98, () => {
        // Three roofs on a rock.
        curve(c, '#55807a', -60, 4, -44, -14, 44, -14, 60, 4);
        for (const [y, w] of [[-12, 25], [-38, 20], [-60, 15]]) {
          box(c, -w * 0.62, y - 17, w * 1.24, 18, 1, '#fff0cf');
          for (const x of [-0.36, 0, 0.36]) box(c, x * w - 1.6, y - 12, 3.2, 12, 1, '#c9695a');
          curve(c, '#c05a50', -w * 1.3, y - 15, -w * 0.8, y - 18, -w * 0.6, y - 25, 0, y - 26, w * 0.6, y - 25, w * 0.8, y - 18, w * 1.3, y - 15, w * 0.6, y - 16, -w * 0.6, y - 16, -w * 1.3, y - 15);
        }
        line(c, '#c05a50', 2.4, 0, -84, 0, -96);
      });
      for (const x of [28, 74]) at(c, x, 2, 0.8, () => blossom(c, '#6f5a55', '#f7a7a2', '#ffdcd0'));
    }
    water(q);
    surface(q, '#ffffff');
    // Gates within gates, fading into the haze.
    across(q, 270, (x, i) => at(c, x + 84 + hash(i, 2) * 40, 560, 2.4 + hash(i, 3) * 0.6, () => moongate(c, k.haze[0] + 'b0', k.haze[0] + '70', k.haze[0])));
    hill(q, 468, 10, 90, 2.4, k.haze[1] + 'c0');
    across(q, 104, (x, i) => {
      const u = x + hash(i, 4) * 50,
        y = 472 + swell(u, 10, 90, 2.4);
      at(c, u, y + 4, 0.95 + hash(i, 5) * 0.4, () => (hash(i, 6) < 0.5 ? toro(c, k.haze[2], '#2f6864', '#f2e3a0') : blossom(c, k.haze[2], '#8fae9f', '#a9c4b0')));
    });
    hill(q, 498, 7, 100, 0.9, k.haze[2]);
    // Raked sand: long rows that part around whatever stands in them.
    bed(q, [k.bed[0], '#77a090', k.bed[1], '#aab09c', '#bdbda4', k.bed[2], '#d9d2b8', '#dfd6bb'], '#ffffff3c', 96, (x, y, s, i, row) => {
      const roll = hash(i, row * 11 + 2);
      for (const d of [2, 9, 16]) strand(c, '#4f6f6a38', 1.8, x - 50 * s, y + d * s, x - 20 * s, y + (d - 5) * s, x + 16 * s, y + (d + 5) * s, x + 50 * s, y + d * s);
      if (roll < 0.3) at(c, x, y, s * 0.9, () => boulder(c, '#76898a', '#a9b9b2', '#3c5557'));
      else if (roll < 0.46) at(c, x, y, s * 0.9, () => toro(c));
      else if (roll < 0.6) at(c, x, y, s * 0.95, () => blossom(c));
      else if (roll < 0.7) for (const [j, r] of [13, 10, 6].entries()) oval(c, x, y - j * 8 * s, r * s, r * 0.55 * s, ['#76898a', '#8fa09c', '#a9b9b2'][j]);
      else if (roll < 0.8) at(c, x, y, s, () => grass(c, '#4f8a6a', '#86b478'));
    }, 0.12);
    const big = heroes(q);
    if (!big) return;
    const [[a, y], [b, z]] = big.spots;
    at(c, a, y + 14, big.s * 1.2, () => moongate(c, '#a9bab0', '#617f7a', '#7fae6a'));
    at(c, a + 2 * big.s, y + 12, big.s * 0.9, () => blossom(c));
    at(c, b, z + 14, big.s * 1.35, () => toro(c));
    at(c, b + 42 * big.s, z + 16, big.s * 0.8, () => boulder(c, '#76898a', '#a9b9b2', '#3c5557'));
    if (big.wide) at(c, b - 44 * big.s, z + 18, big.s * 0.62, () => boulder(c, '#76898a', '#a9b9b2', '#3c5557'));
  },

  // Open water in a hurry.
  currents(q) {
    const { c, k, high, side } = q;
    sky(q);
    if (high) {
      across(q, 118, (x, i) => {
        const y = -high * (0.26 + hash(i) * 0.6),
          w = 70 + hash(i, 1) * 70;
        strand(c, '#ffffff8c', 5, x, y, x + w * 0.4, y - 9, x + w * 0.7, y + 5, x + w, y - 3);
        strand(c, '#ffffff60', 3, x + 16, y + 11, x + w * 0.5, y + 4, x + w * 0.7, y + 14, x + w * 0.8, y + 9);
      });
      for (const [x, y, s] of [[96, -112, 0.8], [140, -128, 0.62], [400, -96, 0.7]]) at(c, x, Math.max(y, -high * 0.76), s, () => gull(c, '#ffffff'), -0.2);
      // A kite, let go from a boat.
      const kx = 262,
        ky = -Math.min(150, high * 0.66);
      strand(c, '#ffffffb0', 1.5, kx, ky + 20, kx + 10, ky + 60, 330, -70, 342, -30);
      at(c, kx, ky, 0.9, () => {
        poly(c, '#ff7a45', 0, -26, 17, 0, 0, 24, -17, 0);
        poly(c, '#ffc453', 0, -26, 17, 0, 0, 0);
        poly(c, '#fff5d9', 0, 24, -17, 0, 0, 0);
      }, 0.4);
      at(c, 344, -8, 0.7, () => boat(c, '#fff5d9', '#ff9d6b', '#274a86'), 0.14);
      across(q, 128, (x, i) => at(c, x + 20, 12, 0.62 + hash(i, 5) * 0.24, () => breaker(c, '#57a9e2', '#9ad4f0', '#ffffffd0')));
      across(q, 158, (x, i) => at(c, x + 76, 16, 0.86 + hash(i, 6) * 0.24, () => breaker(c, '#3486cf', '#7cc4ee', '#ffffff')));
    }
    water(q);
    surface(q, '#ffffff');
    // The current has combed the far reef flat.
    across(q, 150, (x, i) => {
      const u = x + hash(i, 2) * 60,
        y = 380 + hash(i, 3) * 60;
      curve(c, k.haze[0] + 'b0', u - 130, 580, u - 80, y + 60, u - 10, y - 30, u + 70, y - 20, u + 40, y + 6, u + 50, y + 90, u + 110, 580);
    });
    hill(q, 474, 16, 62, 1.1, k.haze[1]);
    across(q, 46, (x, i) => at(c, x, 480 + swell(x, 16, 62, 1.1), 1 + hash(i, 4) * 0.7, () => grass(c, k.haze[2], k.haze[2], 0.9)));
    bed(q, [k.bed[0], '#2660a0', k.bed[1], '#1f4f86', '#1d4a7e', k.bed[2], '#173d6d', '#143663'], '#9ad4f050', 50, (x, y, s, i, row) => {
      const roll = hash(i, row * 11 + 2);
      if (row > 1 && hash(i, row + 60) > 0.5) strand(c, '#9ad4f038', 2.2, x - 40 * s, y + 14 * s, x - 14 * s, y + 6 * s, x + 14 * s, y + 20 * s, x + 44 * s, y + 10 * s);
      if (roll < 0.46) at(c, x, y, s * 1.2, () => grass(c, '#2f9aa0', '#7fd8c4', 0.85));
      else if (roll < 0.58) at(c, x, y, s, () => branch(c, '#ff8a5c', '#ffd9b0'), 0.32);
      else if (roll < 0.68) at(c, x, y, s, () => boulder(c, '#3f74b4', '#79aede', '#143058'));
      else if (row > 2 && roll < 0.76) at(c, x, y, s, () => star(c, '#ffc453', '#fff5d9'), hash(i, 9) * 2);
    }, 0.2);
    const big = heroes(q);
    if (!big) return;
    const [[a, y], [b, z]] = big.spots;
    at(c, a - 20 * big.s, y, big.s * 1.1, () => fan(c, '#ff8a5c', '#ffd9b0'), 0.3);
    at(c, a + 24 * big.s, y + 10, big.s * 1.2, () => grass(c, '#2f9aa0', '#7fd8c4', 0.9));
    at(c, b, z + 8, big.s, () => jar(c), 0.2);
    at(c, b + 40 * big.s, z + 12, big.s * 1.1, () => grass(c, '#2f9aa0', '#7fd8c4', 0.9));
    if (side > 60) at(c, a, 214, big.s * 1.1, () => manta(c, '#1c4f94', '#7cc4ee'), 0.5);
  },

  // The deep, where every light belongs to somebody.
  abyss(q) {
    const { c, k, v, high } = q;
    sky(q);
    if (high) {
      for (let i = 0; i < 70; i++) {
        const x = v.left + hash(i, 1) * (v.right - v.left),
          y = -high * hash(i, 2) * 0.96,
          r = 0.8 + hash(i, 3);
        if (i % 9) oval(c, x, y, r, r, '#dbe6ffb8');
        else gleam(c, x, y, 5, '#eef3ff');
      }
      const my = -Math.max(50, high * 0.5);
      for (const [r, a] of [[74, '12'], [52, '1c']] as const) oval(c, 372, my, r, r, '#fff0c8' + a);
      crescent(c, 372, my, 26, '#fff3d2');
      hill(q, -10, 10, 60, 1.2, '#1a2a4a');
      for (const [x, y] of [[60, -16], [74, -22], [300, -14]]) box(c, x, y, 3, 3.6, 0.6, '#ffcf6b');
      for (const [x, s] of [[110, 0.96], [208, 0.6], [432, 0.5]]) at(c, x, -7, s, () => boat(c, '#b9c6e2', '#7f92bd', '#141f3c', true));
    }
    water(q);
    surface(q, '#8fb3dc');
    if (high) for (const [x, w] of [[118, 26], [213, 16], [372, 30], [436, 14]]) for (let j = 0; j < 4; j++) line(c, `#ffcf6b${['a0', '70', '4a', '28'][j]}`, 3, x - w * (1 - j * 0.16), 5 + j * 9, x + w * (0.7 - j * 0.16), 5 + j * 9);
    across(q, 120, (x, i) => {
      const u = x + hash(i, 2) * 70,
        h = 130 + hash(i, 3) * 170;
      poly(c, k.haze[0] + 'c0', u - 60, 580, u - 34, 580 - h * 0.7, u - 12, 580 - h, u + 8, 580 - h * 0.86, u + 26, 580 - h * 0.5, u + 58, 580);
    });
    hill(q, 456, 18, 70, 0.6, k.haze[1]);
    // The lost ship lies on the second shelf.
    across(q, 620, (x, i) => at(c, x + 338 + (i ? hash(i, 4) * 60 : 0), 474, 1.05, () => wreck(c, '#22365a', '#0d1830', '#a9c9ee'), -0.08));
    hill(q, 488, 11, 90, 2.6, k.haze[2]);
    bed(q, [k.bed[0], '#111d35', k.bed[1], '#0c1629', '#0b1426', k.bed[2], '#070d1b', '#060b17'], '#5b86ad2c', 54, (x, y, s, i, row) => {
      const roll = hash(i, row * 11 + 2);
      if (roll < 0.26) at(c, x, y, s, () => worms(c, ['#ff8a6b', '#ffc45c', '#7fe0c8'][i & 1 ? 0 : row % 3], '#56678c', '#fff0c4'));
      else if (roll < 0.4) at(c, x, y, s, () => crystals(c, '#4f86b4', '#c9f0ff', '#1a3358'));
      else if (roll < 0.56) at(c, x, y, s, () => boulder(c, '#1f3050', '#38527c', '#070d1b'));
      else if (roll < 0.66) at(c, x, y, s, () => branch(c, '#3a5a86', '#9fd0ea'));
      else if (roll < 0.74) for (const [dx, dy] of [[0, 0], [10, 5], [-9, 6]]) oval(c, x + dx * s, y + dy * s, 7 * s, 5 * s, '#ffc45c24'), oval(c, x + dx * s, y + dy * s, 2 * s, 1.7 * s, '#ffdf9a');
    }, 0.5);
    const big = heroes(q);
    if (!big) return;
    const [[a, y], [b, z]] = big.spots;
    at(c, a, y + 8, big.s * 1.2, () => crystals(c, '#4f86b4', '#c9f0ff', '#1a3358'));
    at(c, a + 40 * big.s, y + 14, big.s, () => worms(c, '#ff8a6b', '#56678c', '#fff0c4'));
    if (big.wide) at(c, b, z + 10, big.s * 0.96, () => wreck(c, '#2c4166', '#0b152b', '#a9c9ee'), -0.05);
    else at(c, b, z + 8, big.s * 1.1, () => worms(c, '#ffc45c', '#56678c', '#fff0c4'));
  },
};

function parrot(c: Ink) {
  curve(c, '#ffb35c', -10, 0, -18, -9, -23, -9, -21, -7, -18, 0, -18, 0, -21, 7, -23, 9, -18, 9, -10, 0);
  curve(c, '#1f8f9c', -13, 0, -4, -11, 9, -9, 15, 0, 9, 8, -4, 9, -13, 0);
  curve(c, '#7fe0c8', -11, 1, -4, 2, 6, 3, 13, 1, 8, 7, -4, 8, -11, 1);
  curve(c, '#ff9d92', 9, -6, 12, -4, 14, -2, 15, 0, 13, 3, 10, 4, 8, 5, 10, 1, 10, -3, 9, -6);
  curve(c, '#ffb35c', -4, -8, -1, -13, 4, -12, 7, -8, 3, -9, 0, -9, -4, -8);
  oval(c, 6.6, -2.4, 2, 2.1, '#fff8e6');
  oval(c, 7.1, -2.2, 1, 1.2, '#12303c');
}

// --- What moves ------------------------------------------------------------------------------
const long = 1500;
/** Where something is that has swum `far` along a loop much wider than any page. */
const loop = (far: number) => ((((far + 510) % long) + long) % long) - 510;
/** Fish of each place, seen from the side, swimming right. */
function minnow(c: Ink, k: Look) {
  const dark = k.id === 'abyss' || k.id === 'currents' || k.id === 'urchins' ? `rgba(${k.veil},.6)` : '#ffffff70';
  curve(c, k.fish, -10, 0, -18, -9, -22, -9, -21, -7, -18, 0, -18, 0, -21, 7, -22, 9, -18, 9, -10, 0);
  curve(c, k.fish, -13, 0, -4, -11, 9, -9, 15, 0, 9, 8, -4, 9, -13, 0);
  if (k.id === 'stones') oval(c, 0, -2, 5, 4, '#fff3e4'), oval(c, -8, 1, 3, 3, '#fff3e4');
  else for (const x of [-3, 2.4]) strand(c, dark, 2, x, -6, x + 2, -2, x + 2, 2, x, 6);
  oval(c, 9, -1.4, 1.7, 1.8, dark.startsWith('#') ? '#ffffffc0' : dark);
}
/** Light, fish and bubbles: painted in the field at every frame, and slowly around it. */
export function life(c: Ink, k: Look, v: Outlook, t: number) {
  const q = page(c, k, v);
  if (k.id !== 'abyss')
    across(q, 120, (x, i) => {
      const a = x + 60 + 22 * Math.sin(t * 0.3 + i * 1.7);
      c.globalAlpha = 0.09 + 0.035 * Math.sin(t * 0.7 + i * 2.1);
      poly(c, k.shaft, a, 0, a + 44 + 16 * hash(i, 3), 0, a - 96, 520, a - 210, 520);
    }, 3);
  c.globalAlpha = 1;
  if (k.id === 'currents') {
    // Ribbons of water, all going one way.
    c.save();
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const y = 60 + i * 52;
      c.setLineDash([90 + i * 11, 70 + i * 17]);
      c.lineDashOffset = -t * (70 + (i % 3) * 34) - i * 90;
      c.beginPath();
      for (let x = Math.floor(v.left / 24) * 24 - 24; x <= v.right + 24; x += 24) c.lineTo(x, y + 9 * Math.sin(x / 74 + i * 1.3));
      c.strokeStyle = i % 2 ? '#dff6ff3c' : '#ffffff2c';
      c.lineWidth = 3 + (i % 3);
      c.stroke();
    }
    c.restore();
    const x = loop(t * 34 + 60);
    if (x > v.left - 90 && x < v.right + 90) at(c, x, 356 + 14 * Math.sin(t * 0.5), 1.5, () => stamp(c, 'manta', -48, -24, 96, 68, (p) => manta(p, '#1b57a4', '#5aa6e2')), 1.35 + 0.1 * Math.sin(t * 0.8));
  }
  if (k.id === 'kelp')
    for (const [i, x] of [[0, -330], [1, -238], [2, -150], [3, -58], [4, 34], [5, 112], [6, 386], [7, 454], [8, 540], [9, 636], [10, 722], [11, 806]]) {
      if (x < v.left - 40 || x > v.right + 40) continue;
      // Those behind the reef keep to the shade, so that gold there always means a crab.
      const inside = x > 0 && x < W;
      at(c, x, 562, 1, () => frond(c, 470 + 60 * hash(i, 2), inside ? '#3f7239' : '#46793b', inside ? '#6f9140' : '#a3a43c', 15 * Math.sin(t * 0.5 + i * 1.4) + 8, 1.2));
    }
  if (k.id === 'abyss')
    for (let i = 0; i < 9; i++) {
      const x = -320 + i * 138 + 22 * Math.sin(t * 0.17 + i),
        s = 0.72 + hash(i, 5) * 0.6;
      if (x < v.left - 50 || x > v.right + 50) continue;
      c.globalAlpha = 0.72;
      at(c, x, 250 + hash(i, 6) * 210 + 12 * Math.sin(t * 0.5 + i * 2), s, () => {
        c.scale(1 + 0.04 * Math.sin(t * 1.6 + i), 1 - 0.05 * Math.sin(t * 1.6 + i));
        stamp(c, 'jelly' + (i % 3), -36, -60, 72, 82, (p) => jelly(p, ['#8a4a78', '#7d5a94', '#a05a5a'][i % 3], ['#e59ab0', '#b9a5dc', '#ffc0a0'][i % 3], '#ffc45c', 2));
      });
    }
  c.globalAlpha = k.id === 'stones' ? 0.8 : 0.5;
  for (let i = 0; i < 26; i++) {
    const school = i % 3,
      x = loop((i * 53 + school * 430 + t * (16 + school * 7)) % long),
      y = 336 + school * 42 + 26 * Math.sin(i * 2.4) + 5 * Math.sin(t * 0.9 + i);
    if (x < v.left - 24 || x > v.right + 24) continue;
    at(c, x, y, 0.62 + school * 0.16, () => stamp(c, 'fish-' + k.id, -24, -13, 42, 26, (p) => minnow(p, k)));
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 44; i++) {
    const x = -470 + ((i * 397) % 1420),
      r = 1.8 + (i % 5) * 0.9;
    if (x < v.left - 8 || x > v.right + 8) continue;
    const y = 556 - ((i * 91 + t * (13 + (i % 5) * 4)) % 548);
    oval(c, x, y, r, r, '#ffffff12', k.id === 'abyss' ? '#a9c9ee50' : '#ffffff66', 1.3);
  }
}

// --- The two windows on it ---------------------------------------------------------------------
/** The walls the bubble bounces off, and the shade they stand in. */
function walls(c: Ink, k: Look, outside: boolean) {
  const reach = outside ? 6 : 0;
  if (outside) for (const [grow, a] of [[20, 0.1], [13, 0.14], [8, 0.18]] as const) box(c, -grow, -grow * 0.5, W + 2 * grow, H + grow * 0.5, 9, `rgba(${k.veil},${a})`);
  for (const x of [0, W]) {
    const d = x ? 1 : -1;
    box(c, x - 6.4, -reach - 1.6, 12.8, H + reach + 4, 4, k.ink);
    box(c, x - 4.4, -reach, 8.8, H + reach, 3, k.rim);
    for (let y = 36; y < H; y += 58) box(c, x - 4.4, y, 8.8, 5, 0, `rgba(${k.veil},.3)`);
    line(c, '#ffffff90', 1.4, x - d * 2.6, 8, x - d * 2.6, H - 6);
  }
  box(c, -reach - 1.6, -7, W + 2 * reach + 3.2, 13.4, 4, k.ink);
  box(c, -reach, -5, W + 2 * reach, 9.4, 3, k.rim);
  line(c, '#ffffff90', 1.4, 8, 2.4, W - 8, 2.4);
}
const prints = new WeakMap<Ink, { name: string; sheet: HTMLCanvasElement }>();
/** Ink a still picture once for this pen, at its own sharpness, and lay it down whole after that. */
function kept(c: Ink, name: string, v: Outlook, draw: (c: Ink) => void) {
  const m = typeof document === 'undefined' ? null : c.getTransform?.();
  if (!m?.a) return draw(c);
  let print = prints.get(c);
  const key = [name, m.a, m.d, v.left, v.top, v.right, v.bottom].join();
  if (print?.name !== key) {
    const sheet = print?.sheet ?? document.createElement('canvas');
    // Changing the size also wipes the sheet.
    sheet.width = Math.ceil((v.right - v.left) * m.a);
    sheet.height = Math.ceil((v.bottom - v.top) * m.d);
    const pen = sheet.getContext('2d')!;
    pen.scale(m.a, m.d);
    pen.translate(-v.left, -v.top);
    draw(pen);
    prints.set(c, (print = { name: key, sheet }));
  }
  c.drawImage(print.sheet, v.left, v.top, print.sheet.width / m.a, print.sheet.height / m.d);
}
function scene(c: Ink, k: Look, v: Outlook) {
  c.lineJoin = 'round';
  scenes[k.id](page(c, k, v));
}
/** The water inside the walls. */
export function lagoon(c: Ink, group: number, t: number) {
  const k = look[group],
    v = { left: 0, top: 0, right: W, bottom: H };
  kept(c, k.id, v, (p) => {
    scene(p, k, v);
    // A little shade where the reef hangs, so that every shell stands out from the water.
    const g = p.createLinearGradient(0, 40, 0, 440);
    for (const [stop, a] of [[0, 0], [0.18, 0.2], [0.7, 0.16], [1, 0]]) g.addColorStop(stop, `rgba(${k.veil},${a})`);
    p.fillStyle = g;
    p.fillRect(0, 40, W, 400);
  });
  life(c, k, v, t);
}
export function frame(c: Ink, group: number) {
  walls(c, look[group], false);
}
/** Everything around it, to the edges of the page. */
export function around(c: Ink, group: number, t: number, v: Outlook) {
  const k = look[group];
  kept(c, k.id, v, (p) => {
    scene(p, k, v);
    dusk(p, v, W, H, k.veil, k.id === 'abyss' ? 0.3 : 0.24);
  });
  life(c, k, v, t);
  walls(c, k, true);
}
/** The same sea as a small picture `w` by `h`, for the reef map. */
export function postcard(c: Ink, group: number, w: number, h: number) {
  const v = { left: 0, top: -h * 0.62, right: w, bottom: h * 0.38 };
  c.save();
  c.translate(0, h * 0.62);
  scene(c, look[group], v);
  c.restore();
}
