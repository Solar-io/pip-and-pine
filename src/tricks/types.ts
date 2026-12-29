// Contract between the Spades/Hearts rules (rules side) and their table (view side).
// Cards are 0–51 exactly as in ../cards/rules (use its rank(), suit(); suit order and ace-low rank() as there).
import type { Mode } from '../contract';

export type Seat4 = 0 | 1 | 2 | 3;
export interface Play { chair: number; card: number }
export interface TrickState {
  version: 1;
  seed: number; // all later deals derive from this, so move() stays pure
  hand: number; // hand number, from 1
  dealer: number;
  turn: number; // chair 0–3 to act. In a solo 'summary' it is 0.
  hands: number[][]; // four hands, each kept sorted for display
  trick: Play[]; // cards on the table. A completed trick (4) stays until the winner leads again.
  winner: number | null; // who took the completed trick still showing
  tricks: number[]; // tricks taken this hand, per chair
  taken: number[][]; // cards captured this hand, per chair
}
export interface Spades extends TrickState {
  phase: 'bid' | 'play' | 'summary' | 'over';
  bids: (number | null)[]; // 0 = nil. Partners: chairs 0+2 (team 0) and 1+3 (team 1).
  broken: boolean;
  scores: [number, number];
  bags: [number, number];
  last: SpadesScore | null; // how the finished hand scored, for the summary
}
export interface SpadesScore {
  teams: [TeamLine, TeamLine];
}
export interface TeamLine { bid: number; took: number; contract: number; nil: number; bags: number; penalty: number; total: number }
export type SpadesAction = { type: 'bid'; bid: number } | { type: 'play'; card: number } | { type: 'deal' };

export interface Hearts extends TrickState {
  phase: 'pass' | 'play' | 'summary' | 'over';
  passing: 'left' | 'right' | 'across' | 'hold';
  passed: (number[] | null)[]; // each chair's 3 chosen cards until all four have chosen
  received: number[][]; // cards each chair got this hand (highlight them for their owner only)
  broken: boolean;
  scores: number[]; // four totals; low wins
  last: { points: number[]; moon: number | null } | null;
}
export type HeartsAction = { type: 'pass'; cards: number[] } | { type: 'play'; card: number } | { type: 'deal' };

export interface Rules<S, A> {
  initial(mode: Mode): S;
  valid(state: unknown, mode: Mode): boolean;
  turn(state: S): number;
  result(state: S, mode: Mode): string | null; // uses chairName()/team names; see rules owner
  move(state: S, action: A): S; // same reference if illegal
  cpu(state: S): A; // fair information only
  legal(state: S): number[]; // cards the chair to act may play now ([] outside 'play')
}
// rules.ts exports: spades: Rules<Spades, SpadesAction>, hearts: Rules<Hearts, HeartsAction>
