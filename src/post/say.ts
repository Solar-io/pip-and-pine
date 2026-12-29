// Plain sentences, past tense, naming couriers by their animal.
import { RIVALS, SUMMIT } from './board';
import { CARDS } from './cards';
import type { Event, Seat, State } from './types';

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

// On a shared screen people are their animals. Nobody is a number.
export function name(s: State, seat: Seat): string {
  if (s.mode === 'together') return capital(s.players[seat].piece);
  return seat === 0 ? 'You' : RIVALS[seat - 1];
}

export function say(e: Event, after: State): string | null {
  const who = (seat: Seat) => name(after, seat);
  const courier = (seat: Seat) => {
    if (after.mode === 'together') return who(seat);
    return `${seat === 0 ? 'Your' : `${who(seat)}’s`} ${after.players[seat].piece}`;
  };
  // Mid-sentence, "Your" is lower case.
  const theirs = (seat: Seat) => (after.mode === 'solo' && seat === 0 ? courier(seat).toLowerCase() : courier(seat));
  switch (e.type) {
    case 'card':
      return `${who(e.seat)} drew ${e.card === 'return' ? CARDS.return.title : `a ${e.card}`.replace(/^a (8|11)$/, 'an $1')}.`;
    case 'shuffle':
      return 'The deck was shuffled again.';
    case 'walk': {
      const end = e.path[e.path.length - 1];
      if (end === SUMMIT) return null; // `arrive` says it
      // Naming the square left tells couriers of one animal apart, as in a split 7.
      return `${courier(e.seat)} moved ${e.how === 'back' ? 'back ' : ''}from ${e.from} to square ${end}.`;
    }
    case 'out':
      return `${courier(e.seat)} set out from the depot.`;
    case 'ride':
      return `${courier(e.seat)} ${e.kind === 'ladder' ? 'climbed a ladder' : 'slid down a chute'} to square ${e.to}.`;
    case 'jump':
      return `${courier(e.seat)} ${e.how === 'swap' ? 'swapped over' : 'went straight'} to square ${e.to}.`;
    case 'bump':
      return `${who(e.by)} sent ${theirs(e.seat)} back to the depot.`;
    case 'arrive':
      return `${courier(e.seat)} reached the Summit Post Office.`;
    case 'stuck':
      return `${who(e.seat)} had no move.`;
    case 'again':
      return `Another draw for ${after.mode === 'solo' && e.seat === 0 ? 'you' : who(e.seat)}.`;
    case 'turn':
      return null;
    case 'over':
      return `${who(e.winner)} won: all three couriers delivered.`;
  }
}
