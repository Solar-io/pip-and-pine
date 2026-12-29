// Harbor Houses rules. `act` handles one decision and reports what happened, in playing order.
// Every change to anything `shown` draws goes through a helper that also sends its event.
import type { Mode } from '../contract';
import {
  AUCTION_STEP,
  FERRIES,
  FERRY_RENT,
  HOTEL,
  JAIL,
  JAIL_FEE,
  LAST_CALL,
  LOG_SIZE,
  OWNABLE,
  PIECES,
  ROUNDS,
  SALARY,
  SEAT_STEP,
  SETS,
  SPACES,
  START_CASH,
  UTILITIES,
} from './board';
import { CARDS, passCard } from './cards';
import { choose, refusal } from './cpu';
import { name, say } from './say';
import type {
  Action,
  Deck,
  Engine,
  Event,
  Offer,
  Options,
  Player,
  Seat,
  Shown,
  State,
  Tally,
  Why,
} from './types';

type Random = () => number;
interface Turn {
  s: State;
  events: Event[];
}
const PLAIN: Options['plain'] = [
  'roll',
  'buy',
  'auction',
  'pass',
  'accept',
  'decline',
  'bankrupt',
  'end',
  'concede',
];

export function create(mode: Mode, record: Tally = { games: 0, wins: 0, best: 0 }): State {
  return {
    version: 4,
    mode,
    level: 'relaxed',
    record: { ...record },
    stage: 'setup',
    round: 0,
    lastRound: 0,
    actor: 0,
    seat: 0,
    players: [],
    lots: SPACES.map(() => ({ owner: null, houses: 0, mortgaged: false })),
    dice: null,
    doubles: 0,
    again: false,
    auction: null,
    offer: null,
    offered: [],
    debts: [],
    decks: { fund: [], bottle: [] },
    winners: [],
    log: [],
  };
}

// ---------- questions about a position ----------

export const alive = (s: State): Seat[] => s.players.flatMap((p, i) => (p.out ? [] : [i as Seat]));
export const ownsSet = (s: State, seat: Seat, group: number) => SETS[group].every((i) => s.lots[i].owner === seat);
const setOf = (space: number) => {
  const group = SPACES[space].group;
  return group === undefined ? [] : SETS[group];
};
export const builtSet = (s: State, space: number) => setOf(space).some((i) => s.lots[i].houses > 0);
export const liftCost = (space: number) => Math.ceil((SPACES[space].price! * 11) / 20);
export const holdings = (s: State, seat: Seat) => OWNABLE.filter((i) => s.lots[i].owner === seat);

export function rent(s: State, space: number, dice?: number): number {
  const at = SPACES[space];
  const lot = s.lots[space];
  if (!at || !lot || lot.owner === null || lot.mortgaged) return 0;
  const owned = (list: readonly number[]) => list.filter((i) => s.lots[i].owner === lot.owner).length;
  if (at.kind === 'ferry') return FERRY_RENT[owned(FERRIES) - 1];
  if (at.kind === 'utility') {
    const total = dice ?? (s.dice ? s.dice[0] + s.dice[1] : 0);
    return total * (owned(UTILITIES) === 2 ? 10 : 4);
  }
  if (at.kind !== 'property') return 0;
  const base = at.rents![lot.houses];
  return lot.houses === 0 && ownsSet(s, lot.owner, at.group!) ? base * 2 : base;
}

export function worth(s: State, seat: Seat): number {
  return holdings(s, seat).reduce(
    (sum, i) => {
      const lot = s.lots[i];
      const price = SPACES[i].price!;
      return sum + (lot.mortgaged ? price / 2 : price) + lot.houses * (SPACES[i].houseCost ?? 0);
    },
    s.players[seat]?.cash ?? 0,
  );
}

// Cash a player could still reach by selling every building and mortgaging every deed.
export function liquid(s: State, seat: Seat): number {
  return holdings(s, seat).reduce((sum, i) => {
    const lot = s.lots[i];
    const space = SPACES[i];
    return sum + (lot.houses * (space.houseCost ?? 0)) / 2 + (lot.mortgaged ? 0 : space.price! / 2);
  }, s.players[seat].cash);
}

const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

