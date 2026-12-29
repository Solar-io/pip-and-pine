// The land around the maze: one full-page picture for each grove, painted behind the field from
// edge to edge of a phone or tablet, either way up. The field is the square 0,0 to 520,520.
import type { Outlook } from '../../contract';
import { crescent, dusk, ground, sow } from '../../surround';
import type { Maze } from '../glow-model';
import { box, gleam, line, oval, poly, type Ink } from '../kit';
import { at, curve, look, strand, type Look } from './look';
import {
  burrow, candle, clock, cog, crystal, foxglove, fungus, lamp, owl, pebble, shell, sleeper, snowdrop, starflower, toadstool, topiary, tuft, windmill,
} from './props';

const SIDE = 520;
type Dice = () => number;
type Scene = {
  c: Ink;
  k: Look;
  v: Outlook;
  d: Dice;
  wide: number;
  tall: number;
  /** Where the land meets the sky. */
  horizon: number;
  upright: boolean;
};
/** A wavy ridge, filled down to the bottom of the page. */
function ridge({ c, v }: Scene, y: number, swell: number, length: number, phase: number, color: string) {
  c.beginPath();
  c.moveTo(v.left - 4, v.bottom + 4);
  for (let x = v.left - 4; x <= v.right + 12; x += 12) c.lineTo(x, y + swell * Math.sin(x / length + phase) + swell * 0.45 * Math.sin(x / (length * 0.37) + phase * 2.3));
  c.lineTo(v.right + 12, v.bottom + 4);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
const rise = (x: number, swell: number, length: number, phase: number) =>
  swell * Math.sin(x / length + phase) + swell * 0.45 * Math.sin(x / (length * 0.37) + phase * 2.3);
function sky({ c, k, v, horizon }: Scene) {
  const g = c.createLinearGradient(0, v.top, 0, Math.max(v.top + 1, horizon + 20));
  g.addColorStop(0, k.sky[0]);
  g.addColorStop(0.55, k.sky[1]);
  g.addColorStop(1, k.sky[2]);
  ground(c, v, k.land[2]);
  c.fillStyle = g;
  c.fillRect(v.left - 2, v.top - 2, v.right - v.left + 4, horizon + 60 - v.top);
}
function stars({ c, v, d, wide, horizon }: Scene, n: number, color = '#eef7dc') {
  for (let i = 0; i < n; i++) {
    const x = v.left + d() * wide,
      y = v.top + d() * (horizon - v.top) * 0.92,
      r = 0.8 + d();
    if (i % 9) oval(c, x, y, r, r, color + 'b8');
    else gleam(c, x, y, 5, color);
  }
}
/** A cut-paper bush: lobes in shade, lobes in light, a few leaves. */
function bush({ c, d }: Scene, x: number, y: number, r: number, dark: string, face: string, light: string) {
  const lobes = Array.from({ length: 6 }, (_, i) => {
    const a = Math.PI + (i * Math.PI) / 5;
    return [x + r * 0.72 * Math.cos(a), y + r * 0.5 * Math.sin(a), r * (0.42 + d() * 0.14)] as const;
  });
  for (const [u, w, q] of lobes) oval(c, u, w + r * 0.12, q + r * 0.07, q + r * 0.07, dark);
  oval(c, x, y + r * 0.1, r * 0.95, r * 0.56, dark);
  for (const [u, w, q] of lobes) oval(c, u, w, q, q, face);
  oval(c, x, y, r * 0.86, r * 0.5, face);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.05 + d() * 0.9),
      q = r * (0.25 + d() * 0.62),
      lean = d() * 1.6 - 0.8;
    oval(c, x + q * Math.cos(a), y + q * 0.8 * Math.sin(a), r * 0.07, r * 0.16, i % 3 ? light : dark, undefined, 0, lean);
  }
}
/** Plants from the horizon to the reader's feet, larger as they come nearer. */
function plant(q: Scene, from: number, gap: number, draw: (x: number, y: number, s: number, near: number) => void) {
  const { v, d } = q;
  for (let y = from; y < v.bottom + 40; ) {
    const near = (y - q.horizon) / Math.max(1, v.bottom - q.horizon),
      s = 0.75 + near * 1.15;
    for (let x = v.left - 10 + d() * gap * s; x < v.right + 20; x += gap * s * (0.75 + d() * 0.55)) {
      const u = y + d() * 14 * s;
      if (!hidden(x, u, 26 * s)) draw(x, u, s, near);
    }
    y += gap * 0.62 * s;
  }
}
/** Nobody would see it: it stands wholly behind the field. */
const hidden = (x: number, y: number, r: number) => x - r > 0 && x + r < SIDE && y - 2 * r > 0 && y + r < SIDE;
/** Good places for one large thing on the horizon and one or two at the reader's feet. */
function places({ v, horizon, upright }: Scene) {
  const west = v.left * 0.52,
    east = SIDE + (v.right - SIDE) * 0.5,
    below = v.bottom - SIDE;
  return upright
    ? { far: [[118, horizon], [414, horizon]], near: [[92, SIDE + below * 0.5], [430, SIDE + below * 0.56]], size: Math.min(1.5, 0.6 + below / 420) }
    : { far: [[west, horizon], [east, horizon]], near: [[west, v.bottom - 62], [east, v.bottom - 62]], size: Math.min(1.8, 0.7 + -v.left / 260) };
}

