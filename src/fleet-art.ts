// Original ink-and-paper artwork for Fleet Hunt. Ships are drawn from above with the bow to the left,
// 40 units to a square. Everything here is built from fixed numbers, never from a save.
export const ships = [
  { name: 'Battleship', size: 4 },
  { name: 'Cruiser', size: 3 },
  { name: 'Submarine', size: 3 },
  { name: 'Destroyer', size: 2 },
  { name: 'Patrol boat', size: 2 },
] as const;
export type Side = 'ours' | 'theirs';

const paints = {
  ours: { edge: '#0c2731', side: '#df5b2d', deck: '#f5e6bd', seam: '#d3b57b', steel: '#2f6773', top: '#79adab', dark: '#12333e', trim: '#df5b2d', sub: '#f1bc50', subTop: '#ffe09a' },
  theirs: { edge: '#14181c', side: '#8f2a35', deck: '#b9b9ae', seam: '#8f9188', steel: '#454e55', top: '#7f898a', dark: '#1d2327', trim: '#8f2a35', sub: '#56616a', subTop: '#8c999e' },
};
type Paint = (typeof paints)[Side];

const hulls = [
  'M4 20C19 9 40 6 62 6H139C150 6 156 12 156 20S150 34 139 34H62C40 34 19 31 4 20Z',
  'M4 20C17 10 32 8 50 8H102C111 8 116 13 116 20S111 32 102 32H50C32 32 17 30 4 20Z',
  'M5 20C5 13 14 10 27 10H82C97 10 107 15 113 18V22C107 25 97 30 82 30H27C14 30 5 27 5 20Z',
  'M3 20C14 12 25 10 38 10H69C74 10 77 14 77 20S74 30 69 30H38C25 30 14 28 3 20Z',
  'M6 20C16 10 29 8 43 8H68C72 8 74 10 74 13V27C74 30 72 32 68 32H43C29 32 16 30 6 20Z',
];
const decks = [
  'M14 20C27 12 43 10 63 10H138C147 10 152 14 152 20S147 30 138 30H63C43 30 27 28 14 20Z',
  'M13 20C24 13 36 12 51 12H101C108 12 112 15 112 20S108 28 101 28H51C36 28 24 27 13 20Z',
  '',
  'M11 20C20 15 28 14 39 14H68C71 14 73 16 73 20S71 26 68 26H39C28 26 20 25 11 20Z',
  'M15 20C23 13 32 12 44 12H67C69 12 70 13 70 15V25C70 27 69 28 67 28H44C32 28 23 27 15 20Z',
];

const cut = (fill: string, d: string, more = '') => `<path fill="${fill}" d="${d}" ${more}/>`;
const ink = (color: string, width: number, d: string, more = '') =>
  `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}" ${more}/>`;
