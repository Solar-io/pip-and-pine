// One year, one day: spring morning, summer noon, autumn evening, winter night.
// Everything is painted from its place on the road, so the light changes as you travel.
import { clamp, ease, mix } from './ink';

const INKS = [
  'sun',
  'halo',
  'cloud',
  'far',
  'mid',
  'near',
  'fog',
  'ground',
  'dark',
  'pale',
  'trunk',
  'leafD',
  'leafM',
  'leafL',
  'fruit',
  'pineD',
  'pineM',
  'pineL',
  'shade',
  'road',
  'bank',
  'water',
  'foam',
] as const;
type Inks = Record<(typeof INKS)[number], string>;
interface Palette extends Inks {
  name: string;
  hour: string;
  sky: string[];
  crop: string[];
  air: number[]; // what the light does to red, green and blue
  shadow: number[];
  sunX: number;
  sunY: number;
}
export interface Light extends Inks {
  s: number; // season, 0 to 3
  haze: number;
  sky: string[];
  crop: string[];
  shadow: number[];
  sunX: number;
  sunY: number;
  night: number;
  lamp: number;
  /** Any fixed color as it looks in this light. `bright` keeps signs and spaces readable at night. */
  t(ink: string, bright?: boolean): string;
}
export const SEASONS: Palette[] = [
  {
    name: 'Spring',
    hour: 'morning',
    sky: ['#4fa9bd', '#9ed8ce', '#ffd9bd', '#fff0d2'],
    sun: '#fffdf0',
    halo: '#ffd6a0',
    cloud: '#fff8ea',
    far: '#a6c9bb',
    mid: '#83b795',
    near: '#6ba56b',
    fog: '#ffe9cf',
    ground: '#a3cd6c',
    dark: '#82b657',
    pale: '#c8e08c',
    trunk: '#6d4636',
    leafD: '#cf6484',
    leafM: '#f5a3b6',
    leafL: '#ffe3e6',
    fruit: '#fff9f0',
    pineD: '#1d6552',
    pineM: '#2e8567',
    pineL: '#74b684',
    shade: '#2d6a50',
    road: '#f0d9a6',
    bank: '#a87a4c',
    water: '#6cc0c6',
    foam: '#d9f3ea',
    crop: ['#ee6b6e', '#ffcf5c', '#f58fb0', '#7fb457'],
    air: [1, 0.975, 0.94],
    shadow: [0.7, -0.55],
    sunX: -0.3,
    sunY: 0.16,
  },
  {
    name: 'Summer',
    hour: 'noon',
    sky: ['#1784bb', '#4ab9d8', '#b4e6de', '#f6f3cf'],
    sun: '#ffffff',
    halo: '#fff2a8',
    cloud: '#ffffff',
    far: '#75b7b5',
    mid: '#4c9f7f',
    near: '#3b8d4f',
    fog: '#e4f2d2',
    ground: '#74b544',
    dark: '#4f9439',
    pale: '#aed158',
    trunk: '#603d2d',
    leafD: '#1c653a',
    leafM: '#399146',
    leafL: '#8fc650',
    fruit: '#e5342b',
    pineD: '#0f5144',
    pineM: '#1f7a56',
    pineL: '#63b068',
    shade: '#17553a',
    road: '#f4d694',
    bank: '#a06a3c',
    water: '#2ba3bf',
    foam: '#c9f1ec',
    crop: ['#f0c23e', '#e0a62c', '#f6d766', '#5d9f3a'],
    air: [1, 1, 0.97],
    shadow: [0.18, -0.2],
    sunX: 0.3,
    sunY: 0.3,
  },
  {
    name: 'Autumn',
    hour: 'evening',
    sky: ['#4b335d', '#b8474d', '#ff9a45', '#ffe19c'],
    sun: '#fff6c9',
    halo: '#ffc65a',
    cloud: '#ffc08a',
    far: '#b0605a',
    mid: '#8d4544',
    near: '#8a4a2f',
    fog: '#ffbf6b',
    ground: '#cf8d3a',
    dark: '#aa672c',
    pale: '#eeb955',
    trunk: '#46282b',
    leafD: '#8a2a22',
    leafM: '#d8512a',
    leafL: '#ffa83c',
    fruit: '#ffe07a',
    pineD: '#3f2c38',
    pineM: '#6b3f37',
    pineL: '#b9683a',
    shade: '#54203f',
    road: '#f2c37e',
    bank: '#8a4c34',
    water: '#e98c5a',
    foam: '#ffd9a0',
    crop: ['#c9562a', '#8b4a2c', '#e08a35', '#7a3f2b'],
    air: [1, 0.83, 0.7],
    shadow: [-1, -0.62],
    sunX: 0.2,
    sunY: 0.2,
  },
  {
    name: 'Winter',
    hour: 'night',
    sky: ['#06142f', '#0f3260', '#2b6a92', '#8fcbd0'],
    sun: '#fdfbe8',
    halo: '#bfe9ea',
    cloud: '#5f8fb4',
    far: '#2c5c86',
    mid: '#1f4872',
    near: '#2f5a88',
    fog: '#74a9c8',
    ground: '#9ab6dd',
    dark: '#7594c6',
    pale: '#d3e3f5',
    trunk: '#1c2644',
    leafD: '#132c4c',
    leafM: '#1e4767',
    leafL: '#dcebf8',
    fruit: '#ffd267',
    pineD: '#0e2a48',
    pineM: '#1b4a66',
    pineL: '#dcebf8',
    shade: '#1d3a72',
    road: '#d9cfc0',
    bank: '#51608f',
    water: '#5d9fca',
    foam: '#cfe8f6',
    crop: ['#b4caea', '#86a3d2', '#c5d8f0', '#7c9ccd'],
    air: [0.52, 0.63, 0.94],
    shadow: [0.55, -0.5],
    sunX: -0.24,
    sunY: 0.3,
  },
];
// Halfway from evening to night. Without it orange and navy mix to mud.
const DUSK: Partial<Palette> = {
  sky: ['#12254d', '#39527f', '#cf6f72', '#ffb981'],
  sun: '#fff1cf',
  halo: '#ffb38a',
  cloud: '#b3707c',
  far: '#5d5a7c',
  mid: '#46476c',
  near: '#514a63',
  fog: '#e09a86',
  ground: '#a98a86',
  dark: '#86707c',
  pale: '#cdb6b4',
  road: '#e2c39d',
  bank: '#6d5663',
  shade: '#3b2d57',
  leafD: '#642a35',
  leafM: '#a9483a',
  leafL: '#e39a5c',
  pineL: '#a9a6b8',
  crop: ['#a5605a', '#7d5a66', '#bb7f62', '#6f5566'],
};
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (v: number[]) =>
  '#' +
  v
    .map((n) =>
      Math.round(clamp(n, 0, 255))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const blend = (a: string, b: string, t: number) => {
  const p = rgb(a),
    q = rgb(b);
  return hex(p.map((n, i) => mix(n, q[i], t)));
};

// Season as a number from 0 to 3 for a distance up the map. Long plateaus, short changes.
const TURNS = [
  [5.3, 1.2],
  [12.8, 1.2],
  [22.5, 1.6],
];
export const seasonAt = (z: number) => TURNS.reduce((sum, [at, w]) => sum + ease(clamp((z - at + w) / (2 * w))), 0);
const lights = new Map<number, Light>();
/** All colors for one season step and one step of distance haze, mixed once and kept. */
export function lightAt(s: number, haze = 0): Light {
  const a = Math.round(clamp(s, 0, 3) * 12),
    f = Math.round(clamp(haze) * 10),
    key = a * 100 + f;
  const kept = lights.get(key);
  if (kept) return kept;
  const i = Math.min(2, Math.floor(a / 12));
  let u = a / 12 - i,
    A = SEASONS[i],
    B = SEASONS[i + 1];
  if (i === 2 && u > 0 && u < 1) {
    // two half steps, by way of dusk
    const D = {
      ...B,
      ...DUSK,
      air: [0.8, 0.74, 0.82],
      fruit: '#ffd873',
      trunk: '#33283a',
      pineD: '#26293f',
      pineM: '#44454f',
      shadow: [-0.5, -0.6],
      sunX: 0.02,
      sunY: 0.2,
      water: B.water,
      foam: B.foam,
    };
    if (u < 0.5) {
      B = D;
      u *= 2;
    } else {
      A = D;
      u = u * 2 - 1;
    }
  }
  const fog = blend(A.fog, B.fog, u),
    air = A.air.map((n, k) => mix(n, B.air[k], u)),
    made = new Map<string, string>();
  const soft = air.map((n) => mix(n, 1, 0.72));
  const L = {
    s: a / 12,
    haze: f / 10,
    fog,
    crop: A.crop.map((k, n) => blend(blend(k, B.crop[n], u), fog, f / 10)),
    sky: A.sky.map((k, n) => blend(k, B.sky[n], u)),
    shadow: A.shadow.map((n, k) => mix(n, B.shadow[k], u)),
    sunX: mix(A.sunX, B.sunX, u),
    sunY: mix(A.sunY, B.sunY, u),
    night: clamp(a / 12 - 2),
    lamp: clamp((a / 12 - 1.45) * 1.8),
  } as Light;
  for (const n of INKS) if (n !== 'fog') L[n] = blend(blend(A[n], B[n], u), fog, f / 10);
  L.t = (ink, bright = false) => {
    const k = ink + bright;
    let v = made.get(k);
    if (!v) made.set(k, (v = blend(hex(rgb(ink).map((n, j) => n * (bright ? soft : air)[j])), fog, f / 10)));
    return v;
  };
  lights.set(key, L);
  return L;
}
