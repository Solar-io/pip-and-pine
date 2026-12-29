// One light for the whole mountain. The hour runs 0 dawn, 1 day, 2 sunset, 3 night and wraps back
// to dawn, and every color on the board is a daylight color seen through that hour's tint.
export interface Light {
  sky: string[];
  sun: string;
  halo: string;
  cloud: string;
  far: string;
  slope: string;
  ice: string;
  near: string;
  haze: string;
  tint: [number, number, number];
  lamp: number; // windows and lanterns
  stars: number;
}

const HOURS: Light[] = [
  {
    sky: ['#4f8f9d', '#c9bfa6', '#ffc391', '#ffe9c2'],
    sun: '#fff3c4', halo: '#ffb56b', cloud: '#ffe6cf',
    far: '#a58a91', slope: '#e3a792', ice: '#fff0dc', near: '#6d8c84', haze: '#ffd3a8',
    tint: [1, 0.905, 0.835], lamp: 0.35, stars: 0,
  },
  {
    sky: ['#2f8db4', '#69bfd2', '#b4e4dd', '#f0f8e0'],
    sun: '#fffde0', halo: '#fff0a6', cloud: '#ffffff',
    far: '#7ba3b1', slope: '#a9c4c4', ice: '#fcfffa', near: '#5c9a90', haze: '#e4f5e6',
    tint: [1, 1, 1], lamp: 0, stars: 0,
  },
  {
    sky: ['#74505f', '#dd6f50', '#ffab4d', '#ffe29a'],
    sun: '#fff3b4', halo: '#ffd45c', cloud: '#ffcb8a',
    far: '#95555a', slope: '#dc7850', ice: '#ffd99a', near: '#7c4a4a', haze: '#ffbd6c',
    tint: [1, 0.815, 0.655], lamp: 0.55, stars: 0.08,
  },
  {
    sky: ['#071a30', '#0c3850', '#1d6c82', '#79bdb6'],
    sun: '#f4ffe6', halo: '#9be8d6', cloud: '#4f97a2',
    far: '#1b4f66', slope: '#2f7488', ice: '#9ad8d4', near: '#113c4e', haze: '#4fa3a8',
    tint: [0.39, 0.52, 0.7], lamp: 1, stars: 1,
  },
];

const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (rgb: number[]) => '#' + rgb.map((v) => Math.round(Math.min(255, v)).toString(16).padStart(2, '0')).join('');
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: string, b: string, t: number) => {
  const to = parts(b);
  return hex(parts(a).map((v, i) => mix(v, to[i], t)));
};

export function lightAt(hour: number): Light {
  const at = ((hour % 4) + 4) % 4;
  const a = HOURS[Math.floor(at)];
  const b = HOURS[(Math.floor(at) + 1) % 4];
  const t = at % 1;
  const ink = (key: 'sun' | 'halo' | 'cloud' | 'far' | 'slope' | 'ice' | 'near' | 'haze') => blend(a[key], b[key], t);
  return {
    sky: a.sky.map((c, i) => blend(c, b.sky[i], t)),
    sun: ink('sun'), halo: ink('halo'), cloud: ink('cloud'), far: ink('far'), slope: ink('slope'),
    ice: ink('ice'), near: ink('near'), haze: ink('haze'),
    tint: a.tint.map((v, i) => mix(v, b.tint[i], t)) as Light['tint'],
    lamp: mix(a.lamp, b.lamp, t),
    stars: mix(a.stars, b.stars, t),
  };
}

/** A daylight color as it looks at this hour. Water and ice keep more of their own (`strength`). */
export function shading(light: Light, strength = 1) {
  const seen = new Map<string, string>();
  return (ink: string) => {
    let out = seen.get(ink);
    if (!out) seen.set(ink, (out = hex(parts(ink).map((v, i) => v * (1 + (light.tint[i] - 1) * strength)))));
    return out;
  };
}

/** Dark figures or pale ones, whichever reads better, and the edge that sets them off. */
export function figureInk(ground: string, dusk = 0.4): [ink: string, edge: string] {
  const [r, g, b] = parts(ground).map((v) => ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > dusk ? ['#173830', ground] : ['#fff8e0', blend(ground, '#0b1c2c', 0.62)];
}

const STOPS = [[0, 0], [0.2, 1], [0.45, 1.2], [0.64, 2], [0.72, 2.15], [0.86, 3], [1, 3]];
/** The hour for how far the leading player's three couriers have climbed, 0 to 1. */
export function hourFor(climb: number): number {
  const i = Math.max(1, STOPS.findIndex(([at]) => climb <= at));
  const [a, from] = STOPS[i - 1];
  const [b, to] = STOPS[i];
  return mix(from, to, Math.min(1, Math.max(0, (climb - a) / (b - a))));
}
export const SUNRISE = 4;
