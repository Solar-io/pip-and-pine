// Metres along the road; x is measured in lane widths relative to centre.
export const paces = ['Breeze', 'Gust', 'Gale'] as const;
export type Pace = 0 | 1 | 2;
export type Lane = -1 | 0 | 1;
export type Road = 'grove' | 'ridge'; // left: shields; centre or right: double embers

// Every obstacle is answered one way: jump it, slide under it or go around it.
export const moves = {
  clear: 'none',
  log: 'jump', arch: 'slide', rock: 'around', // forest
  gap: 'jump', brace: 'slide', cart: 'around', // ember mine
  snag: 'jump', rope: 'slide', barrel: 'around', // river raft; barrels drift
  roofgap: 'jump', washing: 'slide', chimney: 'around', // rooftops; a roof gap spans every lane
  nest: 'jump', owl: 'slide', stump: 'around', // owl dusk; owls swoop
  crack: 'jump', beam: 'slide', rubble: 'around', fallen: 'around', // crumbling heights
} as const;
export type Obstacle = keyof typeof moves;
export const names: Record<Obstacle, string> = {
  clear: '', log: 'Log', arch: 'Low arch', rock: 'Boulder',
  gap: 'Rail gap', brace: 'Mine brace', cart: 'Parked cart',
  snag: 'River snag', rope: 'Ferry rope', barrel: 'Drifting barrel',
  roofgap: 'Roof gap', washing: 'Washing line', chimney: 'Chimney',
  nest: 'Fallen nest', owl: 'Swooping owl', stump: 'Dead stump',
  crack: 'Crack', beam: 'Broken beam', rubble: 'Rubble', fallen: 'Fallen lane',
};

// The road changes every 500 metres. After the Ember gate the places come round again.
export const PLACE = 500;
export const places = [
  { id: 'forest', name: 'Forest bridge' },
  { id: 'mine', name: 'Ember mine' },
  { id: 'river', name: 'River raft' },
  { id: 'roofs', name: 'Rooftops' },
  { id: 'dusk', name: 'Owl dusk' },
  { id: 'crumble', name: 'Crumbling heights' },
  { id: 'gate', name: 'Ember gate' },
] as const;
export type PlaceId = (typeof places)[number]['id'];
export const placeAt = (metres: number) => places[Math.floor(Math.max(0, metres) / PLACE) % places.length];

// A drifting barrel or swooping owl starts in `from` and has settled in `to` well before
// the runner arrives. `lanes` always describes where it settles.
export interface Drift { from: Lane; to: Lane }
export interface Row {
  at: number;
  lanes: [Obstacle, Obstacle, Obstacle]; // left to right
  fork: boolean; // clear row; signs at left and right
  drift?: Drift;
}
export const DRIFT_START = 44, DRIFT_END = 22; // metres ahead of the runner
/** Where the moving obstacle of `row` is now, in lane widths. */
export function driftX(row: Row, distance: number): number {
  if (!row.drift) return 0;
  const t = Math.max(0, Math.min(1, (DRIFT_START - (row.at - distance)) / (DRIFT_START - DRIFT_END)));
  return row.drift.from + (row.drift.to - row.drift.from) * t * t * (3 - 2 * t);
}

export const CHASE = 8; // seconds the creature stays close after a stumble
export const HEAD_START = 500;
export const SHIELD_EVERY = 3; // the first Grove of a run gives a shield, then every third after it
/** How many more Groves until one gives a shield, counting that one. */
export const grovesToShield = (groves: number) => (SHIELD_EVERY - (groves % SHIELD_EVERY)) % SHIELD_EVERY + 1;

export interface Ember { at: number; lane: Lane }
export interface Mission { n: number; done: number } // serial in the mission list, progress
export interface Run {
  pace: Pace;
  seed: number;
  distance: number;
  speed: number; // metres per second
  x: number;
  lane: Lane; // target
  jump: number; // height 0..1
  slide: number; // seconds remaining
  road: Road;
  forks: number;
  groves: number; // Groves taken this run
  shield: boolean;
  spare: boolean; // the sturdy shield's second hit
  flash: number; // seconds after a hit; nothing can hit meanwhile
  chase: number; // seconds left with the creature close behind; 0 when it has dropped back
  embers: number; // raw pickups this run, including those on the ridge
  score: number; // metres run + ember points
  best: [number, number, number]; // best score by pace
  goals: number; // persistent bits: 1 = 500 m, 2 = 50 embers, 4 = 3 forks in one run
  crash: Obstacle | null;
  rows: Row[];
  trail: Ember[];
  // Kept between runs.
  bank: number; // embers to spend
  earned: number; // every ember ever banked, so a backup cannot invent money
  owned: string[]; // shop ids, in shop order
  hero: string; // chosen runner
  wake: string; // chosen trail behind the runner
  boosts: number; // head starts in hand
  missions: Mission[]; // three at a time
  // Course bookkeeping.
  era: 0 | 1; // 0: a run that ended before the places, kept as it was
  from: 0 | 500; // where this run began
  calm: number; // no obstacles past 500 m before this mark
}
export const width = 420, height = 800;
