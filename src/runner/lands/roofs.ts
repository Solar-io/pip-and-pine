import { type Brush, cut, dots, glow, grain, line, oval, poly, wash } from '../ink';
import { deck, haze, type Land, slab, strip, type View } from '../land';
import { clamp, type Plane } from '../road';
import { overhead } from '../seams';
import { cloud } from './parts';

// Late afternoon over a crowded little town. The road is one long tiled roof.
const skyline =
  'M-210 60V-20H-196V-46L-176 -66L-156 -46V-24H-140V-70H-134V-92H-128V-70H-122V-30H-104V-52Q-104 -84 -78 -92L-76 -112L-74 -92Q-48 -84 -48 -52V-18H-30V-60L-12 -80L6 -60V-34H22V-120L18 -120V-132H24L34 -176L44 -132H50V-120H46V-26H66V-58H100V-34H112V-72L128 -96L144 -72V-22H164V-48H198V-16H210V60Z';
const town2 =
  'M-200 80V-10L-176 -44L-150 -10V-26H-120V-62L-96 -96L-72 -62V-20H-52V-48H-46V-66H-36V-48H-20L8 -84L36 -48V-14H58V-40L84 -70L110 -40V-22H126V-54H160V-18L180 -40L200 -12V80Z';

function balloon(c: Brush, x: number, y: number, s: number, ink: string, light: string) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  cut(c, ink, 'M0 -46C-34 -46 -40 -10 -20 14L-7 32H7L20 14C40 -10 34 -46 0 -46Z');
  cut(c, light, 'M0 -46C-12 -40 -16 -8 -6 32H6C16 -8 12 -40 0 -46ZM-20 -38C-36 -24 -34 -4 -20 14L-14 22C-24 -4 -28 -20 -20 -38Z');
  line(c, '#6b4650', 1.5, -6, 32, -5, 44, 5, 44, 6, 32);
  poly(c, '#7d4a3a', -7, 43, 7, 43, 5, 54, -5, 54);
  c.restore();
}

const homes = [
  { wall: '#f0c98f', dark: '#c8926a', roof: '#b8493a', edge: '#ec7c4c' },
  { wall: '#e8a88c', dark: '#b8746a', roof: '#5b6d84', edge: '#93abb4' },
  { wall: '#cfc79c', dark: '#94957c', roof: '#a5423c', edge: '#e0734a' },
  { wall: '#dbb7a4', dark: '#a27e80', roof: '#7d4351', edge: '#c06a62' },
];
// A house front seen from the rooftops, going down into the street.
function house(c: Brush, x: number, y: number, s: number, i: number, u: number) {
  const h = homes[Math.abs(i) % 4]!,
    mist = '#e9b49c';
  c.save();
  c.translate(x, y);
  c.scale(i % 2 ? s : -s, s);
  cut(c, haze(h.dark, mist, u), 'M-62 0H62V900H-62Z');
  cut(c, haze(h.wall, mist, u), 'M-62 0H34V900H-62Z');
  cut(c, haze('#5f3a48', mist, u), 'M26 -78H46V-20H26Z');
  cut(c, haze(h.roof, mist, u), 'M-80 10L0 -88L80 10L66 14L0 -58L-66 14ZM-62 6L0 -66L62 6Z');
  cut(c, haze(h.edge, mist, u), 'M-80 10L0 -88L12 -73L-58 10L-66 14Z');
  if (u < 0.75) {
    cut(c, haze('#5a3a4c', mist, u), 'M-46 34h28v44h-28ZM2 34h26v44h-26ZM-46 116h28v44h-28ZM2 116h26v44h-26ZM-46 200h28v44h-28ZM2 200h26v44h-26ZM-12 -28h24v24h-24Z');
    cut(c, haze('#ffdf86', mist, u), i % 3 ? 'M-43 37h10v38h-10ZM-31 37h10v38h-10ZM5 119h9v38h-9ZM16 119h9v38h-9ZM-9 -25h18v18h-18Z' : 'M5 37h9v38h-9ZM16 37h9v38h-9ZM-43 119h10v38h-10ZM-31 119h10v38h-10Z');
  }
  c.restore();
}

