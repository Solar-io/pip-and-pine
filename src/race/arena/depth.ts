// The extras around the crown race: kings to hunt, power-ups and skins. Everything a
// checkpoint holds is a bounded number; every word on screen comes from these tables.
import type { RecordBook, Swimmer } from './world';

export interface King {
  id: number;
  mode: number; // Duke Pike: 0 cruising, 1 flashing, 2 dashing, 3 dizzy. Magpie: 0, 1 staring, 2 diving
  t: number; // ticks left in that mode
  body: Swimmer;
  stay?: number; // ticks left of the visit. Absent in earlier checkpoints: a whole visit remains.
}
export interface Drop {
  x: number;
  y: number;
  kind: number;
}
export interface Depth {
  beaten: number; // one bit per king, carried from run to run
  skin: number;
  king: King | null;
  due: number; // the tick the next king arrives
  drops: Drop[];
  buffs: number[]; // ticks left of each power-up
  note: { id: number; t: number };
}
export type Carried = Pick<Depth, 'beaten' | 'skin'>;

export const firstKing = 3600, // one minute: the opening is as it always was
  nextKing = 1800,
  returnKing = 600,
  kingStays = 2700, // about 45 seconds, then he swims off
  dukeStays = 1200, // about 20 seconds: he is the one who comes after you
  farewell = 600, // the longest he takes to get out of sight
  noteTicks = 270,
  maxDrops = 3;

export const kings = [
  {
    name: 'Old Bramble',
    length: 30,
    girth: 2.2,
    reward: 20,
    habit: 'He rings the pink bloom without looking. Swim straight across his circle: he spots a curled-up swimmer.',
    livery: ['#5b3a20', '#a9713a', '#e9d27a'],
  },
  {
    name: 'Duke Pike',
    length: 36,
    girth: 2.2,
    reward: 30,
    habit: 'He flashes, then dashes in a straight line. Dodge, then bump his head while he is dizzy.',
    livery: ['#24505c', '#6fa7a0', '#f2f7d0'],
  },
  {
    name: 'Queen Magpie',
    length: 42,
    girth: 2.4,
    reward: 40,
    habit: 'When you are well clear, she stares at a power-up, then dives blind. Dart across her path.',
    livery: ['#171c38', '#3f4c8c', '#ffffff'],
  },
];

export const powers = [
  { name: 'Bubble', ticks: 480, color: '#8fe8ff', help: "Swimmers can't bump you. Banks and islands still can." },
  { name: 'Magnet', ticks: 600, color: '#ff8a7a', help: 'Seeds near you swim into your mouth.' },
  { name: 'Free dash', ticks: 480, color: '#ffd24a', help: 'Boost costs no links.' },
  { name: 'Frost', ticks: 360, color: '#d9e6ff', help: 'Rivals and kings slow to half speed.' },
];

const best = (records: RecordBook[]) => Math.max(0, ...records.map((r) => r.length));
const beat = (beaten: number, id: number) => !!(beaten & (1 << id));
export const longGoal = 60;

export const skins: {
  name: string;
  goal: string;
  livery: [string, string, string];
  pattern: number;
  earned: (records: RecordBook[], beaten: number) => boolean;
}[] = [
  { name: 'Meadow', goal: 'Yours from the start.', livery: ['#26864d', '#bbef45', '#146145'], pattern: 0, earned: () => true },
  {
    name: 'Sunrise',
    goal: `Grow to ${longGoal} links in one run.`,
    livery: ['#c9461f', '#ffb52e', '#fff5cf'],
    pattern: 2,
    earned: (r) => best(r) >= longGoal,
  },
  {
    name: 'Thornback',
    goal: 'Beat Old Bramble.',
    livery: ['#5b3a20', '#d39a52', '#fff0b2'],
    pattern: 1,
    earned: (_, b) => beat(b, 0),
  },
  {
    name: 'Pikescale',
    goal: 'Beat Duke Pike.',
    livery: ['#1d5f70', '#9fe0d0', '#163d46'],
    pattern: 3,
    earned: (_, b) => beat(b, 1),
  },
  {
    name: 'Magpie',
    goal: 'Beat Queen Magpie.',
    livery: ['#171c38', '#e8ecff', '#3f4c8c'],
    pattern: 1,
    earned: (_, b) => beat(b, 2),
  },
  {
    name: 'Crown gold',
    goal: 'Win a crown in any current.',
    livery: ['#a86a12', '#ffdb5c', '#c4452d'],
    pattern: 0,
    earned: (r) => r.some((x) => x.crowns > 0),
  },
  {
    name: 'Kingfisher',
    goal: 'Beat all three kings.',
    livery: ['#0f5f9c', '#35d0e8', '#ff8a3d'],
    pattern: 2,
    earned: (_, b) => b === 7,
  },
];

export const earnedSkins = (records: RecordBook[], beaten: number) =>
  skins.reduce((mask, skin, i) => mask | (Number(skin.earned(records, beaten)) << i), 0);

export const beatenCount = (beaten: number) => kings.filter((_, i) => beat(beaten, i)).length;

export function fresh(carried?: Carried): Depth {
  return {
    beaten: carried?.beaten ?? 0,
    skin: carried?.skin ?? 0,
    king: null,
    due: firstKing,
    drops: [],
    buffs: powers.map(() => 0),
    note: { id: 0, t: 0 },
  };
}

// Banner numbers: 1–4 a power-up, 5–7 a king arrives, 8–10 a king is beaten, and from 11
// a skin is earned, one number for each after the first.
export function words(id: number): [string, string] | null {
  if (id >= 1 && id <= 4) return [`${powers[id - 1].name}!`, powers[id - 1].help];
  if (id >= 5 && id <= 7) return [`${kings[id - 5].name} is here`, kings[id - 5].habit];
  if (id >= 8 && id <= 10)
    return [`You beat ${kings[id - 8].name}!`, `+${kings[id - 8].reward} links and both hearts.`];
  const skin = skins[id - 10];
  if (id > 10 && skin) return [`New skin: ${skin.name}!`, 'Choose it under Skins and kings.'];
  return null;
}
