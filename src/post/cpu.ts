// Computer rivals. They choose from the same moves as a person, using only what is on the table:
// the order of the deck is never read.
import { exposed, PIECES, ride, SUMMIT } from './board';
import { COUNTS } from './cards';
import { movesFor, type Pawns } from './moves';
import type { Action, Level, Move, Seat, State } from './types';

type Random = () => number;

/** The pawns once a move has been played. */
export function after(pawns: Pawns, move: Move): Pawns {
  const next = pawns.map((own) => own.slice());
  for (const b of move.bumps) next[b.seat][b.pawn] = 0;
  for (const s of move.steps) next[s.seat][s.pawn] = s.to;
  if (move.swaps) next[move.swaps.seat][move.swaps.pawn] = move.swaps.to;
  return next;
}

// How far along a courier is. Leaving the depot and reaching safety are worth extra.
const worth = (at: number) => (at === 0 ? 0 : at === SUMMIT ? 84 : exposed(at) ? 8 + at : 76);
const progress = (own: number[]) => own.reduce((sum, at) => sum + worth(at), 0);

const CARD_TOTAL = Object.values(COUNTS).reduce((a, b) => a + b, 0);
// The chance that one particular rival courier can hit this square with its next card.
function reach(from: number, target: number): number {
  let cards = 0;
  const lands = (n: number) => ride(Math.max(1, from + n)) === target;
  for (const n of [1, 2, 3, 5, 8, 10, 11, 12] as const) if (lands(n)) cards += COUNTS[`${n}`];
  if (lands(7)) cards += COUNTS['7'];
  if (lands(-4)) cards += COUNTS['4'];
  if (lands(-1)) cards += COUNTS['10'];
  return cards / CARD_TOTAL;
}

function danger(pawns: Pawns, seat: Seat): number {
  let total = 0;
  for (const at of pawns[seat]) {
    if (!exposed(at)) continue;
    let safe = 1;
    pawns.forEach((own, s) => {
      if (s === seat) return;
      for (const from of own) if (exposed(from)) safe *= 1 - reach(from, at);
      // Return to Sender from the depot, and a 1 or 2 onto square 1.
      if (own.includes(0)) safe *= 1 - (COUNTS.return + (at === 1 ? COUNTS['1'] + COUNTS['2'] : 0)) / CARD_TOTAL;
    });
    total += (1 - safe) * (worth(at) + 6);
  }
  return total;
}

function sharpScore(pawns: Pawns, seat: Seat, move: Move): number {
  const next = after(pawns, move);
  let score = progress(next[seat]) - danger(next, seat);
  const best = Math.max(...pawns.flatMap((own, s) => (s === seat ? [] : [progress(own)])));
  pawns.forEach((own, s) => {
    if (s === seat) return;
    // Hurting whoever is in front matters most.
    const weight = progress(own) === best ? 0.8 : 0.45;
    score -= weight * (progress(next[s]) - progress(own));
  });
  return score;
}

// Easy players look at their own couriers only, and are not very exact about it.
const easyScore = (pawns: Pawns, seat: Seat, move: Move, random: Random) =>
  progress(after(pawns, move)[seat]) + random() * 40;

const mean = (move: Move) => move.steps[0].how === 'swap' || move.steps[0].how === 'return';

export function pick(pawns: Pawns, seat: Seat, moves: Move[], level: Level, random: Random): Move {
  let from = moves;
  if (level === 'relaxed') {
    const kind = moves.filter((m) => !mean(m));
    if (kind.length && random() < 0.85) from = kind;
  }
  let chosen = from[0];
  let top = -Infinity;
  for (const move of from) {
    const score = level === 'sharp' ? sharpScore(pawns, seat, move) : easyScore(pawns, seat, move, random);
    if (score > top) {
      top = score;
      chosen = move;
    }
  }
  return chosen;
}

export function choose(s: State, random: Random = Math.random): Action {
  if (s.stage === 'setup') return { type: 'begin', pieces: PIECES.slice(0, 4), level: s.level };
  if (s.stage !== 'choose' || !s.card) return { type: 'draw' };
  const pawns = s.players.map((p) => p.pawns);
  const moves = movesFor(pawns, s.seat, s.card);
  return { type: 'move', key: pick(pawns, s.seat, moves, s.level, random).key };
}