const scenes: Record<Look['twist'], (q: Scene) => void> = {
  garden(q) {
    const { c, k, v, d, horizon, upright, wide } = q;
    sky(q);
    stars(q, 60);
    const mx = upright ? v.left + wide * 0.66 : v.left * 0.45,
      my = v.top + (horizon - v.top) * (upright ? 0.4 : 0.34);
    for (const [r, a] of [[84, '0e'], [60, '16'], [42, '20']] as const) oval(c, mx, my, r, r, '#fff0b4' + a);
    crescent(c, mx, my, 27, '#fff4d2');
    ridge(q, horizon - 26, 16, 92, 1.4, '#1b5563');
    // Poplars and round crowns along the far wall.
    for (let x = v.left - 10; x < v.right + 20; x += 17 + d() * 15) {
      const y = horizon + 2 + rise(x, 9, 70, 0.4),
        h = 24 + d() * 38;
      if (d() < 0.45) curve(c, '#14474f', x, y + 8, x - 11, y - 6, x - 8, y - h, x, y - h - 15, x + 8, y - h, x + 11, y - 6, x, y + 8);
      else oval(c, x, y - 10, 13 + d() * 8, 17 + d() * 9, d() < 0.5 ? '#14474f' : '#185560');
    }
    const { far, near, size } = places(q);
    // A little summerhouse with its lamps lit.
    at(c, far[0][0], horizon + 9, upright ? 1 : 1.5, () => {
      oval(c, 0, -24, 46, 36, '#ffd67518');
      for (const x of [-19, -7, 7, 19]) box(c, x - 2, -30, 4, 32, 1, '#dcd3b4');
      box(c, -24, -1, 48, 6, 2, '#b9b59d');
      curve(c, '#e2735a', -27, -29, -20, -44, -8, -52, 0, -54, 8, -52, 20, -44, 27, -29);
      curve(c, '#ff9b78', -21, -31, -16, -42, -7, -49, -2, -51, -6, -44, -9, -38, -10, -31);
      line(c, '#dcd3b4', 2, 0, -54, 0, -61);
      for (const x of [-13, 0, 13]) oval(c, x, -21, 3, 3.6, '#ffe08a');
    });
    ridge(q, horizon + 12, 7, 84, 2.2, k.land[0]);
    ridge(q, horizon + 34, 9, 120, 0.3, k.land[1]);
    // Mown in stripes, wider as they come nearer.
    for (let y = horizon + 58, i = 0; y < v.bottom + 20; i++) {
      ridge(q, y, 9 + i, 120 + i * 12, 0.3 + i * 0.5, i % 2 ? '#17524f' : '#1c5f58');
      y += 34 + i * 7;
    }
    if (upright) {
      // Stepping stones from the garden gate down to the reader.
      const steps = Math.floor((v.bottom - SIDE) / 30);
      for (let i = 0; i < steps; i++) {
        const y = SIDE + 26 + i * 31 + i * i * 0.6,
          x = 262 + 52 * Math.sin(i * 0.62);
        oval(c, x, y + 4, 25 + i * 1.7, 9 + i * 0.7, '#08262c');
        oval(c, x, y, 25 + i * 1.7, 9 + i * 0.7, '#5f7f86');
        oval(c, x - 5, y - 2, 13 + i, 3.4 + i * 0.3, '#7f9c9c');
      }
    }
    plant(q, horizon + 40, 58, (x, y, s, n) => {
      if (upright && y > SIDE && Math.abs(x - 262 - 52 * Math.sin((y - SIDE - 26) / 52)) < 44 * s) return;
      const roll = d();
      if (roll < 0.36) bush(q, x, y, 26 * s, '#0d3a3e', '#267c6c', '#69bd96');
      else if (roll < 0.52) bush(q, x, y, 23 * s, '#0d3a3e', '#2f8f72', '#f5a3a0');
      else if (roll < 0.72) at(c, x, y, s * 1.05, () => foxglove(c, n < 0.5 || d() < 0.6 ? '#ff8f9f' : '#ffd2a6', '#b04a66'));
      else if (roll < 0.84) at(c, x, y, s * 0.95, () => toadstool(c));
      else at(c, x, y, s * 1.1, () => tuft(c, '#23735f', '#69bd96'));
    });
    at(c, near[0][0], near[0][1], size * 1.5, () => topiary(c, '#0f4446', '#2a8571', '#7ccb9b'));
    at(c, near[1][0], near[1][1], size * 1.6, () => lamp(c));
  },

  tunnels(q) {
    const { c, k, v, d, wide, tall, upright } = q;
    // Under the hill: no sky, only earth in layers.
    ground(c, v, k.land[1]);
    const bands = ['#241009', '#3a2014', '#4b2a19', '#57341f', '#4a2a1a', '#3a2015', '#2a160e'];
    for (const [i, color] of bands.entries()) {
      const y = v.top + (tall * i) / bands.length;
      if (i) ridge(q, y, 10, 120 - i * 7, i * 1.9, color);
      else ground(c, v, color);
    }
    for (let i = 0; i < 130; i++) {
      const x = v.left + d() * wide,
        y = v.top + d() * tall,
        r = 1.6 + d() * 4;
      if (!hidden(x, y, r)) oval(c, x, y, r, r * 0.7, i % 3 ? '#7a5236a0' : '#1c0f0a90', undefined, 0, d());
    }
    // Roots of the great tree reach down and take the maze in their arms.
    const root = (x: number, y: number, bend: number, long: number, w: number) => {
      const tip = [x + bend, y + long * 0.35, x - bend * 0.5, y + long * 0.65, x + bend * 0.7, y + long] as const;
      strand(c, '#1b0d09', w + 6, x, y, ...tip);
      strand(c, '#7d4f2c', w, x, y, ...tip);
      strand(c, '#a9713f', w * 0.42, x - w * 0.18, y, x + bend - w * 0.18, y + long * 0.35, x - bend * 0.5 - w * 0.18, y + long * 0.65, x + bend * 0.7, y + long);
      for (const f of [0.35, 0.6]) {
        const px = x + bend * f * 0.8,
          py = y + long * f,
          side = bend > 0 ? 1 : -1;
        strand(c, '#1b0d09', w * 0.42 + 4, px, py, px + side * 30, py + 8, px + side * 44, py + 34, px + side * 70, py + 38);
        strand(c, '#8f5c34', w * 0.42, px, py, px + side * 30, py + 8, px + side * 44, py + 34, px + side * 70, py + 38);
      }
    };
    const { near, size } = places(q);
    if (upright) {
      const top = v.top - 10,
        room = -v.top;
      for (const [x, bend, w, long] of [[30, -46, 24, 1.1], [150, 62, 20, 0.8], [262, -34, 34, 0.98], [372, 48, 19, 0.74], [496, 40, 26, 1.1]]) root(x, top, bend, room * long, w * Math.min(1, room / 170));
      const below = v.bottom - SIDE;
      if (below > 120) for (const [x, bend, w] of [[-6, 60, 26], [524, -72, 28], [210, 40, 12]]) root(x, SIDE - 20, bend, below * 0.62, w);
    } else for (const [x, bend, w, long] of [[v.left * 0.86, 46, 26, 0.78], [v.left * 0.3, -40, 17, 0.42], [SIDE - v.left * 0.22, 36, 19, 0.46], [SIDE - v.left * 0.8, -46, 27, 0.74]]) root(x, v.top - 10, bend, tall * long, w);
    // Glow-worms let down their threads.
    for (let i = 0; i < 26; i++) {
      const x = v.left + 12 + d() * (wide - 24),
        drop = 24 + d() * (upright ? Math.max(30, -v.top * 0.72) : tall * 0.5);
      if (hidden(x, v.top + drop, 4)) continue;
      line(c, '#8ff0da55', 1, x, v.top, x, v.top + drop);
      oval(c, x, v.top + drop, 8, 8, '#6ff0d42a');
      oval(c, x, v.top + drop, 2.6, 3.4, '#b6ffec');
    }
    plant(q, v.top + tall * 0.28, 92, (x, y, s) => {
      const roll = d();
      if (roll < 0.34) at(c, x, y, s * 0.95, () => fungus(c));
      else if (roll < 0.56) at(c, x, y, s * 1.1, () => pebble(c, d() < 0.5 ? '#8b6a52' : '#6f6a72', '#b89272'));
      else if (roll < 0.66) at(c, x, y, s * 0.9, () => shell(c), d() * 2);
      else if (roll < 0.8) at(c, x, y, s * 0.8, () => toadstool(c, '#e8a552', '#9c5d2c'));
    });
    // Neighbours are at home.
    at(c, near[0][0], near[0][1], size * 2.5, () => burrow(c));
    at(c, near[1][0], near[1][1] + 14, size * 2.05, () => burrow(c, '#c4553c', '#d9a35f'));
    at(c, near[0][0] + 52 * size, near[0][1] + 6, size * 1.2, () => lamp(c, '#a9764a', '#6b3f24'));
    if (!upright) at(c, near[1][0], v.top + tall * 0.55, size * 1.5, () => burrow(c, '#4a7fa0', '#c98d52'));
  },

  gates(q) {
    const { c, k, v, d, wide, horizon, upright } = q;
    sky(q);
    const sx = upright ? 300 : SIDE - v.left * 0.42;
    for (const [r, a] of [[118, '22'], [88, '30'], [62, '48']] as const) oval(c, sx, horizon - 14, r, r, '#ffd9a0' + a);
    oval(c, sx, horizon - 14, 42, 42, '#fff0c4');
    for (let i = 0; i < 9; i++) {
      const x = v.left + d() * wide,
        y = v.top + (horizon - v.top) * (0.18 + d() * 0.66),
        w = 34 + d() * 60;
      for (const [dx, dy, f] of [[0, 0, 1], [w * 0.4, -5, 0.55], [-w * 0.3, 5, 0.6]]) box(c, x + dx - (w * f) / 2, y + dy, w * f, 5, 2.5, i % 2 ? '#ffc79a66' : '#e98f8666');
    }
    ridge(q, horizon - 10, 12, 100, 0.6, '#8f4a63');
    const { far, near, size } = places(q);
    at(c, far[0][0], horizon + 14, upright ? Math.min(1.15, 0.4 - v.top / 300) : 1.5, () => windmill(c, '#4f2a48', '#ffd9b0', '#ffd880', 0.42));
    at(c, far[1][0] + (upright ? 40 : 10), horizon + 10, upright ? 0.62 : 0.8, () => windmill(c, '#6b3a56', '#f0b79c', '#ffd880', 0.9));
    ridge(q, horizon + 8, 8, 80, 2.1, k.land[0]);
    for (let x = v.left; x < v.right + 10; x += 26 + d() * 20) {
      const y = horizon + 10 + rise(x, 8, 80, 2.1);
      curve(c, '#5a3150', x, y + 6, x - 9, y - 4, x - 6, y - 26, x, y - 38, x + 6, y - 26, x + 9, y - 4, x, y + 6);
    }
    // Brick terraces step down to the reader, each with its row of pots and wheels.
    let y = horizon + 26;
    for (let row = 0; y < v.bottom + 10; row++) {
      const near01 = Math.min(1, (y - horizon) / (v.bottom - horizon)),
        s = 0.8 + near01 * 0.95,
        tread = 20 * s,
        riser = 40 * s,
        base = ['#b8604f', '#a5524a', '#8f4644', '#7a3a3f', '#642f39'][Math.min(4, Math.floor(near01 * 5))];
      box(c, v.left - 4, y, wide + 8, tread, 0, '#ecb089');
      box(c, v.left - 4, y + tread * 0.62, wide + 8, tread * 0.4, 0, '#c98067');
      box(c, v.left - 4, y + tread, wide + 8, riser + 2, 0, base);
      for (let r = 0; r < 3; r++)
        for (let x = v.left - 30 * s + ((r + row) % 2) * 15 * s; x < v.right; x += 30 * s) {
          const u = y + tread + 2 + (r * riser) / 3;
          if (hidden(x + 14 * s, u, 18 * s)) continue;
          box(c, x + 1, u, 28 * s, riser / 3 - 2.4, 2.5, d() < 0.25 ? '#e0977438' : '#2a162224');
        }
      box(c, v.left - 4, y + tread, wide + 8, 5 * s, 0, '#2a16224a');
      for (let x = v.left + 10 + d() * 60; x < v.right; x += (70 + d() * 60) * s) {
        const roll = d(),
          foot = y + tread * 0.6;
        if (hidden(x, foot, 24 * s)) continue;
        if (roll < 0.34) at(c, x, foot, s, () => topiary(c, '#2f5c4c', '#4f8d68', '#92c99b', '#e5a94a'));
        else if (roll < 0.62) at(c, x, foot - 15 * s, s, () => cog(c, 16, 9));
        else if (roll < 0.8) at(c, x, foot, s * 0.9, () => lamp(c, '#e5a94a', '#8d5528'));
        else for (let j = 0; j < 6; j++) oval(c, x + (j - 3) * 9 * s, y + tread + 5 + (j % 3) * 8 * s, 7 * s, 5 * s, j % 2 ? '#4f8d68' : '#79b78a', '#2c4f45', 1, j);
      }
      y += tread + riser;
    }
    const big = upright ? size * 3 : size * 2.5;
    at(c, near[0][0], near[0][1], big, () => cog(c, 16, 10));
    at(c, near[0][0] + 23.5 * big, near[0][1] + 13 * big, big * 0.72, () => cog(c, 16, 8, '#c98a4e', '#6f3d2a'), 0.2);
    at(c, near[1][0], near[1][1] + (upright ? 20 : 0), big * 0.86, () => clock(c, 0.86));
  },

  buds(q) {
    const { c, v, d, wide, horizon, upright } = q;
    sky(q);
    const sx = upright ? 356 : v.left * 0.46;
    for (const [r, a] of [[128, '2c'], [96, '3c'], [70, '5a']] as const) oval(c, sx, horizon, r, r, '#fff6da' + a);
    oval(c, sx, horizon, 50, 50, '#fffbea');
    for (let i = 0; i < 6; i++) {
      const x = v.left + ((i + 0.3 + d() * 0.4) * wide) / 6,
        y = v.top + (horizon - v.top) * (0.16 + d() * 0.5),
        r = 13 + d() * 12;
      for (const [dx, dy, f] of [[-1.3, 0.25, 0.7], [0, -0.2, 1], [1.2, 0.2, 0.78]]) oval(c, x + dx * r, y + dy * r, r * f, r * f * 0.82, '#ffffff94');
      box(c, x - 2 * r, y + 0.3 * r, 4 * r, 0.6 * r, 0.3 * r, '#ffffff94');
    }
    // Hills under a patchwork quilt, hemmed with running stitches.
    const cloths = ['#b9d8c4', '#f2cfc6', '#a5cfc4', '#dce9c0', '#8fc0b8', '#f6dcb8', '#7fb3a9', '#d5dcef', '#6fa59f', '#e9bfbf', '#5c9793', '#bcd6b0', '#4e8a89', '#c7a9ae', '#457d80'];
    let y = horizon - 14;
    for (let i = 0; y < v.bottom + 20; i++) {
      const swell = 9 + i * 1.7,
        long = 74 + i * 9,
        phase = i * 2.4,
        step = 26 + i * 4.6;
      ridge(q, y + 3, swell, long, phase, '#2f646c40');
      ridge(q, y, swell, long, phase, cloths[i % cloths.length]);
      c.setLineDash([7, 6]);
      for (const lift of [6, step * 0.62]) {
        c.beginPath();
        for (let x = v.left; x <= v.right + 8; x += 8) c.lineTo(x, y + lift + rise(x, swell, long, phase));
        c.strokeStyle = lift === 6 ? '#fffbe6c8' : '#ffffff50';
        c.lineWidth = 2;
        c.stroke();
      }
      for (let x = v.left + ((i * 37) % 60); x < v.right + 40; x += 84 + i * 5) {
        const top = y + rise(x, swell, long, phase) + 6;
        if (!hidden(x, top, 10)) line(c, '#fffbe690', 2, x, top, x - 9, top + step);
      }
      c.setLineDash([]);
      for (let x = v.left + d() * 40; x < v.right; x += (46 + d() * 52) * (1 + i * 0.07)) {
        const foot = y + rise(x, swell, long, phase) + 12 + d() * 8,
          s = 0.55 + i * 0.085,
          roll = d();
        if (hidden(x, foot, 30 * s)) continue;
        if (roll < 0.36) at(c, x, foot, s, () => snowdrop(c));
        else if (roll < 0.62) at(c, x, foot, s * 0.9, () => sleeper(c, ['#f58ba6', '#ffd48e', '#b7a8e2'][Math.floor(d() * 3)], ['#cf5f86', '#e0a254', '#8a79c4'][i % 3]));
        else if (roll < 0.8) at(c, x, foot - 5, s * 1.1, () => starflower(c, '#ffffff', '#ffd36b'));
        else at(c, x, foot, s, () => tuft(c, '#4f9079', '#8cc7a0'));
      }
      y += step;
    }
    const { near, size } = places(q);
    at(c, near[0][0], near[0][1] + 40, size * 2.7, () => sleeper(c), -0.06);
    at(c, near[1][0], near[1][1] + 44, size * 2.3, () => sleeper(c, '#ffd48e', '#e0a254'), 0.07);
    for (const [x, y0, w] of [[0.2, 0.3, 190], [0.75, 0.55, 240], [0.3, 0.86, 210]]) oval(c, v.left + wide * x, v.top + (v.bottom - v.top) * y0, w, 13, '#ffffff2e');
  },

  dark(q) {
    const { c, k, v, d, wide, tall, horizon, upright } = q;
    sky(q);
    stars(q, 16, '#9fb4d8');
    const mx = upright ? 150 : SIDE - v.left * 0.5,
      my = v.top + (horizon - v.top) * 0.5;
    for (const [r, a] of [[90, '12'], [62, '1c']] as const) oval(c, mx, my, r, r, '#b9d0f2' + a);
    oval(c, mx, my, 34, 34, '#d6e2f4');
    oval(c, mx - 9, my - 8, 7, 6, '#b4c6e0');
    oval(c, mx + 11, my + 7, 5, 4, '#b4c6e0');
    ridge(q, horizon + 6, 9, 90, 1.1, '#152238');
    // Bare trees, one row behind another, all elbows.
    const tree = (x: number, foot: number, h: number, w: number, color: string, edge: string) => {
      const lean = (d() - 0.5) * w * 1.4;
      curve(c, color, x - w, foot + 8, x - w * 0.4, foot - h * 0.3, x - w * 0.5 + lean, foot - h * 0.7, x - w * 0.24 + lean, foot - h, x + w * 0.24 + lean, foot - h, x + w * 0.24 + lean, foot - h, x + w * 0.24 + lean, foot - h, x + w * 0.5 + lean, foot - h * 0.6, x + w * 0.4, foot - h * 0.3, x + w, foot + 8);
      strand(c, edge, 1.6, x - w * 0.5, foot - 4, x - w * 0.24, foot - h * 0.3, x - w * 0.36 + lean, foot - h * 0.7, x - w * 0.14 + lean, foot - h * 0.95);
      for (let i = 0; i < 4; i++) {
        const s = i % 2 ? 1 : -1,
          y = foot - h * (0.42 + i * 0.15),
          long = w * (3 - i * 0.45),
          bx = x + lean * (0.42 + i * 0.15);
        strand(c, color, w * (0.44 - i * 0.07), bx, y, bx + s * long * 0.4, y - w * 0.2, bx + s * long * 0.5, y - w * 1.3, bx + s * long, y - w * 1.5);
        strand(c, color, w * 0.18, bx + s * long * 0.55, y - w * 0.95, bx + s * long * 0.7, y - w * 1.9, bx + s * long * 0.6, y - w * 2.1, bx + s * long * 0.86, y - w * 2.7);
      }
    };
    const back = upright ? Math.max(60, -v.top) : tall * 0.5;
    for (let x = v.left; x < v.right + 20; x += 38 + d() * 26) tree(x, horizon + 26, back * (0.44 + d() * 0.24), 5 + d() * 3, '#1b2a45', '#2c4166');
    ridge(q, horizon + 20, 8, 76, 2.4, '#111c30');
    for (let x = v.left - 20; x < v.right + 40; x += 88 + d() * 60) tree(x, horizon + 52, back * (0.8 + d() * 0.34), 11 + d() * 5, '#0d1626', '#22355a');
    ridge(q, horizon + 44, 8, 110, 0.7, k.land[1]);
    // Eyes. They only watch.
    for (let i = 0; i < 22; i++) {
      const x = v.left + d() * wide,
        y = horizon - back * 0.3 + d() * (v.bottom - horizon + back * 0.2),
        s = 1.6 + d() * 1.6;
      if (hidden(x, y, 14)) continue;
      const color = ['#ffd25e', '#a9c6e6', '#ff9f6e'][Math.floor(d() * 3)];
      for (const e of [-1, 1]) oval(c, x + e * s * 2, y, s * 1.3, s * 1.4, color), oval(c, x + e * s * 2, y, s * 0.36, s * 1.1, '#060b17');
    }
    // A still pool, holding what light there is.
    if (upright && v.bottom - SIDE > 120) {
      const py = SIDE + (v.bottom - SIDE) * 0.52;
      oval(c, 268, py, 300, 92, '#0a1322');
      oval(c, 268, py + 3, 288, 84, '#142643');
      for (let i = 0; i < 15; i++) {
        const w = 14 + d() * 44;
        const x = 40 + d() * 440,
          y = py - 52 + d() * 108;
        line(c, i % 4 ? '#35557a70' : '#a9c6e650', 1.8, x, y, x + w, y);
      }
      for (const [x, y, r] of [[120, -16, 30], [212, 34, 22], [404, 8, 34], [332, -40, 18]]) {
        oval(c, x, py + y + 3, r, r * 0.36, '#0a1322');
        oval(c, x, py + y, r, r * 0.36, '#2f5a68');
        poly(c, '#142643', x, py + y, x + r * 0.9, py + y - r * 0.3, x + r, py + y + r * 0.04);
        if (r > 25) at(c, x - 4, py + y, r / 30, () => (r > 32 ? candle(c) : starflower(c, '#a9bfe6', '#ffd38a')));
      }
    }
    plant(q, horizon + 60, 78, (x, y, s) => {
      const roll = d();
      if (upright && Math.abs(y - SIDE - (v.bottom - SIDE) * 0.52) < 92 && y > SIDE) return;
      if (roll < 0.4) bush(q, x, y, 25 * s, '#050a14', '#0f1b30', '#28406a');
      else if (roll < 0.58) at(c, x, y, s, () => candle(c));
      else if (roll < 0.7) at(c, x, y, s * 0.9, () => fungus(c, '#b8c8ff', '#4c5f9c'));
      else at(c, x, y, s, () => tuft(c, '#0f1b30', '#29426c'));
    });
    const { near, size } = places(q);
    const perch = (x: number, y: number, s: number) => {
      strand(c, '#0a1220', 9 * s, x - 60 * s, y + 6 * s, x - 20 * s, y + 2 * s, x + 14 * s, y + 8 * s, x + 56 * s, y - 2 * s);
      at(c, x, y + 2 * s, s * 1.5, () => owl(c));
    };
    if (upright) {
      if (v.top < -140) perch(420, horizon - 34, 1.05);
      at(c, near[0][0] - 30, v.bottom - 76, size * 1.7, () => candle(c));
    } else {
      perch(near[0][0], v.top + tall * 0.4, 1.3);
      at(c, near[0][0], near[0][1], size * 1.6, () => candle(c));
      at(c, near[1][0] + 34, near[1][1], size * 1.4, () => candle(c));
      perch(near[1][0], v.top + tall * 0.66, 1.1);
    }
  },

  starfall(q) {
    const { c, k, v, d, wide, horizon, upright } = q;
    sky(q);
    stars(q, 90, '#e6fbff');
    // Curtains of northern light: many thin slips of paper, side by side.
    const high = horizon - v.top;
    for (const [color, base, swing, long, phase] of [['80,240,184', 0.5, 0.1, 82, 0.4], ['255,130,180', 0.36, 0.09, 64, 2.1], ['110,214,255', 0.68, 0.08, 96, 4]] as const)
      for (let x = v.left - 6; x < v.right + 6; x += 6) {
        const y = v.top + high * (base + swing * Math.sin(x / long + phase) + swing * 0.5 * Math.sin(x / 23 + phase)),
          tall = high * (0.3 + 0.12 * Math.sin(x / 31 + phase * 2)),
          g = c.createLinearGradient(0, y - tall, 0, y);
        g.addColorStop(0, `rgba(${color},0)`);
        g.addColorStop(0.86, `rgba(${color},.42)`);
        g.addColorStop(1, `rgba(${color},0)`);
        c.fillStyle = g;
        c.fillRect(x, y - tall, 5.2, tall);
      }
    const comet = (x: number, y: number, s: number) => {
      poly(c, '#ffffff22', x, y - 4 * s, x + 96 * s, y - 60 * s, x + 3 * s, y + 4 * s);
      poly(c, '#fff3b866', x, y - 2.4 * s, x + 62 * s, y - 38 * s, x + 2 * s, y + 2.4 * s);
      gleam(c, x, y, 10 * s, '#fff8d8');
    };
    const { far, near, size } = places(q);
    comet(upright ? 92 : far[0][0] - 20, v.top + high * 0.36, upright ? 1 : 1.3);
    comet(upright ? 392 : far[1][0] + 6, v.top + high * 0.58, 0.8);
    // Folded-paper mountains, a lit side and a shaded one.
    for (const [n, h, lit, dim, drop] of [[7, 0.5, '#5fa3b3', '#2b6079', 6], [6, 0.36, '#d6f0f2', '#4a8ea6', 22]] as const) {
      const peak = Math.min(120, high * h + 18),
        gap = wide / (n - 1);
      for (let i = -1; i <= n; i++) {
        const x = v.left + i * gap + (d() - 0.5) * gap * 0.5,
          y = horizon + drop,
          t = peak * (0.66 + d() * 0.5),
          w = gap * 0.86;
        poly(c, dim, x - w, y + 30, x, y - t, x + w, y + 30);
        poly(c, lit, x, y - t, x - w * 0.52, y - t * 0.44, x - w * 0.22, y - t * 0.52, x - w * 0.12, y - t * 0.2, x + w * 0.08, y - t * 0.5, x + w * 0.1, y - t * 0.74);
      }
    }
    ridge(q, horizon + 22, 9, 90, 0.8, k.land[0]);
    ridge(q, horizon + 24, 9, 90, 0.8, '#3b8295');
    let y = horizon + 54;
    for (let i = 0; y < v.bottom + 10; i++) {
      const color = ['#458fa2', '#3b8399', '#33778f', '#2c6b84', '#265f79', '#21546d'][Math.min(5, i)];
      ridge(q, y - 4, 12, 116 - i * 8, i * 1.7 + 1, '#8fd3df5c');
      ridge(q, y, 12, 116 - i * 8, i * 1.7 + 1, color);
      y += 62 + i * 9;
    }
    const fir = (x: number, foot: number, s: number) =>
      at(c, x, foot, s, () => {
        box(c, -3, -8, 6, 12, 1, '#0c2636');
        for (const [w, b, t] of [[19, -4, -30], [15, -20, -45], [10, -36, -60]]) {
          poly(c, '#0f3a4c', -w - 2, b + 2, 0, t - 3, w + 2, b + 2);
          poly(c, '#2a7a7c', -w, b, 0, t, w, b);
          poly(c, '#c9eef0', 0, t, -w * 0.62, b - 9, -w * 0.3, b - 11, -w * 0.12, b - 6, w * 0.16, b - 13, w * 0.3, b - 12);
        }
      });
    plant(q, horizon + 44, 74, (x, foot, s) => {
      const roll = d();
      if (roll < 0.3) fir(x, foot, s * 0.95);
      else if (roll < 0.52) at(c, x, foot, s * 0.9, () => crystal(c));
      else if (roll < 0.74) at(c, x, foot, s, () => starflower(c, d() < 0.6 ? '#ff7fae' : '#ffd98a'));
      else gleam(c, x, foot, 4 * s, '#e6fbffa0');
    });
    at(c, near[0][0], near[0][1] + 16, size * 2.5, () => crystal(c));
    at(c, near[1][0], near[1][1] + 10, size * 1.6, () => lamp(c, '#a8dbe4', '#3d7f98', '#ffe6a0'));
  },
};

