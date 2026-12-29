import { type Brush, cut, dots, glow, grain, line, oval, poly, wash } from '../ink';
import { haze, type Land, slab, strip, type View } from '../land';
import { clamp, type Plane } from '../road';
import { cloud } from './parts';

// Bright noon in a gorge of tall green pinnacles. The only place with ground beside the
// road: three lanes of water between two banks.
const pinnacle = 'M-78 90L-70 -30Q-72 -96 -44 -124Q-34 -164 4 -162Q38 -160 46 -120Q70 -92 66 -34L82 90Z';
const face = 'M-52 90L-46 0L-56 -44L-40 -76L-44 -112L-14 -112L-2 -60L-18 -14L-10 90ZM18 90L12 20L28 -20L16 -76L40 -104L54 -40L44 30L54 90Z';
const cap = 'M-72 -46Q-74 -100 -44 -124Q-34 -164 4 -162Q38 -160 46 -120Q68 -96 67 -72L54 -84L46 -68L34 -98L20 -84L8 -112L-6 -92L-20 -116L-30 -88L-46 -100L-56 -64L-62 -80Z';
const lit = 'M-70 -56Q-72 -100 -44 -124Q-34 -164 4 -162Q-22 -146 -26 -116Q-50 -98 -56 -60Z';

function far(c: Brush, v: View) {
  const { half, t } = v,
    mid = -v.pan * 0.22;
  c.fillStyle = wash(c, -v.top, 262, '#2f94c4', '#7ccbd8', '#d6f1dc', '#fff8dc');
  c.fillRect(-half, -v.top, half * 2, 300 + v.top);
  const drift = t * 0.4;
  for (let i = Math.floor((drift - half - 160) / 190); i < (drift + half + 160) / 190; i++) {
    cloud(c, i * 190 - drift + 40, 62 + 74 * grain(i + 3), 0.55 + 0.5 * grain(i), i % 2 ? 1 : -1, '#d3ecea', '#ffffff');
  }
  // Pinnacles, palest behind.
  for (let layer = 0; layer < 3; layer++) {
    const step = [104, 138, 236][layer]!,
      shift = mid * (1 + layer * 0.3) + 12 * layer * Math.sin(t / 60);
    for (let i = -Math.ceil(half / step) - 1; i <= half / step + 1; i++) {
      const g = grain(i * 3 + layer);
      let x = i * step + shift + g * 34;
      // Leave the middle open for the falls.
      if (Math.abs(x - mid) < 70 + 30 * layer) continue;
      c.save();
      c.translate(x, 262 + layer * 9);
      c.scale((i % 2 ? 1 : -1) * (0.72 + 0.24 * layer + g * 0.2), 0.6 + 0.12 * layer + 0.5 * grain(i + 11));
      cut(c, ['#a8d3cf', '#7fb9ab', '#5a9d8a'][layer]!, pinnacle);
      cut(c, ['#cfe3cd', '#d9d3a8', '#e6cf9c'][layer]!, face);
      cut(c, ['#8cc6b4', '#58a481', '#347f60'][layer]!, cap);
      if (layer) cut(c, ['', '#8cc98a', '#83bd62'][layer]!, lit);
      c.restore();
    }
  }
  // The falls and the lake they feed.
  cut2(c, mid, 1, '#7fb9ab', 'M-190 262Q-160 150 -96 128Q-70 108 -46 118L-40 262ZM190 262Q168 140 104 122Q74 100 44 116L42 262Z');
  cut2(c, mid, 1, '#4b9474', 'M-190 262Q-160 150 -96 128Q-70 108 -46 118L-44 134L-62 128L-74 160L-96 146L-110 190L-136 176ZM190 262Q168 140 104 122Q74 100 44 116L46 136L64 126L74 156L96 140L112 186L136 170Z');
  poly(c, '#dff6f2', mid - 44, 116, mid + 44, 114, mid + 50, 266, mid - 52, 266);
  poly(c, '#ffffff', mid - 30, 115, mid - 12, 115, mid - 14, 266, mid - 40, 266);
  poly(c, '#ffffff', mid + 8, 114, mid + 32, 114, mid + 38, 266, mid + 6, 266);
  for (let i = 0; i < 7; i++) {
    const y = 118 + ((i * 23 + t * 5) % 146);
    line(c, '#8fd3d8', 2.4, mid - 34 + i * 11, y, mid - 35 + i * 11.4, Math.min(262, y + 26));
  }
  c.fillStyle = wash(c, 252, 312, '#f4fff2', '#a7e0da', '#54bdb9');
  c.fillRect(-half, 256, half * 2, 60);
  glow(c, mid, 262, 92, '#ffffff');
  // A bow in the spray.
  c.lineWidth = 5;
  for (const [i, ink] of ['#ff9d7a55', '#ffe08a66', '#8fe0b066', '#7cc6e455'].entries()) {
    c.strokeStyle = ink;
    c.beginPath();
    c.arc(mid + 64, 282, 122 - i * 5, Math.PI * 1.06, Math.PI * 1.78);
    c.stroke();
  }
  // Two banks, falling away under the trees.
  c.fillStyle = wash(c, 282, 800, '#a9d57c', '#5fae5c', '#2f7d4d', '#1c5a42');
  c.beginPath();
  c.moveTo(-half, 292);
  for (let x = -half; x <= half + 40; x += 40) c.lineTo(x, 291 - 7 * Math.abs(Math.sin(x / 57 + 2)));
  c.lineTo(half, 802 + v.bottom);
  c.lineTo(-half, 802 + v.bottom);
  c.fill();
  // Hedges and copses along the far bank.
  for (let i = -Math.ceil(half / 40); i <= half / 40; i++) {
    const x = i * 40 + mid * 1.6 + 14 * grain(i);
    if (Math.abs(x - mid) < 58) continue;
    const r = 11 + 13 * grain(i + 4);
    dots(c, i % 3 ? '#2f8159' : '#46965c', [x, 292 - r * 0.5, r * 1.3, r, x + r, 293 - r * 0.3, r, r * 0.8]);
    oval(c, i % 3 ? '#6fb966' : '#93cc6c', x - r * 0.3, 288 - r * 0.7, r * 0.8, r * 0.5);
  }
  // Tufts and flowers over the meadows, sliding by.
  const tuft: number[] = [],
    bloom: number[] = [],
    gold: number[] = [];
  for (let layer = 0; layer < 2; layer++) {
    const step = layer ? 64 : 40,
      run = t * (layer ? 5 : 2.2);
    for (const side of [-1, 1]) {
      for (let i = Math.ceil((90 - run) / step); i < (half + 40 - run) / step; i++) {
        const r = i * step + run,
          n = i * 5 + side + layer * 31,
          k = r / 420,
          x = side * r - v.pan * 0.5,
          y = 318 + k * (150 + layer * 190) + 60 * grain(n) * (0.4 + k),
          q = (layer ? 5 : 3) * (0.6 + 0.8 * k);
        tuft.push(x, y, q * 3.4, q * 0.9);
        (n % 3 ? bloom : gold).push(x - q, y - q * 0.6, q * 0.62, q * 0.52, x + q * 1.4, y - q * 0.2, q * 0.5, q * 0.42);
      }
    }
  }
  dots(c, '#2f8a4f8c', tuft);
  dots(c, '#fff8dc', bloom);
  dots(c, '#ffd25a', gold);
}
function cut2(c: Brush, x: number, k: number, ink: string, d: string) {
  c.save();
  c.translate(x, 0);
  c.scale(k, 1);
  cut(c, ink, d);
  c.restore();
}

