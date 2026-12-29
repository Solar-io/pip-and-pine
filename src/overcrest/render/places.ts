// Five places: light, air, ink and the shape of the ground. Props are laid out in dress.ts.
import type { PlaceId } from '../contract';
import type { Shape, Side } from './land';
import type { Clouds } from './clouds';
import { blend, fbm, hash, lin, mix, noise, norm, rgb, smooth, type V3 } from './math';

export interface Look {
  sun: V3; sunCol: V3; up: V3; down: V3; // light
  hor: V3; mid: V3; zen: V3; haze: V3; // sky, horizon to overhead, and the glow round the sun
  fog: [density: number, fall: number, base: number, most: number];
  expo: number; snow: number; night: number;
  lamp: V3; // inside the tunnels
  head: number; // headlamps
  tar: V3; tar2: V3; mark: V3; edge: V3; dust: V3; side: V3;
  style: [wet: number, drift: number, sideLook: number];
  disc: [size: number, rays: number, stars: number, windows: number];
  discCol: V3; cloud: V3; cloudLow: V3;
  clouds: [strength: number, spare: number, drift: number, wisps: number];
  banks: Clouds;
  fire?: number; // where the volcano stands on the horizon
  rich: number; // strength of colour in the print
  ridgeCol: [V3, V3, V3];
  /** Skyline height (sine of the angle) for the far, middle and near ridge. */
  ridge: (u: number) => [number, number, number, number];
  liquid?: { kind: 0 | 1 | 2; deep: V3; shoal: V3; level: (s: number, side: Side) => number; sheet?: number };
  gain: V3; lift: V3; vignette: number;
  smoke: string; air: 'none' | 'snow' | 'embers' | 'petals' | 'dust';
  kerb: string; wall: string;
  shape: Shape;
  under: (s: number) => number;
  soil: (e: number, side: Side, s: number, up: number, h: number, x: number, z: number) => V3;
  from: number; // where the flyover behind the menus sets out
}

/** Straight lines between [s, value] pairs. */
export function keys(list: [number, number][]) {
  return (s: number) => {
    if (s <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) if (s < list[i][0]) return mix(list[i - 1][1], list[i][1], smooth(list[i - 1][0], list[i][0], s));
    return list[list.length - 1][1];
  };
}
const turn = (u: number) => u * Math.PI * 2;
const wave = (u: number, f: number, p: number) => 0.5 + 0.5 * Math.sin(turn(u) * f + p);
/** Noise that joins up with itself all the way round. */
const round = (u: number, f: number, seed: number) => fbm(Math.cos(turn(u)) * f + seed, Math.sin(turn(u)) * f + seed * 1.7);
/** Mountains as mountains: peaks of one slope, set side by side. */
function peaks(u: number, n: number, seed: number, low: number, high: number, steep: number) {
  let top = 0;
  const i = Math.floor(u * n);
  for (let k = i - 3; k <= i + 3; k++) {
    const own = ((k % n) + n) % n, at = (k + 0.15 + hash(own, seed) * 0.7) / n, tall = low + (high - low) * hash(own, seed + 1) ** 1.3;
    top = Math.max(top, tall - Math.abs(u - at) * 6.283 * steep * (0.75 + 0.5 * hash(own, u > at ? seed + 2 : seed + 3)));
  }
  return top;
}
const sunAt = (heading: number, height: number): V3 => {
  const h = (heading * Math.PI) / 180, e = (height * Math.PI) / 180;
  return norm([Math.sin(h) * Math.cos(e), Math.sin(e), -Math.cos(h) * Math.cos(e)]);
};

// Harbor: which side the sea is on, by distance along the road.
const seaR = keys([[430, 0], [500, 1], [1840, 1], [1920, 0]]);
const seaL = keys([[1030, 0], [1090, 1], [1700, 1], [1760, 0.0], [1900, 0], [1980, 1], [2780, 1], [2860, 0]]);
export const sea = (s: number, side: Side) => (side > 0 ? seaR(s) : seaL(s));
export const canyon = keys([[720, 0], [820, 1], [1400, 1], [1860, 1], [1920, 0], [2560, 0], [2680, 0.7], [2860, 0], [3140, 0], [3240, 0.6], [3420, 0.6], [3500, 0]]);
export const canal = keys([[1240, 0], [1290, 1], [1700, 1], [1735, 0]]);
export const lake = keys([[2900, 0], [2990, 1], [3520, 1], [3600, 0]]);
export const molten = keys([[980, 0], [1080, 1], [1700, 1], [1790, 0], [2440, 0], [2520, 1], [3300, 1], [3420, 0]]);

