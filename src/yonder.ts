import type { Outlook } from './contract';
import { box, gleam, gold, ivory, line, oval, pine, poly, type Ink } from './action/kit';
import { crescent, dusk, outside, sow } from './surround';

// What lies past the edge of the older boards. Each one is painted in its own
// board's coordinates and inks, and never carries anything a player has to read.

function fade(c: Ink, from: number, to: number, ...inks: string[]) {
  const g = c.createLinearGradient(0, from, 0, to);
  inks.forEach((ink, i) => g.addColorStop(i / (inks.length - 1), ink));
  return g;
}
function fill(c: Ink, v: Outlook, y: number, end: number, ink: string | CanvasGradient) {
  c.fillStyle = ink;
  c.fillRect(v.left - 2, y, v.right - v.left + 4, end - y);
}
function bloom(c: Ink, x: number, y: number, r: number, ink: string, eye = '#fff1c2') {
  for (let i = 0; i < 5; i++) oval(c, x + r * Math.sin(i * 1.257), y + r * Math.cos(i * 1.257), r * 0.72, r * 0.72, ink);
  oval(c, x, y, r * 0.55, r * 0.55, eye);
}

/** Lamp Lanes: paper lanterns let go into the night, and a still pond past the last bed. */
export function lampside(c: Ink, v: Outlook) {
  const wide = v.right - v.left,
    d = sow(208);
  fill(c, v, v.top - 2, 1, fade(c, Math.min(v.top, -1), 0, '#0a1530', '#122544'));
  fill(c, v, 0, 90, fade(c, 0, 82, '#122544', '#503d69', '#f6a47e'));
  fill(c, v, 80, v.bottom + 2, '#161e34');
  if (v.top < -4) {
    for (let i = 0; i < 90; i++) {
      const r = 0.7 + d() * 1.5;
      oval(c, v.left + d() * wide, v.top * d(), r, r, '#ffe3abb0');
    }
    for (const [x, k, r] of [[96, 0.14, 15], [214, 0.32, 11], [388, 0.2, 13], [505, 0.44, 9], [604, 0.26, 12], [300, 0.56, 7], [150, 0.66, 6], [454, 0.74, 5]] as const) {
      const y = v.top * k;
      const glow = c.createRadialGradient(x, y, 0, x, y, r * 4);
      glow.addColorStop(0, '#ffaf5766');
      glow.addColorStop(1, '#ffaf5700');
      c.fillStyle = glow;
      c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
      poly(c, '#e8683f', x - r * 0.8, y + r, x - r, y - r * 0.4, x - r * 0.6, y - r * 1.2, x + r * 0.6, y - r * 1.2, x + r, y - r * 0.4, x + r * 0.8, y + r);
      poly(c, '#ffb765', x - r * 0.45, y + r, x - r * 0.55, y - r * 0.4, x - r * 0.3, y - r * 1.2, x + r * 0.3, y - r * 1.2, x + r * 0.55, y - r * 0.4, x + r * 0.45, y + r);
      line(c, '#7a2d33', 1.4, x - r * 0.8, y + r, x + r * 0.8, y + r);
    }
  }
  if (v.left < -2 || v.right > 662) {
    // The terraces run on into the dark, unlit and unguarded.
    for (let x = v.left - 40; x < v.right + 60; x += 54) if (x < 20 || x > 640) poly(c, '#1d2945', x - 60, 84, x - 8, 62 + d() * 8, x + 4, 56 + d() * 8, x + 22, 66, x + 70, 84);
    for (let i = 0; i < 4; i++) {
      const y = 73 + i * 101;
      for (const [from, to] of [[v.left - 20, -4], [664, v.right + 20]] as const) {
        box(c, from, y, to - from, 96, 13, '#121b32');
        c.beginPath();
        c.roundRect(from + 3, y + 3, to - from - 6, 90, 11);
        c.fillStyle = fade(c, y, y + 90, '#1b2747', '#2a3159', '#1b2340');
        c.fill();
        for (let x = from + 6; x < to; x += 13 + d() * 7) {
          const h = 11 + d() * 12;
          for (const k of [-1, 1]) oval(c, x + k * 5, y + 88 - h * 0.4, 5, h * 0.8, k < 0 ? '#2c4a69' : '#24385a', undefined, 0, k * 0.55);
          if (d() > 0.6) bloom(c, x, y + 70 + d() * 8, 4, ['#ffcf57', '#ff8a70', '#b9a0ee'][Math.floor(d() * 3)]);
        }
      }
    }
  }
  const low = v.bottom - 475;
  if (low < 140) {
    if (low > 0) fill(c, v, 474, v.bottom + 2, fade(c, 474, v.bottom, '#161e34', '#0f1629'));
    return dusk(c, v, 660, 475, '8,12,28', 0.5);
  }
  const shore = 475 + Math.min(92, low * 0.24),
    leaves = ['#24385a', '#2c4a69', '#1d5a5c'];
  // One more bed, without a lamp or a lane, then the water.
  for (let x = v.left - 10; x < v.right + 20; x += 15 + d() * 9) {
    const h = 18 + d() * 24;
    for (const k of [-1, 0, 1]) oval(c, x + k * 9, 496 - h * 0.2, 6, h * (k ? 0.8 : 1), leaves[(Math.abs(Math.round(x)) + k + 1) % 3], undefined, 0, k * 0.5);
  }
  fill(c, v, 500, shore, '#131b30');
  for (let x = v.left + 12; x < v.right; x += 44 + d() * 40)
    bloom(c, x, 484 + d() * 12, 4.6, ['#ffcf57', '#ff8a70', '#b9a0ee'][Math.floor(d() * 3)]);
  fill(c, v, shore, v.bottom + 2, fade(c, shore, v.bottom, '#233a63', '#152646', '#0a1428'));
  for (let x = v.left - 20; x < v.right + 40; x += 52 + d() * 30) {
    oval(c, x, shore + 1, 30 + d() * 14, 7 + d() * 6, '#131b30');
    if (d() > 0.4) oval(c, x + 24, shore - 3, 12, 8, '#3b4561');
  }
  // Four lamps up the bank, four long reflections.
  for (const [i, x] of [86, 236, 402, 570].entries()) {
    for (let j = 0; j < 11; j++) {
      const y = shore + 22 + j * 17;
      if (y > v.bottom) break;
      const w = 13 + 6 * Math.sin(j * 2.1 + i) + j * 0.7;
      oval(c, x + 5 * Math.sin(j * 1.7 + i), y, w, 3.4, `rgba(255,${176 - j * 6},98,${0.5 - j * 0.042})`);
    }
  }
  for (let i = 0; i < 34; i++) {
    const x = v.left + d() * wide,
      y = shore + 24 + d() * (low - 40);
    line(c, '#7fa6d82b', 1.6, x, y, x + 20 + d() * 34, y);
  }
  for (const [x, k, r] of [[132, 0.44, 26], [176, 0.49, 18], [548, 0.4, 24], [470, 0.62, 30], [70, 0.72, 32], [336, 0.8, 27], [600, 0.83, 22]] as const) {
    const y = shore + (v.bottom - shore) * k;
    oval(c, x + 2, y + 5, r, r * 0.42, '#0a142880');
    c.beginPath();
    c.ellipse(x, y, r, r * 0.42, 0, 0.5, Math.PI * 2 - 0.1);
    c.lineTo(x, y);
    c.fillStyle = '#2b6a63';
    c.fill();
    line(c, '#4d9480', 1.4, x - r * 0.7, y - 1, x, y);
    if (r > 25) {
      for (let j = -2; j <= 2; j++) oval(c, x + j * 5, y - 6 + Math.abs(j), 4, 8, '#e9a7c6', undefined, 0, j * 0.42);
      oval(c, x, y - 6, 3, 4, gold);
    }
  }
  for (let i = 0; i < 12; i++) gleam(c, v.left + d() * wide, 500 + d() * low * 0.7, 2 + d() * 2.6, '#ffe59a');
  dusk(c, v, 660, 475, '7,11,26', 0.5);
}