const willow = 'M-172 -58Q-206 -190 -130 -282Q-70 -352 10 -346Q104 -346 154 -270Q208 -186 178 -44L162 -122L150 -20L132 -130L116 -34L100 -140L84 -66L66 -160L34 -84L8 -170L-20 -74L-44 -160L-64 -40L-88 -140L-106 -12L-124 -130L-144 -34L-154 -120Z';
const drape = 'M-168 -96Q-190 -200 -122 -276Q-64 -342 10 -340Q60 -340 100 -312Q30 -318 -8 -250L-24 -120L-40 -240Q-66 -200 -70 -92L-88 -210Q-116 -170 -112 -60L-130 -180Q-150 -150 -146 -80Z';
const blades = 'M-30 6L-54 -70L-22 -8L-34 -112L-10 -10L-6 -138L6 -8L30 -118L18 -6L56 -84L34 6Z';
const boulder = 'M-54 8Q-62 -22 -34 -40Q-8 -58 24 -46Q56 -36 56 6Z';

function prop(c: Brush, v: View, p: Plane, side: number, i: number) {
  const g = grain(i * 5 + side * 3),
    kind = Math.abs(i * 2 + (side > 0 ? 1 : 0)) % 5;
  const x = p.x + side * p.k * (v.lane * 2.36 + [64, 190, 90, 250, 130][kind]! + 70 * g);
  if (Math.abs(x) > v.half + 230 * p.k) return;
  c.save();
  c.translate(x, p.y);
  c.scale(p.k * side, p.k);
  if (kind === 1 || kind === 3) {
    const s = 0.95 + 0.5 * g;
    c.scale(s, s);
    oval(c, '#1c5a4288', 10, 4, 130, 22);
    if (kind === 1) {
      cut(c, '#4a3a35', 'M-24 8L-12 -120L-52 -200L-6 -160L4 -230L18 -160L60 -210L16 -112L28 8Z');
      cut(c, '#1d6b4d', willow);
      cut(c, '#58ab59', drape);
      cut(c, '#b5d968', 'M-160 -150Q-168 -214 -118 -268Q-62 -336 10 -338Q-52 -316 -84 -262Q-128 -226 -160 -150ZM-30 -300Q10 -330 60 -318Q20 -306 -4 -270Z');
    } else {
      cut(c, '#5b4034', 'M-14 8L-8 -130H10L18 8Z');
      cut(c, '#226c4c', 'M-104 -130Q-136 -190 -88 -226Q-96 -290 -30 -292Q6 -340 54 -300Q112 -292 104 -232Q144 -186 100 -138Q60 -96 6 -116Q-60 -92 -104 -130Z');
      cut(c, '#5fb158', 'M-96 -150Q-122 -192 -80 -222Q-86 -280 -28 -282Q6 -328 48 -294Q70 -290 82 -272Q40 -286 24 -252Q-20 -262 -28 -218Q-76 -206 -96 -150Z');
      cut(c, '#c2e071', 'M-82 -210Q-82 -276 -28 -280Q2 -320 40 -296Q0 -296 -8 -262Q-52 -264 -58 -224Z');
      dots(c, '#ffb35c', [30, -200, 7, 7, 62, -176, 7, 7, -30, -160, 7, 7, 4, -230, 6, 6, 70, -230, 6, 6]);
    }
  } else if (kind === 4 && i % 3 === 0) {
    // A ferryman's hut.
    cut(c, '#6b4335', 'M-66 6V-92H62V6Z');
    cut(c, '#f1d59a', 'M-60 0V-90H56V0Z');
    cut(c, '#c98f5a', 'M30 0V-90H56V0ZM-60 -8H56V0H-60Z');
    cut(c, '#c2432f', 'M-86 -86L-4 -156L82 -86Z', '#5a2230', 6);
    cut(c, '#f07a44', 'M-74 -90L-4 -150L10 -136L-46 -90Z');
    cut(c, '#4a2c33', 'M-14 0V-50Q0 -62 14 -50V0ZM-46 -36V-62H-28V-36Z');
    cut(c, '#ffe28a', 'M-43 -40V-58H-31V-40Z');
  } else {
    cut(c, '#2a6d55', blades);
    cut(c, '#7cc063', 'M-30 6L-54 -70L-26 -6L-34 -112L-16 -8L-6 -138L-2 -6L30 -118L10 -6L56 -84L26 6Z');
    for (const [bx, by] of [[-30, -104], [2, -126], [34, -98]] as const) {
      line(c, '#2a6d55', 3, bx * 0.3, 0, bx, by);
      line(c, '#8a4b2e', 9, bx * 0.9, by * 0.86, bx, by);
    }
    if (kind === 2) {
      c.translate(52, 6);
      cut(c, '#5b6f78', boulder);
      cut(c, '#a9bdb8', 'M-50 -8Q-54 -24 -32 -38Q-8 -54 22 -44Q-6 -40 -14 -24Q-36 -24 -50 -8Z');
      cut(c, '#7fae5a', 'M-34 -40Q-8 -58 24 -46Q8 -36 -6 -42Q-16 -30 -34 -40Z');
    } else dots(c, '#fff6d8', [58, -10, 8, 6, 72, -4, 7, 5, 46, -2, 7, 5]);
  }
  c.restore();
}

