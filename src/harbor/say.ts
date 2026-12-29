// Plain past-tense sentences, so "You" and a rival's name read the same way.
import { GROUPS, HOTEL, RIVALS, SALARY, SPACES } from './board';
import { CARDS } from './cards';
import type { Event, Seat, State } from './types';

// On a shared screen people are their pieces: "Crab paid Gull $50". Nobody is a number.
export function name(s: State, seat: Seat): string {
  if (s.mode === 'together') {
    const { piece } = s.players[seat];
    return piece[0].toUpperCase() + piece.slice(1);
  }
  return seat === 0 ? 'You' : RIVALS[seat - 1];
}

const list = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export function say(e: Event, after: State): string | null {
  const who = (seat: Seat) => name(after, seat);
  // Mid-sentence, "You" is lower case.
  const whom = (seat: Seat) => (who(seat) === 'You' ? 'you' : who(seat));
  const at = (space: number) => SPACES[space].name;
  switch (e.type) {
    case 'lastCall':
      return `Last call: ${e.rounds} rounds left`;
    case 'dice':
      return `${who(e.seat)} rolled ${e.dice[0]} and ${e.dice[1]}${e.double ? ', a double' : ''}`;
    case 'land':
      return `${who(e.seat)} landed on ${at(e.space)}`;
    case 'card':
      return `${who(e.seat)} drew: ${CARDS[e.deck][e.card].text}`;
    case 'cash': {
      const sum = `$${e.amount}`;
      const where = e.space === undefined ? '' : at(e.space);
      if (e.from !== null && e.to !== null) {
        const paid = `${who(e.from)} paid ${whom(e.to)} ${sum}`;
        if (e.why === 'rent') return `${paid} rent${where && ` at ${where}`}`;
        if (e.why === 'trade') return `${paid} in a trade`;
        if (e.why === 'bankrupt') return `${paid}, everything left`;
        return `${paid} for a card`;
      }
      if (e.to !== null) {
        const got = `${who(e.to)} collected ${sum}`;
        if (e.why === 'start') return e.amount === SALARY ? `${got} at Start` : `${who(e.to)} started with ${sum}`;
        if (e.why === 'sell') return `${got} for a building at ${where}`;
        if (e.why === 'mortgage') return `${got} by mortgaging ${where}`;
        return got;
      }
      const paid = `${who(e.from!)} paid ${sum}`;
      if (e.why === 'tax') return `${paid}${where && ` at ${where}`}`;
      if (e.why === 'jail') return `${paid} to leave jail`;
      if (e.why === 'buy') return `${who(e.from!)} bought ${where} for ${sum}`;
      if (e.why === 'auction') return `${who(e.from!)} won ${where} at auction for ${sum}`;
      if (e.why === 'build') return `${paid} to build at ${where}`;
      if (e.why === 'lift') return `${paid} to lift the mortgage on ${where}`;
      return `${paid} to the bank`;
    }
    case 'deed':
      // Purchases are already told by their payment.
      if (e.why === 'buy' || e.why === 'auction') return null;
      return e.to === null ? `${at(e.space)} is for sale again` : `${who(e.to)} received ${at(e.space)}`;
    case 'set':
      return `${who(e.seat)} completed the ${GROUPS[e.group]} streets`;
    case 'houses': {
      const count = (n: number) => (n === HOTEL ? 'a hotel' : n === 1 ? '1 house' : `${n} houses`);
      const now = e.to ? count(e.to) : 'no buildings';
      return `${at(e.space)} now has ${now}`;
    }
    case 'mortgage':
      return e.on ? null : `The mortgage on ${at(e.space)} was lifted`;
    case 'auction':
      return `${at(e.space)} went to auction`;
    case 'bid':
      return `${who(e.seat)} bid $${e.amount}`;
    case 'pass':
      return `${who(e.seat)} passed`;
    case 'offer':
      return `${who(e.offer.from)} offered ${whom(e.offer.to)} a trade`;
    case 'answer':
      return `${who(e.seat)} ${e.accepted ? 'accepted' : 'declined'} the trade`;
    case 'jail':
      return e.inside ? `${who(e.seat)} went to jail` : `${who(e.seat)} left jail`;
    case 'debt':
      return `${who(e.seat)} owed ${e.to === null ? 'the bank' : whom(e.to)} $${e.amount} and had to raise it`;
    case 'out':
      return `${who(e.seat)} went bankrupt and left the match`;
    case 'over':
      return e.winners.length === 1
        ? `${who(e.winners[0])} won the match`
        : `${list(e.winners.map(who))} shared the win`;
    default:
      return null; // turn, move and passes are clear from the board
  }
}
