// Contract between the dominoes rules and their table. Double-six set, 28 tiles.
import type { Mode } from '../contract';

export type Tile = number; // 0–27, index into TILES
/** [low, high] pips for every tile, in the order 0-0, 0-1, … 0-6, 1-1, … 6-6. */
export const TILES: readonly (readonly [number, number])[] = Array.from({ length: 7 }, (_, a) =>
  Array.from({ length: 7 - a }, (_, b) => [a, a + b] as const)).flat();

export type Variant = 'draw' | 'block' | 'fives';
export type End = 'left' | 'right' | 'up' | 'down';
export interface Laid {
  tile: Tile;
  end: End | 'start'; // the arm it was added to
  outer: number; // pips now exposed at that arm's tip (for 'start', the tile's high pip)
}
export interface Dominoes {
  version: 1;
  seed: number;
  variant: Variant | null; // null until chosen on the opening screen
  phase: 'choose' | 'play' | 'summary' | 'over';
  hand: number;
  turn: number; // chair to act; in a solo 'choose' or 'summary' it is 0
  chairs: number; // 2–4
  hands: Tile[][];
  stock: Tile[]; // boneyard
  line: Laid[]; // in the order played; first entry is 'start'. 'up'/'down' only in All Fives (the spinner is the first double).
  spinner: Tile | null;
  passes: number;
  // Public memory, one bit per suit (bit p = pip p): what each chair showed it lacked by
  // passing or drawing. The line alone cannot say this; rules keep it, cpu reads it.
  voids: number[];
  scores: number[];
  target: number;
  last: { winner: number | null; points: number; blocked: boolean } | null;
  event: { chair: number; kind: 'play' | 'draw' | 'pass'; tile?: Tile; scored?: number } | null; // for narration
}
export type DominoAction =
  | { type: 'variant'; variant: Variant }
  | { type: 'play'; tile: Tile; end: End }
  | { type: 'draw' }
  | { type: 'pass' }
  | { type: 'deal' };

export interface Move { tile: Tile; end: End; score: number } // score: points made at once (All Fives), else 0
export interface DominoRules {
  initial(mode: Mode, chairs?: number): Dominoes;
  chairs(state: Dominoes): number;
  valid(state: unknown, mode: Mode): boolean;
  turn(state: Dominoes): number;
  result(state: Dominoes, mode: Mode): string | null;
  move(state: Dominoes, action: DominoAction): Dominoes; // same reference if illegal
  cpu(state: Dominoes): DominoAction; // fair information only
  legal(state: Dominoes): Move[];
  ends(state: Dominoes): Partial<Record<End, number>>; // open pip value of each playable arm
  count(state: Dominoes): number; // sum of open ends (All Fives)
}
// rules.ts exports: dominoRules: DominoRules
