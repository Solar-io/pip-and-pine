// The papers laid in the middle of the board: deeds, drawn cards, offers, dice and the final table.
import { el } from '../../journeys/table';
import { portrait } from '../../journeys/captains';
import { FERRY_RENT, GROUPS, HOTEL } from '../board';
import type { Deck, Engine, Lot, Offer, Seat, Side, State } from '../types';
import { chevron, homes, icon, mark, spaceIcon } from './art';
import { COLORS, completes, explain, family, heldBy, listed, ownable, upper, usd } from './words';

const SWATCH = { ferry: '#852c28', utility: '#6d7469' };
export const swatch = (engine: Engine, at: number) => {
  const { kind, group } = engine.spaces[at];
  return kind === 'property' ? COLORS[group!][0] : SWATCH[kind as 'ferry' | 'utility'];
};

/** The owner's mark on their color. Named for screen readers unless the name sits beside it. */
export function chip(engine: Engine, s: State, seat: Seat, named = false) {
  const node = el('span', `hh-chip hh-own-${seat}`);
  node.append(mark(s.players[seat].piece));
  if (named) {
    node.setAttribute('role', 'img');
    node.setAttribute('aria-label', engine.name(s, seat));
  }
  return node;
}
/** A rival's face with their mark, or a person's piece. */
export function face(s: State, seat: Seat) {
  const node = el('div', `hh-face hh-own-${seat}`);
  if (s.mode === 'solo' && seat > 0) {
    portrait(node, seat);
    const badge = el('span', 'hh-badge');
    badge.append(mark(s.players[seat].piece));
    node.append(badge);
  } else {
    node.classList.add('hh-plain');
    node.append(mark(s.players[seat].piece));
  }
  return node;
}

const PIPS = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
export function dicePair(dice: readonly number[], tumbling = false) {
  const pair = el('div', 'hh-dice' + (tumbling ? ' hh-tumble' : ''));
  pair.setAttribute('role', 'img');
  pair.setAttribute('aria-label', `Dice: ${dice.join(' and ')}`);
  for (const value of dice) {
    const die = el('span', 'hh-die');
    for (const at of PIPS[value - 1]) {
      const pip = el('i');
      pip.style.gridArea = `${Math.ceil(at / 3)}/${1 + ((at - 1) % 3)}`;
      die.append(pip);
    }
    pair.append(die);
  }
  return pair;
}

function paper(cls: string, label: string) {
  const node = el('article', cls);
  node.setAttribute('aria-label', label);
  return node;
}

export interface Leaf {
  close(): void;
  turn(step: -1 | 1): void;
}

/** A title deed, or a short explanation for the spaces nobody can own. */
export function deed(engine: Engine, s: State, lots: Lot[], at: number, leaf?: Leaf) {
  const { spaces } = engine;
  const space = spaces[at];
  const lot = lots[at];
  const real = ownable(space);
  const node = paper('hh-deed', real ? `Title deed, ${space.name}` : space.name);
  const [fill, ink] =
    space.kind === 'property' ? COLORS[space.group!] : space.kind === 'ferry' ? ['#ffe2b4', '#153e35'] : ['#d7ece4', '#153e35'];
  node.style.setProperty('--set', fill);
  node.style.setProperty('--on', ink);
  const head = el('header');
  if (real) head.append(el('small', '', space.kind === 'property' ? `${upper(GROUPS[space.group!])} street` : 'Title deed'));
  if (space.kind !== 'property' && space.kind !== 'jail') head.append(icon(spaceIcon(space)));
  head.append(el('h3', '', space.name));
  node.append(head);
  if (real) {
    const table = el('table');
    const body = el('tbody');
    table.append(body);
    const row = (label: string, value: string, now = false, art: number = 0, rule = false) => {
      const tr = el('tr', (now ? 'hh-now' : '') + (rule ? ' hh-rule' : ''));
      const left = el('td');
      if (art) {
        const icons = el('span', 'hh-icons');
        icons.append(...homes(art));
        left.append(icons);
      }
      left.append(label);
      tr.append(left, el('td', '', value));
      body.append(tr);
    };
    const earning = lot.owner !== null && !lot.mortgaged;
    const owned = lot.owner === null ? 0 : heldBy(lots, spaces, at, lot.owner);
    if (space.kind === 'property') {
      const rents = space.rents!;
      const full = earning && owned === family(spaces, at).length;
      row('Rent', usd(rents[0]), earning && !full && !lot.houses);
      row('With the full color', usd(rents[0] * 2), full && !lot.houses);
      for (let n = 1; n < HOTEL; n++) row(n === 1 ? '1 house' : `${n} houses`, usd(rents[n]), earning && lot.houses === n, n);
      row('Hotel', usd(rents[HOTEL]), earning && lot.houses === HOTEL, HOTEL);
      row('Building cost', usd(space.houseCost!), false, 0, true);
    } else if (space.kind === 'ferry') {
      FERRY_RENT.forEach((rent, i) => row(i ? `Rent with ${i + 1} ferries` : 'Rent with 1 ferry', usd(rent), earning && owned === i + 1));
    } else {
      row('Rent with 1 utility', '4 × the dice', earning && owned === 1);
      row('Rent with both', '10 × the dice', earning && owned === 2);
    }
    if (lot.owner === null) row('Price', usd(space.price!), false, 0, space.kind !== 'property');
    row('Mortgage value', usd(space.price! / 2), false, 0, space.kind !== 'property' && lot.owner !== null);
    node.append(table);
    if (lot.mortgaged) node.append(el('p', 'hh-void', 'Mortgaged: no rent'));
    const row2 = el('ul', 'hh-family');
    for (const i of family(spaces, at)) {
      const item = el('li', i === at ? 'hh-this' : '');
      const { owner } = lots[i];
      item.append(owner === null ? el('span', 'hh-chip hh-none') : chip(engine, s, owner));
      item.append(el('span', '', spaces[i].name.replace(/ (Row|Street|Lane|Road|Walk|Rise|Court|Ferry)$/, '')));
      item.append(el('em', '', owner === null ? 'For sale' : engine.name(s, owner)));
      row2.append(item);
    }
    node.append(row2);
  } else node.append(el('p', 'hh-explain', explain(space)));
  if (leaf) {
    const shut = el('button', 'hh-shut');
    shut.type = 'button';
    shut.append(el('span', '', 'Close'));
    shut.onclick = leaf.close;
    node.append(shut);
    for (const step of [-1, 1] as const) {
      const b = el('button', `hh-nudge ${step < 0 ? 'hh-prev' : 'hh-next'}`);
      b.type = 'button';
      b.setAttribute('aria-label', step < 0 ? 'Previous space' : 'Next space');
      b.append(chevron(step < 0));
      b.onclick = () => leaf.turn(step);
      node.append(b);
    }
  }
  return node;
}

