// The whole wood, painted once for each light: sky, hills, water, plants, the ribbon and the places
// along it. The table lays the three pictures over each other and fades between them.
import type { Place, Space } from '../types';
import * as flora from './flora';
import type { Leaf } from './flora';
import { type Hour, type Pen, grain, penFor } from './ink';
import { RIBBON_SET } from './marks';
import { PICTURES, ROOM, cake, duck, lantern, lanternTree, lilies, lotus, pad, post, snowman, spool } from './places';
import { type Point, RIBBON, SLANT, type Shape, type Way, beside, placeAt } from './ways';

type Zone = 'meadow' | 'mushroom' | 'honey' | 'river' | 'mill' | 'pond' | 'snow' | 'grove' | 'lantern';
/** Ground at the crest, lower down, and the grass that grows on it: dark and light. */
const GROUND: Record<Zone, [string, string, string, string, string]> = {
  meadow: ['#c5e06a', '#9ccb55', '#79b046', '#5c9a3e', '#dcf08c'],
  mushroom: ['#7fbf78', '#559c68', '#3b7f5c', '#2f6f55', '#a3d98b'],
  honey: ['#f0dc6e', '#d9c250', '#bfa53c', '#9a8a2c', '#fff0a0'],
  river: ['#b4dc78', '#8cc466', '#66a758', '#4c8f4c', '#d4ee98'],
  mill: ['#ffd27c', '#f2b052', '#d98c3c', '#b86a2c', '#ffe7a8'],
  pond: ['#a4d98c', '#74bd78', '#4f9f6c', '#3a865e', '#c9efa4'],
  snow: ['#ffffff', '#e6f2f5', '#c4dcea', '#a4c6dc', '#ffffff'],
  grove: ['#cfe3a0', '#a5c98c', '#7dac7e', '#649a72', '#ffd3dc'],
  lantern: ['#9fd08e', '#6cb07c', '#46906f', '#347a62', '#c6eaa0'],
};
interface Hill {
  zone: Zone;
  crest: number[]; // left to right
}
interface Plan {
  horizon: number;
  sun: Point;
  moon: Point;
  hills: Hill[]; // far to near
  river: number[];
  pool: [x: number, y: number, rx: number, ry: number];
  places: Record<Exclude<Place, 'bridge' | 'pond'>, [x: number, y: number, size: number]>;
  tree: [x: number, y: number, size: number];
  spool: [x: number, y: number];
  extras: [what: keyof typeof EXTRAS, x: number, y: number, size?: number][];
}
const PLANS: Record<Shape, Plan> = {
  wide: {
    horizon: 400,
    sun: { x: 1130, y: 150 },
    moon: { x: 1130, y: 130 },
    hills: [
      { zone: 'lantern', crest: [-20, 470, 200, 440, 420, 392, 640, 356, 860, 378, 1080, 402, 1420, 372] },
      { zone: 'snow', crest: [-20, 340, 130, 306, 280, 344, 372, 432, 470, 462, 566, 512, 640, 616, 690, 760, 720, 930, 736, 1160] },
      { zone: 'grove', crest: [690, 1160, 698, 720, 760, 610, 870, 538, 1010, 512, 1200, 524, 1420, 486] },
      { zone: 'pond', crest: [530, 1160, 548, 860, 610, 716, 720, 654, 860, 652, 980, 716, 1050, 820, 1072, 1160] },
      { zone: 'mill', crest: [962, 1160, 990, 820, 1060, 720, 1180, 680, 1300, 690, 1420, 664] },
      { zone: 'river', crest: [930, 1160, 990, 1000, 1090, 922, 1230, 900, 1420, 890] },
      { zone: 'honey', crest: [560, 1160, 610, 1010, 690, 930, 800, 898, 940, 918, 1050, 990, 1100, 1160] },
      { zone: 'mushroom', crest: [250, 1160, 300, 990, 390, 905, 510, 888, 610, 912, 690, 990, 740, 1080, 764, 1160] },
      { zone: 'meadow', crest: [-20, 884, 110, 872, 220, 900, 310, 968, 370, 1060, 400, 1160] },
    ],
    river: [1430, 716, 1330, 744, 1236, 780, 1176, 806, 1150, 850, 1160, 912, 1206, 960, 1236, 1010, 1270, 1080, 1290, 1180],
    pool: [800, 792, 78, 76],
    places: { mushroom: [604, 1040, 0.82], honey: [806, 1012, 0.78], mill: [1098, 806, -0.9], burrow: [226, 786, 0.86] },
    tree: [566, 404, 1],
    spool: [48, 1118],
    extras: [
      ['cabin', 116, 420, 0.8], ['cabin', 236, 470, 1], ['pines', 60, 470], ['snowman', 420, 742], ['tent', 1010, 540, 0.9], ['fire', 1090, 548],
      ['party', 950, 404], ['balloon', 300, 170, 1], ['picnic', 218, 1000], ['hay', 1300, 800], ['scarecrow', 1240, 730, 0.9], ['pumpkins', 1010, 940], ['stump', 460, 1130],
      ['boat', 1330, 1010], ['swing', 1330, 430, 0.9],
    ],
  },
  tall: {
    horizon: 500,
    sun: { x: 556, y: 150 },
    moon: { x: 516, y: 130 },
    hills: [
      { zone: 'lantern', crest: [-20, 520, 160, 462, 320, 436, 480, 460, 660, 512] },
      { zone: 'grove', crest: [-20, 742, 120, 726, 260, 700, 420, 694, 560, 690, 660, 664] },
      { zone: 'snow', crest: [-20, 920, 120, 902, 260, 916, 400, 888, 530, 860, 660, 868] },
      { zone: 'pond', crest: [-20, 1356, 150, 1344, 330, 1352, 470, 1336, 660, 1250] },
      { zone: 'mill', crest: [-20, 1626, 110, 1622, 230, 1616, 310, 1560, 380, 1500, 500, 1488, 660, 1462] },
      { zone: 'river', crest: [130, 2380, 170, 1800, 300, 1752, 470, 1762, 660, 1720] },
      { zone: 'honey', crest: [-20, 1746, 100, 1734, 190, 1756, 290, 1846, 330, 1960, 352, 2090, 360, 2380] },
      { zone: 'mushroom', crest: [170, 2380, 220, 2160, 320, 2056, 440, 2004, 560, 1990, 660, 1960] },
      { zone: 'meadow', crest: [-20, 2176, 120, 2166, 250, 2192, 350, 2240, 430, 2312, 460, 2380] },
    ],
    river: [215, 1580, 226, 1640, 224, 1700, 268, 1762, 380, 1796, 470, 1812, 540, 1850, 600, 1890, 660, 1900],
    pool: [196, 1544, 84, 66],
    places: { mushroom: [546, 2250, 0.86], honey: [140, 1872, 0.76], mill: [418, 1626, 0.92], burrow: [444, 1182, 0.94] },
    tree: [322, 456, 1],
    spool: [62, 2350],
    extras: [
      ['cabin', 206, 1118, 0.92], ['snowman', 200, 1340], ['tent', 200, 890, 0.9], ['fire', 296, 886], ['party', 500, 560], ['balloon', 120, 210, 1],
      ['picnic', 120, 2230], ['hay', 560, 1580, 0.9], ['scarecrow', 340, 1846, 0.86], ['pumpkins', 520, 1636], ['stump', 372, 2196], ['swing', 470, 700, 0.9],
    ],
  },
};