function far(c: Brush, v: View) {
  const { half, t } = v,
    mid = -v.pan * 0.22;
  c.fillStyle = wash(c, -v.top, 300, '#3f7f9c', '#8fb3b0', '#f3b795', '#ffdca0', '#fff0c4');
  c.fillRect(-half, -v.top, half * 2, 322 + v.top);
  const sun = mid + 52;
  glow(c, sun, 226, 190, '#fff0b4');
  oval(c, '#fffbe2', sun, 226, 38);
  const drift = t * 0.36;
  for (let i = Math.floor((drift - half - 170) / 170); i < (drift + half + 170) / 170; i++) {
    cloud(c, i * 170 - drift, 66 + 96 * grain(i + 5), 0.42 + 0.44 * grain(i), i % 2 ? 1 : -1, '#f4c3a6', '#fff0cc');
  }
  for (let i = -Math.ceil(half / 260); i <= half / 260; i++) {
    const g = grain(i + 2);
    balloon(c, i * 260 - 96 + mid + 14 * Math.sin(t / 60 + i), 128 + 60 * g + 6 * Math.sin(t / 22 + i), 0.55 + 0.5 * g,
      ['#d9513a', '#3f8f8a', '#e0a63a'][Math.abs(i) % 3]!, ['#ffc46b', '#d6efd0', '#fff0c0'][Math.abs(i) % 3]!);
  }
  for (let layer = 0; layer < 2; layer++) {
    const w = layer ? 400 : 330;
    for (let i = -Math.ceil(half / w) - 1; i <= half / w + 1; i++) {
      c.save();
      c.translate(i * w + mid * (1 + layer) + layer * 150, 286 + layer * 16);
      c.scale(i & 1 ? -1 : 1, layer ? 1.05 : 0.86);
      cut(c, layer ? '#b27a80' : '#dba595', layer ? town2 : skyline);
      if (layer) cut(c, '#ffe08c', 'M-100 -52h7v9h-7ZM2 -44h7v9h-7ZM80 -32h7v9h-7ZM-180 -6h7v9h-7ZM138 -40h7v9h-7ZM60 10h7v9h-7ZM-64 8h7v9h-7ZM12 -20h7v9h-7Z');
      c.restore();
    }
  }
  c.fillStyle = wash(c, 300, 800, '#eeb596', '#b27673', '#6e4a62', '#43304a');
  c.fillRect(-half, 306, half * 2, 496 + v.bottom);
  c.fillStyle = wash(c, 236, 350, '#ffe2ac00', '#ffe2ac88', '#ffe2ac00');
  c.fillRect(-half, 236, half * 2, 114);
  // Roof after roof slides by below.
  for (let layer = 0; layer < 2; layer++) {
    const step = layer ? 118 : 62,
      run = t * (layer ? 3.4 : 1.25);
    for (const side of [-1, 1]) {
      for (let i = Math.ceil(-run / step); i < (half + 190 - run) / step; i++) {
        const r = i * step + run,
          k = Math.min(1, r / 230),
          n = i * 3 + side;
        c.globalAlpha = Math.min(1, r / step);
        house(c, side * (r + 26) - v.pan * 0.5, (layer ? 420 : 342) + k * (layer ? 96 : 60) - 40 * grain(n), (layer ? 0.62 : 0.32) * (0.5 + 0.75 * k), n + layer, clamp((layer ? 0.42 : 0.86) - 0.36 * k));
      }
    }
  }
  c.globalAlpha = 1;
}

