// The light over the pond. A day passes every few rounds, and each new morning brings the next
// season. The drawing uses only the names below, so one change of light repaints all of it.
const HOURS = {
  day: {
    sky: ['#3a9cc0', '#96d9d8', '#ffeab4'], sun: '#fffbe0', halo: '#ffe28c', cloud: '#fffaea',
    far: '#8bb3ba', slope: '#b9d0c4', cap: '#fff8e6', hill: '#5fa587', wood: '#2c7d60', bark: '#1b5549', mist: '#ffefc6',
    water: ['#cdf1df', '#5fc2be', '#2a8f9e'], deep: '#1b7486', glint: '#f4fff4', stone: '#f0e6cf', edge: '#a08f78', window: '#4b6f78',
    tint: '#ffffff', shade: 0, stars: 0, lamps: 0,
  },
  dusk: {
    sky: ['#87485a', '#ee7a4c', '#ffd27c'], sun: '#fff3b8', halo: '#ffb84a', cloud: '#ffc68c',
    far: '#a65e58', slope: '#dd8a5e', cap: '#ffdda4', hill: '#8a4d45', wood: '#5f3a3f', bark: '#3a2732', mist: '#ffc079',
    water: ['#ffd793', '#ea8c60', '#a5505a'], deep: '#71384c', glint: '#fff2c4', stone: '#f6d5ac', edge: '#96594f', window: '#ffe89a',
    tint: '#93402f', shade: 0.42, stars: 0.18, lamps: 0.85,
  },
  night: {
    sky: ['#071a31', '#103d59', '#328594'], sun: '#f4ffe8', halo: '#9fecdb', cloud: '#3b7186',
    far: '#24596f', slope: '#3a7d8d', cap: '#9bd6d4', hill: '#174658', wood: '#0f3547', bark: '#071f30', mist: '#5cb0b4',
    water: ['#3f95a2', '#17536c', '#0c324c'], deep: '#08253c', glint: '#cafff1', stone: '#a9c0c2', edge: '#41606f', window: '#ffdf82',
    tint: '#0d384f', shade: 0.74, stars: 1, lamps: 1,
  },
  dawn: {
    sky: ['#79b3bb', '#ffc6a4', '#ffeec8'], sun: '#fffae2', halo: '#ffc9a0', cloud: '#fff0dd',
    far: '#c59c93', slope: '#eabb9d', cap: '#fff4e2', hill: '#93a688', wood: '#54806e', bark: '#335d58', mist: '#ffe6d2',
    water: ['#fff0d9', '#eebfa3', '#84b6ad'], deep: '#4b9090', glint: '#fffdf4', stone: '#f8e6d2', edge: '#a28577', window: '#ffeab0',
    tint: '#efa886', shade: 0.3, stars: 0.1, lamps: 0.35,
  },
};
export type Hour = keyof typeof HOURS;
export type Season = 'summer' | 'autumn' | 'winter' | 'spring';
const ORDER: Hour[] = ['day', 'dusk', 'night', 'dawn'];
const SEASONS: Record<Season, Record<'leaf' | 'shadow' | 'grass' | 'turf' | 'bloom', string>> = {
  summer: { leaf: '#7cbc4c', shadow: '#478f45', grass: '#86c45a', turf: '#4c9750', bloom: '#ffd257' },
  autumn: { leaf: '#f29f3d', shadow: '#cc5f2a', grass: '#d3ad52', turf: '#a87a3a', bloom: '#e2583a' },
  winter: { leaf: '#f1f7f2', shadow: '#aacbd0', grass: '#e9f1ea', turf: '#b4cfcf', bloom: '#d6453c' },
  spring: { leaf: '#fbbccb', shadow: '#e2869f', grass: '#9ad066', turf: '#5fa653', bloom: '#ff9fb6' },
};
const YEAR: Season[] = ['summer', 'autumn', 'winter', 'spring'];
// The same all year, but still under the light of the hour.
const PLAIN = { sand: '#efd59c', bluff: '#b98d5a', roof: '#d9523a', wall: '#ffe3b0' };

export interface Light {
  hour: Hour;
  season: Season;
  path: number; // 0 to 1 across the sky
}
/** Rounds in each part of the day. A whole match sees three or four days. */
const ROUNDS = 3;
export function lightAt(turns: number, players: number): Light {
  const each = ROUNDS * Math.max(2, players);
  const count = Math.floor(turns / each);
  const hour = ORDER[count % 4];
  const part = (turns % each) / each;
  // One sun crosses dawn, day and dusk. The moon has the night to itself.
  const path = { dawn: part * 0.22, day: 0.22 + part * 0.5, dusk: 0.72 + part * 0.2, night: 0.14 + part * 0.72 }[hour];
  // Overnight the season turns, so the first sight of it is at dawn.
  return { hour, season: YEAR[Math.floor((count + 1) / 4) % 4], path };
}

function mix(a: string, b: string, part: number) {
  const at = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const one = (i: number) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * part);
  return '#' + [1, 3, 5].map((i) => one(i).toString(16).padStart(2, '0')).join('');
}

export function shine(node: HTMLElement, { hour, season, path }: Light) {
  const { sky, water, tint, shade, stars, lamps, ...plain } = HOURS[hour];
  const paint = (name: string, value: string | number) => node.style.setProperty(`--${name}`, String(value));
  sky.forEach((color, i) => paint(`sky${i}`, color));
  water.forEach((color, i) => paint(`water${i}`, color));
  for (const [name, color] of Object.entries(plain)) paint(name, color);
  for (const [name, color] of Object.entries({ ...SEASONS[season], ...PLAIN })) paint(name, mix(color, tint, shade));
  // Snow lies on the spruces too.
  paint('needle', season === 'winter' ? mix('#f4fbfb', tint, shade) : plain.hill);
  paint('stars', stars);
  paint('lamps', lamps);
  paint('path', path);
  node.dataset.hour = hour;
  node.dataset.season = season;
}