const smooth = (pts: number[], close = '') => {
  const p = (i: number) => {
    const k = Math.max(0, Math.min(pts.length / 2 - 1, i));
    return [pts[k * 2], pts[k * 2 + 1]];
  };
  let d = `M${p(0)}`;
  for (let i = 0; i < pts.length / 2 - 1; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return d + close;
};

// ---------- sky ----------
const SKY: [string, string, string, string][] = [
  ['#4fb0cd', '#8fd6d8', '#d8f0cf', '#fff0bd'],
  ['#4a3f78', '#b5567a', '#f98a5c', '#ffd68a'],
  ['#0b1a3f', '#17386a', '#2a6b8c', '#7cc4bd'],
];
const PEAKS = ['#8fb9c6', '#a86a8c', '#27507c'];
const PEAK_LIGHT = ['#cfe6e4', '#f0a088', '#4f86ac'];
const FAR = ['#8cc7a8', '#a06a78', '#1f5672'];
const NEAR = ['#5fa886', '#7f4f66', '#174460'];
function sky(p: Pen, plan: Plan, W: number) {
  const { c, hour } = p;
  const H = plan.horizon;
  const g = c.createLinearGradient(0, 0, 0, H);
  SKY[hour].forEach((ink, i) => g.addColorStop([0, 0.4, 0.76, 1][i], ink));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H + 260);
  if (hour === 2) {
    for (let i = 0; i < W / 7; i++) {
      const s = 0.5 + grain(i + 9) * 1.5;
      c.globalAlpha = 0.4 + grain(i * 3) * 0.6;
      p.raw(i % 5 ? '#fff8dc' : '#a8f0ee', `M${grain(i) * W} ${grain(-i - 1) * H * 0.92}m0 ${-s * 1.6}l${s * 0.5} ${s * 1.1} ${s * 1.1} ${s * 0.5} ${-s * 1.1} ${s * 0.5} ${-s * 0.5} ${s * 1.1} ${-s * 0.5} ${-s * 1.1} ${-s * 1.1} ${-s * 0.5} ${s * 1.1} ${-s * 0.5}Z`);
    }
    c.globalAlpha = 1;
  }
  const { x, y } = hour === 2 ? plan.moon : hour === 1 ? { x: plan.sun.x, y: H - 90 } : plan.sun;
  const halo = c.createRadialGradient(x, y, 20, x, y, 230);
  const ink = ['#fff6c4', '#ffd277', '#c9ffe9'][hour];
  halo.addColorStop(0, ink + 'cc');
  halo.addColorStop(0.3, ink + '55');
  halo.addColorStop(1, ink + '00');
  c.fillStyle = halo;
  c.fillRect(x - 230, y - 230, 460, 460);
  for (const [r, a] of [[56, '66'], [44, 'ff']] as const) p.raw(['#fffbe0', '#fff0b8', '#f3ffe9'][hour] + a, `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`);
  if (hour === 2) for (const [mx, my, r] of [[-14, -12, 8], [12, 14, 11], [18, -10, 5], [-10, 18, 5]]) p.raw('#bfe3cf99', `M${x + mx - r} ${y + my}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`);
  // Peaks, then two bands of far trees, each closer to the ground's own color.
  for (let i = 0; i < W / 210 + 1; i++) {
    const px = i * 210 + 40 * grain(i + 3) - 40;
    const s = 0.8 + 0.55 * grain(i + 11);
    p.at(px, H + 20, i % 2 ? -s : s, () => {
      p.raw(PEAKS[hour], 'M-190 60L-124-36-96-58-70-100-38-140-14-178 0-196 26-152 48-138 76-88 104-66 130-24 196 60Z');
      p.raw(PEAK_LIGHT[hour], 'M-70-100L-38-140-14-178 0-196-4-150-20-164-34-104-46-118-70-62-86-76-110-24-124-36-96-58ZM26-152L48-138 60-116 44-124Z');
      p.raw(hour === 2 ? '#a9d4e4' : hour === 1 ? '#ffd2ae' : '#ffffff', 'M-46-128L-38-140-14-178 0-196 26-152 48-138 58-120 36-130 22-122 8-156-2-126-16-150-26-122Z');
    }, s);
  }
  const mist = c.createLinearGradient(0, H - 130, 0, H + 60);
  mist.addColorStop(0, SKY[hour][3] + '00');
  mist.addColorStop(1, SKY[hour][3] + 'cc');
  c.fillStyle = mist;
  c.fillRect(0, H - 130, W, 400);
  for (const [band, ink] of [[0, FAR[hour]], [1, NEAR[hour]]] as const)
    for (let i = -1; i < W / 26 + 1; i++) {
      const tx = i * 26 + 12 * grain(i + band * 50);
      const base = H - 26 + band * 34 - 26 * Math.sin((tx / W) * 7 + band * 2);
      const h = 34 + 34 * grain(i * 3 + band);
      const w = h * 0.3;
      p.raw(ink, `M${tx} ${base - h}L${tx + w * 0.55} ${base - h * 0.55} ${tx + w * 0.36} ${base - h * 0.56} ${tx + w} ${base} V${base + 200}H${tx - w}V${base}L${tx - w * 0.36} ${base - h * 0.56} ${tx - w * 0.55} ${base - h * 0.55}Z`);
    }
}

