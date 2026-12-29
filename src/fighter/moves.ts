// Frame data. Sixty frames to the second; distances in world units, heights as a share
// of the fighter's own height so a tall one punches high and a small one stays low.
import type { FighterId } from './contract';

export type Level = 'mid' | 'low' | 'high'; // high must be blocked standing, low crouching
export type MoveId = 'punch' | 'kick' | 'lowpunch' | 'sweep' | 'uppercut' | 'airpunch' | 'airkick' | 'throw' | 'special1' | 'special2' | 'special3' | 'super';
export const MOVE_IDS: readonly MoveId[] = ['punch', 'kick', 'lowpunch', 'sweep', 'uppercut', 'airpunch', 'airkick', 'throw', 'special1', 'special2', 'special3', 'super'];

export type Special =
  | 'projectile' // Lamp Flare
  | 'rise' // Gull Rise: anti-air
  | 'dash' // Gust Dash
  | 'dive' // Kite Dive
  | 'quake' // Anvil Quake: a shock along the floor
  | 'charge' // Iron Charge: armoured
  | 'bees' // Bee Cloud: slow, hangs in the way
  | 'teleport' // Smoke Step
  | 'reach' // Piston Reach
  | 'vault' // Spring Heel
  | 'spin' // Pan Spin: three hits
  | 'flame' // Chili Puff
  | 'hook' // Long Line: pulls in
  | 'ice' // Ice Slick
  | 'toll' // Toll Wave
  | 'stone' // Falling Stone
  | 'parry' // Storm Shutter: a blow or a shot met in time is turned back
  | 'flip' // Ribbon Flip: hop back out of reach, kicking
  | 'grab' // Bear Hoist: a long grab no guard stops
  | 'snare' // Honey Patch: holds whoever steps in it
  | 'trap' // Cuckoo Box: springs a moment later
  | 'lob' // Flapjack Toss: up and over, then down
  | 'geyser' // Big Catch: bursts up a step ahead
  | 'stamp' // Earth Stamp: shocks both ways
  | 'super'; // the full-meter move

export interface Move {
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  reach: number; // past the front of the body
  lo: number; // hit box, share of height
  hi: number;
  level: Level;
  hitstun: number;
  blockstun: number;
  push: number;
  knockdown?: boolean;
  launch?: number; // upward speed given to the other
  air?: boolean;
  chip?: boolean; // hurts through a block
  rank: number; // a move cancels into a higher rank on a hit
  special?: Special;
}

const normal: Record<Exclude<MoveId, 'special1' | 'special2' | 'special3' | 'super'>, Move> = {
  punch: { startup: 5, active: 3, recovery: 12, damage: 5, reach: 40, lo: 0.66, hi: 0.86, level: 'mid', hitstun: 17, blockstun: 9, push: 7, rank: 1 },
  kick: { startup: 9, active: 4, recovery: 18, damage: 9, reach: 56, lo: 0.34, hi: 0.66, level: 'mid', hitstun: 21, blockstun: 10, push: 7, rank: 2 },
  lowpunch: { startup: 5, active: 3, recovery: 13, damage: 4, reach: 38, lo: 0.12, hi: 0.42, level: 'low', hitstun: 15, blockstun: 9, push: 8, rank: 1 },
  sweep: { startup: 11, active: 4, recovery: 25, damage: 8, reach: 60, lo: 0, hi: 0.18, level: 'low', hitstun: 24, blockstun: 12, push: 6, knockdown: true, rank: 2 },
  uppercut: { startup: 7, active: 5, recovery: 27, damage: 12, reach: 32, lo: 0.4, hi: 1.3, level: 'mid', hitstun: 30, blockstun: 14, push: 4, launch: 9, rank: 2 },
  airpunch: { startup: 5, active: 16, recovery: 12, damage: 7, reach: 38, lo: 0.1, hi: 0.7, level: 'high', hitstun: 19, blockstun: 10, push: 5, air: true, rank: 1 },
  airkick: { startup: 8, active: 18, recovery: 13, damage: 9, reach: 48, lo: -0.1, hi: 0.5, level: 'high', hitstun: 21, blockstun: 12, push: 6, air: true, rank: 1 },
  throw: { startup: 5, active: 2, recovery: 24, damage: 13, reach: 20, lo: 0.3, hi: 0.8, level: 'mid', hitstun: 0, blockstun: 0, push: 0, knockdown: true, rank: 9 },
};

function special(kind: Special, startup: number, active: number, recovery: number, damage: number, more: Partial<Move> = {}): Move {
  return { startup, active, recovery, damage, reach: 40, lo: 0.2, hi: 0.8, level: 'mid', hitstun: 22, blockstun: 14, push: 8, chip: true, rank: 3, special: kind, ...more };
}

