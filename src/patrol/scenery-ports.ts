import { line, oval, poly, type Ink } from '../action/kit';
import { cut, light, slab, tau, tint } from './ink-brush';

// The world is viewed slightly from the south: roofs reveal a slice of wall,
// verticals cast down-right, and all the harbour lights reflect towards camera.
const umber = '#281e29', slate = '#142431', lamp = '#ffdf82';
export function place(c: Ink, x: number, y: number, size: number, angle: number, draw: () => void) {
  c.save(); c.translate(x, y); c.scale(size, size); c.rotate(angle); draw(); c.restore();
}
export function glow(c: Ink, x: number, y: number, r: number) {
  light(c, x, y, r, '#ff8526cb');
  oval(c, x, y, 2, 2, '#fff5a7');
}
function pier(c: Ink, length: number, width: number) {
  const h = width / 2;
  slab(c, '#08132287', 5, -h + 8, length + 4, width);
  slab(c, '#261e28', 0, -h, length, width + 5);
  for (let i = 0; i < length - 3; i += 4) {
    slab(c, i % 12 ? '#855a42' : '#a17451', i, -h, 3.6, width);
    slab(c, '#edbb7787', i, -h, 1, width);
    for (const k of [-1, 1]) slab(c, umber, i + 1, k * (h - 3), 1.2, 1.2);
  }
  for (const k of [-1, 1]) for (let i = length - 3; i > 0; i -= 25) {
    line(c, umber, 5, i, k * h - 3, i, k * h + 4);
    oval(c, i, k * h - 3, 2.6, 2.1, '#d6ab71');
    if (i === length - 3) glow(c, i, k * h - 4, 18);
  }
}
function lodge(c: Ink, w: number, h: number, roof: string) {
  const e = w / 2;
  cut(c, '#0913257d', '', 0, -e, h, e + 7, -h, e + 26, 1, e + 22, h + 32, -e + 18, h + 31);
  slab(c, '#362935', -e + 3, h, w - 6, 15);
  slab(c, '#855442', -e + 4, h + 3, w - 8, 10);
  for (let x = -e + 7; x < e - 7; x += 9) {
    slab(c, slate, x - 1, h + 3, 7, 10);
    slab(c, lamp, x, h + 4, 4, 6);
    slab(c, '#9e4835', x + 2, h + 3, .7, 8);
    light(c, x + 2, h + 7, 12, '#ff973889');
  }
  slab(c, umber, -e - 1, -h - 1, w + 2, 2 * h + 2);
  slab(c, tint(c, 0, -h, 0, h, '#af8e70', roof, '#252939'), -e, -h, w, 2 * h);
  for (let j = -h; j < h; j += 4) {
    slab(c, '#101b336e', -e, j, w, 1);
    for (let x = -e; x < e - 2; x += 6) slab(c, '#140f163d', x + (j % 8 ? 2 : 0), j, .8, 4);
  }
  poly(c, '#19193182', e, -h, e, h, e - 14, -3);
  line(c, '#efaa73', 2, -e, -2, e - 14, -2, e, h);
  line(c, '#382832', 2, -e, h, e, h);
  slab(c, umber, -e + 8, -h - 5, 6, 13);
  slab(c, '#ca875f', -e + 7, -h - 7, 8, 4);
  for (let j = 0; j < 5; j++) oval(c, -e + 11 + j * 3, -h - 12 - j * 4, 3 + j * 2, 4 + j, '#e3dfc134');
}
function boat(c: Ink, sail: boolean) {
  for (let i = 0; i < 4; i++) {
    line(c, '#a6dec87b', 1.8, -8 - i, -5 + i * 4, -16 - i * 3, 14 + i * 6);
    line(c, '#a6dec87b', 1.2, 11 + i * 2, i * 7, 20 + i * 3, 17 + i * 5);
  }
  oval(c, 6, 6, 11, 25, '#061e3070');
  cut(c, '#82523b', '#221e29', 2, 0, -25, 8, -12, 10, 5, 6, 21, -6, 21, -10, 5, -8, -12);
  line(c, '#ffdda0', 2, -6, 18, -9, 2, -7, -10, 0, -23, 7, -10, 9, 2, 6, 18);
  for (let y = -9; y < 18; y += 6) line(c, '#472f25', 1, -6, y, 6, y);
  if (sail) {
    line(c, umber, 2, 0, -18, 0, 12);
    cut(c, '#eed5a0', '#6a4739', 1, -14, -9, -4, -14, 13, -7, 16, 11, -1, 4, -17, 8);
    poly(c, '#a04433', -8, -12, -3, -14, -2, 4, -10, 6);
    line(c, '#fff4c8', 1.4, -15, -8, -4, -14, 13, -7);
  } else slab(c, '#c8b78c', -5, -8, 10, 14);
  glow(c, 0, 16, 16);
}
function beacon(c: Ink) {
  // A striped masonry tower on a breakers' ring, with a brass gallery and Fresnel lens.
  oval(c, 24, 10, 28, 11, '#1019268a', undefined, 0, .43);
  oval(c, 0, 0, 23, 15, '#4a3937', '#24212a', 2);
  oval(c, 0, -5, 24, 14, '#947a5e', '#d6b774', 1.5);
  for (let i = 0; i < 4; i++) {
    const y = -5 - 12 * i, w = 15 - 1.25 * i;
    const fill = i % 2 ? ['#e47a4b','#b13a22','#5d292b'] : ['#f6eace','#cfb88e','#725f58'];
    cut(c, tint(c, -w, 0, w, 0, ...fill), '', 0, -w, y, -w + 1, y - 14, w - 1, y - 14, w, y, 0, y + 4);
    slab(c, slate, -5, y - 7, 3, 6);
  }
  oval(c, 0, -53, 16, 9, '#342e36', '#b59266', 2);
  for (let i = -2; i <= 2; i++) line(c, slate, 1.5, i * 7, -49, i * 7, -57);
  slab(c, '#f7b846', -9, -67, 18, 15);
  for (let i = -1; i <= 1; i++) line(c, umber, 2, 7 * i, -65, 7 * i, -51);
  cut(c, '#b9422c', umber, 2, -13, -64, -8, -73, 0, -77, 10, -72, 13, -64, 0, -61);
  line(c, '#ed9953', 2, -10, -66, -6, -72, 0, -76, 0, -82);
  cut(c, tint(c, 0, -59, 155, -23, '#ffeb8e79','#ffe8ac00'), '', 0, 0, -61, 183, -66, 152, 39, 0, -56);
  glow(c, 0, -58, 39);
}
function cargo(c: Ink) {
  for (let i = 0; i < 7; i++) {
    const x = i % 3 * 13, y = Math.floor(i / 3) * 13;
    slab(c, umber, x, y, 13, 15);
    slab(c, i % 2 ? '#7b4939' : '#526067', x, y, 12, 11);
    line(c, '#ca9b6b', 1, x, y, x + 11, y, x, y + 11, x, y, x + 11, y + 11);
  }
}
function crane(c: Ink) {
  oval(c, 1, 4, 18, 12, slate);
  oval(c, 0, 0, 17, 9, '#775342', '#a4794a', 2);
  line(c, umber, 12, 0, 0, 0, -48, 57, -66);
  line(c, '#ca843d', 8, 0, 0, 0, -48, 57, -66);
  for (let i = 0; i < 5; i++) line(c, '#51322c', 2, -4, -i * 9, 3, -i * 9 - 5, -4, -i * 9 - 9);
  for (let i = 0; i < 6; i++) line(c, umber, 2, 9 * i, -51 - i * 3, 7 + 9 * i, -47 - i * 3, 9 + 9 * i, -54 - i * 3);
  line(c, slate, 1.8, -22, -43, 0, -82, 57, -66, 57, -22);
  line(c, '#e2a64c', 4, 0, -81, 0, -40);
  slab(c, '#5b413b', -23, -50, 18, 12); slab(c, lamp, -18, -47, 9, 5);
  glow(c, 0, -80, 17); place(c, 51, -24, .67, 0, () => cargo(c));
}