// ---------- standing things ----------
const O = '#43263a';
const EXTRAS = {
  cabin(p: Pen) {
    p.shade(4, 2, 50, 9);
    p.cut('#9a6242', 'M-36 2V-34H36V2Z', O, 2.4);
    p.stroke('#6f4232', 1.6, 'M-36-10H36M-36-22H36');
    p.lamp(18, -18, 40);
    p.pane('M10-10V-26H26V-10Z', O, 2.2);
    p.cut('#5f3728', 'M-22 2V-24H-6V2Z', O, 2.2);
    p.cut('#7d5a6a', 'M18-52V-78H30V-44Z', O, 2.2);
    p.cut('#ffffff', 'M-48-30C-36-44-20-62 0-72 20-62 36-44 48-30 44-24 38-32 32-26 24-20 18-32 8-28-4-22-10-32-20-28-30-22-40-26-48-30Z', O, 2.4);
    p.cut('#c3dae6', 'M48-30C36-44 20-62 0-72 14-54 20-40 18-29 24-28 26-22 32-26 38-32 44-24 48-30Z');
  },
  pines(p: Pen) {
    p.at(-34, 6, 1, () => flora.pine(p, 92, true, 2));
    p.at(20, 0, 1, () => flora.pine(p, 116, true, 3));
  },
  snowman: (p: Pen) => snowman(p),
  tent(p: Pen) {
    p.shade(4, 2, 54, 10);
    p.cut('#e8743f', 'M-52 2L0-66 52 2Q0 12-52 2Z', O, 2.8);
    p.cut('#fff3d6', 'M-34-22L0-66 34-22 26-11 0-44-26-11Z');
    p.cut('#b8482e', 'M52 2L0-66 18 6Q36 6 52 2Z');
    p.lamp(0, -14, 46);
    p.pane('M-16 6L0-36 16 6Q0 9-16 6Z', O, 2.4);
    p.stroke(O, 2.4, 'M0-66V-82');
    p.cut('#ffd03a', 'M0-82L18-76 0-70Z', O, 1.8);
  },
  fire(p: Pen) {
    p.lamp(0, -10, 74, '#ff9d3c');
    p.cut('#7a4a37', 'M-20 3L16-7 19-1-17 9ZM20 3L-16-7-19-1 17 9Z', O, 2);
    p.raw('#ff8a2b', 'M0-36C14-22 16-6 0-2-16-6-14-18-6-24-6-16 0-20 0-36Z', p.tone(O), 2);
    p.raw('#ffe27a', 'M0-20C7-12 7-5 0-3-7-5-6-12 0-20Z');
  },
  party(p: Pen) {
    p.shade(2, 4, 48, 10);
    p.stroke(O, 3, 'M-30 2V-16M30 2V-16');
    p.cut('#fff6e0', 'M-42-18Q0-6 42-18V-4L34-10 24-2 14-9 2-1-10-9-22-2-32-10-42-4Z', O, 2.2);
    p.oval(O, 0, -20, 43.5, 9.5);
    p.oval('#fffaf0', 0, -20, 41, 7.4);
    p.at(0, -20, 0.9, () => cake(p));
    p.at(-28, -20, 0.8, () => p.cut('#8d5bbd', 'M-7 0L-9-14H9L7 0Z', O, 2));
    p.at(27, -19, 0.8, () => p.cut('#2f8fd6', 'M-7 0L-9-14H9L7 0Z', O, 2));
    p.at(-58, 6, 1, () => {
      p.cut('#e2453b', 'M-13 2V-20H13V2Z', O, 2.2);
      p.cut('#ffd03a', 'M-3 2V-20H3V2ZM-1-20C-14-34-16-18-1-20 14-34 16-18-1-20Z', O, 1.6);
    });
  },
  picnic(p: Pen) {
    p.cut('#e2453b', 'M-46 0L-10-15 44-4 6 13Z', O, 2.4);
    p.cut('#fff6e0', 'M-28-7L10 7 20 3-18-11ZM-12-14L34-2 38-4-8-15ZM-40-2L-22-9 18 5 2 11Z');
    p.at(0, -4, 0.9, () => {
      p.cut('#c98a52', 'M-15 0L-18-13H18L15 0Q0 5-15 0Z', O, 2.2);
      p.stroke(O, 5, 'M-13-13Q0-38 13-13');
      p.stroke('#c98a52', 2.4, 'M-13-13Q0-38 13-13');
      p.cut('#8a5236', 'M-18-13H18V-17H-18Z', O, 1.8);
    });
  },
  hay(p: Pen) {
    p.shade(4, 2, 30, 8);
    p.cut('#e9b13f', 'M-26-16A16 17 0 1 1-26 1H10V-32H-22Z', O, 2.4);
    p.cut('#f7cf5c', 'M-26 1A16.500 17 0 1 1-20-32 16.500 17 0 0 1-26 1Z', O, 2.4);
    p.cut('#c98f2b', 'M-4-32H12Q24-28 24-15T12 2H-2Q12-14-4-32Z', O, 2.4);
    p.stroke('#c98f2b', 2, 'M-24-15a5 5 0 1 1 6 4M-30-15a10 10 0 1 1 10 11');
  },
  scarecrow(p: Pen) {
    p.stroke(O, 7, 'M0 2V-60M-30-44H30');
    p.stroke('#8a5a3a', 3.4, 'M0 2V-60M-30-44H30');
    p.cut('#3f7fc0', 'M-24-50H24V-38H12L15-12H-15L-12-38H-24Z', O, 2.4);
    p.cut('#ffd03a', 'M-6-34H6V-22H-6Z', O, 1.6);
    p.oval(O, 0, -62, 12.5);
    p.oval('#f3dcae', 0, -62, 10.4);
    p.oval(O, -4, -63, 1.6);
    p.oval(O, 4, -63, 1.6);
    p.stroke(O, 1.6, 'M-4-57Q0-54 4-57');
    p.cut('#8a5a3a', 'M-20-68Q0-74 20-68L10-74 6-88H-6L-10-74Z', O, 2.2);
  },
  pumpkins(p: Pen) {
    for (const [x, y, s] of [[-18, -2, 0.8], [16, 0, 1.05], [-2, 6, 0.6]])
      p.at(x, y, s, () => {
        p.shade(2, 1, 17, 4);
        p.cut('#f0812c', 'M0-20C16-26 22-6 12 0 4 4-4 4-12 0-22-6-16-26 0-20Z', O, 2.2);
        p.cut('#ffab55', 'M-10-18C-18-12-15-3-8 0-11-8-10-14-4-20Z');
        p.stroke('#b8541c', 1.8, 'M0-19Q-5-8 0 1M7-19Q12-8 6 0');
        p.stroke(O, 4.4, 'M0-19Q0-26 5-27');
        p.stroke('#5b9a3c', 2.2, 'M0-19Q0-26 5-27');
      });
  },
  stump(p: Pen) {
    p.shade(3, 1, 22, 6);
    p.cut('#8a5a3f', 'M-20 3Q-13-4-14-18H14Q13-4 21 3 10 6 0 4T-20 3Z', O, 2.2);
    p.oval(O, 0, -18, 15.4, 6.2);
    p.oval('#e9bf85', 0, -18, 13.2, 4.6);
    p.ring('#b5814f', 1.4, 0, -18, 7, 2.4);
    p.at(17, 0, 0.5, () => flora.toadstool(p, 34, '#e2452f', 2));
  },
  boat(p: Pen) {
    p.cut('#c9502f', 'M-34-6Q0 4 34-6 26 12 0 12T-34-6Z', O, 2.4);
    p.cut('#8f342c', 'M-34-6Q0 4 34-6 0-16-34-6Z', O, 2.2);
    p.stroke('#ffd9a0', 2.6, 'M-28 0Q0 9 28 0');
  },
  swing(p: Pen) {
    p.at(0, 0, 1, () => flora.broadleaf(p, 150, 'bloom', 41));
    p.stroke('#8a5a3f', 5, 'M4-66Q30-76 48-70');
    p.stroke(O, 1.8, 'M30-72V-22M46-70V-22');
    p.cut('#e2453b', 'M25-24H51V-18H25Z', O, 2);
  },
  balloon() {}, // floats: drawn by the table
};
/** Room an extra needs for its trees and grass to stay out of: half width, height. */
const EXTRA_ROOM: Partial<Record<keyof typeof EXTRAS, [number, number]>> = { cabin: [54, 80], tent: [58, 84], party: [70, 60], picnic: [52, 40], hay: [40, 40], scarecrow: [36, 92], swing: [60, 140], pines: [60, 110] };