export interface Style {
  walk: number;
  jump: number; // take-off speed
  power: number; // damage dealt
  taken: number; // damage taken: heavy fighters take less
  reach: number;
  heft: number; // extra startup frames
  specials: [Move, Move, Move];
}

export const STYLES: Record<FighterId, Style> = {
  marlow: {
    walk: 2.3, jump: 11, power: 1.04, taken: 0.96, reach: 1, heft: 0,
    specials: [
      special('projectile', 16, 4, 30, 9, { level: 'mid' }),
      special('rise', 5, 18, 22, 13, { reach: 34, lo: 0.3, hi: 1.25, launch: 8, knockdown: true }),
      special('parry', 3, 24, 18, 13, { chip: false }),
    ],
  },
  tika: {
    walk: 3.2, jump: 12, power: 1.04, taken: 0.9, reach: 0.9, heft: 0,
    specials: [
      special('dash', 9, 16, 24, 10, { reach: 30, push: 10 }),
      special('dive', 8, 40, 16, 12, { reach: 30, lo: -0.1, hi: 0.55, level: 'high', knockdown: true }),
      special('flip', 4, 16, 14, 10, { reach: 40, lo: -0.2, hi: 0.9, launch: 7 }),
    ],
  },
  bo: {
    walk: 1.75, jump: 10.4, power: 0.99, taken: 1.01, reach: 1.06, heft: 1,
    specials: [
      special('quake', 22, 4, 30, 10, { level: 'low', knockdown: true }),
      special('charge', 13, 30, 24, 13, { reach: 26, knockdown: true, push: 12 }),
      special('grab', 14, 6, 30, 16, { reach: 34, chip: false, knockdown: true }),
    ],
  },
  yew: {
    walk: 2.05, jump: 11, power: 1, taken: 0.96, reach: 1, heft: 0,
    specials: [
      special('bees', 16, 4, 24, 9, { hitstun: 24 }),
      special('teleport', 14, 0, 14, 0),
      special('snare', 14, 4, 20, 4, { level: 'low', hitstun: 55, push: 0 }),
    ],
  },
  rook: {
    walk: 1.95, jump: 10.8, power: 0.93, taken: 1.01, reach: 1.24, heft: 1,
    specials: [
      special('reach', 15, 8, 28, 11, { reach: 150, lo: 0.55, hi: 0.78 }),
      special('vault', 9, 60, 18, 12, { reach: 34, lo: -0.1, hi: 0.5, level: 'high', knockdown: true }),
      special('trap', 14, 4, 20, 12, { launch: 9, knockdown: true }),
    ],
  },
  pepper: {
    walk: 2.6, jump: 11.2, power: 1.14, taken: 0.91, reach: 0.95, heft: 0,
    specials: [
      special('spin', 8, 40, 24, 4, { reach: 34, lo: 0.3, hi: 0.75, hitstun: 18, blockstun: 12, push: 3 }),
      special('flame', 11, 18, 26, 12, { push: 12 }),
      special('lob', 14, 4, 24, 11, { level: 'high', knockdown: true }),
    ],
  },
  nils: {
    walk: 2.05, jump: 10.8, power: 0.93, taken: 1.03, reach: 1.14, heft: 0,
    specials: [
      special('hook', 14, 20, 30, 6, { hitstun: 24, push: 0 }),
      special('ice', 16, 4, 26, 8, { level: 'low', knockdown: true }),
      special('geyser', 12, 4, 26, 12, { launch: 9, knockdown: true }),
    ],
  },
  warden: {
    walk: 1.7, jump: 10.4, power: 1.06, taken: 0.88, reach: 1.16, heft: 1,
    specials: [
      special('toll', 30, 4, 34, 12, { knockdown: true }),
      special('stone', 22, 4, 30, 13, { level: 'high', knockdown: true }),
      special('stamp', 24, 4, 34, 10, { level: 'low', knockdown: true }),
    ],
  },
};

// Everyone's full-meter move: a wall of their own colour that hits three times.
export const SUPER: Move = special('super', 22, 4, 30, 8, { rank: 4, hitstun: 26, blockstun: 16, push: 6 });

export function moveOf(id: FighterId, move: MoveId): Move {
  const style = STYLES[id];
  if (move === 'special1') return style.specials[0];
  if (move === 'special2') return style.specials[1];
  if (move === 'special3') return style.specials[2];
  if (move === 'super') return SUPER;
  const m = normal[move];
  return { ...m, startup: m.startup + (move === 'throw' ? 0 : style.heft), reach: Math.round(m.reach * style.reach) };
}