export function drawn(engine: Engine, deck: Deck, id: number) {
  const full = deck === 'bottle' ? 'Message in a Bottle' : 'Harbor Fund';
  const node = paper(`hh-drawn hh-${deck}`, `${full} card`);
  // "The regatta pays out. Collect $200" reads as a headline and what it does.
  const { text } = engine.cards[deck][id];
  const cut = text.indexOf('. ');
  node.append(el('div', 'hh-cap', full), icon(deck));
  node.append(el('h3', '', cut < 0 ? text : text.slice(0, cut)));
  if (cut >= 0) node.append(el('p', '', text.slice(cut + 2) + '.'));
  return node;
}

function sideList(engine: Engine, s: State, side: Side, title: string) {
  const box = el('div');
  box.append(el('h4', '', title));
  const list = el('ul');
  for (const i of side.lots) {
    const item = el('li', 'hh-lot', engine.spaces[i].name);
    item.style.setProperty('--set', swatch(engine, i));
    if (s.lots[i].mortgaged) item.append(el('small', '', 'mortgaged'));
    list.append(item);
  }
  if (side.cash) list.append(el('li', 'hh-sum', usd(side.cash)));
  if (side.passes) list.append(el('li', '', side.passes === 1 ? 'Jail pass' : `${side.passes} jail passes`));
  if (!list.children.length) list.append(el('li', 'hh-nothing', 'Nothing'));
  box.append(list);
  return box;
}

/** An offer on the table, laid out from the side of the player who must answer. */
export function offerPaper(engine: Engine, s: State, offer: Offer) {
  const from = engine.name(s, offer.from);
  const to = engine.name(s, offer.to);
  const node = paper('hh-offer', `Trade offered by ${from}`);
  const sides = el('div', 'hh-sides');
  sides.append(
    sideList(engine, s, offer.give, `${to} get${to === 'You' ? '' : 's'}`),
    sideList(engine, s, offer.get, `${to} give${to === 'You' ? '' : 's'}`),
  );
  node.append(sides);
  for (const seat of [offer.to, offer.from]) {
    const sets = completes(engine, s, offer, seat);
    if (sets.length)
      node.append(
        el('p', 'hh-warn', `${engine.name(s, seat)} would own every ${listed(sets.map((g) => GROUPS[g]))} street.`),
      );
  }
  return node;
}

export function standings(engine: Engine, s: State) {
  const node = paper('hh-final', 'Final table');
  node.append(el('h3', '', 'Final table'));
  const order = s.players
    .map((p, i) => ({ seat: i as Seat, out: p.out, worth: engine.worth(s, i as Seat) }))
    .sort((a, b) => Number(a.out) - Number(b.out) || b.worth - a.worth);
  const list = el('ol');
  for (const { seat, out, worth } of order) {
    const item = el('li', s.winners.includes(seat) ? 'hh-won' : '');
    item.append(chip(engine, s, seat), el('span', '', engine.name(s, seat)));
    item.append(out ? el('small', '', 'Bankrupt') : el('b', '', usd(worth)));
    list.append(item);
  }
  node.append(list);
  return node;
}

/** Where the auction stands: a sum, 'passed', or nothing yet. */
export type Bids = Map<Seat, number | 'passed'>;
export function bidStrip(engine: Engine, s: State, bids: Bids) {
  const list = el('ul', 'hh-bids');
  const top = Math.max(0, ...[...bids.values()].filter((b) => b !== 'passed'));
  s.players.forEach((p, i) => {
    if (p.out) return;
    const seat = i as Seat;
    const bid = bids.get(seat);
    const item = el('li', bid === 'passed' ? 'hh-passed' : bid && bid === top ? 'hh-top' : '');
    const words = el('span', '', engine.name(s, seat));
    words.append(el('b', '', bid === 'passed' ? 'Passed' : bid ? usd(bid) : 'No bid'));
    item.append(chip(engine, s, seat), words);
    list.append(item);
  });
  return list;
}
