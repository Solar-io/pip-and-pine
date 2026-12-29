import type { Mode } from '../contract';

export type Seat = 0 | 1 | 2 | 3;
export type Piece = 'fox' | 'hedgehog' | 'owl' | 'frog' | 'rabbit' | 'badger';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Kind = 'payday' | 'gain' | 'pay' | 'fee' | 'tax' | 'raise' | 'baby' | 'card' | 'keepsake' | 'stop';
export type Stop = 'road' | 'graduation' | 'wedding' | 'house' | 'retire';
export type Stage = 'setup' | 'road' | 'career' | 'house' | 'pick' | 'spin' | 'done';

export interface Space {
  kind: Kind;
  label: string;
  season: Season;
  next: readonly number[]; // one space; two at a fork; none at retirement
  stop?: Stop;             // kind 'stop' only
  amount?: number;         // gain, pay, fee
  career?: number;         // fee: the career that is paid
  babies?: 1 | 2;          // baby
}
export interface Road {    // one way out of a fork
  name: string;
  note: string;            // the one-line reason to take it
  from: number;
  to: number;              // its first space
  cost: number;            // paid on choosing it
  deal: { school: boolean; count: number } | null; // careers dealt on choosing it
}
export interface Career { name: string; school: boolean; pay: number; raise: number } // school: needs a degree
export interface House { name: string; price: number; low: number; high: number }    // sells low on 1-5, high on 6-10
export type Effect =
  | { do: 'money'; amount: number }    // below zero is paid
  | { do: 'each'; amount: number }     // from every other player; below zero, to them
  | { do: 'children'; amount: number } // for each child
  | { do: 'home'; amount: number }     // homeowners only
  | { do: 'raise' } | { do: 'keepsake' }
  | { do: 'claim'; amount: number }    // choose who pays you
  | { do: 'duel'; amount: number };    // choose who spins against you; you win ties
export interface Card { text: string; effect: Effect }

export interface Player {
  piece: Piece;
  cash: number;            // never negative
  loans: number;           // notes held, settled at the end
  at: number;              // space
  way: number | null;      // at a fork, the first space of the road chosen
  career: number | null;
  raises: number;          // kept when the career changes
  spouse: boolean;
  children: number;        // 0-4
  house: number | null;
  keepsakes: number[];     // where each was found; nobody knows its value until it is opened
  place: number;           // 0 still traveling, else the order of retirement from 1
}
export interface Tally { games: number; wins: number; best: number } // wins and best: solo only

export interface State {
  version: 4;
  mode: Mode;
  record: Tally;
  stage: Stage;
  round: number;           // 0 during setup
  seat: Seat;              // whose turn it is; every decision is theirs
  players: Player[];       // empty during setup
  offer: number[];         // careers or houses dealt and waiting for a choice
  card: number | null;     // a claim or duel waiting for a choice of player
  deck: number[];          // card ids, next card first
  winners: Seat[];
  log: string[];           // newest first, at most 40 plain sentences
}

export type Action =
  | { type: 'begin'; pieces: Piece[] }       // one piece per seat; seat 0 first
  | { type: 'road'; to: number }             // Road.to
  | { type: 'career'; career: number }
  | { type: 'house'; house: number | null }  // null: keep renting
  | { type: 'pick'; seat: Seat }
  | { type: 'spin' };

export type Why = 'start' | 'payday' | 'space' | 'fee' | 'tax' | 'card' | 'road' | 'wedding'
  | 'house' | 'retire' | 'loans' | 'home' | 'children' | 'keepsake';

export type Event =
  | { type: 'turn'; seat: Seat; round: number }
  | { type: 'again'; seat: Seat }                    // a stop is done; the same player spins again
  | { type: 'spin'; seat: Seat; value: number; use: 'move' | 'gifts' | 'duel' | 'home' }
  | { type: 'move'; seat: Seat; from: number; path: number[] }
  | { type: 'land'; seat: Seat; space: number }      // once, where the move ends, stops included
  | { type: 'road'; seat: Seat; to: number }
  | { type: 'deal'; seat: Seat; what: 'career' | 'house'; choices: number[] }
  | { type: 'career'; seat: Seat; from: number | null; to: number }
  | { type: 'raise'; seat: Seat; raises: number }    // raises now held
  | { type: 'card'; seat: Seat; card: number }
  | { type: 'pick'; seat: Seat; target: Seat }
  | { type: 'loan'; seat: Seat; amount: number; loans: number } // cash received, notes now held
  | { type: 'cash'; from: Seat | null; to: Seat | null; amount: number; why: Why; space?: number }
  | { type: 'family'; seat: Seat; spouse: boolean; children: number } // family now aboard
  | { type: 'house'; seat: Seat; house: number | null }          // bought; null when sold at the end
  | { type: 'keepsake'; seat: Seat; keepsakes: number[] }        // now held, still closed
  | { type: 'retire'; seat: Seat; place: number }
  | { type: 'finale' }                               // everyone is home; the counting starts
  | { type: 'settle'; seat: Seat; loans: number; paid: number } // notes closed, and what cash covered
  | { type: 'open'; seat: Seat; space: number; value: number; keepsakes: number[] } // still closed after this one
  | { type: 'over'; winners: Seat[] };

export interface Options {
  spin: boolean;
  roads: number[];         // Road.to
  careers: number[];       // includes the present career when keeping it is allowed
  houses: number[];
  rent: boolean;           // may turn every house down
  targets: Seat[];
}
export interface Shown {   // the board as currently drawn, one entry per seat
  cash: number[]; loans: number[]; at: number[]; way: (number | null)[];
  career: (number | null)[]; raises: number[]; spouse: boolean[]; children: number[];
  house: (number | null)[]; keepsakes: number[][]; place: number[];
}

export interface Engine {
  spaces: readonly Space[];
  roads: readonly Road[];
  careers: readonly Career[];
  houses: readonly House[];
  cards: readonly Card[];
  create(mode: Mode, record?: Tally): State;
  options(s: State): Options;
  problem(s: State, a: Action): string | null;       // plain reason it is not allowed
  act(s: State, a: Action, random?: () => number): { state: State; events: Event[] };
  choose(s: State, random?: () => number): Action;   // computer decision for s.seat
  salary(s: State, seat: Seat): number;              // the next payday; 0 without a career
  name(s: State, seat: Seat): string;                // You, Marlowe, or in Together the driver: Fox
  lines(events: readonly Event[], after: State): (string | null)[]; // "Marlowe paid you $10,000 for a cake"
  shown(s: State): Shown;
  apply(board: Shown, e: Event): Shown;
}
