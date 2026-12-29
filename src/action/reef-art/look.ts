// One palette for each group of reefs. The water, the page around it, the wall of the field, the
// plain shell that lives there and the reef map all read from here, so a group is one place.
import { groups, type Group } from '../reef-boards';
import type { Ink } from '../kit';
export { arc, at, curve, hash, strand } from '../glow-art/look';

export type Place = Group['id'];
export type Look = {
  id: Place;
  /** From the top of the page down to the waterline. */
  sky: readonly [string, string, string];
  /** From the waterline down to the bed. */
  water: readonly [string, string, string, string];
  /** Shapes in the water, from the farthest to the nearest. */
  haze: readonly [string, string, string];
  /** The bed, from the farthest to the nearest. */
  bed: readonly [string, string, string];
  shaft: string;
  /** The wall the bubble bounces off, and its outline. */
  rim: string;
  ink: string;
  fish: string;
  /** What the shade is made of, as r,g,b. */
  veil: string;
};
const looks: Record<Place, Omit<Look, 'id'>> = {
  shoals: {
    sky: ['#6fc3e6', '#b9e8ec', '#fff0c6'], water: ['#93efdb', '#35bcc2', '#127f9c', '#0c5878'],
    haze: ['#23a3b4', '#1a8fa6', '#127894'], bed: ['#4fa9a4', '#b9bd8c', '#f0d397'],
    shaft: '#f2ffe6', rim: '#fff3cd', ink: '#0a3a50', fish: '#0d6f8c', veil: '4,46,68',
  },
  kelp: {
    sky: ['#a9c9a6', '#efe2a8', '#ffd58a'], water: ['#f0d873', '#8fac45', '#3a7647', '#15393a'],
    haze: ['#7b9c42', '#4f8444', '#2d6642'], bed: ['#2c5f40', '#245040', '#193c38'],
    shaft: '#fff6b8', rim: '#f5df92', ink: '#0e2c2a', fish: '#1f5a42', veil: '7,34,28',
  },
  urchins: {
    sky: ['#5a3a62', '#d9695f', '#ffbe7c'], water: ['#f79a72', '#b8506a', '#6e2f55', '#32193b'],
    haze: ['#a5425f', '#843659', '#612a4f'], bed: ['#5b2949', '#47203f', '#311732'],
    shaft: '#ffd9a8', rim: '#ffcfa0', ink: '#260f2b', fish: '#ffb58a', veil: '32,10,36',
  },
  stones: {
    sky: ['#9dbcc0', '#d3e0d2', '#f8ecd0'], water: ['#dcedd6', '#82b8a6', '#3b7873', '#18434d'],
    haze: ['#6aa396', '#4f8c84', '#397571'], bed: ['#5f8f86', '#93a596', '#d3cdb4'],
    shaft: '#fbffe8', rim: '#eef0dc', ink: '#102f38', fish: '#ff9d7a', veil: '9,36,43',
  },
  currents: {
    sky: ['#3f93d6', '#93d0f1', '#eafaf4'], water: ['#b6ecf7', '#439fe0', '#2166b4', '#143a7c'],
    haze: ['#3a8fd4', '#2b78c2', '#2063ab'], bed: ['#2a69ac', '#22568f', '#1a4377'],
    shaft: '#eefcff', rim: '#ecfcff', ink: '#0b2350', fish: '#cfefff', veil: '8,26,68',
  },
  abyss: {
    sky: ['#060a1a', '#0f1a38', '#263a60'], water: ['#24466c', '#152b4e', '#0b1833', '#060c1d'],
    haze: ['#1a3458', '#142846', '#0e1d36'], bed: ['#13213c', '#0d172c', '#080f1f'],
    shaft: '#a9c9ee', rim: '#f2b968', ink: '#040817', fish: '#5b86ad', veil: '3,6,18',
  },
};
export const look = groups.map((g): Look => ({ id: g.id, ...looks[g.id] }));

// Pictures that never change are inked once and stamped after that, so a frame stays cheap.
const kept = new Map<string, HTMLCanvasElement>();
/** Pixels for each unit of a stamp. */
const FINE = 4;
/** Stamp a small picture that spans `x`,`y` to `x+w`,`y+h` around the pen. */
export function stamp(c: Ink, name: string, x: number, y: number, w: number, h: number, draw: (c: Ink) => void) {
  if (typeof document === 'undefined') return draw(c);
  let sheet = kept.get(name);
  if (!sheet) {
    sheet = document.createElement('canvas');
    sheet.width = Math.ceil(w * FINE);
    sheet.height = Math.ceil(h * FINE);
    const pen = sheet.getContext('2d')!;
    pen.scale(FINE, FINE);
    pen.translate(-x, -y);
    draw(pen);
    kept.set(name, sheet);
  }
  c.drawImage(sheet, x, y, w, h);
}