/** Copper Canyon: hot sky over the rim, then dunes and an old ore track below the diggings. */
export function badlands(c: Ink, v: Outlook) {
  const wide = v.right - v.left,
    d = sow(611);
  fill(c, v, v.top - 2, 1, fade(c, Math.min(v.top, -1), 0, '#2b1734', '#653347'));
  fill(c, v, 0, 60, fade(c, 0, 89, '#653347', '#f48353', '#ffbf69'));
  fill(c, v, 48, v.bottom + 2, fade(c, 48, 463, '#eb9d59', '#ffcf82', '#d4773c'));
  if (v.top < -4) {
    for (let i = 0; i < 40; i++) oval(c, v.left + d() * wide, v.top + d() * -v.top * 0.55, 1.1, 1.1, '#ffd9b080');
    for (const [x, k, r] of [[120, 0.2, 110], [470, 0.34, 150], [300, 0.52, 80], [600, 0.62, 90]] as const) {
      const y = v.top * k;
      oval(c, x, y, r, r * 0.075, '#f4835366');
      oval(c, x + r * 0.3, y - r * 0.06, r * 0.55, r * 0.06, '#ffbf6959');
    }
    crescent(c, 92, v.top * 0.4, 17, '#ffe0b0', -0.7);
    for (const [x, k] of [[392, 0.16], [420, 0.22], [366, 0.24]] as const) {
      const y = v.top * k;
      line(c, '#3d1c33', 2.4, x - 12, y - 4, x - 5, y - 6, x, y, x + 5, y - 6, x + 12, y - 4);
    }
  }
  // Beside the board the survey squares and the raiders' road simply carry on.
  for (let i = Math.floor((v.left - 34) / 57); 34 + i * 57 < v.right + 30; i++)
    if (i < 0 || i > 10)
      for (let j = 0; j < 8; j++) box(c, 6 + i * 57, 52 + j * 57, 56, 56, 4, (i + j) % 2 ? '#aa5a2520' : '#ffedb72b');
  if (v.left < -2)
    for (const [ink, w] of [['#b55a32', 39], ['#ed9950', 35], ['#ffdc91', 29]] as const) line(c, ink, w, v.left - 4, 251, 6, 251);
  const low = v.bottom - 510;
  if (low < 140) {
    // Only a sliver shows, behind the home bar. Finish the ground and leave it plain.
    if (low > 0) fill(c, v, 509, v.bottom + 2, fade(c, 509, v.bottom, '#d4773c', '#b1552f'));
    return dusk(c, v, 640, 510, '50,18,26', 0.45);
  }
  fill(c, v, 510, v.bottom + 2, fade(c, 510, v.bottom, '#d4773c', '#a94f33', '#5c2a30'));
  // Wind takes the survey squares apart a few yards out.
  for (let x = 5.5; x < 640; x += 57)
    for (let y = 510; y < 510 + low * 0.3; y += 57)
      if (d() > 0.45 && (Math.round(x / 57) + Math.round(y / 57)) % 2) box(c, x, y, 57, 57, 3, '#e08a4a2e');
  for (const [k, ink, lit] of [[0.24, '#c4693a', '#e9985a'], [0.5, '#9c4a33', '#c76c40'], [0.76, '#74343a', '#9a4a3c']] as const) {
    const y = 510 + low * k;
    c.beginPath();
    c.moveTo(v.left - 4, v.bottom + 4);
    c.lineTo(v.left - 4, y + 18);
    for (let i = 0; i < 4; i++) {
      const a = v.left + (wide * (i + 0.5)) / 4,
        b = v.left + (wide * (i + 1)) / 4;
      c.quadraticCurveTo(a, y + (i % 2 ? 34 : -20) + d() * 12, b, y + (i % 2 ? 4 : 16));
    }
    c.lineTo(v.right + 4, v.bottom + 4);
    c.fillStyle = ink;
    c.fill();
    c.strokeStyle = lit;
    c.lineWidth = 3;
    c.stroke();
    for (let i = 0; i < 9; i++) {
      const x = v.left + d() * wide,
        b = y + 30 + d() * low * 0.14;
      line(c, lit + '66', 2, x, b, x + 26 + d() * 40, b + 2);
    }
  }
  const cactus = (x: number, y: number, s: number) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    oval(c, 9, 1, 22, 5, '#3d1a2380');
    line(c, '#123b3c', 13, 0, 0, 0, -42);
    line(c, '#123b3c', 10, 0, -17, -15, -19, -15, -32);
    line(c, '#123b3c', 10, 0, -12, 15, -15, 15, -29);
    line(c, '#2e7a5c', 8, 0, -2, 0, -41);
    line(c, '#2e7a5c', 5, 0, -17, -15, -19, -15, -31);
    line(c, '#2e7a5c', 5, 0, -12, 15, -15, 15, -28);
    line(c, '#6fb374', 1.8, -2, -6, -2, -40);
    oval(c, 0, -47, 5, 4, '#ff6a4a');
    c.restore();
  };
  c.lineCap = 'round';
  cactus(84, 510 + low * 0.3, 1.1);
  cactus(566, 510 + low * 0.22, 0.86);
  cactus(520, 510 + low * 0.66, 1.4);
  // The ore track, with a cart nobody came back for.
  const y = 510 + low * 0.45;
  for (const side of [-1, 1]) line(c, '#4c2229', 5, v.left - 4, y + side * 8 + 20, 250, y + side * 7, v.right + 4, y + side * 8 + 12);
  for (let x = v.left; x < v.right; x += 26) line(c, '#5e2c2a', 6, x, y + 3 + Math.abs(x - 250) * 0.045, x + 3, y + 21 + Math.abs(x - 250) * 0.03);
  c.save();
  c.translate(262, y - 2);
  poly(c, '#2c1a2a', -38, -34, 38, -34, 28, 6, -28, 6);
  poly(c, '#5f7f86', -34, -31, 34, -31, 25, 2, -25, 2);
  poly(c, '#86a7a4', -34, -31, 34, -31, 32, -24, -32, -24);
  for (const [a, b, r] of [[-20, -36, 10], [-3, -40, 12], [16, -36, 11]] as const) {
    poly(c, '#0c5a5e', a - r, b + 6, a - r * 0.4, b - r, a + r * 0.6, b - r * 0.8, a + r, b + 6);
    poly(c, '#7ff0d8', a - r * 0.5, b + 5, a - r * 0.2, b - r * 0.7, a + r * 0.3, b + 5);
  }
  for (const a of [-17, 17]) {
    oval(c, a, 8, 9, 9, '#2c1a2a');
    oval(c, a, 8, 4, 4, '#d8a05c');
  }
  c.restore();
  for (let i = 0; i < 22; i++) {
    const x = v.left + d() * wide,
      b = 526 + d() * (low - 20),
      r = 3 + d() * 8;
    oval(c, x + 2, b + r * 0.6, r * 1.3, r * 0.5, '#3d1a2366');
    oval(c, x, b, r * 1.2, r * 0.75, '#7c3a35');
    oval(c, x - r * 0.3, b - r * 0.2, r * 0.6, r * 0.35, '#c87346');
  }
  dusk(c, v, 640, 510, '44,16,28', 0.5);
}