const TREES: Record<Zone, [kind: 'tree' | 'birch' | 'pine' | 'snowpine' | 'willow' | 'toadstool' | 'bush' | 'sunflower' | 'bells' | 'rock' | 'snowrock', leaf: Leaf | string, low: number, high: number][]> = {
  meadow: [['tree', 'meadow', 84, 124], ['birch', 'meadow', 90, 120], ['bush', 'meadow', 18, 28], ['tree', 'lush', 90, 120]],
  mushroom: [['toadstool', '#e2452f', 44, 92], ['toadstool', '#8d5bbd', 36, 70], ['toadstool', '#f08d35', 34, 64], ['pine', '', 90, 140], ['tree', 'deep', 100, 140], ['bush', 'deep', 18, 28]],
  honey: [['sunflower', '', 44, 70], ['sunflower', '', 50, 74], ['tree', 'honey', 80, 112], ['bush', 'gold', 17, 26], ['sunflower', '', 44, 66]],
  river: [['birch', 'lush', 86, 116], ['bush', 'lush', 18, 26], ['willow', '', 92, 120], ['tree', 'meadow', 84, 112]],
  mill: [['tree', 'amber', 84, 126], ['tree', 'rust', 84, 120], ['birch', 'gold', 90, 124], ['bush', 'amber', 17, 26], ['tree', 'gold', 80, 110]],
  pond: [['willow', '', 100, 136], ['bush', 'lush', 18, 27], ['tree', 'lush', 86, 120], ['birch', 'lush', 88, 112]],
  snow: [['snowpine', '', 76, 136], ['snowpine', '', 90, 150], ['snowpine', '', 60, 100], ['snowrock', '', 12, 22]],
  grove: [['tree', 'bloom', 84, 126], ['tree', 'plum', 84, 120], ['bells', '#8fe3ff', 40, 58], ['birch', 'bloom', 86, 116], ['bells', '#ffb0e6', 38, 54]],
  lantern: [['tree', 'night', 86, 126], ['pine', '', 90, 136], ['bells', '#ffe07a', 38, 54], ['tree', 'lush', 80, 112], ['bush', 'night', 18, 28]],
};
function plant(p: Pen, kind: string, leaf: string, h: number, seed: number) {
  switch (kind) {
    case 'tree': return flora.broadleaf(p, h, leaf as Leaf, seed);
    case 'birch': return flora.birch(p, h, leaf as Leaf, seed);
    case 'pine': return flora.pine(p, h, false, seed);
    case 'snowpine': return flora.pine(p, h, true, seed);
    case 'willow': return flora.willow(p, h, seed);
    case 'toadstool': return flora.toadstool(p, h, leaf, seed);
    case 'bush': return flora.bush(p, h, leaf as Leaf, seed, grain(seed) < 0.5 ? '#e2453b' : undefined);
    case 'sunflower': return flora.sunflower(p, h, seed);
    case 'bells': return flora.bells(p, h, leaf, seed);
    default: return flora.rock(p, h, kind === 'snowrock');
  }
}
const LOW = new Set(['bush', 'rock', 'snowrock']);
const SPREAD: Record<string, number> = { tree: 0.36, birch: 0.32, pine: 0.28, snowpine: 0.28, willow: 0.46, toadstool: 0.46, bush: 1.1, sunflower: 0.32, bells: 0.36, rock: 1.1, snowrock: 1.1 };

export interface Layout {
  way: Way;
  spaces: readonly Space[];
}
/** Things the table animates, and where they stand. */
export function living(shape: Shape) {
  const plan = PLANS[shape];
  return { wheel: plan.places.mill, pool: plan.pool, tree: plan.tree, balloon: plan.extras.find(([what]) => what === 'balloon')!, burrow: plan.places.burrow, mushroom: plan.places.mushroom, honey: plan.places.honey, fire: plan.extras.find(([what]) => what === 'fire')! };
}
/** Which light is up: 0 full day to 2 full night, for a leader this far along (0 to 1). */
export const daylight = (part: number) => (part < 0.3 ? 0 : part < 0.5 ? (part - 0.3) / 0.2 : part < 0.66 ? 1 : part < 0.82 ? 1 + (part - 0.66) / 0.16 : 2);

