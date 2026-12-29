// Tall Water: the shared contract between the sea (model.ts) and its pictures (paint.ts).
// World units: height is always H, width is the state's `w` and follows the screen's shape.
export const H = 720;
export const WATER = 190; // the surface line
export const BED = 694; // top of the seabed; nothing swims below it
export const MIN_W = 330;
export const MAX_W = 1560;

export type Species =
  | 'minnow' // shallow, schooling, cheap, bites anything
  | 'perch' // upper-middle, curious: bites a hook that is held quite still
  | 'darter' // quick, shy of a fast-moving hook
  | 'lanternfish' // deep and glowing, only strikes a rising hook
  | 'pike' // big, fights hard: the line snaps if reeled through a surge
  | 'koi' // rare, valuable, wary
  | 'oldtom'; // the one legend of a deep stage

export type HazardKind = 'shark' | 'crab' | 'boot' | 'can' | 'jelly' | 'snag';

export interface Fish {
  id: number;
  kind: Species;
  x: number; // centre, world units
  y: number;
  dir: 1 | -1; // facing and travel
  speed: number;
  mood: number; // seconds left fleeing (>0); 0 when calm
  weight: number; // tenths of an ounce; whole ounces from a pound up
  school?: number; // shared by fish that travel together, one behind a leader
}
// How the fish on the line is behaving. run: sideways, follow it with the boat. dive: it takes
// line back. still: gone rigid, about to bolt. bolt: let go. calm: reel.
export type Fight = 'calm' | 'run' | 'dive' | 'still' | 'bolt';
export interface Hazard {
  id: number;
  kind: HazardKind;
  x: number;
  y: number; // crabs and snags sit at BED
  dir: 1 | -1;
}
export interface Note {
  x: number;
  y: number;
  text: string; // "+40", "Line snapped!"
  good: boolean;
  t: number; // seconds left, starts near 1.4
}
export interface Upgrades {
  line: number; // unused since the line always reaches the bed; kept so older saves load
  reel: number; // 0..3
  strength: number; // 0..3, how much surge the line bears
  hooks: number; // 0..2, extra spare hooks per trip
}
/** One plaque on the trophy wall. */
export interface Trophy {
  weight: number; // the heaviest of its kind ever landed
  trip: number; // where that one came from
  landed: number; // how many of the kind, ever
}
/** The fish just brought aboard, while it is being admired. */
export interface Prize {
  kind: Species;
  weight: number;
  was: number; // the record it met: 0 for the first of its kind
  t: number; // seconds left
}
export interface Angler {
  w: number;
  stage: number; // 1..STAGES
  phase: 'fishing' | 'shop' | 'won' | 'lost'; // shop = stage cleared, choosing upgrades
  boat: number; // boat centre x
  face: 1 | -1; // way the boat last moved
  hook: { x: number; y: number }; // y from WATER-8 (stowed) to BED
  held: Fish | null; // the fish on the line
  tension: number; // 0..1, snaps at 1
  surge: boolean; // the held fish is pulling right now: ease off
  clock: number; // seconds since the game began, for waves and animation
  left: number; // seconds of daylight left in this trip
  day: number; // total daylight of this trip
  hooks: number; // hooks left this trip
  takings: number; // coins earned this trip
  goal: number; // coins this trip needs
  purse: number; // spendable coins
  score: number; // every coin ever landed, the local best
  sold: Partial<Record<Species, number>>; // caught this trip: repeats sell for less
  upgrades: Upgrades;
  fish: Fish[];
  hazards: Hazard[];
  notes: Note[];
  seed: number;
  // Bookkeeping for the sea. Pictures may read these; only model.ts writes them.
  haul: number; // dragged hook travel still to be made, positive down
  grip: number; // seconds a still finger has rested
  still: number; // seconds the hook has been held quite still
  wake: number; // recent boat speed
  pause: number; // seconds until the fish on the line changes what it is doing
  fight: Fight;
  run: 1 | -1; // way a running fish pulls
  quiet: number; // seconds the water under the last catch stays spooked
  quietX: number;
  stall: number; // seconds the reel is numb after a sting
  rig: number; // seconds until a new hook is tied on
  junk: number; // id of the boot or can riding the hook, 0 for none
  restock: number; // seconds until another fish swims in
  nextId: number;
  tom: boolean; // Old Tom has been landed
  // Saves from before the trophy wall lack these; `refit` in model.ts adds them.
  wall: Partial<Record<Species, Trophy>>; // kept from one voyage to the next
  fresh: Species[]; // records set on this trip
  prize: Prize | null;
  mercy: number; // 1 from a voyage lost late until one is won: the later goals are gentler
}
