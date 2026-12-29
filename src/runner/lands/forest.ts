import { type Brush, grain, line, oval, poly } from '../ink';
import type { Land, Slice, View } from '../land';
import { hours, redwood, vista } from '../vista';
import { clamp, type Plane } from '../road';

const boards = [
  ['#bc7345', '#d98e51', '#c17b49', '#d0864f', '#d49158', '#c88350'],
  ['#b66137', '#d87b37', '#d16b32', '#e98b41', '#db803c', '#c8763c'],
  ['#556875', '#6d7981', '#64707a', '#75898c', '#677581', '#637b87'],
];
function plank(c: Brush, a: Plane, b: Plane, n: number, hour: number) {
  const l = a.x - 1.56 * a.lane,
    r = a.x + 1.56 * a.lane;
  const f = b.x - 1.56 * b.lane,
    g = b.x + 1.56 * b.lane;
  const h = a.y - b.y,
    k = a.k,
    night = hour === 2;
  const id = Math.floor(grain(n) * boards[hour].length);
  poly(c, night ? '#192339' : '#48272a', f, b.y - 1, g, b.y - 1, r, a.y + 8 * k, l, a.y + 8 * k);
  poly(c, boards[hour][id], f, b.y, g, b.y, r, a.y - h * 0.09, l, a.y - h * 0.09);
  if (h < 2.2) return;
  const light = night ? '#cfede5a6' : '#ffdfa383';
  const dark = night ? '#16172d55' : '#6d38234d';
  poly(c, light, f, b.y, g, b.y, g - 14 * k, b.y + 0.08 * h, f + 8 * k, b.y + 0.09 * h);
  poly(c, dark, l, a.y - 0.21 * h, a.x, a.y - 0.12 * h, r, a.y - 0.2 * h, r, a.y - 0.06 * h, l, a.y - 0.06 * h);
  if (h < 4) return;
  for (let i = 0; i < 5; i++) {
    const x = a.x + (grain(n * 7 + i) - 0.5) * a.lane * 2.3;
    const y = b.y + (0.22 + grain(n * 11 + i) * 0.53) * h;
    const w = (grain(i + n) * 0.63 + 0.14) * a.lane;
    poly(c, i % 3 ? dark : light, x - w * 0.5, y, x - 6 * k, y - 1.5 * k, x + w * 0.5, y, x - 7 * k, y + 0.5 * k);
  }
  if (n % 3 === 1) {
    const x = a.x + (grain(n + 7) - 0.5) * 2 * a.lane;
    oval(c, dark, x, a.y - h * 0.52, 14 * k, h * 0.15);
    oval(c, boards[hour][id], x - 2 * k, a.y - h * 0.53, 9 * k, h * 0.11);
    oval(c, dark, x, a.y - h * 0.5, 5 * k, h * 0.07);
  }
  for (const side of [-1, 1]) {
    const x = (a.x + b.x) / 2 + (side * 1.36 * (a.lane + b.lane)) / 2;
    const y = a.y - h * 0.54;
    oval(c, '#402937', x, y, 3 * k, 2.5 * k);
    oval(c, '#f2cf96', x - 0.6 * k, y - k, 1.65 * k, k);
  }
}

function border(c: Brush, a: Plane, b: Plane, side: number, lane: boolean, n: number, night: boolean) {
  const x = a.x + a.lane * side,
    y = b.x + b.lane * side;
  const w = a.lane * (lane ? 0.017 : 0.061),
    v = b.lane * (lane ? 0.017 : 0.061);
  poly(c, lane ? '#38192349' : '#301d2a', x - w, a.y, y - v, b.y, y + v, b.y, x + w, a.y);
  if (lane && n % 2) return;
  const offset = lane ? 0 : 5;
  const p = a.y - offset * a.k,
    q = b.y - offset * b.k;
  poly(c, lane ? '#ffe3aaa6' : night ? '#739293' : '#ebae60', x - w, p, y - v, q, y + v, q, x + w, p);
  if (!lane) line(c, night ? '#c3f7dc' : '#ffe09b', a.k * 2.5, x - w * 0.75, p, y - v * 0.75, q);
}