export function harbor(c: Ink, night: boolean) {
  if (!night) {
    // Inlet, watch house, light and mail boat are composed together in the idle frame.
    for (const [x, y] of [[63, 249], [410, 657], [65, 1172], [412, 1605]]) {
      const left = x < 240;
      place(c, x, y, 1, 0, () => {
        oval(c, 0, 5, 63, 46, '#82c3a36f', '#ccebbb77', 2);
        oval(c, 0, 5, 57, 41, '#342f32');
        oval(c, 0, -5, 56, 40, '#7c854c', '#bfac68', 3);
        place(c, 0, 5, 1, left ? .28 : 2.9, () => pier(c, 100, 16));
        place(c, left ? -28 : 22, -14, .87, -.14, () => lodge(c, 72, 17, '#b5462a'));
        place(c, left ? 29 : -18, 0, 1, 0, () => beacon(c));
      });
    }
    for (const [x,y,angle] of [[172,345,-.48],[318,552,.35],[258,1008,.8],[177,1508,-.37]])
      place(c, x, y, .85, angle, () => boat(c, true));
    return;
  }
  for (let j = 0; j < 6; j++) {
    const right = j % 2 === 1, y = 186 + j * 310;
    place(c, right ? 480 : 0, y, 1, 0, () => {
      if (right) c.scale(-1, 1);
      slab(c, '#1e2330', 0, -115, 102, 250);
      for (let k = -110; k < 119; k += 12) slab(c, '#52505a', 0, k, 99, 11);
      for (const k of [-67, 60]) {
        place(c, 95, k, 1, 0, () => pier(c, 108, 26));
        place(c, 158, k + 33, 1.1, 1.4, () => boat(c, false));
        for (let i = 0; i < 14; i++) slab(c, '#ffbb515e', 193 + Math.sin(i * 7) * 8, k + 18 + i * 2, 14 - .8 * i, 1);
      }
      for (let k = -98; k < 110; k += 83) place(c, 34, k, 1, 0, () => lodge(c, 83, 26, '#304764'));
      place(c, 92, 5, 1, 0, () => cargo(c));
      place(c, 101, 59, 1.26, 0, () => crane(c));
      for (let k = -103; k < 108; k += 30) glow(c, 83, k, 26);
      for (let i = 0; i < 8; i++) {
        const a = i * tau / 8;
        oval(c, 19 + 13 * Math.sin(a), 100 + 10 * Math.cos(a), 4, 4, '#473542', '#b69464', 1);
      }
    });
  }
}
