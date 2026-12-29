import { type Brush, cut, dots, glow, grain, line, oval, poly, wash } from '../ink';
import { blaze } from '../gateway';
import { deck, haze, type Land, slab, strip, type View } from '../land';
import { clamp, type Plane } from '../road';
import { cloud } from './parts';

// Where the embers come from: gold air, a lacquered road and the great fire at the end of it.
const hall =
  'M-150 60V-24H-132V-52L-168 -50Q-124 -66 -112 -92H-104V-112L-128 -110Q-84 -128 -70 -152H-62V-168L-80 -166Q-34 -184 -22 -214H22Q34 -184 80 -166L62 -168V-152H70Q84 -128 128 -110L104 -112V-92H112Q124 -66 168 -50L132 -52V-24H150V60Z';
const eaves =
  'M-168 -50Q-124 -66 -112 -92H112Q124 -66 168 -50L132 -56H-132ZM-128 -110Q-84 -128 -70 -152H70Q84 -128 128 -110L104 -116H-104ZM-80 -166Q-34 -184 -22 -214H22Q34 -184 80 -166L62 -172H-62Z';
const ginkgo =
  'M-84 -70Q-120 -96 -98 -132Q-104 -176 -60 -184Q-44 -224 0 -216Q46 -226 62 -184Q106 -176 100 -130Q120 -92 82 -70Q40 -50 0 -62Q-44 -50 -84 -70Z';
const gleam = 'M-90 -100Q-108 -130 -88 -146Q-90 -176 -54 -178Q-40 -214 0 -208Q28 -212 42 -194Q8 -196 -2 -168Q-40 -170 -48 -136Q-82 -134 -90 -100Z';

function far(c: Brush, v: View) {
  const { half, t } = v,
    mid = -v.pan * 0.2,
    y = 214;
  c.fillStyle = wash(c, -v.top, 320, '#f0a02c', '#ffc84d', '#ffe48e', '#fff6cd');
  c.fillRect(-half, -v.top, half * 2, 330 + v.top);
  // Rays turn slowly behind the hall.
  const reach = half + 700 + v.top;
  c.fillStyle = '#fff3b873';
  c.beginPath();
  for (let i = 0; i < 22; i++) {
    const a = Math.PI + (i / 22) * Math.PI * 2 + t * 0.0022;
    c.moveTo(mid, y);
    c.lineTo(mid + Math.cos(a) * reach, y + Math.sin(a) * reach);
    c.lineTo(mid + Math.cos(a + 0.143) * reach, y + Math.sin(a + 0.143) * reach);
  }
  c.fill();
  glow(c, mid, y, 210, '#fffbe0');
  for (let i = Math.floor((t * 0.35 - half - 180) / 200); i < (t * 0.35 + half + 180) / 200; i++) {
    cloud(c, i * 200 - t * 0.35 + 60, 52 + 120 * grain(i + 2), 0.4 + 0.42 * grain(i), i % 2 ? 1 : -1, '#ffb257', '#fff1bd');
  }
  // Terraces and lesser halls to either side, the great fire in the middle.
  for (let i = -Math.ceil(half / 210); i <= half / 210; i++) {
    if (!i) continue;
    c.save();
    c.translate(i * 210 + mid * 1.1, 290 + 6 * grain(i));
    c.scale(0.52 + 0.24 * grain(i + 7), 0.5 + 0.3 * grain(i + 7));
    cut(c, '#e08a45', hall);
    cut(c, '#ffcf6b', eaves);
    cut(c, '#ffe9a0', 'M-90 -8h22v40h-22ZM-40 -8h22v40h-22ZM20 -8h22v40h-22ZM68 -8h22v40h-22Z');
    c.restore();
  }
  c.save();
  c.translate(mid, 292);
  c.scale(0.86, 0.72);
  cut(c, '#b9432c', hall);
  cut(c, '#ffc53f', eaves);
  cut(c, '#ffe9a0', 'M-100 -10h26v60h-26ZM74 -10h26v60h-26ZM-72 -86h18v24h-18ZM-34 -86h18v24h-18ZM18 -86h18v24h-18ZM54 -86h18v24h-18Z');
  cut(c, '#5a1826', 'M-36 60V-12Q0 -48 36 -12V60Z');
  cut(c, '#ffd35a', 'M-28 60V-8Q0 -36 28 -8V60Z');
  c.restore();
  blaze(c, mid, 126, 1.02, t * 0.6);
  // Golden woods.
  for (let i = -Math.ceil(half / 34); i <= half / 34; i++) {
    const x = i * 34 + mid * 1.4 + 10 * grain(i),
      r = 14 + 12 * grain(i + 9);
    if (Math.abs(x - mid) < 40) continue;
    dots(c, i % 2 ? '#d5802c' : '#e39a34', [x, 304 - r * 0.4, r * 1.2, r, x + r, 306, r, r * 0.8]);
    oval(c, i % 2 ? '#ffc648' : '#ffdc72', x - r * 0.3, 300 - r * 0.7, r * 0.7, r * 0.5);
  }
  c.fillStyle = wash(c, 300, 800, '#f2b04a', '#cf6d33', '#8a3130', '#57192a');
  c.fillRect(-half, 308, half * 2, 494 + v.bottom);
  c.fillStyle = wash(c, 262, 372, '#fff3b800', '#fff3b87a', '#fff3b800');
  c.fillRect(-half, 262, half * 2, 110);
  for (let layer = 0; layer < 3; layer++) {
    const step = [54, 112, 190][layer]!,
      run = t * [1.2, 3.3, 5.2][layer]!;
    for (const side of [-1, 1]) {
      for (let i = Math.ceil(-run / step); i < (half + 190 - run) / step; i++) {
        const r = i * step + run,
          k = Math.min(1, r / 220),
          n = i * 3 + side,
          s = [0.5, 1.05, 1.9][layer]! * (0.45 + 0.7 * k) * (0.85 + 0.35 * grain(n)),
          u = clamp([0.9, 0.4, 0.2][layer]! - 0.35 * k);
        c.save();
        c.globalAlpha = Math.min(1, r / step);
        c.translate(side * (r + 22) - v.pan * 0.5, [372, 474, 700][layer]! + k * 84);
        c.scale(n % 2 ? s : -s, s);
        c.fillStyle = haze('#5a2030', '#f0b04c', u);
        c.fillRect(-8, -70, 16, 700);
        cut(c, haze(layer > 1 ? '#9c3a24' : n % 3 ? '#c8541f' : '#d9862a', '#ffc75a', u), ginkgo);
        cut(c, haze(layer > 1 ? '#d9702a' : n % 3 ? '#ffb234' : '#ffd75e', '#ffe9a0', u), gleam);
        c.restore();
      }
    }
  }
  c.globalAlpha = 1;
}