function rail(c: Brush, a: Plane, b: Plane, side: number, n: number, night: boolean) {
  const x = a.x + a.lane * side * 1.52,
    y = b.x + b.lane * side * 1.52;
  const k = a.k,
    phase = ((n % 5) + 5) % 5;
  const sag = (i: number) => Math.sin((i * Math.PI) / 5) * 16;
  const top = a.y - k * (67 - sag(phase)),
    end = b.y - b.k * (67 - sag(phase + 1));
  line(c, '#2d1c26', 8 * k, x, top, y, end);
  line(c, night ? '#9badae' : '#e3a757', 4.3 * k, x, top - k, y, end - b.k);
  line(c, night ? '#c6decf' : '#ffedac', 1.5 * k, x, top - 2.6 * k, y, end - 2.6 * b.k);
  if (phase) return;
  const w = 9 * k;
  poly(c, '#321b22', x - w, a.y + k * 6, x - w, top - 11 * k, x + w, top - 11 * k, x + w, a.y + k * 6);
  poly(
    c,
    night ? '#83535a' : '#a3452b',
    x - w * 0.72,
    a.y,
    x - w * 0.72,
    top - 10 * k,
    x + w * 0.68,
    top - 10 * k,
    x + w * 0.68,
    a.y,
  );
  line(c, '#ffbf65', 2 * k, x - w * 0.52, top - 9 * k, x - w * 0.52, a.y - 5 * k);
  oval(c, '#352028', x, top - 10 * k, w + k, 5 * k);
  oval(c, '#ffcf86', x, top - 11 * k, w - k, 3 * k);
  for (let i = 0; i < 3; i++) {
    const t = top + i * 4 * k;
    line(c, '#68352d', 6 * k, x - w, t - k, x + w, t + 2 * k);
    line(c, '#f9bc64', 3 * k, x - w, t - k, x + w, t + 2 * k);
  }
  if (n % 10 === 0) {
    poly(
      c,
      side < 0 ? '#219480' : '#e85229',
      x,
      top + 10 * k,
      x + side * 34 * k,
      top + k * 18,
      x + side * 20 * k,
      top + 24 * k,
      x + side * 29 * k,
      top + 32 * k,
      x,
      top + 29 * k,
    );
  }
}

export const forest: Land = {
  every: 7,
  streak: '#fff7aec9',
  shade: ['#20162800', '#160f234a'],
  far: (c, v) => vista(c, v.half, v.t, v.hour, v.pan, v.top, v.bottom),
  prop(c, v, p, side, i) {
    const x = p.x * 0.46 + side * p.k * (532 + 178 * grain(i * 3 + side));
    if (Math.abs(x) > v.half + 340 * p.k) return;
    redwood(c, x, p.y, p.k, side, v.hour, i + side);
  },
  slab(c, { a, b, n, side }, v) {
    plank(c, a, b, n, v.hour);
    if (!side) {
      border(c, a, b, -0.5, true, n, v.hour === 2);
      border(c, a, b, 0.5, true, n, v.hour === 2);
    }
    for (const s of [-1, 1]) border(c, a, b, s * 1.5, false, n, v.hour === 2);
  },
  // Dappled shade runs across the boards and breaks up the long plank repeats.
  strips(c, run) {
    c.fillStyle = '#3c192b35';
    c.beginPath();
    for (const { a, b, n } of run) {
      const x = a.x - 1.43 * a.lane,
        y = b.x - 1.43 * b.lane;
      const shade = 0.22 + 0.18 * Math.sin(n * 0.37);
      c.moveTo(x, a.y);
      c.lineTo(y, b.y);
      c.lineTo(y + b.lane * shade, b.y);
      c.lineTo(x + a.lane * (shade + 0.09), a.y);
      c.closePath();
    }
    c.fill();
    for (const { a, n } of run) {
      if (n % 5) continue;
      const k = a.k;
      for (const edge of [-1, 1]) {
        const x = a.x + edge * 1.44 * a.lane;
        poly(c, '#2c19364d', x, a.y, x - edge * k * 49, a.y + k * 17, x - edge * k * 45, a.y + k * 23, x, a.y + 6 * k);
      }
    }
  },
  trim: (c, { a, b, n }, edge, v) => rail(c, a, b, edge, n, v.hour === 2),
};