export function offerProblem(s: State, o: Offer): string | null {
  if (!o || !o.give || !o.get) return 'That is not a trade';
  const from = s.players[o.from];
  const to = s.players[o.to];
  if (!from || !to || o.from === o.to || o.from !== s.actor) return 'Trade with another player on your turn';
  if (from.out || to.out) return 'That player has left the match';
  for (const [side, seat] of [
    [o.give, o.from],
    [o.get, o.to],
  ] as const) {
    const player = s.players[seat];
    if (!Array.isArray(side.lots) || !whole(side.cash) || !whole(side.passes)) return 'That is not a trade';
    if (new Set(side.lots).size !== side.lots.length) return 'A property is listed twice';
    for (const i of side.lots) {
      if (!OWNABLE.includes(i) || s.lots[i].owner !== seat) return `${name(s, seat)} does not hold that property`;
      if (builtSet(s, i)) return 'Sell the buildings in that color first';
    }
    if (side.cash > player.cash) return `${name(s, seat)} does not have that much cash`;
    if (side.passes > player.passes.length) return `${name(s, seat)} does not have that many jail passes`;
  }
  if (!o.give.lots.length && !o.get.lots.length && !o.give.passes && !o.get.passes)
    return 'Add a property or a jail pass';
  return null;
}

export function problem(s: State, a: Action): string | null {
  if (s.stage === 'done') return 'The match is over';
  if (a.type === 'begin') {
    if (s.stage !== 'setup') return 'The match has already started';
    const pieces = a.pieces;
    if (!Array.isArray(pieces) || pieces.length < 2 || pieces.length > 4) return 'Choose 2 to 4 players';
    if (pieces.some((p) => !PIECES.includes(p)) || new Set(pieces).size !== pieces.length)
      return 'Each player needs a different piece';
    return a.level === 'relaxed' || a.level === 'sharp' ? null : 'Choose a level';
  }
  if (s.stage === 'setup') return 'Set up the match first';
  const seat = s.seat;
  const me = s.players[seat];
  const turn = s.stage === 'roll' || s.stage === 'manage';
  switch (a.type) {
    case 'concede':
      return s.players[s.mode === 'solo' ? 0 : seat].out ? 'You have already left' : null;
    case 'roll':
      return s.stage === 'roll' ? null : 'It is not time to roll';
    case 'jail':
      if (s.stage !== 'roll' || !me.jail) return 'You are not in jail';
      if (a.use === 'cash') return me.cash >= JAIL_FEE ? null : `You need $${JAIL_FEE}`;
      return a.use === 'pass' && me.passes.length ? null : 'You have no jail pass';
    case 'buy':
      if (s.stage !== 'buy') return 'There is nothing to buy';
      return me.cash >= SPACES[me.at].price! ? null : 'You cannot afford it';
    case 'auction':
      return s.stage === 'buy' ? null : 'There is nothing to auction';
    case 'bid': {
      if (s.stage !== 'auction') return 'There is no auction';
      const min = s.auction!.bid + AUCTION_STEP;
      if (!whole(a.amount) || a.amount < min) return `Bid at least $${min}`;
      return a.amount <= me.cash ? null : 'You do not have that much cash';
    }
    case 'pass':
      return s.stage === 'auction' ? null : 'There is no auction';
    case 'build':
    case 'sell':
    case 'mortgage':
    case 'lift': {
      const raising = a.type === 'sell' || a.type === 'mortgage';
      if (!turn && !(raising && s.stage === 'debt'))
        return s.stage === 'debt' ? 'Pay what you owe first' : 'You cannot do that now';
      if (!OWNABLE.includes(a.space) || s.lots[a.space].owner !== seat) return 'You do not own that';
      const space = SPACES[a.space];
      const lot = s.lots[a.space];
      const houses = setOf(a.space).map((i) => s.lots[i].houses);
      if (a.type === 'mortgage') {
        if (lot.mortgaged) return 'It is already mortgaged';
        return builtSet(s, a.space) ? 'Sell the buildings in that color first' : null;
      }
      if (a.type === 'lift') {
        if (!lot.mortgaged) return 'It is not mortgaged';
        return me.cash >= liftCost(a.space) ? null : `You need $${liftCost(a.space)}`;
      }
      if (space.kind !== 'property') return 'Only streets take houses';
      if (a.type === 'sell') {
        if (!lot.houses) return 'There is nothing to sell';
        return lot.houses === Math.max(...houses) ? null : 'Sell evenly: another street has more';
      }
      if (!ownsSet(s, seat, space.group!)) return 'Own the whole color first';
      if (setOf(a.space).some((i) => s.lots[i].mortgaged)) return 'Lift the mortgages in that color first';
      if (lot.houses >= HOTEL) return 'It already has a hotel';
      if (lot.houses !== Math.min(...houses)) return 'Build evenly: another street has fewer';
      return me.cash >= space.houseCost! ? null : `You need $${space.houseCost}`;
    }
    case 'offer':
      if (!turn) return s.stage === 'debt' ? 'Pay what you owe first' : 'You cannot trade now';
      return offerProblem(s, a.offer);
    case 'accept':
      return s.stage === 'reply' ? offerProblem(s, s.offer!) : 'There is no offer';
    case 'decline':
      return s.stage === 'reply' ? null : 'There is no offer';
    case 'bankrupt': {
      if (s.stage !== 'debt') return 'You do not owe anything';
      return liquid(s, seat) < s.debts[0].amount ? null : 'You can still raise the money';
    }
    case 'end':
      return s.stage === 'manage' ? null : 'You cannot end the turn yet';
    default:
      return 'Unknown move';
  }
}