export function paint(c: CanvasRenderingContext2D, { way, spaces }: Layout, hour: Hour) {
  const p = penFor(c, hour);
  const W = way.width;
  const H = way.height;
  const plan = PLANS[way.shape];
  c.save();
  sky(p, plan, W);

  // Hills, and which of them any point stands on.
  const outlines = plan.hills.map(({ crest }) => new Path2D(smooth(crest, `L${crest[crest.length - 2]} ${H + 20}L${crest[0]} ${H + 20}Z`)));
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  const zones = plan.hills.map((h) => h.zone);
  const zoneAt = (x: number, y: number): Zone | null => {
    for (let i = outlines.length - 1; i >= 0; i--) if (c.isPointInPath(outlines[i], x, y)) return zones[i];
    return null;
  };
  const inked = new Map<string, Zone | null>();
  const zone = (x: number, y: number) => {
    const key = `${x | 0},${y | 0}`;
    let z = inked.get(key);
    if (z === undefined) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      z = zoneAt(x, y);
      c.restore();
      inked.set(key, z);
    }
    return z;
  };
  c.restore();
  plan.hills.forEach(({ zone: z, crest }, i) => {
    const top = Math.min(...crest.filter((_, k) => k % 2));
    const [light, mid, low] = GROUND[z];
    // The hill's own shadow on what lies behind it.
    c.save();
    c.shadowColor = hour === 2 ? '#04102e88' : '#3a2c4a55';
    c.shadowBlur = 26;
    c.shadowOffsetY = -6;
    c.fillStyle = p.wash(top, top + 330, light, mid, low);
    c.fill(outlines[i]);
    c.restore();
    c.save();
    c.clip(outlines[i]);
    c.lineWidth = 7;
    c.strokeStyle = p.tone(GROUND[z][4]);
    c.globalAlpha = 0.75;
    c.stroke(new Path2D(smooth(crest)));
    c.globalAlpha = 1;
    c.restore();
  });

  // Where the ribbon runs, so nothing grows over it.
  const track: Point[] = [];
  for (let i = -0.5; i < spaces.length; i += 0.2) track.push(way.at(i));
  spaces.forEach((s, i) => {
    if (s.shortcut === undefined) return;
    const [a, b] = [way.at(i), way.at(s.shortcut)];
    for (let t = 0; t <= 1; t += 0.05) track.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  });
  // Landings are wider than the ribbon.
  spaces.forEach((s, i) => {
    if (s.kind === 'path') return;
    const q = way.at(i);
    const r = s.kind === 'place' ? 16 : 42;
    for (let a = 0; a < 8; a++) track.push({ x: q.x + Math.cos((a / 4) * Math.PI) * r, y: q.y + Math.sin((a / 4) * Math.PI) * r * 0.8 });
  });
  const clear = (x: number, y: number, half: number, tall: number, gap = 26) => !track.some((q) => Math.abs(q.x - x) < half + 27 && q.y > y - tall - gap && q.y < y + gap);

  // Soft folds in the ground.
  for (let i = 0; i < (W * H) / 5200; i++) {
    const x = grain(i * 3 + 1) * W;
    const y = plan.horizon * 0.8 + grain(i * 5 + 2) * (H - plan.horizon * 0.8);
    const z = zone(x, y);
    if (!z) continue;
    c.globalAlpha = 0.28;
    const r = 26 + 50 * grain(i);
    p.oval(GROUND[z][i % 2 ? 0 : 2], x, y, r, r * 0.26);
  }
  c.globalAlpha = 1;

  water(p, plan, way);

  // Grass, flowers and pebbles.
  const step = 17;
  for (let gy = plan.horizon * 0.75; gy < H + 10; gy += step)
    for (let gx = 0; gx < W; gx += step) {
      const n = Math.round(gx * 7 + gy * 131);
      const x = gx + (grain(n) - 0.5) * step * 1.4;
      const y = gy + (grain(n + 1) - 0.5) * step * 1.4;
      const z = zone(x, y);
      if (!z || !clear(x, y, 0, 0, 30) || wet(plan, x, y, 8)) continue;
      const pick = grain(n + 2);
      const at = (run: () => void) => p.at(x, y, 1, run);
      if (pick < 0.4) at(() => flora.tuft(p, 7 + 7 * grain(n + 3), GROUND[z][pick < 0.27 ? 3 : 4], n));
      else if (pick < 0.62) at(() => small(p, z, n));
    }

  const { spools } = ribbon(p, way, spaces, plan);
  spools();

  // Everything that stands, back to front.
  const standing: { y: number; run: () => void }[] = [];
  const stand = (x: number, y: number, run: () => void, size = 1) => standing.push({ y, run: () => p.at(x, y, size, run) });
  const taken: [x: number, y: number, half: number, tall: number][] = [[plan.pool[0], plan.pool[1] + plan.pool[3], plan.pool[2] + 14, plan.pool[3] * 2 + 10]];
  stand(plan.tree[0], plan.tree[1], () => lanternTree(p), plan.tree[2]);
  taken.push([plan.tree[0], plan.tree[1], 196 * plan.tree[2], 380 * plan.tree[2]]);
  for (const [id, [x, y, s]] of Object.entries(plan.places)) {
    const k = Math.abs(s);
    stand(x, y, () => PICTURES[id as Place](p, true), s);
    taken.push([x, y + 12, (ROOM[id as Place][0] / 2) * k, ROOM[id as Place][1] * k]);
  }
  stand(...plan.spool, () => spool(p), 0.8);
  taken.push([plan.spool[0], plan.spool[1], 34, 70]);
  for (const [what, x, y, s = 1] of plan.extras) {
    if (what === 'balloon') continue;
    stand(x, y, () => EXTRAS[what](p), s);
    const [half, tall] = EXTRA_ROOM[what] ?? [26, 40];
    taken.push([x, y + 6, half * s, tall * s]);
  }
  const free = (x: number, y: number, half: number, tall: number) =>
    !taken.some(([tx, ty, th, tt]) => Math.abs(tx - x) < (th + half) * 0.86 && y - tall * 0.8 < ty && y > ty - tt * 0.9);
  for (let i = 0; i < 3600; i++) {
    const underfoot = i > 2600;
    const x = grain(i * 2 + 7) * (W + 40) - 20;
    const y = plan.horizon * 0.86 + grain(i * 3 + 5) * (H - plan.horizon * 0.86 + 30);
    const z = zone(Math.max(1, Math.min(W - 1, x)), Math.min(H - 1, y));
    if (!z) continue;
    const list = TREES[z].filter(([kind]) => LOW.has(kind) === underfoot);
    if (!list.length) continue;
    const [kind, leaf, low, high] = list[Math.floor(grain(i + 91) * list.length)];
    const h = low + (high - low) * grain(i + 17);
    const half = h * SPREAD[kind];
    if (!clear(x, y, half * 0.92, underfoot ? h * 1.5 : h, 24) || !free(x, y, half, h) || wet(plan, x, y, 16)) continue;
    stand(x, y, () => plant(p, kind, leaf, h, i));
    taken.push([x, y, half * (underfoot ? 2.6 : 0.94), h * (underfoot ? 2.4 : 0.34)]);
  }
  // Lantern posts light the way, closer together where most matches reach dusk.
  for (let i = 8; i < spaces.length - 2; i += i < placeAt(spaces, 'burrow') ? 7 : 4) {
    const s = way.at(i);
    for (const side of [1, -1]) {
      const q = beside(s, side * (RIBBON / 2 + 15));
      if (!clear(q.x, q.y, 3, 60, 25) || !free(q.x, q.y, 6, 60) || wet(plan, q.x, q.y, 0)) continue;
      const flip = q.x > s.x ? -1 : 1;
      stand(q.x, q.y, () => post(p, 56, RIBBON_SET[(i % 6) as 0].ink), flip);
      break;
    }
  }
  bridge(p, way, placeAt(spaces, 'bridge'), stand);
  standing.sort((a, b) => a.y - b.y);
  for (const s of standing) s.run();

  // The light itself.
  if (hour === 0) {
    c.globalCompositeOperation = 'soft-light';
    const sun = c.createRadialGradient(plan.sun.x, plan.sun.y, 60, plan.sun.x, plan.sun.y, Math.max(W, H) * 0.9);
    sun.addColorStop(0, '#fff2b0aa');
    sun.addColorStop(1, '#2a6a8a44');
    c.fillStyle = sun;
    c.fillRect(0, 0, W, H);
  }
  c.restore();
}