const dot = (x: number, y: number, r: number, fill: string, more = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;

/** A turret at x, barrels toward the bow unless it guards the stern. */
const gun = (p: Paint, x: number, scale = 1, aft = false) =>
  `<g transform="translate(${x} 20) scale(${aft ? -scale : scale} ${scale})">${ink(p.dark, 2.2, 'M-4-3.4H-16M-4 3.4H-16')}${
    cut(p.steel, 'M-7-3.5-3-7H5L8-4V4L5 7H-3L-7 3.5Z', `stroke="${p.edge}" stroke-width="1.6"`)}${dot(1, 0, 2.7, p.top)}</g>`;
const funnel = (p: Paint, x: number, r = 5) =>
  `<ellipse cx="${x}" cy="20" rx="${r}" ry="${r + 1.4}" fill="${p.trim}" stroke="${p.edge}" stroke-width="1.6"/><ellipse cx="${x}" cy="20" rx="${r - 2.4}" ry="${r - 1.2}" fill="${p.edge}"/>`;
const house = (p: Paint, x: number, w: number, h: number) =>
  `<rect x="${x}" y="${20 - h / 2}" width="${w}" height="${h}" rx="3.5" fill="${p.steel}" stroke="${p.edge}" stroke-width="1.6"/>`;
const bridge = (p: Paint, x: number, h: number) =>
  cut(p.top, `M${x + 3} ${20 - h / 2}H${x + 9}V${20 + h / 2}H${x + 3}Q${x - 1} 20 ${x + 3} ${20 - h / 2}Z`) +
  ink(p.edge, 1.3, `M${x + 3.4} ${21.6 - h / 2}Q${x + 0.6} 20 ${x + 3.4} ${18.4 + h / 2}`);

const fittings: ((p: Paint) => string)[] = [
  (p) =>
    ink(p.seam, 0.9, 'M27 16H146M20 20H150M27 24H146') + gun(p, 42) + gun(p, 63) +
    [73, 88, 103].map((x) => dot(x, 11.8, 2.3, p.dark) + dot(x, 28.2, 2.3, p.dark)).join('') +
    house(p, 75, 37, 13) + bridge(p, 77, 9) + funnel(p, 93) + funnel(p, 105) +
    ink(p.edge, 1.3, 'M85 20 88 13M85 20l3 7') + gun(p, 126, 1, true) + dot(146, 20, 3, p.trim),
  (p) =>
    ink(p.seam, 0.9, 'M23 17H106M18 20H110M23 23H106') + gun(p, 34, 0.86) +
    house(p, 48, 34, 11) + bridge(p, 50, 8) + funnel(p, 72, 5.4) +
    [58, 78].map((x) => [12.4, 27.6].map((y) => `<rect x="${x - 4}" y="${y - 1.8}" width="9" height="3.6" rx="1.8" fill="${p.trim}" stroke="${p.edge}" stroke-width="1"/>`).join('')).join('') +
    gun(p, 96, 0.86, true),
  (p) =>
    cut(p.dark, 'M24 11 28 4H34L33 11ZM24 29 28 36H34L33 29ZM98 14 103 6H108L106 17ZM98 26 103 34H108L106 23Z', `stroke="${p.edge}" stroke-width="1.4"`) +
    cut(p.sub, hulls[2], `stroke="${p.edge}" stroke-width="2.2"`) + cut(p.subTop, 'M14 20C16 15 24 14 33 14H80C92 14 100 17 106 20 100 19 92 18 80 18H33C24 18 18 18 14 20Z') +
    ink(p.edge, 0.9, 'M24 12V28M40 11V29M74 11V29M90 13V27', 'opacity=".45"') + dot(31, 20, 2.6, p.dark) + dot(82, 20, 2.6, p.dark) +
    `<ellipse cx="57" cy="20" rx="13" ry="5.6" fill="${p.trim}" stroke="${p.edge}" stroke-width="1.7"/>` + dot(51, 20, 2.3, p.deck) + dot(58, 20, 1.6, p.edge) + dot(63, 20, 1.6, p.edge) +
    ink(p.edge, 2, 'M115 15V25'),
  (p) =>
    ink(p.seam, 0.9, 'M17 20H71') + gun(p, 28, 0.76) + house(p, 37, 19, 9.6) + bridge(p, 38, 7) + funnel(p, 51, 4.2) +
    ink(p.dark, 2.1, 'M60 16.5 67 15.4M60 20H68M60 23.5 67 24.6') + dot(61, 20, 2.4, p.steel),
  (p) =>
    ink(p.seam, 0.9, 'M20 20H66') + dot(23, 20, 2.7, p.steel, `stroke="${p.edge}" stroke-width="1.2"`) + ink(p.edge, 1.7, 'M22 20H15') +
    `<rect x="33" y="13.4" width="21" height="13.2" rx="3.5" fill="${p.trim}" stroke="${p.edge}" stroke-width="1.6"/>` +
    cut('#c9ecea', 'M36 15.4H40V24.6H36Q34.2 20 36 15.4Z') + cut(p.deck, 'M43 16H51V24H43Z') + dot(47, 20, 1.7, p.dark) +
    `<circle cx="62" cy="20" r="3.9" fill="none" stroke="${p.trim}" stroke-width="2.6"/><circle cx="62" cy="20" r="3.9" fill="none" stroke="#fff6dd" stroke-width="2.6" stroke-dasharray="3 3.13"/>`,
];

const body = (n: number, side: Side) => {
  const p = paints[side];
  return (n === 2 ? '' : cut(p.side, hulls[n], `stroke="${p.edge}" stroke-width="2.2"`) + cut(p.deck, decks[n])) + fittings[n](p);
};
const turned = (down: boolean, art: string) => (down ? `<g transform="translate(40 0) rotate(90)">${art}</g>` : art);
const sheet = (n: number, down: boolean, art: string) => {
  const long = ships[n].size * 40;
  return `<svg viewBox="0 0 ${down ? 40 : long} ${down ? long : 40}" aria-hidden="true">${art}</svg>`;
};

/** A ship riding at anchor, with its shadow on the water and a line of foam. */
export const afloatArt = (n: number, down: boolean, side: Side) =>
  sheet(n, down,
    `<g transform="translate(2 4)" opacity=".38">${turned(down, cut('#04161d', hulls[n]))}</g>` +
    turned(down, ink('#d9f0e6', 5.5, hulls[n], 'opacity=".34"') + body(n, side)));

/** The same ship for lists, with no sea around it. */
export const plan = (n: number, side: Side) =>
  `<svg viewBox="0 3 ${ships[n].size * 40} 34" aria-hidden="true">${body(n, side)}</svg>`;

/** A broken, burnt-out hull in the patch of sea where it went down. `id` keeps the cut paths apart. */
export function wreckArt(n: number, down: boolean, side: Side, id: string) {
  const long = ships[n].size * 40, b = long * 0.53;
  const edge = `${b + 4}-12L${b - 3} 8 ${b + 5} 13 ${b - 4} 19 ${b + 4} 25 ${b - 3} 31 ${b + 3} 52`;
  const hole = (x: number, y: number, r: number) =>
    `<g transform="translate(${x} ${y}) scale(${r})">${cut('#f08a3c', 'M-8-2-4-7 1-5 6-7 9-1 6 6 1 5-4 7-8 4Z')}${cut('#17100f', 'M-6.500-1.500-3.400-5.400 1-3.500 5-5.300 7.300-.8 4.900 4.600 1 3.600-3.300 5.400-6.400 2.800Z')}</g>`;
  const holes = ships[n].size === 2 ? hole(long * 0.27, 23, 0.62) + hole(long * 0.8, 17, 0.7)
    : hole(long * 0.2, 17, 0.62) + hole(long * 0.36, 24, 0.86) + hole(long * 0.74, 16, 0.92) + hole(long * 0.88, 24, 0.6);
  const burnt = body(n, side) + cut('#1b1513', hulls[n], 'opacity=".36"') + holes;
  // The sea closes over both ends, so the hull reads as going under rather than parked.
  const awash = (x: number, s: number) =>
    `<g transform="translate(${x} 20) scale(${s} 1)">${cut('#1d6474', 'M-16-22H9Q3-15 8-9T8 3 9 14 6 22H-16Z', 'opacity=".72"')}${ink('#d5eee6', 1.7, 'M9-13Q3-13 8-8T8 4 9 13', 'opacity=".9"')}</g>`;
  const pool = `M8 1C${long * 0.3}-3 ${long * 0.6} 3 ${long - 7} 1 ${long + 1} 6 ${long + 1} 32 ${long - 6} 38 ${long * 0.65} 42 ${long * 0.35} 37 9 39-1 34-1 8 8 1Z`;
  return sheet(n, down,
    turned(down,
      `<defs><clipPath id="${id}-a"><path d="M-9-12L${edge}H-9Z"/></clipPath><clipPath id="${id}-b"><path d="M${long + 9}-12L${edge}H${long + 9}Z"/></clipPath><clipPath id="${id}-c"><path d="${pool}"/></clipPath></defs>` +
      cut('#1d6474', pool, 'stroke="#d5eee6" stroke-width="1.6"') + `<g clip-path="url(#${id}-c)">` +
      cut('#0b2f3b', `M22 9Q${long / 2} 3 ${long - 20} 8 ${long - 8} 20 ${long - 22} 32 ${long / 2} 37 20 31 8 20 22 9Z`, 'opacity=".5"') +
      `<g transform="translate(-1.500 -2) rotate(-6 ${long * 0.25} 20)"><g clip-path="url(#${id}-a)">${burnt}</g></g>` +
      `<g transform="translate(4 2.500) rotate(8 ${long * 0.76} 20)"><g clip-path="url(#${id}-b)">${burnt}</g></g>` +
      awash(5, 1) + awash(long - 4, -1) + '</g>' +
      ink('#e2c48b', 2.4, `M${b + 11} 35l-8-1M${b - 14} 35.500l5-2`) + dot(b - 22, 36, 1.5, '#d5eee6') + dot(b + 20, 35, 1.2, '#d5eee6')) +
    `<g transform="translate(${down ? 20 : b + 1} ${down ? b + 1 : 20}) scale(.62) translate(-20 -24)">${smoke(23, 14, 1.3)}${flame()}</g>`);
}

const smoke = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${cut('#2c2726', 'M-5 1C-8-3-5-7-2-7-4-12 1-15 5-13 6-19 14-20 16-15 22-15 23-8 18-7 17-3 12-3 10-5 9 1 2 3-5 1Z', 'opacity=".78"')}${
    ink('#8b8078', 1.5, 'M1-9Q3-12 6-10M10-15Q13-18 15-14', 'opacity=".8"')}</g>`;

const flame = () => `<g>${
  cut('#e4411c', 'M20 33C13 33 9.500 29 9.500 23.500 9.500 18 13.500 16 13.500 11 16.500 12.500 17.500 15 17.300 17 20 14 21.200 10 20 5 26 8.500 28 13.500 27.700 17.500 28.800 16.500 29.400 15.300 29.500 14 31 17 31.500 20 31.500 23 31.500 29 27 33 20 33Z')}${
  cut('#ff9c2f', 'M20.300 32C15.500 32 12.800 29 12.800 25.200 12.800 21.500 15.500 19.800 16.200 16.800 18.400 18.500 18.600 20.500 18.500 21.800 20.500 19.500 21.800 16.500 21.600 13 25.500 16 27 19.200 27 22.500 27.700 22 28.200 21.200 28.500 20.200 29.200 21.800 29.300 23.500 29.200 25 28.800 29.200 25.200 32 20.300 32Z')}${
  cut('#ffeda9', 'M20.500 31C17.600 31 16 29.100 16 26.900 16 24.700 17.900 23.500 18.500 21.400 19.800 22.400 20.100 23.600 20 24.600 21.200 23.600 21.900 22.200 21.900 20.600 24 22.300 25.200 24.200 25.200 26.600 25.200 29.200 23.300 31 20.500 31Z')}</g>`;
/** Fire with the hull still showing round it. On the enemy chart it burns through the paper instead. */
export const fireArt = () =>
  `<svg viewBox="0 0 40 40" aria-hidden="true">${
    cut('#1f1210', 'M8 22 11 14 18 13 24 10 29 15 33 21 30 28 25 32 18 31 11 32Z', 'opacity=".82"')}${smoke(23, 14, 0.86)}${flame()}</svg>`;

/** Spent shot: rings on the water. The colour comes from the chart it lands on. */
export const splashArt = () =>
  `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="20" cy="20" r="3.200" fill="currentColor" stroke="none"/><path stroke-width="2.200" d="M12.500 17a8 8 0 0 1 15 0M27.500 23a8 8 0 0 1-15 0"/><path stroke-width="1.600" opacity=".6" d="M7 15a14 14 0 0 1 9-8.400M24 6.600a14 14 0 0 1 9 8.400M33 25a14 14 0 0 1-9 8.400M16 33.400A14 14 0 0 1 7 25"/></svg>`;

/** Brackets round the newest shot. */
export const sightArt = () =>
  '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3.200" stroke-linejoin="round" stroke-linecap="round" d="M2.500 11V2.500H11M29 2.500H37.500V11M37.500 29V37.500H29M11 37.500H2.500V29"/></svg>';

const points = Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8);
const at = (angle: number, r: number) => `${(Math.sin(angle) * r).toFixed(1)} ${(-Math.cos(angle) * r).toFixed(1)}`;
const star = (r: number, turn: number, light: string, dark: string) =>
  Array.from({ length: 4 }, (_, k) => {
    const a = (k * Math.PI) / 2 + turn, waist = r * 0.2;
    return cut(dark, `M0 0L${at(a - Math.PI / 4, waist)} ${at(a, r)}Z`) + cut(light, `M0 0L${at(a + Math.PI / 4, waist)} ${at(a, r)}Z`, `stroke="${dark}" stroke-width=".8"`);
  }).join('');

/** The paper chart of the enemy bay: depth washes, rhumb lines and a compass rose. The same for every match. */
export const chartArt = () =>
  `<svg viewBox="0 0 320 320" preserveAspectRatio="none" aria-hidden="true"><path fill="#d3e5da" d="M0 0H320V320H0Z"/>${
    cut('#e3ebd6', 'M0 92C52 70 71 116 128 104S208 38 320 62V320H0Z')}${
    cut('#f1ecd2', 'M0 171C40 150 92 188 140 172S238 112 320 137V320H96C70 288 38 268 0 273Z')}${
    cut('#c2dcd4', 'M0 0H121C112 30 82 28 63 45S28 58 0 52Z')}${
    ink('#5d9490', 1, 'M0 92C52 70 71 116 128 104S208 38 320 62M0 52C28 58 44 62 63 45S112 30 121 0', 'stroke-dasharray="5 4" opacity=".75"')}${
    ink('#5d9490', 1, 'M0 171C40 150 92 188 140 172S238 112 320 137M0 273C38 268 70 288 96 320', 'opacity=".6"')}
    <g transform="translate(240 240)">${ink('#a9764a', 0.7, points.map((a) => `M${at(a, 47)}L${at(a, 420)}`).join(''), 'opacity=".42"')}
    <g opacity=".5"><circle r="45" fill="none" stroke="#1d4c58" stroke-width="1.2"/><circle r="40" fill="none" stroke="#1d4c58" stroke-width="3" stroke-dasharray="3.930 3.924"/>${
      star(26, Math.PI / 4, '#f1ecd2', '#1d4c58')}${star(38, 0, '#f3d9a0', '#c0492b')}<circle r="4" fill="#1d4c58"/></g></g></svg>`;

// Real international code flags, so the hoist can be read.
const flag: Record<string, string> = {
  F: cut('#fff8e6', 'M0 0H24V18H0Z') + cut('#d6402b', 'M12 1 23 9 12 17 1 9Z'),
  L: cut('#ffcb45', 'M0 0H24V18H0Z') + cut('#16242b', 'M12 0H24V9H12ZM0 9H12V18H0Z'),
  E: cut('#22609a', 'M0 0H24V9H0Z') + cut('#d6402b', 'M0 9H24V18H0Z'),
  T: cut('#d6402b', 'M0 0H8V18H0Z') + cut('#fff8e6', 'M8 0H16V18H8Z') + cut('#22609a', 'M16 0H24V18H16Z'),
  H: cut('#fff8e6', 'M0 0H12V18H0Z') + cut('#d6402b', 'M12 0H24V18H12Z'),
  U: cut('#fff8e6', 'M0 0H24V18H0Z') + cut('#d6402b', 'M0 0H12V9H0ZM12 9H24V18H12Z'),
  N: cut('#fff8e6', 'M0 0H24V18H0Z') + cut('#22609a', 'M0 0H6V4.500H0ZM12 0H18V4.500H12ZM6 4.500H12V9H6ZM18 4.500H24V9H18ZM0 9H6V13.500H0ZM12 9H18V13.500H12ZM6 13.500H12V18H6ZM18 13.500H24V18H18Z'),
};
/** "FLEET HUNT" in signal flags on one halyard. */
export function hoist() {
  const word = [...'FLEET HUNT'], sag = (i: number) => 3 + 7 * (1 - ((i - 4.5) / 5) ** 2);
  return `<svg viewBox="0 0 296 32" aria-hidden="true">${ink('#d8b06a', 1.6, 'M0 1.500Q148 19 296 1.500')}${word
    .map((c, i) => (flag[c] ? `<g transform="translate(${4 + i * 29.300} ${sag(i).toFixed(1)}) rotate(${((4.5 - i) * 0.9).toFixed(1)} 12 0)">${flag[c]}<path fill="none" stroke="#0c2731" stroke-opacity=".5" d="M0 0H24V18H0Z"/></g>` : ''))
    .join('')}</svg>`;
}