export function options(s: State): Options {
  const spaces = (type: 'build' | 'sell' | 'mortgage' | 'lift') =>
    OWNABLE.filter((space) => !problem(s, { type, space }));
  const min = (s.auction?.bid ?? 0) + AUCTION_STEP;
  return {
    plain: PLAIN.filter((type) => !problem(s, { type } as Action)),
    jail: (['cash', 'pass'] as const).filter((use) => !problem(s, { type: 'jail', use })),
    bid: problem(s, { type: 'bid', amount: min }) ? null : { min, max: s.players[s.seat].cash },
    build: spaces('build'),
    sell: spaces('sell'),
    mortgage: spaces('mortgage'),
    lift: spaces('lift'),
    tradeWith: s.stage === 'roll' || s.stage === 'manage' ? alive(s).filter((i) => i !== s.actor) : [],
  };
}

// ---------- changes, each paired with its event ----------

function pay(t: Turn, from: Seat | null, to: Seat | null, amount: number, why: Why, space?: number) {
  if (from !== null) t.s.players[from].cash -= amount;
  if (to !== null) t.s.players[to].cash += amount;
  t.events.push({ type: 'cash', from, to, amount, why, ...(space === undefined ? {} : { space }) });
}

// Pays now, or records a debt to be raised. True when the money moved.
function charge(t: Turn, from: Seat, to: Seat | null, amount: number, why: Why, space?: number) {
  if (t.s.players[from].cash >= amount) {
    pay(t, from, to, amount, why, space);
    return true;
  }
  t.s.debts.push({ seat: from, to, amount, why });
  t.events.push({ type: 'debt', seat: from, to, amount });
  return false;
}

function deed(t: Turn, space: number, to: Seat | null, why: 'buy' | 'auction' | 'trade' | 'bankrupt') {
  const from = t.s.lots[space].owner;
  t.s.lots[space].owner = to;
  delete t.s.declined;
  t.events.push({ type: 'deed', space, from, to, why });
}

function completed(t: Turn, seat: Seat | null, spaces: readonly number[]) {
  if (seat === null) return;
  const groups = new Set(spaces.flatMap((i) => SPACES[i].group ?? []));
  for (const group of groups) if (ownsSet(t.s, seat, group)) t.events.push({ type: 'set', seat, group });
}

function houses(t: Turn, seat: Seat, space: number, to: number) {
  const from = t.s.lots[space].houses;
  t.s.lots[space].houses = to;
  t.events.push({ type: 'houses', seat, space, from, to });
}

function mortgaged(t: Turn, seat: Seat, space: number, on: boolean) {
  t.s.lots[space].mortgaged = on;
  t.events.push({ type: 'mortgage', seat, space, on });
}

function held(t: Turn, seat: Seat, passes: Deck[]) {
  t.s.players[seat].passes = passes;
  t.events.push({ type: 'passes', seat, passes: [...passes] });
}

const returnPass = (s: State, deck: Deck) => s.decks[deck].push(passCard(deck));

function release(t: Turn, seat: Seat) {
  t.s.players[seat].jail = 0;
  t.events.push({ type: 'jail', seat, inside: false });
}