/** The bank round the old Coil Creek pool: fern, stone and the odd toadstool. */
export function creekside(c: Ink, v: Outlook) {
  const wide = v.right - v.left,
    tall = v.bottom - v.top,
    d = sow(97);
  c.fillStyle = '#17553f';
  c.fillRect(v.left - 2, v.top - 2, wide + 4, tall + 4);
  for (let i = 0; i < 170; i++) {
    const x = v.left + d() * wide,
      y = v.top + d() * tall,
      r = 40 + d() * 60;
    oval(c, x, y, r, r * 0.55, d() > 0.5 ? '#1d654640' : '#0f403566');
  }
  const spots: [number, number, number][] = [];
  for (let i = 0; i < 620; i++) spots.push([v.left + d() * wide, v.top + d() * tall, d()]);
  spots.sort((a, b) => a[1] - b[1]);
  for (const [x, y, n] of spots) {
    if (!outside(x, y, 960, 720, 26)) continue;
    c.save();
    c.translate(x, y);
    if (n < 0.62) {
      // Ferns, the same leaf as the planted rim.
      const s = 0.7 + n * 1.3;
      c.scale(s, s);
      c.rotate(n * 40);
      for (let j = 0; j < 5; j++) {
        c.rotate(1.257);
        oval(c, 0, -17, 7, 18, '#0b3a30');
        oval(c, 0, -17, 5, 15, n < 0.3 ? '#2f8a4e' : '#5aa945');
        line(c, '#a3d267', 1.4, 0, -4, 0, -28);
      }
    } else if (n < 0.8) {
      const r = 13 + (n - 0.62) * 90;
      oval(c, 4, r * 0.5, r * 1.2, r * 0.6, '#08302a99');
      oval(c, 0, 0, r, r * 0.76, '#4d6a68');
      oval(c, -r * 0.18, -r * 0.2, r * 0.7, r * 0.45, '#86a29a');
      oval(c, r * 0.3, r * 0.25, r * 0.4, r * 0.2, '#3f8a55');
    } else if (n < 0.88) {
      for (const [a, b, r] of [[0, 0, 11], [17, 8, 8]] as const) {
        oval(c, a, b + 7, 4, 8, ivory);
        oval(c, a, b, r, r * 0.68, '#d2452f', pine, 1.6);
        oval(c, a - r * 0.4, b - 1, 2, 1.6, ivory);
        oval(c, a + r * 0.35, b - 2.4, 1.7, 1.4, ivory);
      }
    } else if (n < 0.95) for (const k of [-15, 0, 13]) bloom(c, k, (k * 7) % 11, 5, n < 0.92 ? '#d987bd' : '#ffd45e');
    else {
      oval(c, 6, 16, 40, 22, '#08302a99');
      oval(c, 0, 0, 34, 27, '#5a3426');
      oval(c, 0, -5, 31, 22, '#c98a55');
      for (const r of [22, 14, 6]) oval(c, 0, -5, r, r * 0.7, '#00000000', '#8a5636', 2);
    }
    c.restore();
  }
  // A towpath, worn close to the water on the long sides.
  dusk(c, v, 960, 720, '5,30,28', 0.62);
}