// A stone fox keeps each side of the road.
const fox =
  'M-46 0L-50 -40Q-66 -84 -34 -122Q-50 -140 -48 -164L-50 -222L-22 -188H10L38 -222L36 -164Q38 -140 20 -124Q44 -96 40 -46L70 -52Q92 -92 66 -124Q112 -108 104 -58Q96 -14 44 0Z';
function prop(c: Brush, v: View, p: Plane, side: number, i: number) {
  const edge = v.lane * deck,
    close = Math.abs(i + (side > 0 ? 1 : 0)) % 2 === 0;
  const x = p.x + side * p.k * (edge + (close ? 96 : 300) + 60 * grain(i * 3 + side));
  if (Math.abs(x) > v.half + 230 * p.k) return;
  c.save();
  c.translate(x, p.y);
  c.scale(p.k * -side, p.k);
  if (close) {
    cut(c, '#4a1420', 'M-70 1000V20H-84V-8H88V20H74V1000Z');
    cut(c, '#8d2f2c', 'M-64 1000V24H0V1000Z');
    cut(c, '#e2a43a', 'M-78 14V-4H82V14Z');
    cut(c, '#fff0a6', 'M-78 -4H82V2H-78Z');
    c.translate(0, -8);
    cut(c, '#c0762c', fox, '#4a1420', 8);
    cut(c, '#ffd267', 'M-46 0L-50 -40Q-66 -84 -34 -122Q-50 -140 -48 -164L-50 -222L-22 -188H-10Q-30 -160 -14 -128Q-44 -90 -20 -44L-18 0ZM66 -124Q92 -112 92 -74Q92 -30 60 -18Q86 -60 66 -124Z');
    cut(c, '#fff3b8', 'M-50 -40Q-66 -84 -34 -124L-28 -122Q-54 -84 -42 -40ZM-48 -164L-50 -222L-38 -207L-38 -168Z');
    cut(c, '#4a1420', 'M-34 -160Q-24 -164 -18 -154Q-28 -156 -34 -160ZM22 -160Q12 -164 6 -154Q16 -156 22 -160ZM-11 -136H-1L-6 -128Z');
    cut(c, '#fff3b8', 'M66 -124Q112 -108 104 -58Q100 -86 84 -96Q80 -112 66 -124Z');
    cut(c, '#d8492e', 'M-36 -122Q-8 -112 18 -130L20 -112Q-8 -96 -38 -110Z', '#4a1420', 5);
  } else {
    // A banner tower with a fire on it.
    cut(c, '#4a1420', 'M-62 1400V-470H-80V-510H80V-470H62V1400Z');
    cut(c, '#a83328', 'M-54 1400V-470H54V1400Z');
    cut(c, '#e2602f', 'M-54 1400V-470H-22V1400Z');
    cut(c, '#ffc84a', 'M-74 -476V-504H74V-476ZM-56 -120H56V-96H-56ZM-56 220H56V244H-56Z');
    cut(c, '#ffe9a0', 'M-36 -430H36V-150L0 -190L-36 -150Z', '#4a1420', 6);
    cut(c, '#d8492e', 'M0 -386C34 -346 34 -300 0 -292C-34 -300 -30 -336 -10 -362Z');
    if (p.k > 0.16) blaze(c, 0, -528, 1.25, v.t + i);
  }
  c.restore();
}