function prop(c: Brush, v: View, p: Plane, side: number, i: number) {
  const edge = v.lane * deck;
  // Bunting crosses above the roofs.
  if (side > 0 && i % 3 === 0 && overhead(i * 8)) {
    const w = edge + 250;
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.k, p.k);
    const y = (u: number) => -640 + 96 * (1 - u * u);
    c.beginPath();
    c.moveTo(-w, y(1));
    for (let u = -1; u <= 1.01; u += 0.125) c.lineTo(u * w, y(u));
    c.strokeStyle = '#5a3444';
    c.lineWidth = 4;
    c.stroke();
    for (let j = 0; j < 3; j++) {
      c.fillStyle = ['#d9422f', '#fff0c4', '#3a8f8c'][j]!;
      c.beginPath();
      for (let q = j; q < 15; q += 3) {
        const u = -0.94 + (q * 1.88) / 14,
          x = u * w;
        c.moveTo(x - 17, y(u) + 1);
        c.lineTo(x + 17, y(u) + 1);
        c.lineTo(x + 4 * Math.sin(v.t * 0.7 + q), y(u) + 44);
        c.closePath();
      }
      c.fill();
    }
    c.restore();
  }
  const g = grain(i * 3 + side),
    close = i % 2 === 0;
  const x = p.x + side * p.k * (edge + (close ? 130 : 330) + 80 * g);
  if (Math.abs(x) > v.half + 200 * p.k) return;
  const h = homes[Math.abs(i * 2 + side) % 4]!;
  c.save();
  c.translate(x, p.y + (close ? 40 : -30) * p.k);
  c.scale(p.k * -side * 1.25, p.k * 1.25);
  cut(c, '#4d2f40', 'M-92 -150H92V1400H-92Z');
  cut(c, h.dark, 'M-86 -150H86V1400H-86Z');
  cut(c, h.wall, 'M-86 -150H34V1400H-86Z');
  cut(c, '#8d4a42', 'M-64 -296H-30V-170H-64Z', '#4d2f40', 6);
  cut(c, '#e8b080', 'M-70 -304H-24V-292H-70Z', '#4d2f40', 4);
  cut(c, h.roof, 'M-122 -132L0 -292L122 -132L100 -126H-100Z', '#4d2f40', 7);
  cut(c, h.edge, 'M34 -248L0 -292L-122 -132L-100 -130L-10 -252Z');
  cut(c, '#5a3a4c', 'M-22 -206h44v52h-44ZM-60 -90h46v74h-46ZM14 -90h46v74h-46ZM-60 40h46v74h-46ZM14 40h46v74h-46ZM-60 176h46v74h-46ZM14 176h46v74h-46Z');
  cut(c, '#ffe08c', 'M-17 -201h15v42h-15ZM2 -201h15v42h-15ZM-55 -85h16v64h-16ZM-36 -85h16v64h-16ZM19 45h16v64h-16ZM38 45h16v64h-16ZM-55 181h16v64h-16ZM-36 181h16v64h-16Z');
  cut(c, '#b8493a', 'M-66 -16H-8V-4H-66ZM8 114H66V126H8Z');
  dots(c, '#ff9eb0', [-56, -20, 8, 7, -40, -22, 9, 8, -22, -20, 8, 7, 20, 110, 8, 7, 38, 108, 9, 8, 54, 110, 8, 7]);
  if (i % 4 === 1) {
    // A weathercock.
    line(c, '#4d2f40', 5, 0, -290, 0, -352);
    cut(c, '#e0a63a', 'M-26 -350L10 -350Q18 -372 30 -366L24 -356Q24 -336 4 -336Q-12 -336 -16 -346L-34 -366Z', '#4d2f40', 4);
  }
  c.restore();
}