function small(p: Pen, z: Zone, n: number) {
  const k = grain(n + 4);
  const s = 0.8 + 0.5 * grain(n + 5);
  const bloom = (inks: string[]) => flora.flower(p, 3.2 * s, inks[Math.floor(k * inks.length)]);
  switch (z) {
    case 'meadow': return k < 0.3 ? flora.tulip(p, 17 * s, ['#e5473c', '#ffd034', '#f58bb0'][n % 3]) : bloom(['#ffffff', '#ffb3c4', '#ffe27a', '#ffffff']);
    case 'mushroom': return k < 0.5 ? flora.fern(p, 17 * s, n) : k < 0.72 ? flora.toadstool(p, 15 * s, ['#e2452f', '#f08d35', '#8d5bbd'][n % 3], n) : bloom(['#b9e2ff', '#ffffff']);
    case 'honey': return bloom(['#ff9a3c', '#ffffff', '#fff0a0', '#e5473c']);
    case 'river': return k < 0.3 ? flora.reeds(p, 24 * s, n) : bloom(['#8fd0ff', '#ffffff', '#ffd034']);
    case 'mill': return k < 0.62 ? flora.wheat(p, 22 * s, n) : k < 0.8 ? p.cut('#d9532c', 'M-5 0Q0-6 5-1 1 4-5 0Z') : bloom(['#e5473c', '#ffd034']);
    case 'pond': return k < 0.24 ? flora.fern(p, 14 * s, n) : bloom(['#f58bb0', '#ffffff', '#c9a0ea']);
    case 'snow': return k < 0.3 ? p.at(0, 0, 1, () => p.oval('#ffffff', 0, 0, 5 * s, 2)) : k < 0.4 ? flora.bush(p, 7 * s, 'deep', n, '#e5473c') : p.oval('#b4d0e2', 0, 0, 7 * s, 1.6);
    case 'grove': return k < 0.4 ? p.oval('#ffc6d2', 0, 0, 3, 1.8) : k < 0.55 ? flora.bells(p, 26 * s, n % 2 ? '#8fe3ff' : '#ffb0e6', n) : bloom(['#ffffff', '#ffb3c4', '#c9a0ea']);
    case 'lantern': return k < 0.24 ? flora.fern(p, 15 * s, n) : k < 0.4 ? flora.bells(p, 24 * s, '#ffe07a', n) : bloom(['#ffd034', '#ffffff', '#f98b2e']);
  }
}

// ---------- water ----------
const polyline = (pts: number[]) => {
  const out: Point[] = [];
  const p = (i: number) => {
    const k = Math.max(0, Math.min(pts.length / 2 - 1, i));
    return [pts[k * 2], pts[k * 2 + 1]];
  };
  for (let i = 0; i < pts.length / 2 - 1; i++)
    for (let s = 0; s < 10; s++) {
      const t = s / 10;
      const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
      const mix = (k: number) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push({ x: mix(0), y: mix(1) });
    }
  return out;
};
const streams = new Map<Plan, Point[]>();
function wet(plan: Plan, x: number, y: number, gap: number) {
  let stream = streams.get(plan);
  if (!stream) streams.set(plan, (stream = polyline(plan.river)));
  const [px, py, rx, ry] = plan.pool;
  return ((x - px) / (rx + gap)) ** 2 + ((y - py) / (ry + gap)) ** 2 < 1 || stream.some((q) => Math.abs(q.x - x) < 24 + gap && Math.abs(q.y - y) < 20 + gap);
}
function water(p: Pen, plan: Plan, way: Way) {
  const { c } = p;
  const d = smooth(plan.river);
  const course = new Path2D(d);
  for (const [ink, w, dy] of [['#6d5a3c', 60, 4], ['#d9c088', 57, 0], ['#2f8fa6', 47, 2], ['#4bb3c2', 42, 3], ['#7fd6d4', 20, -2]] as const) {
    c.save();
    c.translate(0, dy);
    c.lineWidth = w;
    c.strokeStyle = p.tone(ink);
    c.stroke(course);
    c.restore();
  }
  const run = polyline(plan.river);
  for (let i = 6; i < run.length - 4; i += 5) {
    const q = run[i];
    const x = q.x + (grain(i) - 0.5) * 22;
    p.stroke('#e4fbf2', 2, `M${x - 9} ${q.y + (grain(i + 1) - 0.5) * 16}q5-3.500 9 0t9 0`);
  }
  const [x, y, rx, ry] = plan.pool;
  p.at(x, y, 1, () => lilies(p, rx, ry, 5));
  for (const [dx, dy, r, a] of [[-0.55, -0.44, 13, 0.5], [0.5, -0.56, 12, 2.4], [0.62, 0.3, 14, 3.6], [-0.62, 0.34, 11, 5], [0.02, 0.62, 12, 1]]) p.at(x + dx * rx, y + dy * ry, 1, () => pad(p, r, a));
  p.at(x - 0.5 * rx, y - 0.46 * ry, 1, () => lotus(p, 12));
  p.at(x + 0.12 * rx, y - 0.5 * ry, 1, () => lotus(p, 17));
  p.at(x + 0.6 * rx, y + 0.24 * ry, 1, () => lotus(p, 11, '#ffb65c'));
  for (const [dx, dy, h] of [[-1.02, -0.2, 40], [0.98, -0.3, 44], [1.04, 0.3, 30]]) p.at(x + dx * rx, y + dy * ry, 1, () => flora.reeds(p, h, h));
}