const countries = [
  { sky: ['#1c6f86', '#53b6c8'], field: ['#78ad4f', '#3f7d47', '#1c4f40'], tree: ['#113e3a', '#19614c', '#4f9859'], bloom: ivory },
  { sky: ['#2b6146', '#498448'], field: ['#4e954c', '#2f7050', '#17493f'], tree: ['#122f3a', '#1c504b', '#30806a'], bloom: '#ffd45e' },
  { sky: ['#3a1f27', '#643731'], field: ['#754332', '#5a3130', '#361f28'], tree: ['#3a2430', '#6b4438', '#a8683f'], bloom: '#ffb765' },
  { sky: ['#4a7f95', '#89becc'], field: ['#85b0c4', '#547f9c', '#2b4d68'], tree: ['#123c48', '#3c7f88', '#eef9f4'], bloom: '#ffffff' },
  { sky: ['#6b3d30', '#aa6639'], field: ['#846636', '#5f4a33', '#372f2d'], tree: ['#3d2a2a', '#8a4326', '#e88a34'], bloom: gold },
];
/** Pinewatch: the pass carries on up into the weather and down through the trees. */
export function passes(c: Ink, v: Outlook, map: number, w: number, h: number, sky = false, shade = 0) {
  const look = countries[map] ?? countries[0],
    wide = v.right - v.left,
    d = sow(300 + map),
    [low, mid, lit] = look.tree;
  const fir = (x: number, y: number, s: number) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    oval(c, 8, 1, 24, 6, '#0b262a70');
    for (let i = 0; i < 3; i++) {
      const a = -4 - i * 15,
        k = 1 - i * 0.22;
      poly(c, low, -23 * k, a, 0, a - 40 * k, 23 * k, a, 8 * k, a - 3, 0, a + 4, -8 * k, a - 3);
      poly(c, mid, -17 * k, a - 3, 0, a - 38 * k, 6 * k, a - 10, -2 * k, a - 6);
      poly(c, lit, -15 * k, a - 6, 0, a - 38 * k, -3 * k, a - 15 * k);
    }
    c.restore();
  };
  if (v.top < -4) {
    fill(c, v, v.top - 2, 1, fade(c, v.top, 0, ...look.sky));
    if (sky)
      for (const [x, k, r] of [[0.16, 0.24, 48], [0.62, 0.4, 66], [0.88, 0.7, 40], [0.36, 0.76, 34]] as const) {
        oval(c, v.left + wide * x, v.top * k, r, r * 0.12, '#fff5d6a0');
        oval(c, v.left + wide * x + r * 0.2, v.top * k - r * 0.12, r * 0.4, r * 0.18, '#fff5d6a0');
      }
    else
      for (let y = v.top - 10; y < 16; y += 30)
        for (let x = v.left - 10 + d() * 26; x < v.right + 30; x += 34 + d() * 26) if (y + 8 < 0) fir(x, y + d() * 8, 0.8 + d() * 0.4);
  }
  if (v.bottom > h + 4) {
    const deep = v.bottom - h;
    fill(c, v, h - 1, v.bottom + 2, fade(c, h, v.bottom, ...look.field));
    for (let i = 0; i < 80; i++) {
      const x = v.left + d() * wide,
        y = h + 6 + d() * deep;
      if (i % 6) for (const k of [-1, 1]) oval(c, x + k * 3, y, 2.4, 6, mid + '9c', undefined, 0, k * 0.6);
      else for (let j = 0; j < 4; j++) oval(c, x + 3 * Math.sin(j * 1.57), y + 3 * Math.cos(j * 1.57), 2, 2, look.bloom + 'c0');
    }
    const trees: [number, number, number][] = [];
    for (let i = 0; i < 74; i++) {
      const y = h + 30 + d() * (deep + 40),
        x = v.left + d() * wide;
      // Keep a clearing under the map, so the wood closes in toward the thumbs.
      if (Math.abs(x - (v.left + wide / 2)) < wide * 0.42 * (1 - (y - h) / (deep * 1.25))) continue;
      trees.push([x, y, 0.8 + ((y - h) / deep) * 0.9 + d() * 0.3]);
    }
    trees.sort((a, b) => a[1] - b[1]);
    for (const t of trees) fir(...t);
  }
  // Under a panel of orders the scenery drops back far enough to read small type on it.
  if (shade) fill(c, v, v.top - 2, v.bottom + 2, `rgba(9,40,38,${shade})`);
  dusk(c, v, w, h, '7,34,32', 0.55);
}