export const gate: Land = {
  far,
  prop,
  every: 8,
  streak: '#fff6c4d0',
  shade: ['#4a142000', '#4a142059'],
  slab(c, s) {
    const { a, b, n, bare } = s,
      h = a.y - b.y;
    const l = bare === -1 ? -0.5 : -deck,
      r = bare === 1 ? 0.5 : deck;
    poly(c, '#3c0f1c', b.x + l * b.lane, b.y, b.x + r * b.lane, b.y, a.x + r * a.lane, a.y + 22 * a.k, a.x + l * a.lane, a.y + 22 * a.k);
    slab(c, n % 2 ? '#7d2230' : '#872634', s, l, r);
    if (h < 2) return;
    slab(c, '#5c1726', s, l, r, 0, 0.08);
    slab(c, '#b8433f', s, l, r, 0.93, 1);
    // A gold ember set in the middle of each lane, every few boards.
    if (h < 5 || n % 4) return;
    for (const lane of [-1, 0, 1]) {
      if (lane < l || lane > r) continue;
      const x = (a.x + b.x) / 2 + (lane * (a.lane + b.lane)) / 2,
        y = (a.y + b.y) / 2,
        w = 0.17 * a.lane;
      poly(c, '#5c1726', x - w * 1.2, y, x, y - h * 0.46, x + w * 1.2, y, x, y + h * 0.46);
      poly(c, '#d9922f', x - w, y, x, y - h * 0.36, x + w, y, x, y + h * 0.36);
      poly(c, '#ffd35a', x - w, y, x, y - h * 0.36, x + w * 0.2, y - h * 0.1);
    }
  },
  strips(c, run) {
    if (run.some((s) => s.bare)) {
      // Keep the inlay off a lane that has fallen in.
      for (const s of run) {
        for (const l of [-0.5, 0.5]) slab(c, '#f2b43c', s, l - 0.02, l + 0.02);
        for (const e of [-1, 1]) if (s.bare !== e) slab(c, '#ffc84a', s, e * 1.5 - 0.06, e * 1.5 + 0.06);
      }
      return;
    }
    for (const l of [-0.5, 0.5]) {
      strip(c, '#5c1726', run, l + 0.012, 0.05);
      strip(c, '#f2b43c', run, l, 0.032);
    }
    for (const edge of [-1, 1]) {
      strip(c, '#4a1420', run, edge * 1.53, 0.17);
      strip(c, '#e09a2e', run, edge * 1.53, 0.14, 8);
      strip(c, '#fff0a6', run, edge * 1.49, 0.03, 10);
    }
  },
  trim(c, { a, n, bare }, edge) {
    if (n % 5 || bare === edge) return;
    c.save();
    c.translate(a.x + edge * 1.54 * a.lane, a.y);
    c.scale(a.k, a.k);
    cut(c, '#4a1420', 'M-14 4V-60H14V4Z');
    cut(c, '#c23a2b', 'M-10 2V-58H10V2Z');
    cut(c, '#f07a44', 'M-10 2V-58H-4V2Z');
    if (n % 10 === 0 && a.k > 0.17) blaze(c, 0, -74, 0.52, n + a.k * 9);
    else {
      cut(c, '#ffc84a', 'M-16 -58H16L10 -74H-10Z', '#4a1420', 4);
      oval(c, '#fff0a6', 0, -78, 7, 6);
    }
    c.restore();
  },
};