// ---------- the ribbon ----------
function ribbon(p: Pen, way: Way, spaces: readonly Space[], plan: Plan) {
  const { c, hour } = p;
  const last = spaces.length - 1;
  const half = RIBBON / 2;
  /** One stretch of ribbon as a closed outline, `w` either side of its middle. */
  const strip = (from: number, to: number, w: number, dy = 0) => {
    const left: string[] = [];
    const right: string[] = [];
    const n = Math.max(3, Math.ceil((to - from) * 6));
    for (let i = 0; i <= n; i++) {
      const s = way.at(from + ((to - from) * i) / n);
      const a = beside(s, w);
      const b = beside(s, -w);
      left.push(`${a.x.toFixed(1)} ${(a.y + dy).toFixed(1)}`);
      right.unshift(`${b.x.toFixed(1)} ${(b.y + dy).toFixed(1)}`);
    }
    return `M${left.join('L')}L${right.join('L')}Z`;
  };
  const raw = (ink: string, d: string) => p.raw(ink, d);
  // The path keeps more of its color after dark than the wood does.
  const path = (ink: string) => {
    if (!hour) return ink;
    const mix = hour === 1 ? 0.36 : 0.24;
    const a = p.tone(ink);
    return `#${[1, 3, 5].map((k) => Math.round(Number.parseInt(ink.slice(k, k + 2), 16) * (1 - mix) * (hour === 2 ? 0.96 : 1) + Number.parseInt(a.slice(k, k + 2), 16) * mix).toString(16).padStart(2, '0')).join('')}`;
  };
  c.globalAlpha = hour === 2 ? 0.4 : 0.26;
  raw(hour === 2 ? '#030a22' : '#3a2440', strip(-0.5, last + 0.5, half + 10, 11));
  c.globalAlpha = 1;
  raw(path('#8a5a3c'), strip(-0.5, last + 0.5, half + 5, 8));
  raw(path('#fff0cd'), strip(-0.5, last + 0.5, half + 5));

  // Shortcuts: plank bridges with a flag at the near end.
  spaces.forEach((s, i) => {
    if (s.shortcut !== undefined) shortcut(p, way, i, s.shortcut, path);
  });

  spaces.forEach((s, i) => {
    if (s.colour === undefined) return;
    const { ink, deep, pale, mark } = RIBBON_SET[s.colour];
    raw(path(ink), strip(i - 0.47, i + 0.47, half));
    raw(path(pale), strip(i - 0.47, i - 0.39, half));
    raw(path(deep) + '66', strip(i + 0.39, i + 0.47, half));
    const q = way.at(i);
    if (s.sticky) {
      mud(p, q.x, q.y, i);
      p.at(q.x, q.y - 2, 1, () => p.raw(path(ink), 'M-20 0C-21-13-10-18 1-17S21-12 20 1 10 17-1 17-19 12-20 0Z', path(deep), 2.4));
    }
    const lift = s.sticky ? -2 : 0;
    p.at(q.x, q.y + lift, s.sticky ? 0.94 : 1.12, () => {
      p.at(0, 2.2, 1, () => raw(path(deep), mark));
      p.raw(path('#fffbe9'), mark, path(deep), 2.2);
    });
  });
  // Stitches down both edges.
  c.setLineDash([6, 6]);
  c.lineWidth = 1.8;
  c.strokeStyle = path('#c98f5a');
  for (const side of [half + 2.6, -half - 2.6]) {
    c.beginPath();
    for (let i = -0.4; i <= last + 0.4; i += 0.12) {
      const q = beside(way.at(i), side);
      c.lineTo(q.x, q.y);
    }
    c.stroke();
  }
  c.setLineDash([]);

  // Landings for the places, the start and the finish.
  spaces.forEach((s, i) => {
    if (s.kind === 'path') return;
    const q = way.at(i);
    const big = s.kind === 'place' ? 38 : s.kind === 'start' ? 56 : 66;
    p.at(q.x, q.y, 1, () => {
      const disc = (ink: string, r: number, dy = 0) => {
        c.fillStyle = path(ink);
        c.beginPath();
        c.ellipse(0, dy, r, r * 0.78, 0, 0, Math.PI * 2);
        c.fill();
      };
      p.shade(3, 14, big + 8, big * 0.8, 0.24);
      disc('#6f4232', big + 3, 9);
      disc('#a8693f', big + 1, 7);
      disc('#43263a', big + 3);
      disc('#ffcf5c', big);
      disc('#fff6de', big - 6);
      if (s.kind === 'place') p.at(0, 0, 1, () => emblem(p, s.place!, path));
      else {
        c.setLineDash([7, 6]);
        c.lineWidth = 2.4;
        c.strokeStyle = path('#e2a24a');
        c.beginPath();
        c.ellipse(0, 0, big - 13, (big - 13) * 0.78, 0, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        if (s.kind === 'start') p.at(6, 0, 1.5, () => p.raw(path('#54ae4b'), 'M-14-5H2V-13L17 0 2 13V5H-14Z', path('#22693a'), 2.4), 1.2);
      }
    });
  });
  return {
    /** The loose end, from the spool to the first landing. */
    spools() {
      const a = way.at(0);
      const [x, y] = plan.spool;
      const d = `M${x + 14} ${y - 26}C${x + 40} ${y - 20} ${a.x - 60} ${a.y + 40} ${a.x - 34} ${a.y + 22}`;
      p.stroke('#97202f', 15, d);
      p.stroke('#e2453b', 11, d);
      p.stroke('#ff8a70', 2, d);
    },
  };
}

function mud(p: Pen, x: number, y: number, seed: number) {
  p.at(x, y, 1, () => {
    const blob = (r: number, dy: number, ink: string) => {
      const pts = Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const k = r * (i % 2 ? 0.84 : 1.04 + 0.16 * grain(seed + i));
        return [Math.cos(a) * k * 1.16, Math.sin(a) * k * 0.86 + dy];
      }).flat();
      p.cut(ink, smooth([...pts, pts[0], pts[1]], 'Z'));
    };
    blob(35, 5, '#4c2c26');
    blob(34, 1, '#7a4a35');
    blob(26, -1, '#98613f');
    p.oval('#c08a5c', -16, -14, 7, 3.4);
    for (const [bx, by, r] of [[24, 12, 5], [-26, 10, 4], [20, -16, 3.4], [33, -2, 3]]) {
      p.oval('#4c2c26', bx, by + 1, r + 1, r);
      p.oval('#b87f55', bx, by, r, r * 0.86);
      p.oval('#e8bf92', bx - r * 0.3, by - r * 0.3, r * 0.34, r * 0.28);
    }
  });
}

function shortcut(p: Pen, way: Way, from: number, to: number, path: (ink: string) => string) {
  const a = way.at(from);
  const b = way.at(to);
  const long = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / long;
  const uy = (b.y - a.y) / long;
  const w = 19;
  const at = (d: number, side: number, lift = 0): [number, number] => [a.x + ux * d - uy * side, a.y + uy * d + ux * side - Math.sin((d / long) * Math.PI) * 14 - lift];
  const start = 20;
  const end = long - 20;
  const edge = (side: number, lift = 0) => Array.from({ length: 13 }, (_, i) => at(start + ((end - start) * i) / 12, side, lift));
  p.c.globalAlpha = 0.28;
  p.raw('#1c1836', `M${edge(-w - 3, -16).join('L')}L${edge(w + 3, -16).reverse().join('L')}Z`);
  p.c.globalAlpha = 1;
  const n = Math.round((end - start) / 13);
  for (let i = 0; i < n; i++) {
    const d0 = start + ((end - start) * (i + 0.06)) / n;
    const d1 = start + ((end - start) * (i + 0.9)) / n;
    const jig = (grain(i + from) - 0.5) * 5;
    const d = `M${at(d0, -w + jig)}L${at(d1, -w + jig)}L${at(d1, w + jig)}L${at(d0, w + jig)}Z`;
    p.at(0, 4, 1, () => p.raw(path('#5a3428'), d));
    p.raw(path(['#d9955a', '#c98248', '#e6aa6c'][i % 3]), d, path('#5a3428'), 1.6);
  }
  for (const side of [-w - 1, w + 1]) {
    const rope = `M${edge(side, 13).join('L')}`;
    p.stroke('#43263a', 5.4, rope);
    p.raw('#00000000', rope, path('#fff0cd'), 2.6);
    for (let i = 0; i <= 4; i++) {
      const [x, y] = at(start + ((end - start) * i) / 4, side);
      p.raw(path('#8a5236'), `M${x - 3} ${y + 5}V${y - 17}H${x + 3}V${y + 5}Z`, p.tone('#43263a'), 1.8);
      p.raw(path(RIBBON_SET[(i % 6) as 0].ink), `M${x - 4.4} ${y - 17}a4.400 4.400 0 1 1 8.800 0a4.400 4.400 0 1 1-8.800 0Z`, p.tone('#43263a'), 1.8);
    }
  }
}