const rows = ['#c95a3c', '#d2673f', '#bf5339', '#cc6040'];
const row = (n: number) => rows[((n % 4) + 4) % 4]!;
export const roofs: Land = {
  far,
  prop,
  every: 8,
  streak: '#fff3cfb0',
  shade: ['#3a1c2c00', '#3a1c2c59'],
  slab(c, s) {
    const { a, b, n } = s,
      h = a.y - b.y;
    poly(c, '#5e2f38', b.x - deck * b.lane, b.y, b.x + deck * b.lane, b.y, a.x + deck * a.lane, a.y + 16 * a.k, a.x - deck * a.lane, a.y + 16 * a.k);
    slab(c, row(n), s, -deck, deck);
    if (h < 2.4) return;
    // Rounded ends of the next course hang over this one.
    const count = 14,
      w = (2 * deck * b.lane) / count,
      l = b.x - deck * b.lane;
    for (const [drop, ink] of [[0.56, '#7c3130'], [0.4, row(n + 1)]] as const) {
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(l, b.y - 0.5);
      for (let i = 0; i < count; i++) c.quadraticCurveTo(l + (i + 0.5) * w, b.y + 2 * drop * h, l + (i + 1) * w, b.y - 0.5);
      c.fill();
    }
    if (h < 6) return;
    c.fillStyle = '#f39c62';
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const j = Math.floor(grain(n * 7 + i) * count),
        x = l + (j + 0.5) * w;
      c.moveTo(x - w * 0.4, b.y);
      c.quadraticCurveTo(x - w * 0.2, b.y + 0.72 * h, x + w * 0.1, b.y + 0.36 * h);
      c.lineTo(x + w * 0.1, b.y);
    }
    c.fill();
  },
  strips(c, run) {
    for (const l of [-0.5, 0.5]) {
      strip(c, '#7c313099', run, l + 0.012, 0.06);
      strip(c, '#f8cf96', run, l, 0.034, 2);
    }
    for (const edge of [-1, 1]) {
      strip(c, '#3b3442', run, edge * 1.56, 0.15);
      strip(c, '#3f8078', run, edge * 1.56, 0.12, 8);
      strip(c, '#a5dbc4', run, edge * 1.525, 0.026, 10);
    }
  },
  trim(c, { a, b, n }, edge) {
    const x = a.x + edge * 1.56 * a.lane,
      y = b.x + edge * 1.56 * b.lane;
    line(c, '#2f2a3a', 6 * a.k, x, a.y - 50 * a.k, y, b.y - 50 * b.k);
    line(c, '#7fc0ae', 2.4 * a.k, x, a.y - 51.5 * a.k, y, b.y - 51.5 * b.k);
    if (n % 2) return;
    const post = n % 6 === 0;
    c.save();
    c.translate(x, a.y);
    c.scale(a.k, a.k);
    if (!post) {
      line(c, '#2f2a3a', 5, 0, -4, 0, -50);
      oval(c, '#2f2a3a', 0, -27, 6, 8);
    } else {
      cut(c, '#2f2a3a', 'M-9 0V-60H9V0Z');
      cut(c, '#4f9688', 'M-5 -2V-58H4V-2Z');
      cut(c, '#e9b24a', 'M0 -98Q14 -80 9 -66H-9Q-14 -80 0 -98Z', '#2f2a3a', 5);
      cut(c, '#fff0b4', 'M-2 -90Q-8 -78 -6 -68H-1Z');
    }
    c.restore();
  },
  // The next house's end wall, with its windows, across the alley.
  brink(c, p) {
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.k, p.k);
    const w = (p.lane * deck) / p.k + 4;
    poly(c, '#7a4350', -w, 0, w, 0, w, 420, -w, 420);
    poly(c, '#55304a', -w, 110, w, 110, w, 420, -w, 420);
    poly(c, '#f6c891', -w - 8, -6, w + 8, -6, w + 8, 14, -w - 8, 14);
    poly(c, '#42263a', -w, 14, w, 14, w, 26, -w, 26);
    c.fillStyle = '#ffdc82';
    for (let i = 0; i < 6; i++) c.fillRect(-w + (i + 0.28) * (w / 3), 42, w / 7, 46);
    c.fillStyle = '#42263a';
    for (let i = 0; i < 6; i++) c.fillRect(-w + (i + 0.28) * (w / 3) + w / 14 - 2, 42, 4, 46);
    c.restore();
  },
};
