import type { Mode } from '../contract';

export type Seat = 0 | 1 | 2 | 3;
export type Piece = 'gull' | 'crab' | 'lantern' | 'octopus' | 'teapot' | 'whale';
export type Level = 'relaxed' | 'sharp';
export type Deck = 'fund' | 'bottle';
export type Kind = 'property' | 'ferry' | 'utility' | 'tax' | 'card' | 'start' | 'jail' | 'rest' | 'gotojail';
export type Stage = 'setup' | 'roll' | 'buy' | 'auction' | 'manage' | 'reply' | 'debt' | 'done';

export interface Space {
  kind: Kind;
  name: string;
  group?: number;      // 0-7, property only
  price?: number;      // for sale, or the tax due
  rents?: number[];    // property: base, 1-4 houses, hotel
  houseCost?: number;
  deck?: Deck;
}
export interface Player {
  piece: Piece;
  cash: number;        // never negative
  at: number;          // 0-39
  jail: number;        // 0 free, 1-3 = which attempt comes next
  passes: Deck[];      // decks the held jail passes return to
  out: boolean;
}
export interface Lot { owner: Seat | null; houses: number; mortgaged: boolean } // houses 5 = hotel
export interface Side { lots: number[]; cash: number; passes: number }
export interface Offer { from: Seat; to: Seat; give: Side; get: Side }
export interface Debt { seat: Seat; to: Seat | null; amount: number; why: Why }
export interface Tally { games: number; wins: number; best: number } // wins and best: solo only

export interface State {
  version: 4;
  mode: Mode;
  level: Level;
  record: Tally;
  stage: Stage;
  round: number;
  lastRound: number;
  actor: Seat;         // whose turn it is
  seat: Seat;          // who must decide now
  players: Player[];   // empty during setup
  lots: Lot[];         // always 40
  dice: [number, number] | null;
  doubles: number;
  again: boolean;      // the actor rolls again
  auction: { space: number; bid: number; leader: Seat | null; active: Seat[] } | null;
  offer: Offer | null;
  offered: number[];   // per seat, the last round it proposed a trade
  debts: Debt[];       // first is being settled
  decks: Record<Deck, number[]>; // card ids, next card first
  winners: Seat[];
  log: string[];       // newest first, at most 40 plain sentences
  declined?: string[]; // engine-only: offers turned down since ownership last changed
}

export type Action =
  | { type: 'begin'; pieces: Piece[]; level: Level } // one piece per seat; seat 0 first
  | { type: 'roll' } | { type: 'jail'; use: 'cash' | 'pass' }
  | { type: 'buy' } | { type: 'auction' }
  | { type: 'bid'; amount: number } | { type: 'pass' }
  | { type: 'build' | 'sell' | 'mortgage' | 'lift'; space: number }
  | { type: 'offer'; offer: Offer } | { type: 'accept' } | { type: 'decline' }
  | { type: 'bankrupt' } | { type: 'end' } | { type: 'concede' };

export type Why = 'start' | 'rent' | 'tax' | 'card' | 'jail' | 'buy' | 'auction'
  | 'build' | 'sell' | 'mortgage' | 'lift' | 'trade' | 'bankrupt';

export type Event =
  | { type: 'turn'; seat: Seat; round: number }
  | { type: 'lastCall'; rounds: number }
  | { type: 'dice'; seat: Seat; dice: [number, number]; double: boolean }
  | { type: 'move'; seat: Seat; from: number; path: number[]; how: 'walk' | 'back' | 'jail' }
  | { type: 'land'; seat: Seat; space: number }
  | { type: 'card'; seat: Seat; deck: Deck; card: number }
  | { type: 'cash'; from: Seat | null; to: Seat | null; amount: number; why: Why; space?: number }
  | { type: 'deed'; space: number; from: Seat | null; to: Seat | null; why: 'buy' | 'auction' | 'trade' | 'bankrupt' }
  | { type: 'set'; seat: Seat; group: number }       // now owns the full color
  | { type: 'houses'; seat: Seat; space: number; from: number; to: number }
  | { type: 'mortgage'; seat: Seat; space: number; on: boolean }
  | { type: 'passes'; seat: Seat; passes: Deck[] }   // jail passes now held
  | { type: 'auction'; space: number }
  | { type: 'bid'; seat: Seat; amount: number }
  | { type: 'pass'; seat: Seat }
  | { type: 'offer'; offer: Offer }
  | { type: 'answer'; seat: Seat; accepted: boolean; why?: 'too-low' | 'gives-set' | 'needs-it' }
  | { type: 'jail'; seat: Seat; inside: boolean }
  | { type: 'debt'; seat: Seat; to: Seat | null; amount: number }
  | { type: 'out'; seat: Seat; to: Seat | null }
  | { type: 'over'; winners: Seat[]; why: 'last' | 'rounds' | 'human-out' };

export interface Options {
  plain: ('roll' | 'buy' | 'auction' | 'pass' | 'accept' | 'decline' | 'bankrupt' | 'end' | 'concede')[];
  jail: ('cash' | 'pass')[];
  bid: { min: number; max: number } | null;
  build: number[]; sell: number[]; mortgage: number[]; lift: number[];
  tradeWith: Seat[];
}
export interface Shown {  // the board as currently drawn
  cash: number[]; at: number[]; jailed: boolean[]; out: boolean[]; passes: number[];
  lots: Lot[];
}

export interface Engine {
  spaces: readonly Space[];
  cards: Record<Deck, readonly { text: string }[]>;
  create(mode: Mode, record?: Tally): State;
  options(s: State): Options;
  problem(s: State, a: Action): string | null;       // plain reason it is not allowed
  act(s: State, a: Action, random?: () => number): { state: State; events: Event[] };
  choose(s: State, random?: () => number): Action;   // computer decision for s.seat
  rent(s: State, space: number, dice?: number): number;
  worth(s: State, seat: Seat): number;
  name(s: State, seat: Seat): string;                // You, Marlowe, or in Together the piece: Crab
  say(e: Event, after: State): string | null;        // "Marlowe paid you $50 rent at Bell Street"
  shown(s: State): Shown;
  apply(board: Shown, e: Event): Shown;
}