function step(t: Turn, seat: Seat, path: number[], how: 'walk' | 'back' | 'jail') {
  const player = t.s.players[seat];
  t.events.push({ type: 'move', seat, from: player.at, path, how });
  player.at = path[path.length - 1];
}

function toJail(t: Turn, seat: Seat) {
  step(t, seat, [JAIL], 'jail');
  t.s.players[seat].jail = 1;
  t.s.again = false;
  t.s.doubles = 0;
  t.events.push({ type: 'jail', seat, inside: true });
}

// Walk forward, collecting at Start, then deal with the space reached.
function walk(t: Turn, seat: Seat, count: number, double = false) {
  const from = t.s.players[seat].at;
  const path = Array.from({ length: count }, (_, i) => (from + i + 1) % SPACES.length);
  const start = path.indexOf(0);
  if (start < 0) step(t, seat, path, 'walk');
  else {
    step(t, seat, path.slice(0, start + 1), 'walk');
    pay(t, null, seat, SALARY, 'start');
    if (start + 1 < path.length) step(t, seat, path.slice(start + 1), 'walk');
  }
  land(t, seat, double);
}

function land(t: Turn, seat: Seat, double = false) {
  const { s } = t;
  const space = s.players[seat].at;
  const at = SPACES[space];
  t.events.push({ type: 'land', seat, space });
  if (OWNABLE.includes(space)) {
    const owner = s.lots[space].owner;
    if (owner === null) s.stage = 'buy';
    else if (owner !== seat && !s.lots[space].mortgaged)
      charge(t, seat, owner, rent(s, space) * (double ? 2 : 1), 'rent', space);
  } else if (at.kind === 'tax') charge(t, seat, null, at.price!, 'tax', space);
  else if (at.kind === 'card') draw(t, seat, at.deck!);
  else if (at.kind === 'gotojail') toJail(t, seat);
}

function draw(t: Turn, seat: Seat, deck: Deck) {
  const { s } = t;
  const id = s.decks[deck].shift()!;
  const effect = CARDS[deck][id].effect;
  t.events.push({ type: 'card', seat, deck, card: id });
  if (effect.do === 'pass') {
    held(t, seat, [...s.players[seat].passes, deck]);
    return;
  }
  s.decks[deck].push(id);
  const at = s.players[seat].at;
  const size = SPACES.length;
  switch (effect.do) {
    case 'money':
      if (effect.amount > 0) pay(t, null, seat, effect.amount, 'card');
      else charge(t, seat, null, -effect.amount, 'card');
      break;
    case 'go':
      walk(t, seat, (effect.to - at + size) % size || size);
      break;
    case 'ferry': {
      const next = FERRIES.find((i) => i > at) ?? FERRIES[0];
      walk(t, seat, (next - at + size) % size, true);
      break;
    }
    case 'back':
      step(
        t,
        seat,
        Array.from({ length: effect.steps }, (_, i) => (at - i - 1 + size) % size),
        'back',
      );
      land(t, seat);
      break;
    case 'jail':
      toJail(t, seat);
      break;
    case 'collect': {
      const n = s.players.length;
      for (let i = 1; i < n; i++) {
        const other = ((seat + i) % n) as Seat;
        if (!s.players[other].out) charge(t, other, seat, effect.amount, 'card');
      }
      break;
    }
    case 'repairs': {
      const total = holdings(s, seat).reduce((sum, i) => {
        const n = s.lots[i].houses;
        return sum + (n === HOTEL ? effect.hotel : n * effect.house);
      }, 0);
      if (total) charge(t, seat, null, total, 'card');
    }
  }
}

// ---------- turn flow ----------

function over(t: Turn, winners: Seat[], why: 'last' | 'rounds' | 'human-out') {
  const { s } = t;
  s.stage = 'done';
  s.winners = winners;
  s.auction = null;
  s.offer = null;
  s.debts = [];
  s.again = false;
  s.record.games++;
  if (s.mode === 'solo') {
    if (winners.includes(0)) s.record.wins++;
    s.record.best = Math.max(s.record.best, worth(s, 0));
  }
  t.events.push({ type: 'over', winners: [...winners], why });
}

function richest(s: State): Seat[] {
  const seats = alive(s);
  const top = Math.max(...seats.map((i) => worth(s, i)));
  return seats.filter((i) => worth(s, i) === top);
}