export const river: Land = {
  far,
  prop,
  every: 6,
  streak: '#ffffffc9',
  shade: ['#0b4a5a00', '#0a3f5366'],
  slab(c, s, v) {
    const { a, b, n } = s,
      h = a.y - b.y,
      u = clamp((0.62 - a.k) / 0.5);
    slab(c, haze('#5c9a55', '#a3d07a', u), s, -2.62, 2.62);
    slab(c, haze('#e8cf95', '#f4e9b8', u), s, -2.36, 2.36);
    slab(c, haze('#58c4bd', '#b5ebe0', u), s, -2.2, 2.2);
    const tone = n % 2 ? '#1797a6' : '#1b9fab';
    slab(c, haze(tone, '#8fdcd6', u), s, -1.72, 1.72);
    if (h < 1.6) return;
    for (const l of [-0.5, 0.5]) if (n % 3) slab(c, '#d9fff2b8', s, l - 0.022, l + 0.022, 0, 1);
    if (h < 3) return;
    // Lens-shaped glints.
    c.fillStyle = '#d6fff3a8';
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const x = a.x + (grain(n * 7 + i) - 0.5) * 3.1 * a.lane,
        y = b.y + (0.15 + 0.7 * grain(n * 3 + i)) * h,
        w = (0.1 + 0.2 * grain(i + n)) * a.lane,
        r = Math.min(4, h * 0.12);
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x, y - r * 2, x + w, y);
      c.quadraticCurveTo(x, y + r * 0.6, x - w, y);
    }
    c.fill();
    c.fillStyle = '#0d768c80';
    c.beginPath();
    for (let i = 0; i < 2; i++) {
      const x = a.x + (grain(n * 13 + i) - 0.5) * 2.8 * a.lane,
        y = b.y + (0.3 + 0.6 * grain(n * 5 + i)) * h,
        w = (0.16 + 0.26 * grain(i * 3 + n)) * a.lane;
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x, y - h * 0.28, x + w, y);
      c.quadraticCurveTo(x, y + h * 0.08, x - w, y);
    }
    c.fill();
  },
  strips(c, run) {
    for (const edge of [-1, 1]) {
      strip(c, '#f6fff4', run, edge * 2.2, 0.05);
      strip(c, '#e9fff6b0', run, edge * 1.74, 0.03);
    }
  },
  // Channel poles mark the edge of the lanes.
  trim(c, { a, b, n }, edge) {
    if (n % 5 === 2 && a.k > 0.2) {
      const x = a.x + edge * (1.95 + 0.12 * grain(n)) * a.lane;
      c.save();
      c.translate(x, a.y);
      c.scale(a.k, a.k * 0.9);
      dots(c, '#2f8a63', [-6, 2, 24, 8, 20, 8, 17, 6]);
      dots(c, '#7cc873', [-8, 0, 20, 5, 19, 6, 13, 4]);
      if (n % 2) cut(c, '#ffc9d8', 'M-16 -2Q-20 -16 -8 -14Q-6 -24 2 -14Q14 -16 8 -2Q-4 4 -16 -2Z', '#d9607f', 2);
      c.restore();
    }
    if (n % 5) return;
    c.save();
    c.translate(a.x + edge * 1.6 * a.lane, a.y);
    c.scale(a.k, a.k);
    oval(c, '#e6fff6b0', 0, 2, 26, 8);
    cut(c, '#3a2030', 'M-9 4V-86H9V4Z');
    cut(c, '#fff3d6', 'M-6 2V-83H6V2Z');
    cut(c, '#d9402c', 'M-6 -4V-22H6V-4ZM-6 -42V-60H6V-42Z');
    oval(c, '#3a2030', 0, -88, 12, 10);
    oval(c, '#ffc84a', 0, -89, 9, 7);
    c.restore();
  },
};
