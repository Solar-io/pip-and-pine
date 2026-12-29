// The contract between the rules (src/post) and the table (src/post/view). See RULES.md.
import type { Mode } from '../contract';

export type Seat = 0 | 1 | 2 | 3;
export type Piece = 'fox' | 'hare' | 'badger' | 'goat' | 'owl' | 'marmot';
export type Level = 'relaxed' | 'sharp';
export type CardKind = '1' | '2' | '3' | '4' | '5' | '7' | '8' | '10' | '11' | '12' | 'return';

/** Where a courier is: 0 = waiting in the depot, 1-63 = on the trail, 64 = delivered (summit). */
export type Spot = number;

export interface Player {
  piece: Piece;
  pawns: [Spot, Spot, Spot];
}

/** One courier's part of a move. */
export interface Step {
  seat: Seat;
  pawn: number; // 0-2
  from: Spot;
  /** walk: forward; back: backwards; out: depot to square 1; swap/return: straight to the rival's square. */
  how: 'walk' | 'back' | 'out' | 'swap' | 'return';
  via: Spot; // the square landed on
  to: Spot; // after any ladder or chute
}
export interface Move {
  key: string; // unique and stable within one options() call
  steps: Step[]; // one, or two for a split 7 (in playing order; the second assumes the first happened)
  /** The rival couriers this sends home or trades with, for button labels. */
  bumps: { seat: Seat; pawn: number; at: Spot }[];
  swaps: { seat: Seat; pawn: number; from: Spot; to: Spot } | null;
  label: string; // plain words, e.g. "Square 12 to 19, climbs to 38"
}

export type Stage = 'setup' | 'draw' | 'choose' | 'done';
export interface Tally { games: number; wins: number } // solo only

export interface State {
  version: 4;
  mode: Mode;
  level: Level;
  record: Tally;
  stage: Stage;
  seat: Seat; // whose turn
  players: Player[]; // empty during setup
  deck: CardKind[]; // next card first
  discard: CardKind[];
  card: CardKind | null; // set while stage is 'choose'
  turns: number; // turns completed
  winner: Seat | null;
  log: string[]; // newest first, at most 40 plain sentences
}

export type Action =
  | { type: 'begin'; pieces: Piece[]; level: Level } // one piece per seat, seat 0 first, all different
  | { type: 'draw' }
  | { type: 'move'; key: string };

export type Event =
  | { type: 'card'; seat: Seat; card: CardKind }
  | { type: 'shuffle' } // the discards became a new deck (sent before the card)
  | { type: 'walk'; seat: Seat; pawn: number; from: Spot; path: Spot[]; how: 'walk' | 'back' } // path: every square entered
  | { type: 'out'; seat: Seat; pawn: number } // depot to square 1
  | { type: 'ride'; seat: Seat; pawn: number; from: Spot; to: Spot; kind: 'ladder' | 'chute' }
  | { type: 'jump'; seat: Seat; pawn: number; from: Spot; to: Spot; how: 'swap' | 'return' }
  | { type: 'bump'; seat: Seat; pawn: number; from: Spot; by: Seat } // goes to the depot
  | { type: 'arrive'; seat: Seat; pawn: number } // reached the summit
  | { type: 'stuck'; seat: Seat; card: CardKind } // no legal move
  | { type: 'again'; seat: Seat } // a 2: same player draws again
  | { type: 'turn'; seat: Seat }
  | { type: 'over'; winner: Seat };

export interface Options {
  draw: boolean;
  moves: Move[];
}
export interface Shown { // the board as currently drawn
  pawns: Spot[][]; // [seat][pawn]
}

export interface Engine {
  ladders: ReadonlyMap<Spot, Spot>;
  chutes: ReadonlyMap<Spot, Spot>;
  cards: Record<CardKind, { title: string; text: string }>;
  create(mode: Mode, record?: Tally): State;
  options(s: State): Options;
  act(s: State, a: Action, random?: () => number): { state: State; events: Event[] };
  choose(s: State, random?: () => number): Action; // computer decision
  name(s: State, seat: Seat): string; // "You", "Marlowe", or the animal when sharing: "Fox"
  say(e: Event, after: State): string | null; // "Marlowe's hare climbed a ladder to square 27."
  shown(s: State): Shown;
  apply(board: Shown, e: Event): Shown;
}
