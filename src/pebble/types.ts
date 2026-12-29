// Pebble Dash: the contract between the engine and the table.
import type { Mode } from '../contract';

export type Seat = 0 | 1 | 2 | 3;
export type Corner = 0 | 1 | 2 | 3;
export type Critter = 'duck' | 'frog' | 'turtle' | 'otter' | 'snail' | 'crab';
export type Level = 'relaxed' | 'sharp';
export type Stage = 'setup' | 'roll' | 'move' | 'done';
export interface Player { critter: Critter; corner: Corner }
export interface Tally { games: number; wins: number } // solo only

/** Progress along a piece's own road: -1 camp, 0..27 the loop (0 = own launch stone), 28..31 the nest. */
export type Progress = number;

export interface State {
  version: 3;
  mode: Mode;
  level: Level;
  record: Tally;
  stage: Stage;
  seat: Seat;               // whose turn it is
  players: Player[];        // empty during setup; turn order
  pieces: Progress[][];     // [seat][0..3]
  die: number | null;       // set only in stage 'move'
  turns: number;            // completed turns, drives the time of day
  idle?: number[];          // [seat] turns in a row without a move, 0..3; older saves lack it
  moved?: boolean;          // a piece has moved in this turn, which may span several sixes
  winner: Seat | null;
  log: string[];            // newest first, at most 40 plain sentences
}

export type Action =
  | { type: 'begin'; critters: Critter[]; level: Level } // one per seat; seat 0 first
  | { type: 'roll' }
  | { type: 'move'; piece: number };

export type Event =
  | { type: 'turn'; seat: Seat }
  | { type: 'roll'; seat: Seat; die: number }
  | { type: 'leave'; seat: Seat; piece: number; free?: true }           // camp to own launch stone; free after idle turns
  | { type: 'move'; seat: Seat; piece: number; from: Progress; path: Progress[] } // every stone entered
  | { type: 'bump'; seat: Seat; piece: number; from: Progress; by: Seat } // seat's piece sent to camp
  | { type: 'nest'; seat: Seat; piece: number }                          // reached the nest
  | { type: 'stuck'; seat: Seat; die: number; why: 'camp' | 'blocked' }
  | { type: 'again'; seat: Seat }                                        // rolled a six
  | { type: 'over'; winner: Seat };

export interface Shown { pieces: Progress[][] } // the board as currently drawn

export interface Engine {
  create(mode: Mode, record?: Tally): State;
  /** Pieces that may move with s.die. Camp pieces are interchangeable: only the first is listed. */
  movable(s: State): number[];
  /** What moving that piece would do, for the highlight and hint. null if not allowed. */
  preview(s: State, piece: number): { to: Progress; bumps: { seat: Seat; piece: number } | null } | null;
  problem(s: State, a: Action): string | null;
  act(s: State, a: Action, random?: () => number): { state: State; events: Event[] };
  choose(s: State, random?: () => number): Action; // computer decision for s.seat
  /** Loop stone 0..27 under this progress, or null in camp or nest. */
  stone(s: State, seat: Seat, at: Progress): number | null;
  name(s: State, seat: Seat): string;              // You, Marlowe, or the critter when sharing
  say(e: Event, after: State): string | null;
  shown(s: State): Shown;
  apply(board: Shown, e: Event): Shown;
}
