// The tour: four towns, three nights in each, and everyone who turns up to race.
import type { LayoutId } from './tracks';

export const bodies = ['pickup', 'hayrick', 'chipvan', 'longhorn', 'regent'] as const;
export type Body = (typeof bodies)[number];
export interface Look {
  body: Body;
  paint: string;
  trim: string;
  number: number;
}
export interface Rival extends Look {
  driver: string;
  truck: string;
}

export const paints = [
  { name: 'Pine', paint: '#1f7a55', trim: '#ffd27a' },
  { name: 'Brick', paint: '#c8371f', trim: '#fff1d2' },
  { name: 'Marmalade', paint: '#f07f1c', trim: '#2a2420' },
  { name: 'Lake', paint: '#1c6f9e', trim: '#ffe2a0' },
  { name: 'Butter', paint: '#f3bd2e', trim: '#b7311c' },
  { name: 'Cream', paint: '#f6ead0', trim: '#c8371f' },
  { name: 'Soot', paint: '#33302e', trim: '#f08a24' },
  { name: 'Rose', paint: '#d2486b', trim: '#fff1d2' },
] as const;

const regulars: Rival[] = [
  { driver: 'Dot Marrow', truck: 'Gravy Boat', body: 'pickup', paint: '#b5651d', trim: '#ffe9b8', number: 12 },
  { driver: 'Huck Tallow', truck: 'Blue Monday', body: 'pickup', paint: '#2463a8', trim: '#ffffff', number: 31 },
  { driver: 'June Sprocket', truck: 'Tin Canary', body: 'pickup', paint: '#f2c230', trim: '#2a2a2e', number: 8 },
  { driver: 'Otis Plum', truck: 'Turnip Express', body: 'pickup', paint: '#8a3f66', trim: '#e9e0c0', number: 44 },
  { driver: 'Pim Larkin', truck: 'Hot Supper', body: 'pickup', paint: '#d8431f', trim: '#ffcf4a', number: 5 },
];
export const bosses: Rival[] = [
  { driver: 'Ma Haystack', truck: 'Hay Fever', body: 'hayrick', paint: '#a83a24', trim: '#f4dc9a', number: 1 },
  { driver: 'Captain Brine', truck: 'Fish Supper', body: 'chipvan', paint: '#2a8a8c', trim: '#fff4dc', number: 7 },
  { driver: 'Rosa Horn', truck: 'Bull Session', body: 'longhorn', paint: '#7c2a1e', trim: '#f0e4cc', number: 66 },
  { driver: 'The Duchess', truck: 'Crown Jewel', body: 'regent', paint: '#2d2f3d', trim: '#e8b545', number: 100 },
];

/** Colours and weather of one town. Everything the renderer needs is a plain colour or number. */
export interface Theme {
  sky: [top: string, low: string];
  sun: string;
  shade: string; // ambient, colours the shadows
  light: [x: number, y: number, z: number]; // towards the sun
  dirt: string;
  rut: string;
  infield: string;
  ground: string; // outside the arena
  wall: [string, string]; // barrier panels
  stand: string;
  land: 'farm' | 'harbor' | 'mesa' | 'peaks';
  landInk: [far: string, near: string];
  lamps: number; // how lit the floodlights are
}
export interface Town {
  id: string;
  name: string;
  arena: string;
  line: string;
  boss: number;
  purse: number;
  theme: Theme;
}
export const towns: Town[] = [
  {
    id: 'marlow',
    name: 'Marlow Flats',
    arena: 'County Fair Bowl',
    line: 'Warm dirt, wide corners and half the county watching.',
    boss: 0,
    purse: 1,
    theme: {
      sky: ['#5fa9c9', '#fbe3b4'],
      sun: '#fff0cf',
      shade: '#8fa3b8',
      light: [-0.45, 0.72, 0.5],
      dirt: '#c98a4e',
      rut: '#9a5f33',
      infield: '#8fa551',
      ground: '#a9ab5c',
      wall: ['#fbf1da', '#c8371f'],
      stand: '#6d5243',
      land: 'farm',
      landInk: ['#a9b77f', '#6f8a4e'],
      lamps: 0.15,
    },
  },
  {
    id: 'calloway',
    name: 'Port Calloway',
    arena: 'Drydock Arena',
    line: 'Salt air, slick puddles and cranes over the back straight.',
    boss: 1,
    purse: 1.4,
    theme: {
      sky: ['#3f6f86', '#f3c9a0'],
      sun: '#ffdcb0',
      shade: '#7f96ab',
      light: [0.6, 0.5, 0.42],
      dirt: '#a9714a',
      rut: '#74472e',
      infield: '#7d8f86',
      ground: '#5f8189',
      wall: ['#f4efe2', '#1f6f7c'],
      stand: '#3f4f58',
      land: 'harbor',
      landInk: ['#6f97a3', '#3c5f6e'],
      lamps: 0.55,
    },
  },
  {
    id: 'cinder',
    name: 'Cinder Mesa',
    arena: 'Red Rock Dish',
    line: 'Baked clay, long shadows and nowhere soft to land.',
    boss: 2,
    purse: 1.9,
    theme: {
      sky: ['#3d8fb3', '#ffe0a8'],
      sun: '#ffe9bd',
      shade: '#a08a94',
      light: [0.52, 0.62, -0.5],
      dirt: '#c9683a',
      rut: '#943f20',
      infield: '#d79a5b',
      ground: '#cc8a50',
      wall: ['#fff0d0', '#e08a1e'],
      stand: '#7a3f2c',
      land: 'mesa',
      landInk: ['#d08a5c', '#a4532f'],
      lamps: 0.1,
    },
  },
  {
    id: 'juniper',
    name: 'Grand Juniper',
    arena: 'The Rumble Bowl',
    line: 'Finals night. Lights on, snow on the peaks, every seat sold.',
    boss: 3,
    purse: 2.5,
    theme: {
      sky: ['#14233c', '#c9785a'],
      sun: '#ffeccb',
      shade: '#8a94b4',
      light: [-0.4, 0.78, -0.42],
      dirt: '#a56a44',
      rut: '#6c3f2a',
      infield: '#4f6b52',
      ground: '#3a4a50',
      wall: ['#f7ecd2', '#1d5a48'],
      stand: '#2f3440',
      land: 'peaks',
      landInk: ['#4a5676', '#26324a'],
      lamps: 1,
    },
  },
];

