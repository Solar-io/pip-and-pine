// The mountain: 64 squares in switchbacks, with the ladders and chutes between them. See RULES.md.
import type { Piece, Spot } from './types';

export const SUMMIT = 64;
export const SAFE = 59; // from here up nobody is bumped, swapped or returned
export const PAWNS = 3;
export const LOG_SIZE = 40;
export const PIECES: readonly Piece[] = ['fox', 'hare', 'badger', 'goat', 'owl', 'marmot'];
export const RIVALS = ['Marlowe', 'Piper', 'Finch'];

export const LADDERS: ReadonlyMap<Spot, Spot> = new Map([
  [4, 14], [11, 19], [21, 30], [29, 39], [41, 50],
]);
export const CHUTES: ReadonlyMap<Spot, Spot> = new Map([
  [18, 2], [27, 7], [35, 15], [44, 22], [48, 26], [56, 24],
]);

/** Where a courier that lands on `spot` comes to rest. */
export const ride = (spot: Spot): Spot => LADDERS.get(spot) ?? CHUTES.get(spot) ?? spot;
export const onTrail = (spot: Spot) => spot > 0 && spot < SUMMIT;
/** Squares where a rival can be bumped, swapped or returned. */
export const exposed = (spot: Spot) => spot > 0 && spot < SAFE;
