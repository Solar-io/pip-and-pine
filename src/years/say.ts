// Plain past-tense sentences, so "You" and a rival's name read the same way.
import { CAREERS, HOUSES, NOTE, NOTE_DUE, RIVALS, ROADS, SPACES } from './board';
import { CARDS, cardStory } from './cards';
import type { Event, Seat, State } from './types';

// On a shared screen people are their drivers. Nobody is a number.
export function name(s: State, seat: Seat): string {
  if (s.mode === 'together') {
    const { piece } = s.players[seat];
    return piece[0].toUpperCase() + piece.slice(1);
  }
  return seat === 0 ? 'You' : RIVALS[seat - 1];
}

// What each career is paid for, on its one fee space.
const SERVICE = [
  'a cake', 'honey', 'shelves', 'thank-you notes', 'the band', 'presents',
  'piano lessons', 'the dog’s checkup', 'a broken arm', 'a bridge', 'a wagon ticket', 'a star’s name',
];

/** What a keepsake is called: the label of the space it was found on. */
export const memento = (space: number) =>
  SPACES[space].kind === 'card' ? 'An old photograph' : SPACES[space].label;

const list = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

const dollars = (n: number) => `$${n.toLocaleString('en-US')}`;
const notes = (n: number) => (n === 1 ? '1 loan' : `${n} loans`);
/** Follows the payment a loan was taken out for. */
export const borrowing = (amount: number) =>
  amount === NOTE ? `took a ${dollars(NOTE)} loan` : `took ${notes(amount / NOTE)} of ${dollars(NOTE)}`;

/**
 * One sentence, or none, for each event of a decision. A loan is told with the payment it was for,
 * and every change to anyone's cash or loans names them and the sum.
 */
export function lines(events: readonly Event[], after: State): (string | null)[] {
  const who = (seat: Seat) => name(after, seat);
  // Mid-sentence, "You" is lower case.
  const whom = (seat: Seat) => (who(seat) === 'You' ? 'you' : who(seat));
  const has = (seat: Seat) => `${whom(seat)} ${who(seat) === 'You' ? 'have' : 'has'}`;
  let borrowed = 0; // waiting for the payment that follows it
  let duel = false;

  function money(e: Extract<Event, { type: 'cash' }>): string | null {
    const sum = dollars(e.amount);
    const career = e.space === undefined ? undefined : SPACES[e.space].career;
    const service = career === undefined ? '' : ` for ${SERVICE[career]}`;
    if (e.why === 'loans') return null; // told when the loans are settled
    if (e.from !== null && e.to !== null) {
      const tail = e.why === 'fee' ? service : e.why === 'wedding' ? ' as a wedding gift' : duel ? ' for losing the contest' : ' for the card';
      return `${who(e.from)} paid ${whom(e.to)} ${sum}${tail}`;
    }
    if (e.to !== null) {
      if (e.why === 'start') return `${who(e.to)} started with ${sum}`;
      const tail = {
        payday: ' on payday', card: ' for the card', retire: ' for getting home early', home: ' for the house',
        children: ' for the children', keepsake: ' for a keepsake',
      }[e.why as 'payday'];
      return `${who(e.to)} collected ${sum}${tail ?? ''}`;
    }
    const tail = { fee: service, card: ' for the card', tax: ' in taxes', road: ' for the road', house: ' for a house' }[e.why as 'fee'];
    return `${who(e.from!)} paid ${sum}${tail ?? ''}`;
  }

  function line(e: Event, i: number): string | null {
    switch (e.type) {
      case 'spin': {
        if (e.use === 'duel') duel = true;
        const why = { move: '', gifts: ' for wedding gifts', duel: ' in the contest', home: ' for the house sale' }[e.use];
        return `${who(e.seat)} spun ${e.value}${why}`;
      }
      case 'land':
        return `${who(e.seat)} stopped at ${SPACES[e.space].label}`;
      case 'road':
        return `${who(e.seat)} took ${ROADS.find((r) => r.to === e.to)!.name}`;
      case 'career':
        return `${who(e.seat)} became the ${CAREERS[e.to].name}`;
      case 'raise':
        return `${who(e.seat)} got a raise`;
      case 'card': {
        const drew = `${who(e.seat)} drew “${cardStory(e.card)}”`;
        const { effect } = CARDS[e.card];
        if ((effect.do !== 'home' && effect.do !== 'children') || events.slice(i + 1).some((x) => x.type === 'cash' && x.why === 'card')) return drew;
        const gets = effect.amount > 0 ? 'collects' : 'pays';
        return effect.do === 'home'
          ? `${drew} No money moved: only a homeowner ${gets}, and ${has(e.seat)} no house`
          : `${drew} No money moved: it counts children, and ${has(e.seat)} none`;
      }
      case 'pick':
        return `${who(e.seat)} chose ${whom(e.target)}`;
      case 'loan':
        borrowed += e.amount;
        return null;
      case 'cash': {
        const text = money(e);
        if (!text || !borrowed || e.from === null) return text;
        const loan = borrowed;
        borrowed = 0;
        return `${text} (${borrowing(loan)})`;
      }
      case 'family':
        // The wedding sends the spouse; later events only add children.
        return e.children
          ? `${who(e.seat)} now ${who(e.seat) === 'You' ? 'have' : 'has'} ${e.children === 1 ? '1 child' : `${e.children} children`} aboard`
          : `${who(e.seat)} got married`;
      case 'house':
        return e.house === null ? `${who(e.seat)} sold the house` : `${who(e.seat)} bought the ${HOUSES[e.house].name}`;
      case 'keepsake':
        return `${who(e.seat)} took a keepsake`;
      case 'open':
        return `${who(e.seat)} opened “${memento(e.space)}”: ${dollars(e.value)}`;
      case 'retire':
        return `${who(e.seat)} retired`;
      case 'finale':
        return 'Everyone is home. Time to count.';
      case 'settle': {
        const short = e.loans * NOTE_DUE - e.paid;
        borrowed = 0;
        if (!e.paid) return `${who(e.seat)} had no cash, so the bank forgave ${notes(e.loans)}`;
        return `${who(e.seat)} paid ${dollars(e.paid)} to settle ${notes(e.loans)}${short ? ` (the bank forgave the other ${dollars(short)})` : ''}`;
      }
      case 'over': {
        const names = e.winners.map((seat, i) => (i ? whom(seat) : who(seat)));
        return `${list(names)} ${e.winners.length > 1 ? 'tied' : 'won'}`;
      }
      default:
        return null;
    }
  }
  return events.map(line);
}
