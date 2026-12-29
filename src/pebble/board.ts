// The pond: how long a road is and who starts where.
import type { Corner, Critter, Progress } from './types';

export const LOOP = 28;
export const PIECES = 4;
export const CAMP: Progress = -1;
export const NEST: Progress = LOOP; // first of the four nest places
export const END: Progress = NEST + PIECES - 1;
export const LOG_SIZE = 40;
/** Turns in a row without a move before a piece comes out of camp for free. */
export const PATIENCE = 4;
export const CRITTERS: Critter[] = ['duck', 'frog', 'turtle', 'otter', 'snail', 'crab'];
export const RIVALS = ['Marlowe', 'Piper', 'Finch'];
/** Corners taken, in turn order, by number of players. */
export const CORNERS: Record<number, Corner[]> = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
export const launch = (corner: Corner) => corner * (LOOP / 4);