/** Seat the hedge in its land: a lit far edge, a near face as thick as the ones inside, and shade. */
function seat(c: Ink, k: Look) {
  for (const [grow, a] of [[22, 0.16], [13, 0.24], [6, 0.34]] as const) box(c, -grow, -grow * 0.35, SIDE + 2 * grow, SIDE + 12 + grow * 1.5, 10 + grow, `rgba(${k.veil},${a})`);
  box(c, -6, -6, SIDE + 12, SIDE + 22, 9, k.ink);
  box(c, -4, 20, SIDE + 8, SIDE - 6, 7, k.side);
  box(c, -4, -4, SIDE + 8, SIDE, 7, k.rim);
  box(c, -4, -1.8, SIDE + 8, SIDE - 2, 7, k.top);
  for (let x = 2; x < SIDE; x += 13) line(c, k.ink + '70', 2, x, SIDE + 3, x - 2, SIDE + 12);
}
/** Paint the land around maze `m`. The page `v` may be any shape. */
export function land(c: Ink, m: Maze, v: Outlook) {
  const wide = v.right - v.left,
    tall = v.bottom - v.top,
    upright = tall > wide,
    k = look[m.group];
  const q: Scene = { c, k, v, d: sow(97 + m.group * 31), wide, tall, upright, horizon: upright ? v.top * 0.34 : v.top + tall * 0.44 };
  c.lineJoin = 'round';
  scenes[k.twist](q);
  dusk(c, v, SIDE, SIDE, k.veil, k.twist === 'buds' ? 0.06 : 0.3);
  seat(c, k);
}
/** The same land as a small picture `w` by `h`, for the maze map: only its far half. */
export function postcard(c: Ink, group: number, w: number, h: number) {
  const k = look[group],
    v = { left: -8, top: -h, right: w - 8, bottom: 40 };
  c.save();
  c.translate(8, h);
  scenes[k.twist]({ c, k, v, d: sow(97 + group * 31), wide: w, tall: h + 40, upright: true, horizon: -h * 0.34 });
  c.restore();
}
