// Plain past-tense sentences. People are their names or critters, never seat numbers.
import { RIVALS } from './board';
import type { Event, Seat, State } from './types';

const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

export function name(s: State, seat: Seat): string {
  if (s.mode === 'together') return capital(s.players[seat].critter);
  return seat === 0 ? 'You' : RIVALS[seat - 1];
}

// "Your duck", "Marlowe's frog", or just "The frog" on a shared screen.
function piece(s: State, seat: Seat) {
  const { critter } = s.players[seat];
  if (s.mode === 'together') return `The ${critter}`;
  return `${seat === 0 ? 'Your' : `${RIVALS[seat - 1]}’s`} ${critter}`;
}

export function say(e: Event, after: State): string | null {
  switch (e.type) {
    case 'roll':
      return `${name(after, e.seat)} rolled a ${e.die}`;
    case 'leave':
      return e.free
        ? `Four turns without a move: ${piece(after, e.seat).replace(/^(Your|The) /, (word) => word.toLowerCase())} comes out`
        : `${piece(after, e.seat)} hopped out of camp`;
    case 'move':
      return `${piece(after, e.seat)} hopped ${e.path.length} ${e.path.length === 1 ? 'stone' : 'stones'}`;
    case 'bump': {
      // Mid-sentence, "Your" and "The" are lower case; rival names keep their capital.
      const whom = piece(after, e.seat).replace(/^(Your|The) /, (word) => word.toLowerCase());
      return `${piece(after, e.by)} knocked ${whom} back to camp`;
    }
    case 'nest':
      return `${piece(after, e.seat)} reached the nest`;
    case 'stuck':
      return e.why === 'camp'
        ? `${name(after, e.seat)} needed a six to leave camp`
        : `${name(after, e.seat)} had no move for a ${e.die}`;
    case 'again':
      return `${name(after, e.seat)} earned another turn with a six`;
    case 'over':
      return `${name(after, e.winner)} won the match`;
    default:
      return null; // whose turn it is shows on the board
  }
}