const lava = keys([[960, 20], [1100, 27], [1600, 29], [1700, 22], [1780, 15], [2430, 1], [2660, 3], [2860, 10], [2950, 8.5], [3100, 5], [3360, 1]]);

export const LOOKS: Record<PlaceId, Look> = {
  harbor: {
    sun: sunAt(-52, 36), sunCol: lin('#fff0cf', 3.1), up: lin('#9fd0de', 1.05), down: lin('#c9a884', 0.62),
    hor: lin('#fdeccb'), mid: lin('#8ed3dc', 1.0), zen: lin('#1f82b4', 0.92), haze: lin('#ffdf9c', 0.55),
    fog: [0.00125, 0.012, 0, 0.9], expo: 0.8, snow: 0, night: 0, lamp: lin('#ffc37a', 1), head: 0,
    tar: lin('#565e66'), tar2: lin('#6b6f70'), mark: lin('#f6b63c'), edge: lin('#f7eed8'), dust: lin('#e3c99b'), side: lin('#b98a5c'),
    style: [0, 0.22, 0],
    disc: [0.055, 0.1, 0, 0], discCol: lin('#fff7dd', 1.4), cloud: lin('#fffaf0', 1.08), cloudLow: lin('#b9d8dc', 0.98),
    clouds: [1, 0, 0.0012, 0.6], banks: { many: 11, base: 0.015, big: 0.17, flat: 1, high: 9 }, rich: 1.22,
    ridgeCol: [lin('#8fc0c4'), lin('#5d9f95'), lin('#2f7a72')],
    ridge: (u) => [0.022 + round(u, 5, 3) * 0.07 * wave(u, 2, 1), 0.012 + Math.max(0, round(u, 9, 8) - 0.42) * 0.17 * wave(u, 3, 2.4), -0.004 + Math.max(0, round(u, 7, 21) - 0.6) * 0.16, 0],
    liquid: { kind: 0, deep: lin('#0a6a94', 0.8), shoal: lin('#3cc4bb', 0.95), level: () => -4, sheet: -4.2 },
    gain: [1.02, 1.0, 0.96], lift: [0.018, 0.012, 0.012], vignette: 0.24,
    smoke: '#f6efe2', air: 'none', kerb: '#d9482b', wall: '#efe2c4',
    shape(e, side, s, y, x, z) {
      const wet = sea(s, side);
      const hill = y - 0.12 + smooth(16, 70, e) * (fbm(x * 0.02, z * 0.02) * 9 - 1) + smooth(60, 330, e) * (12 + fbm(x * 0.0045, z * 0.0045) * 62);
      const shore = mix(y - 0.12, -3 - smooth(20, 90, e) * 9, smooth(9, 21, e)) + smooth(0.62, 0.74, fbm(x * 0.012 + 5, z * 0.012)) * smooth(60, 120, e) * 13;
      return mix(hill, shore, wet);
    },
    under: () => -11,
    soil(e, side, s, up, h, x, z) {
      const wet = sea(s, side);
      if (h < -2.4) return rgb('#d9c391');
      if (e < 7 && !(s > 1880 && s < 2500 && wet < 0.5)) return blend(rgb('#cdbb9a'), rgb('#b8a88b'), noise(x * 0.4, z * 0.4));
      const grass = blend(rgb('#7f9a4b'), rgb('#a8ab55'), noise(x * 0.05, z * 0.05));
      const rock = rgb('#c4ac82');
      return blend(rock, grass, smooth(0.62, 0.84, up) * smooth(-2, 0.6, h));
    },
    from: 470,
  },

  mesa: {
    sun: sunAt(-38, 25), sunCol: lin('#ffce8c', 3.7), up: lin('#8f9cb4', 0.78), down: lin('#d57f52', 0.55),
    hor: lin('#ffd9a0', 1.05), mid: lin('#f3ae74', 0.95), zen: lin('#3f8791', 0.8), haze: lin('#ff9f4a', 0.85),
    fog: [0.00145, 0.008, 0, 0.88], expo: 0.76, snow: 0, night: 0, lamp: lin('#ffc486', 1.0), head: 0.7,
    tar: lin('#74625c'), tar2: lin('#8a6f62'), mark: lin('#ffc24d'), edge: lin('#f7e3c2'), dust: lin('#cf7d48'), side: lin('#c27a48'),
    style: [0, 1, 1],
    disc: [0.085, 0.16, 0, 0], discCol: lin('#fff0c0', 1.5), cloud: lin('#ffe9c4', 1.05), cloudLow: lin('#e58f63', 0.92),
    clouds: [0.9, 0, 0.0008, 1], banks: { many: 8, base: 0.05, big: 0.12, flat: 0.42, high: 9 }, rich: 1.02,
    ridgeCol: [lin('#d98d6b'), lin('#bd5f41'), lin('#8f3f31')],
    ridge(u) {
      // Flat tops and steep sides: the noise is pushed onto two steps.
      const butte = (v: number, a: number, top: number) => smooth(a, a + 0.035, v) * top * 0.62 + smooth(a + 0.09, a + 0.115, v) * top * 0.38;
      return [0.016 + butte(round(u, 7, 5), 0.5, 0.11) + round(u, 30, 2) * 0.004, 0.008 + butte(round(u, 11, 13), 0.55, 0.1) + round(u, 40, 7) * 0.004, 0.002 + round(u, 16, 31) * 0.02, 0];
    },
    liquid: { kind: 0, deep: lin('#23695f', 0.8), shoal: lin('#7fae83', 0.9), level: (s) => (s > 2840 && s < 3130 ? -33 : -999) },
    gain: [1.05, 0.99, 0.93], lift: [0.03, 0.012, 0.016], vignette: 0.3,
    smoke: '#e8b184', air: 'dust', kerb: '#c33f26', wall: '#b9643c',
    shape(e, side, s, y, x, z) {
      const flat = y - 0.12 + smooth(5, 40, e) * (fbm(x * 0.03, z * 0.03) - 0.42) * 7;
      const t = fbm(x * 0.0058 + 3, z * 0.0058);
      const tops = (smooth(0.5, 0.56, t) * 24 + smooth(0.62, 0.66, t) * 20) * smooth(46, 104, e);
      const near = 7 + noise(s * 0.03, side * 9) * 9;
      const wall = canyon(s) * (smooth(near, near + 5, e) * (12 + noise(s * 0.02, side * 5) * 9) + smooth(near + 13, near + 19, e) * 11);
      return flat + Math.max(tops, wall) + smooth(200, 460, e) * 14;
    },
    under: () => -40,
    soil(e, _side, _s, up, h, x, z) {
      const sand = blend(rgb('#d98a52'), rgb('#e7a768'), noise(x * 0.06, z * 0.06));
      const scrub = rgb('#a98a4c');
      const base = blend(sand, scrub, smooth(0.58, 0.72, fbm(x * 0.02 + 9, z * 0.02)) * smooth(3, 9, e) * 0.7);
      const strata = Math.sin(h * 1.05 + fbm(x * 0.02, z * 0.02) * 3);
      const rock = blend(rgb('#b04e2c'), strata > 0.5 ? rgb('#e59a63') : rgb('#8f3a27'), Math.abs(strata) * 0.75);
      return blend(rock, base, smooth(0.6, 0.86, up));
    },
    from: 120,
  },

  lantern: {
    sun: sunAt(24, 27), sunCol: lin('#9fc0e6', 0.62), up: lin('#4a6f92', 0.62), down: lin('#7a4a3c', 0.4),
    hor: lin('#e88b57', 0.62), mid: lin('#6a5a74', 0.42), zen: lin('#12303f', 0.42), haze: lin('#ffb277', 0.16),
    fog: [0.0021, 0.02, 0, 0.86], expo: 1.12, snow: 0, night: 1, lamp: lin('#ffb061', 1.3), head: 1,
    tar: lin('#4d5760'), tar2: lin('#5d6067'), mark: lin('#ffc35c'), edge: lin('#efe6d0'), dust: lin('#6a5f58'), side: lin('#8d7a68'),
    style: [0.95, 0.1, 2],
    disc: [0.062, 0, 0.8, 0.9], discCol: lin('#fff0cf', 1.05), cloud: lin('#8a6a78', 0.5), cloudLow: lin('#3c4a60', 0.5),
    clouds: [0.8, 0, 0.001, 0.4], banks: { many: 7, base: 0.07, big: 0.13, flat: 0.5, high: 5 }, rich: 1.12,
    ridgeCol: [lin('#5e5a72', 0.7), lin('#33475c', 0.62), lin('#182d3c', 0.6)],
    ridge(u) {
      const block = (n: number, seed: number, top: number) => {
        const i = Math.floor(u * n), r = noise(i * 7.31 + seed, seed), spire = noise(i * 3.7 + seed, 40) > 0.86 && Math.abs(u * n - i - 0.5) < 0.12 ? 0.35 : 0;
        return top * (0.18 + r * r * (0.8 + spire) * (0.45 + 0.9 * round(u, 3, seed)));
      };
      return [block(210, 3, 0.2), block(170, 9, 0.17), block(130, 17, 0.1), 0];
    },
    liquid: { kind: 0, deep: lin('#123a48', 0.6), shoal: lin('#1d4c55', 0.6), level: () => -1.7 },
    gain: [1.04, 1, 0.98], lift: [0.018, 0.02, 0.034], vignette: 0.32,
    smoke: '#b9c4cf', air: 'petals', kerb: '#d8492f', wall: '#5f6d74',
    shape(e, side, s, y, x, z) {
      const ground = mix(y - 0.12, -0.15, smooth(1.6, 5, e));
      const dip = side > 0 ? canal(s) * smooth(6.6, 8, e) * (1 - smooth(40, 42, e)) : 0;
      return mix(ground, -5.5, dip) + smooth(240, 480, e) * fbm(x * 0.006, z * 0.006) * 40;
    },
    under: () => -5.5,
    soil(e, _side, _s, up, _h, x, z) {
      const paving = blend(rgb('#6d747a'), rgb('#585f68'), noise(x * 0.5, z * 0.5));
      return blend(rgb('#4b5a60'), e > 60 ? blend(paving, rgb('#3d5650'), 0.5) : paving, smooth(0.5, 0.8, up));
    },
    from: 60,
  },

  glacier: {
    sun: sunAt(62, 27), sunCol: lin('#ffdcb0', 2.9), up: lin('#8db4e2', 1.0), down: lin('#a9c0dc', 0.62),
    hor: lin('#ffe6d2', 1.02), mid: lin('#b4dbec', 1.0), zen: lin('#4688bd', 0.92), haze: lin('#ffc7a0', 0.62),
    fog: [0.0016, 0.006, -86, 0.9], expo: 0.74, snow: 1, night: 0, lamp: lin('#8fd6ff', 1.1), head: 0.5,
    tar: lin('#7f8d9d'), tar2: lin('#97a4b2'), mark: lin('#f0a63a'), edge: lin('#f6f4ee'), dust: lin('#eaf1fb'), side: lin('#8fc6e6'),
    style: [0.28, 1.1, 3],
    disc: [0.05, 0.08, 0, 0], discCol: lin('#fff8e6', 1.4), cloud: lin('#fff6ee', 1.06), cloudLow: lin('#c3d4ea', 0.98),
    clouds: [1, 0, 0.0009, 1], banks: { many: 8, base: 0.05, big: 0.15, flat: 0.8, high: 8 }, rich: 1.12,
    ridgeCol: [lin('#b9d0e6'), lin('#8fb2d3'), lin('#5b86ad')],
    ridge(u) {
      const rough = (round(u, 60, 7) - 0.5) * 0.02 + (round(u, 180, 3) - 0.5) * 0.008;
      return [0.03 + peaks(u, 13, 3, 0.12, 0.27, 0.9) + rough, 0.012 + peaks(u, 19, 9, 0.05, 0.15, 0.75) + rough, 0.004 + peaks(u, 31, 17, 0.01, 0.06, 0.5) + rough * 0.6, 0];
    },
    liquid: { kind: 2, deep: lin('#4f9ec6', 0.8), shoal: lin('#b9e2f0', 0.95), level: (s) => (s > 1400 && s < 1740 ? -76 : s > 2860 ? -87.3 : -999) },
    gain: [0.99, 1, 1.03], lift: [0.014, 0.018, 0.03], vignette: 0.2,
    smoke: '#ffffff', air: 'snow', kerb: '#cf4a35', wall: '#dfeaf6',
    shape(e, side, s, y, x, z) {
      const bank = y - 0.05 + smooth(0.4, 2.2, e) * (0.45 + noise(s * 0.11, side * 7) * 0.6);
      const slope = smooth(5, 80, e) * (fbm(x * 0.011, z * 0.011) - 0.38) * 58 + smooth(70, 380, e) * (10 + fbm(x * 0.005 + 4, z * 0.005) * 80);
      const open = side < 0 ? lake(s) : 0;
      return open > 0 ? mix(bank + slope, mix(bank, -89, smooth(12, 24, e)) + smooth(190, 330, e) * 60, open) : bank + slope;
    },
    under: () => -80,
    soil(e, _side, _s, up, _h, x, z) {
      const snow = blend(rgb('#eef4fc'), rgb('#dbe8f6'), noise(x * 0.07, z * 0.07));
      const rock = blend(rgb('#6d7b8c'), rgb('#8794a3'), noise(x * 0.2, z * 0.2));
      return blend(rock, snow, smooth(0.56, 0.76, up + (noise(x * 0.1, z * 0.1) - 0.5) * 0.12) * (e < 0 ? 0.9 : 1));
    },
    from: 1120,
  },

  ember: {
    sun: sunAt(-64, 31), sunCol: lin('#ffab6a', 2.3), up: lin('#7f9a98', 0.8), down: lin('#7a4f36', 0.55),
    hor: lin('#f6a564', 0.92), mid: lin('#8f6f78', 0.66), zen: lin('#1f4a58', 0.62), haze: lin('#ff7a30', 0.7),
    fog: [0.0015, 0.011, 0, 0.84], expo: 0.94, snow: 0, night: 0, lamp: lin('#ffa565', 1.1), head: 0.8,
    tar: lin('#40525f'), tar2: lin('#525f69'), mark: lin('#ffb13d'), edge: lin('#f1e2c3'), dust: lin('#4b4038'), side: lin('#8d8464'),
    style: [0.12, 0.75, 2],
    disc: [0.07, 0.1, 0, 0], discCol: lin('#ffd79a', 1.2), cloud: lin('#e79a6c', 0.85), cloudLow: lin('#5f5358', 0.7),
    clouds: [0.9, 0, 0.0016, 0.5], banks: { many: 9, base: 0.05, big: 0.13, flat: 0.62, high: 8 }, rich: 1.1, fire: (0.42 - 0.5) * Math.PI * 2,
    ridgeCol: [lin('#8a6a66'), lin('#43383f'), lin('#24413c')],
    ridge(u) {
      const d = Math.abs(((u - 0.42 + 1.5) % 1) - 0.5) * 6.283; // the mountain, off to the north-west
      const e2 = Math.abs(((u - 0.86 + 1.5) % 1) - 0.5) * 6.283;
      const cone = (v: number, w: number, top: number) => top * Math.min(0.94, Math.exp(-v / w) * 1.12);
      return [0.03 + round(u, 8, 5) * 0.07, 0.01 + Math.max(cone(d, 0.26, 0.36), cone(e2, 0.2, 0.16)) + round(u, 34, 3) * 0.008, 0.004 + Math.max(0, round(u, 13, 9) - 0.3) * 0.11 + round(u, 90, 2) * 0.007, 0];
    },
    liquid: { kind: 1, deep: lin('#200806'), shoal: lin('#ff7a20'), level: (s) => ((s > 960 && s < 1780) || (s > 2430 && s < 3360) ? lava(s) : -999) },
    gain: [1.04, 1, 0.94], lift: [0.03, 0.012, 0.014], vignette: 0.34,
    smoke: '#c9b8a8', air: 'embers', kerb: '#d8492f', wall: '#6d6458',
    shape(e, side, s, y, x, z) {
      const jungle = y - 0.12 + smooth(5, 50, e) * (fbm(x * 0.022, z * 0.022) - 0.3) * 17 + smooth(70, 380, e) * (8 + fbm(x * 0.006, z * 0.006) * 70);
      const hot = molten(s) * smooth(9, 24, e);
      const pit = y - 22 + smooth(0.6, 0.74, fbm(x * 0.03, z * 0.03)) * 16 + smooth(130, 300, e) * 50;
      return mix(jungle, pit, hot * (side > 0 ? 1 : 0.94));
    },
    under: (s) => (s < 2000 ? 13 : s < 2690 ? -9 : 1),
    soil(e, _side, s, up, _h, x, z) {
      const burnt = molten(s);
      const green = blend(rgb('#4d7a3c'), rgb('#7f9a42'), noise(x * 0.07, z * 0.07));
      const earth = blend(rgb('#6d4a35'), rgb('#57443a'), noise(x * 0.2, z * 0.2));
      const ash = blend(rgb('#3e3634'), rgb('#57493f'), noise(x * 0.12, z * 0.12));
      return blend(blend(earth, green, smooth(0.55, 0.8, up) * smooth(0.8, 3, e)), ash, burnt);
    },
    from: 20,
  },
};