function nextTurn(t: Turn) {
  const { s } = t;
  const n = s.players.length;
  let next = s.actor;
  do next = ((next + 1) % n) as Seat;
  while (s.players[next].out);
  const wrapped = next <= s.actor;
  if (wrapped && s.round === s.lastRound) return over(t, richest(s), 'rounds');
  if (wrapped) s.round++;
  s.actor = s.seat = next;
  s.stage = 'roll';
  s.dice = null;
  s.doubles = 0;
  s.again = false;
  if (wrapped && s.round === s.lastRound - LAST_CALL + 1) t.events.push({ type: 'lastCall', rounds: LAST_CALL });
  t.events.push({ type: 'turn', seat: next, round: s.round });
}

// Settle debts in order, then hand the decision back to whoever is due.
function finish(t: Turn) {
  const { s } = t;
  while (s.stage !== 'done' && s.debts.length) {
    const debt = s.debts[0];
    const debtor = s.players[debt.seat];
    if (debtor.cash < debt.amount) {
      s.stage = 'debt';
      s.seat = debt.seat;
      return;
    }
    s.debts.shift();
    pay(t, debt.seat, debt.to, debt.amount, debt.why, debt.why === 'rent' ? debtor.at : undefined);
    s.stage = 'manage';
    // The forced fee after a third failed roll: now free, take that roll.
    if (debt.why === 'jail') {
      release(t, debt.seat);
      walk(t, debt.seat, s.dice![0] + s.dice![1]);
    }
  }
  if (s.stage === 'done') return;
  if (s.stage === 'buy') s.seat = s.actor;
  else if (s.players[s.actor].out) nextTurn(t);
  else {
    s.stage = s.again ? 'roll' : 'manage';
    s.seat = s.actor;
  }
}

function nextBidder(active: Seat[], from: Seat): Seat {
  return active.find((i) => i > from) ?? active[0];
}

function auctionOn(t: Turn, from: Seat) {
  const { s } = t;
  const a = s.auction!;
  const sold = a.active.length === 1 && a.leader === a.active[0];
  if (a.active.length && !sold) {
    s.seat = nextBidder(a.active, from);
    return;
  }
  if (sold) {
    pay(t, a.leader, null, a.bid, 'auction', a.space);
    deed(t, a.space, a.leader, 'auction');
    completed(t, a.leader, [a.space]);
  }
  s.auction = null;
  s.stage = 'manage';
  finish(t);
}

// Remove a player, handing what they have to the creditor (null is the bank).
function goOut(t: Turn, seat: Seat, to: Seat | null) {
  const { s } = t;
  const player = s.players[seat];
  const owned = holdings(s, seat);
  for (const i of owned) if (s.lots[i].houses) houses(t, seat, i, 0);
  if (player.cash) pay(t, seat, to, player.cash, 'bankrupt');
  for (const i of owned) {
    if (to === null && s.lots[i].mortgaged) mortgaged(t, seat, i, false);
    deed(t, i, to, 'bankrupt');
  }
  completed(t, to, owned);
  if (player.passes.length) {
    const passes = [...player.passes];
    held(t, seat, []);
    if (to === null) for (const deck of passes) returnPass(s, deck);
    else held(t, to, [...s.players[to].passes, ...passes]);
  }
  if (player.jail) release(t, seat);
  player.out = true;
  t.events.push({ type: 'out', seat, to });
  s.debts = s.debts.filter((d) => d.seat !== seat).map((d) => (d.to === seat ? { ...d, to: null } : d));
  if (s.auction) s.auction.active = s.auction.active.filter((i) => i !== seat);
  if (s.mode === 'solo' && s.players[0].out) over(t, richest(s), 'human-out');
  else if (alive(s).length === 1) over(t, alive(s), 'last');
}