/** The Old Bridge itself: a deck under the ribbon, with railings and lamps either side. */
function bridge(p: Pen, way: Way, at: number, stand: (x: number, y: number, run: () => void, size?: number) => void) {
  const span = 1.25;
  for (const side of [1, -1]) {
    const posts = Array.from({ length: 5 }, (_, i) => {
      const t = i / 4;
      const s = way.at(at - span + t * span * 2);
      const front = s.dx * side > 0; // this railing stands between us and the landing
      const q = beside(s, side * (RIBBON / 2 + (front ? 25 : 14)));
      return { ...q, lift: (front ? 0 : 10) + (front ? 5 : 14) * Math.sin(t * Math.PI) };
    });
    // Each railing is sorted with the scenery by its lowest foot.
    const low = Math.max(...posts.map((q) => q.y));
    stand(0, low, () => {
      p.c.translate(0, -low);
      const rail = smooth(posts.flatMap((q) => [q.x, q.y - q.lift - 12]));
      const mid = smooth(posts.flatMap((q) => [q.x, q.y - q.lift + 2]));
      for (const [d, w] of [[mid, 6], [rail, 8]] as const) {
        p.stroke('#43263a', w, d);
        p.stroke('#fff3d6', w - 3.6, d);
      }
      for (const [i, q] of posts.entries()) {
        p.cut('#fff3d6', `M${q.x - 4.4} ${q.y + 6}V${q.y - q.lift - 16}H${q.x + 4.4}V${q.y + 6}Z`, '#43263a', 2.2);
        if (i % 4) {
          p.oval('#43263a', q.x, q.y - q.lift - 18, 6.4);
          p.oval('#e5473c', q.x, q.y - q.lift - 18, 4.6);
        } else lantern(p, q.x, q.y - q.lift - 26, 0.72);
      }
    });
  }
}

// ---------- small pictures on the landings ----------
export function emblem(p: Pen, place: Place, ink: (hex: string) => string) {
  const e = ink('#43263a');
  const f = (color: string, d: string, w = 2) => p.raw(ink(color), d, e, w);
  switch (place) {
    case 'mushroom':
      f('#f8e4bd', 'M-7 16Q-4 6-7-2H7Q4 6 7 16Q0 19-7 16Z');
      f('#e5473c', 'M-21 1C-22-14-10-20 0-20S22-14 21 1Q0-6-21 1Z');
      for (const [x, y, r] of [[-10, -8, 3.4], [2, -13, 3.6], [12, -7, 3]]) p.raw(ink('#fff6e0'), `M${x - r} ${y}a${r} ${r * 0.8} 0 1 0 ${2 * r} 0a${r} ${r * 0.8} 0 1 0 ${-2 * r} 0Z`);
      return;
    case 'honey':
      f('#d9793a', 'M-13 16C-21 8-18-6-12-9H12C18-6 21 8 13 16Q0 20-13 16Z');
      f('#ffbf2e', 'M-15-10Q0-16 15-10C17-4 12-3 11 2 10 6 6 6 5 2 4-3 0-3-1 4-2 9-7 9-8 4-9-3-17-3-15-10Z');
      f('#8a5236', 'M-13-12H13V-17H-13Z');
      return;
    case 'bridge':
      p.raw(ink('#4bb3c2'), 'M-22 12Q0 4 22 12 14 20 0 20T-22 12Z');
      f('#d9894f', 'M-23 8Q0-18 23 8L17 13Q0-3-17 13Z');
      f('#fff3d6', 'M-20-2V-13H-15V-6ZM20-2V-13H15V-6ZM-3-7V-20H3V-7Z');
      p.raw('#00000000', 'M-18-12Q0-27 18-12', e, 5);
      p.raw('#00000000', 'M-18-12Q0-27 18-12', ink('#fff3d6'), 2.2);
      return;
    case 'mill': {
      const ring = 'M-17 0A17 17 0 1 0 17 0 17 17 0 1 0-17 0Z';
      p.raw('#00000000', ring, e, 8);
      p.raw('#00000000', ring, ink('#c9854f'), 4);
      for (let i = 0; i < 4; i++)
        p.at(0, 0, 1, () => {
          p.raw(e, 'M-2.500-20H2.500V20H-2.500Z');
          f('#e3a565', 'M-6-22H6V-16H-6ZM-6 22H6V16H-6Z', 1.8);
        }, 1, (i * Math.PI) / 4);
      f('#ffd04a', 'M-5 0A5 5 0 1 0 5 0 5 5 0 1 0-5 0Z');
      return;
    }
    case 'pond':
      f('#54ae4b', 'M-23 8Q-10-2 8 3L2 9 23 7Q20 18 0 18T-23 8Z');
      p.at(0, 6, 1.05, () => {
        f('#f58bb0', 'M-19-10Q-20 4-2 5-13-3-19-10ZM19-10Q20 4 2 5 13-3 19-10Z', 1.8);
        f('#f58bb0', 'M-12-20Q-19 0 0 5-1-10-12-20ZM12-20Q19 0 0 5 1-10 12-20Z', 1.8);
        f('#ffd3e0', 'M0-25Q-11-8 0 5 11-8 0-25Z', 1.8);
      });
      return;
    case 'burrow':
      f('#ffffff', 'M-24 15C-24-6-12-19 0-19S24-6 24 15Q0 20-24 15Z');
      f('#9a6242', 'M-13 17V2C-13-8-6-12 0-12S13-8 13 2V17Q0 19-13 17Z');
      f('#2f9a72', 'M-8 18V3C-8-4-4-7 0-7S8-4 8 3V18Q0 19-8 18Z', 1.8);
      p.raw(ink('#ffd04a'), 'M2.500 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0Z');
  }
}
