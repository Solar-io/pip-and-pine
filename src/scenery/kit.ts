// What a scene is, and the cutting tools shared by all of them. Everything here is constant
// markup from this source tree: never pass in a name, a save or anything typed.
import type { Id } from '../contract';
import { dot, repeat } from '../shelf/print';

export { ridge } from '../big-table';
export { bird, dot, grove, rays, repeat, sprig, tree } from '../shelf/print';

export interface Scene {
  /** The flat colour at the very top of `land`. It also colours a phone's status bar. */
  sky: string;
  /** SVG inside a 1600 × 500 box, standing on its bottom edge. See SCENERY.md for what stays visible. */
  land: string;
  /** The surface: its colour, the same colour in the light, and its edge. */
  cloth: string;
  lit: string;
  rim: string;
  /** Darkest shade of the surface, behind small words that stand on the scenery. */
  plate: string;
  /** CSS background layers drawn over the surface colour. Felt unless given. */
  weave?: string;
  /** A one-colour emblem in a -100 -100 200 200 box, printed faintly on the surface. */
  mark?: string;
  /** The game's own status row stands on the scenery, just above the rail. */
  perch?: boolean;
}
export type Scenes = Partial<Record<Id, Scene>>;

/** A repeating tile of line work, as a CSS background layer. */
export const tile = (w: number, h: number, svg: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" fill="none">${svg}</svg>`)}")`;
export const felt = 'repeating-linear-gradient(45deg, #0002 0 .6px, transparent .8px 5px), repeating-linear-gradient(-45deg, #fff1 0 .5px, transparent .8px 5px)';

/** A flat-bottomed cloud, `w` wide, standing on (x, y). */
export const cloud = (x: number, y: number, w: number, ink: string) =>
  `<path fill="${ink}" transform="translate(${x} ${y}) scale(${w / 200})" d="M0 0Q-2-22 24-22 30-52 62-46 82-82 118-58 146-70 160-40 194-42 200 0Z"/>`;
/** Broken light on water: `n` slivers scattered over a w × h patch. */
export const glints = (x: number, y: number, w: number, h: number, n: number, ink: string) =>
  `<path fill="${ink}" d="${repeat(n, i => {
    const long = 26 + (i * 37) % 60;
    return `M${x + (i * 263) % w} ${y + (i * 29) % h}l${long}-2-${Math.round(long * .7)} 5Z`;
  })}"/>`;
/** A round-headed bank of leaves or blossom, light falling from the left. */
export const puff = (x: number, y: number, r: number, ink: string, light: string) =>
  dot(x, y, r, ink) + `<path fill="${light}" d="M${x - r * .72} ${y - r * .1}Q${x - r * .6} ${y - r * .8} ${x + r * .1} ${y - r * .78} ${x - r * .4} ${y - r * .5} ${x - r * .46} ${y}Z"/>`;