function shuffled(count: number, random: Random) {
  const list = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function begin(t: Turn, a: Extract<Action, { type: 'begin' }>, random: Random) {
  const { s } = t;
  s.level = a.level;
  s.players = a.pieces.map((piece): Player => ({ piece, cash: 0, at: 0, jail: 0, passes: [], out: false }));
  s.offered = a.pieces.map(() => 0);
  s.decks = {
    fund: shuffled(CARDS.fund.length, random),
    bottle: shuffled(CARDS.bottle.length, random),
  };
  s.players.forEach((_, i) => pay(t, null, i as Seat, START_CASH + i * SEAT_STEP, 'start'));
  s.stage = 'roll';
  s.round = 1;
  s.lastRound = ROUNDS[s.players.length];
  s.actor = s.seat = 0;
  t.events.push({ type: 'turn', seat: 0, round: 1 });
}

function roll(t: Turn, random: Random) {
  const { s } = t;
  const seat = s.actor;
  const player = s.players[seat];
  const die = () => 1 + Math.floor(random() * 6);
  const dice: [number, number] = [die(), die()];
  const double = dice[0] === dice[1];
  const total = dice[0] + dice[1];
  s.dice = dice;
  s.stage = 'manage';
  s.again = false;
  t.events.push({ type: 'dice', seat, dice: [...dice], double });
  if (player.jail) {
    s.doubles = 0;
    if (double) {
      release(t, seat);
      walk(t, seat, total);
    } else if (player.jail < 3) player.jail++;
    else if (charge(t, seat, null, JAIL_FEE, 'jail')) {
      release(t, seat);
      walk(t, seat, total);
    }
  } else {
    s.doubles = double ? s.doubles + 1 : 0;
    if (s.doubles === 3) toJail(t, seat);
    else {
      s.again = double;
      walk(t, seat, total);
    }
  }
  finish(t);
}

function trade(t: Turn, o: Offer) {
  const { s } = t;
  for (const [side, from, to] of [
    [o.give, o.from, o.to],
    [o.get, o.to, o.from],
  ] as const) {
    if (side.cash) pay(t, from, to, side.cash, 'trade');
    for (const i of side.lots) deed(t, i, to, 'trade');
  }
  if (o.give.passes || o.get.passes) {
    const mine = [...s.players[o.from].passes];
    const theirs = [...s.players[o.to].passes];
    const given = mine.splice(0, o.give.passes);
    const got = theirs.splice(0, o.get.passes);
    held(t, o.from, [...mine, ...got]);
    held(t, o.to, [...theirs, ...given]);
  }
  completed(t, o.to, o.give.lots);
  completed(t, o.from, o.get.lots);
}

export const offerKey = (o: Offer) =>
  `${o.from}>${o.to}:${[...o.give.lots].sort((a, b) => a - b)}/${[...o.get.lots].sort((a, b) => a - b)}`;

function answer(t: Turn, accepted: boolean) {
  const { s } = t;
  const offer = s.offer!;
  const computer = s.mode === 'solo' && offer.to !== 0;
  const why = !accepted && computer ? refusal(s, offer) : undefined;
  t.events.push({ type: 'answer', seat: offer.to, accepted, ...(why ? { why } : {}) });
  s.offer = null;
  if (accepted) trade(t, offer);
  else s.declined = [...(s.declined ?? []), offerKey(offer)].slice(-20);
  s.stage = s.dice === null || s.again ? 'roll' : 'manage';
  s.seat = s.actor;
}

export function act(s: State, a: Action, random: Random = Math.random): { state: State; events: Event[] } {
  if (problem(s, a)) return { state: s, events: [] };
  const t: Turn = { s: structuredClone(s), events: [] };
  const n = t.s;
  const seat = n.seat;
  switch (a.type) {
    case 'begin':
      begin(t, a, random);
      break;
    case 'roll':
      roll(t, random);
      break;
    case 'jail':
      if (a.use === 'cash') pay(t, seat, null, JAIL_FEE, 'jail');
      else {
        const [deck, ...rest] = n.players[seat].passes;
        held(t, seat, rest);
        returnPass(n, deck);
      }
      release(t, seat);
      break;
    case 'buy': {
      const space = n.players[seat].at;
      pay(t, seat, null, SPACES[space].price!, 'buy', space);
      deed(t, space, seat, 'buy');
      completed(t, seat, [space]);
      n.stage = 'manage';
      finish(t);
      break;
    }
    case 'auction': {
      const space = n.players[seat].at;
      n.stage = 'auction';
      n.auction = { space, bid: 0, leader: null, active: alive(n) };
      t.events.push({ type: 'auction', space });
      break;
    }
    case 'bid':
      n.auction!.bid = a.amount;
      n.auction!.leader = seat;
      t.events.push({ type: 'bid', seat, amount: a.amount });
      auctionOn(t, seat);
      break;
    case 'pass':
      n.auction!.active = n.auction!.active.filter((i) => i !== seat);
      t.events.push({ type: 'pass', seat });
      auctionOn(t, seat);
      break;
    case 'build':
      pay(t, seat, null, SPACES[a.space].houseCost!, 'build', a.space);
      houses(t, seat, a.space, n.lots[a.space].houses + 1);
      break;
    case 'sell':
      houses(t, seat, a.space, n.lots[a.space].houses - 1);
      pay(t, null, seat, SPACES[a.space].houseCost! / 2, 'sell', a.space);
      if (n.stage === 'debt') finish(t);
      break;
    case 'mortgage':
      mortgaged(t, seat, a.space, true);
      pay(t, null, seat, SPACES[a.space].price! / 2, 'mortgage', a.space);
      if (n.stage === 'debt') finish(t);
      break;
    case 'lift':
      pay(t, seat, null, liftCost(a.space), 'lift', a.space);
      mortgaged(t, seat, a.space, false);
      break;
    case 'offer': {
      const side = (x: Offer['give']) => ({ lots: [...x.lots], cash: x.cash, passes: x.passes });
      n.offer = { from: a.offer.from, to: a.offer.to, give: side(a.offer.give), get: side(a.offer.get) };
      n.offered[n.actor] = n.round;
      n.stage = 'reply';
      n.seat = a.offer.to;
      t.events.push({ type: 'offer', offer: structuredClone(n.offer) });
      break;
    }
    case 'accept':
      answer(t, true);
      break;
    case 'decline':
      answer(t, false);
      break;
    case 'bankrupt':
      goOut(t, seat, n.debts[0].to);
      if ((n.stage as State['stage']) !== 'done') {
        n.stage = 'manage';
        finish(t);
      }
      break;
    case 'concede': {
      const leaver = n.mode === 'solo' ? 0 : seat;
      const stage = n.stage;
      goOut(t, leaver, stage === 'debt' ? n.debts[0].to : null);
      if ((n.stage as State['stage']) === 'done') break;
      if (stage === 'auction') auctionOn(t, leaver);
      else {
        n.offer = null;
        n.stage = 'manage';
        finish(t);
      }
      break;
    }
    case 'end':
      nextTurn(t);
      break;
  }
  for (const e of t.events) {
    const line = say(e, n);
    if (line) n.log.unshift(line);
  }
  n.log.length = Math.min(n.log.length, LOG_SIZE);
  return { state: n, events: t.events };
}

// ---------- the board as drawn ----------

export function shown(s: State): Shown {
  return {
    cash: s.players.map((p) => p.cash),
    at: s.players.map((p) => p.at),
    jailed: s.players.map((p) => p.jail > 0),
    out: s.players.map((p) => p.out),
    passes: s.players.map((p) => p.passes.length),
    lots: s.lots.map((l) => ({ ...l })),
  };
}

export function apply(board: Shown, e: Event): Shown {
  const next: Shown = {
    cash: [...board.cash],
    at: [...board.at],
    jailed: [...board.jailed],
    out: [...board.out],
    passes: [...board.passes],
    lots: board.lots.map((l) => ({ ...l })),
  };
  // A seat joins the drawn board with its first payment, the opening cash.
  const seat = (i: number) => {
    while (next.cash.length <= i) {
      next.cash.push(0);
      next.at.push(0);
      next.jailed.push(false);
      next.out.push(false);
      next.passes.push(0);
    }
  };
  switch (e.type) {
    case 'cash':
      if (e.from !== null) {
        seat(e.from);
        next.cash[e.from] -= e.amount;
      }
      if (e.to !== null) {
        seat(e.to);
        next.cash[e.to] += e.amount;
      }
      break;
    case 'move':
      next.at[e.seat] = e.path[e.path.length - 1];
      break;
    case 'jail':
      next.jailed[e.seat] = e.inside;
      break;
    case 'out':
      next.out[e.seat] = true;
      break;
    case 'passes':
      next.passes[e.seat] = e.passes.length;
      break;
    case 'deed':
      next.lots[e.space].owner = e.to;
      break;
    case 'houses':
      next.lots[e.space].houses = e.to;
      break;
    case 'mortgage':
      next.lots[e.space].mortgaged = e.on;
  }
  return next;
}

export const engine: Engine = {
  spaces: SPACES,
  cards: CARDS,
  create,
  options,
  problem,
  act,
  choose: (s, random) => choose(s, random),
  rent,
  worth,
  name,
  say,
  shown,
  apply,
};
