// The domino set: ivory faces, a brass pin, and a colour for every number so that ends can
// be matched at a glance. Drawn upright and lying down, so the light always comes from above.
import { drawing } from '../big-table';
import { TILES, type Tile } from './types';

const inks = ['', '#2372b5', '#1f7d4f', '#cf3a2c', '#6d3b7d', '#b0640a', '#16383c'];
// Where the pips sit in one half of an upright tile, on a grid from -1 to 1.
const spots: readonly (readonly [number, number])[][] = [
  [], [[0, 0]], [[1, -1], [-1, 1]], [[1, -1], [0, 0], [-1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
];
function half(n: number, cx: number, cy: number, flat: boolean) {
  const r = n === 1 ? 14 : 10.6;
  return spots[n].map(([a, b]) => {
    const x = cx + (flat ? b : a) * 25, y = cy + (flat ? a : b) * 25;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#10212a"/><circle cx="${x}" cy="${y + 1.4}" r="${r - 1.6}" fill="${inks[n]}"/><path fill="#fff" opacity=".5" d="M${x - 4.5} ${y - 3.4}q3.6-3.6 8-1.8l-6.4 3.8Z"/>`;
  }).join('');
}
/** The face itself, 100 × 200 upright or 200 × 100 lying down. `first` is the top or left half. */
export function tileArt(first: number, second: number, flat: boolean) {
  const [w, h] = flat ? [200, 100] : [100, 200];
  const [x, y] = flat ? [100, 50] : [50, 100];
  return `<rect width="${w}" height="${h}" rx="15" fill="#fff7e2"/>
    <path fill="#ecd9b2" d="M${w} 13V${h - 15}Q${w} ${h} ${w - 15} ${h}H15Q5 ${h} 1 ${h - 9} 8 ${h - 6} 17 ${h - 6}H${w - 20}Q${w - 6} ${h - 6} ${w - 6} ${h - 20}V14Q${w - 6} 6 ${w - 9} 2 ${w} 6 ${w} 13Z"/>
    <path fill="#fff" d="M6 ${h - 22}V18Q6 6 18 6H${w - 24}q-34 5-${w - 50} 5Q12 11 11 20 11 ${h / 2} 6 ${h - 22}Z"/>
    <path stroke="#b99a63" stroke-width="3.4" stroke-linecap="round" d="${flat ? 'M100 13V87' : 'M13 100H87'}"/>
    <circle cx="${x}" cy="${y}" r="7.6" fill="#8d5f1c"/><circle cx="${x}" cy="${y - 1}" r="6.2" fill="#e0ae4a"/><circle cx="${x - 2}" cy="${y - 3}" r="2.2" fill="#fff3c8"/>
    ${half(first, 50, 50, flat)}${flat ? half(second, 150, 50, true) : half(second, 50, 150, false)}`;
}
export const backArt = `<rect width="100" height="200" rx="15" fill="#1c5a4a"/><rect x="8" y="8" width="84" height="184" rx="9" stroke="#f3dda5" stroke-width="3" fill="none"/>
  <path fill="#f3dda5" d="M50 52 66 82H58L76 108H64L84 138H55V152H45V138H16L36 108H24L42 82H34Z"/><path fill="#1c5a4a" d="M50 68l5 12-6-3Zm-8 27 12 5-15 1Zm-8 28 26 4-30 2Z"/>`;

const svg = (flat: boolean, art: string) => `<svg viewBox="0 0 ${flat ? '200 100' : '100 200'}" fill="none">${art}</svg>`;
export function face(first: number, second: number, flat = false) {
  return drawing(`dm-tile${flat ? ' dm-flat' : ''}`, svg(flat, tileArt(first, second, flat)));
}
export const tileFace = (tile: Tile, flat = false) => face(...TILES[tile], flat);
export const back = () => drawing('dm-tile dm-back', svg(false, backArt));
export const nameOf = (tile: Tile) => `${TILES[tile][0]}-${TILES[tile][1]}`;

/** A small group of dominoes for a picture: [first, second, x, y, flat, turn]. */
export const layout = (tiles: readonly (readonly [number, number, number, number, boolean, number?])[], shade = '#2a130855') => tiles.map(([a, b, x, y, flat, turn = 0]) => {
  const [w, h] = flat ? [200, 100] : [100, 200];
  return `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="${-w / 2 + 3}" y="${-h / 2 + 12}" width="${w}" height="${h}" rx="15" fill="${shade}"/><rect x="${-w / 2}" y="${-h / 2 + 7}" width="${w}" height="${h}" rx="15" fill="#c9a669"/><g transform="translate(${-w / 2} ${-h / 2})">${a < 0 ? backArt : tileArt(a, b, flat)}</g></g>`;
}).join('');

const picture = (scale: number, tiles: Parameters<typeof layout>[0], more = '') =>
  `<svg viewBox="-200 -150 400 300" fill="none"><g transform="scale(${scale})">${layout(tiles, '#0004')}</g>${more}</svg>`;
/** One picture for each way to play. */
export const pictures = {
  draw: picture(.6, [[6, 6, -212, -98, false], [6, 3, -56, -98, true], [3, 2, 150, -98, true], [-1, 0, 28, 148, false, 72], [-1, 0, 150, 122, false, 118], [-1, 0, 236, 146, false, 80], [-1, 0, 128, 168, false, 94]],
    '<path fill="#ffc95c" d="M-34 62Q-104 58-104 104L-122 101-94 140-64 106-82 104Q-82 80-36 82Z"/>'),
  block: picture(.6, [[4, 1, -156, 0, true], [1, 1, 0, 0, false], [1, 4, 156, 0, true]],
    '<path fill="#ffc95c" d="M164-46h16v92h-16ZM-180-46h16v92h-16Z"/><path stroke="#ffe9b8" stroke-width="5" stroke-linecap="round" d="M150-66l-6-14m28 10v-16m22 20 8-13M-150-66l6-14m-28 10v-16m-22 20-8-13"/>'),
  fives: picture(.44, [[5, 5, -20, 0, false], [5, 5, -178, 0, true], [5, 0, 138, 0, true], [2, 5, -20, -206, false], [5, 3, -20, 206, false]],
    '<path fill="#ffc95c" d="M126-122l13 17 21-3-3 21 17 13-17 13 3 21-21-3-13 17-13-17-21 3 3-21-17-13 17-13-3-21 21 3Z"/><path fill="#3a2008" d="M102-79h9v-9h7v9h9v7h-9v9h-7v-9h-9Zm31-13h23v8h-15l-1 6q18-2 18 11 0 15-27 11l1-8q16 3 16-3 0-7-16-3Z"/>'),
} as const;
