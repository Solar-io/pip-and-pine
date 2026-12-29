// Everything that is held up to the camera: a mailbox card, a wager, and the counting at the lodge.
import { el } from '../../journeys/table';
import type { Engine, Seat, Shown, State } from '../types';
import { headshot } from './folk';
import { cardPicture, chestPicture, childrenPicture, hearthPicture, housePicture } from './pictures';
import { count, isYou, memory, PLACES, split, usd } from './words';
import { numeral, WEDGE } from './wheel';

const ART = [360, 172] as const;
interface Paper {
  title: string;
  side?: string; // on the right of the title: whose it is
  art?: HTMLElement;
  text?: string;
  sum?: string;
  tone?: 'gain' | 'loss';
  rest?: HTMLElement;
}
function paper({ title, side = '', art, text, sum, tone, rest }: Paper, cls = '') {
  const node = el('article', `oy-pick oy-letter ${cls}`.trim());
  const head = el('header');
  head.append(el('span', '', title));
  if (side) head.append(el('span', '', side));
  const body = el('div', 'oy-body');
  if (text) body.append(el('p', '', text));
  if (sum) body.append(el('b', [tone ? `oy-${tone}` : '', sum.length > 24 ? 'oy-long' : ''].join(' ').trim(), sum));
  if (rest) body.append(rest);
  node.append(head, ...(art ? [art] : []), ...(body.children.length ? [body] : []));
  return node;
}
const belongs = (engine: Engine, s: State, seat: Seat) => `For ${isYou(s, seat) ? 'you' : engine.name(s, seat)}`;

export function mailbox(engine: Engine, s: State, seat: Seat, card: number) {
  const { story, order } = split(engine, card);
  const { effect } = engine.cards[card];
  const amount = 'amount' in effect ? effect.amount : 0;
  const tone = effect.do === 'duel' ? undefined : amount > 0 ? 'gain' : amount < 0 ? 'loss' : undefined;
  return paper({ title: 'Mailbox', side: belongs(engine, s, seat), art: cardPicture(card, s.players[seat].piece, ...ART), text: story, sum: order, tone }, 'oy-dealt');
}

/** Two players, two numbers. A number is missing until it has been spun. */
export function wager(engine: Engine, s: State, seats: readonly [Seat, Seat], spun: readonly number[], prize: number) {
  const rest = el('div', 'oy-wager');
  seats.forEach((seat, i) => {
    const side = el('div');
    const value = spun[i];
    const disc = el('b', value === undefined ? 'oy-disc' : 'oy-disc oy-spun', value === undefined ? '?' : String(value));
    if (value !== undefined) {
      disc.style.setProperty('--disc', WEDGE[value - 1]);
      disc.style.setProperty('--numeral', numeral(value));
    }
    side.append(headshot(s.players[seat].piece, 52, '', true), el('strong', '', engine.name(s, seat)), disc);
    rest.append(side);
  });
  return paper({ title: 'The higher spin wins', side: usd(prize), rest });
}

export function sale(engine: Engine, s: State, seat: Seat, house: number, spun?: number) {
  const { name, low, high } = engine.houses[house];
  return paper({
    title: 'Selling the house',
    side: engine.name(s, seat),
    art: housePicture(name, 3, ...ART),
    text: spun === undefined ? `A spin of 6 or more sells the ${name} for ${usd(high)}. Anything less brings ${usd(low)}.` : `The spin was ${spun}, so the ${name} sold for`,
    sum: spun === undefined ? '' : usd(spun > 5 ? high : low),
    tone: 'gain',
  });
}

export function keepsake(engine: Engine, s: State, seat: Seat, space: number, value?: number) {
  return paper({
    title: 'Keepsake',
    side: engine.name(s, seat),
    art: chestPicture(value !== undefined, s.players[seat].piece, ...ART),
    text: memory(engine.name(s, seat), engine.spaces[space]),
    sum: value === undefined ? 'Opening…' : usd(value),
    tone: value === undefined ? undefined : 'gain',
  });
}

interface Row { seat: Seat; sum: string; place?: string; best?: boolean; tone?: 'gain' | 'loss' }
function rows(engine: Engine, s: State, list: Row[]) {
  const node = el('ul', 'oy-rows');
  for (const { seat, sum, place, best, tone } of list) {
    const item = el('li', best ? 'oy-best' : '');
    if (place) item.append(el('i', '', place));
    item.append(headshot(s.players[seat].piece, 30, '', true), el('strong', '', engine.name(s, seat)), el('b', tone ? `oy-${tone}` : '', sum));
    node.append(item);
  }
  return node;
}
export function children(engine: Engine, s: State, board: Shown, paid: { seat: Seat; amount: number }[]) {
  const most = paid.reduce((a, b) => (b.amount > a.amount ? b : a)).seat;
  return paper({
    title: 'The children',
    side: `${usd(30_000)} each`,
    art: childrenPicture(s.players[most].piece, board.spouse[most], board.children[most], ...ART),
    rest: rows(engine, s, paid.map(({ seat, amount }) => ({ seat, sum: `+${usd(amount)}`, tone: 'gain' }))),
  }, 'oy-tally');
}
export function hearth(engine: Engine, s: State, board: Shown, paid: { seat: Seat; amount: number }[]) {
  return paper({
    title: 'The loans',
    side: `${usd(12_000)} each`,
    art: hearthPicture(s.players[paid[0].seat].piece, ...ART),
    rest: rows(engine, s, paid.map(({ seat, amount }) => ({ seat, place: count(board.loans[seat], 'loan'), sum: usd(-amount), tone: 'loss' }))),
  }, 'oy-tally');
}
export function standings(engine: Engine, s: State) {
  const order = s.players.map((p, i) => ({ seat: i as Seat, cash: p.cash })).sort((a, b) => b.cash - a.cash);
  return paper({
    title: 'Final count',
    rest: rows(engine, s, order.map(({ seat, cash }) => ({ seat, sum: usd(cash), place: PLACES[1 + order.filter((o) => o.cash > cash).length], best: s.winners.includes(seat) }))),
  }, 'oy-final');
}