export interface Event {
  id: string;
  name: string;
  town: number;
  layout: LayoutId;
  mirror: boolean;
  laps: number;
  skills: number[]; // five rivals, front of the grid first; the best starts beside you
  tune: number; // upgrades every rival carries
  ease: number; // rivals' engines, 1 is the truck core's own pace
  boss: boolean;
}
const night = (town: number, n: number, name: string, layout: LayoutId, mirror: boolean, laps: number, skills: number[], tune: number, ease: number): Event => ({
  id: `${towns[town].id}-${n}`,
  name,
  town,
  layout,
  mirror,
  laps,
  skills,
  tune,
  ease,
  boss: n === 3,
});
export const events: Event[] = [
  night(0, 1, 'Opening heat', 'skillet', false, 2, [0.05, 0.12, 0.2, 0.28, 0.36], 0, 0.82),
  night(0, 2, 'Bean Field Mile', 'bean', false, 2, [0.2, 0.28, 0.36, 0.44, 0.52], 0, 0.89),
  night(0, 3, 'County final', 'skillet', true, 3, [0.3, 0.38, 0.46, 0.54, 0.7], 0, 0.85),
  night(1, 1, 'Harbor heat', 'capstan', false, 2, [0.35, 0.42, 0.5, 0.56, 0.62], 0, 0.965),
  night(1, 2, 'Breakwater', 'breakwater', false, 2, [0.42, 0.5, 0.56, 0.62, 0.68], 1, 0.965),
  night(1, 3, 'Drydock final', 'capstan', true, 3, [0.5, 0.56, 0.62, 0.7, 0.82], 1, 0.835),
  night(2, 1, 'Dry Gulch', 'gulch', false, 2, [0.5, 0.58, 0.64, 0.7, 0.76], 2, 0.87),
  night(2, 2, 'The Rattler', 'rattler', false, 2, [0.56, 0.62, 0.7, 0.76, 0.82], 2, 0.915),
  night(2, 3, 'Red Rock final', 'gulch', true, 3, [0.62, 0.7, 0.76, 0.82, 0.92], 2, 0.778),
  night(3, 1, 'Champion’s Belt', 'belt', false, 2, [0.66, 0.72, 0.78, 0.84, 0.9], 3, 0.915),
  night(3, 2, 'The Crown', 'crown', false, 2, [0.7, 0.78, 0.84, 0.88, 0.94], 3, 0.885),
  night(3, 3, 'Rumble Bowl final', 'belt', true, 3, [0.76, 0.82, 0.88, 0.94, 1], 4, 0.78),
];
export const eventOf = (id: string) => events.find((e) => e.id === id);

export const FIELD = 6;
export const ME = 4; // the player starts on the third row
/** The five other trucks, front of the grid first. A boss lines up right beside you. */
export function grid(event: Event): Rival[] {
  const boss = bosses[towns[event.town].boss];
  return event.boss ? [...regulars.slice(0, 4), boss] : regulars;
}
/** Paint and numbers for the whole field, the player at their own place in it. */
export function lineup(event: Event, me: Look): Look[] {
  const list: Look[] = grid(event);
  return [...list.slice(0, ME), me, ...list.slice(ME)];
}
