// Contract between the Ribbon Woods rules and the table that shows them.
import type { Mode } from '../contract';

export type Seat = 0 | 1 | 2 | 3;
export type Piece = 'fox' | 'frog' | 'owl' | 'hedgehog' | 'bunny' | 'turtle';
export type Colour = 0 | 1 | 2 | 3 | 4 | 5; // the view owns hues and symbols
export type Place = 'mushroom' | 'honey' | 'bridge' | 'mill' | 'pond' | 'burrow';

export interface Space {
  kind: 'start' | 'path' | 'place' | 'finish';
  colour?: Colour; // every path space has one
  place?: Place;
  sticky?: boolean; // muddy spot: miss the next turn
  shortcut?: number; // landing here by a colour card carries the piece forward to this index
}
export type Card =
  | { kind: 'one' | 'two'; colour: Colour } // next, or second next, space of that colour
  | { kind: 'place'; place: Place }; // straight to that landmark, forward or back

export interface Player {
  piece: Piece;
  at: number; // index into spaces
  stuck: boolean;
}
export interface State {
  version: 3;
  mode: Mode;
  stage: 'setup' | 'draw' | 'done';
  seat: Seat; // whose turn it is
  players: Player[]; // empty during setup; seat 0 is the person in solo
  deck: number[]; // card ids, next first
  used: number[]; // drawn card ids, newest first
  turns: number; // cards drawn and turns missed
  winner: Seat | null;
  record: { games: number; wins: number }; // wins: solo only
  log: string[]; // newest first, at most 30 plain sentences
}
export type Action = { type: 'begin'; pieces: Piece[] } | { type: 'draw' };

export type Event =
  | { type: 'turn'; seat: Seat }
  | { type: 'draw'; seat: Seat; card: Card; left: number } // left: cards still in the deck
  | { type: 'shuffle' }
  | { type: 'move'; seat: Seat; from: number; path: number[]; how: 'hop' | 'fly' | 'shortcut' }
  | { type: 'stuck'; seat: Seat } // just landed in mud
  | { type: 'rest'; seat: Seat } // misses this turn and climbs out
  | { type: 'over'; winner: Seat };

export interface Engine {
  spaces: readonly Space[]; // 0 start, last is finish
  cards: readonly Card[]; // indexed by card id
  create(mode: Mode, record?: State['record']): State;
  act(s: State, a: Action, random?: () => number): { state: State; events: Event[] };
  name(s: State, seat: Seat): string; // You, or the character's name
  say(e: Event, after: State): string | null; // one short plain sentence
}
