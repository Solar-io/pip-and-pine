// What the panel says. No DOM here, so every sentence can be tested against real matches.
// Nobody is ever a bare number: a player is a name, a piece and a color.
import { AUCTION_STEP, FERRIES, GROUPS, HOTEL, LAST_CALL, ROUNDS, SALARY, SEAT_STEP, SETS, START_CASH, UTILITIES } from '../board';
import type { Engine, Event, Lot, Offer, Seat, Shown, Side, Space, State } from '../types';

/** The colors as painted, in the order of GROUPS: fill, and text on it. */
export const COLORS = [
  ['#8fbb4c', '#153e35'],
  ['#f29d94', '#153e35'],
  ['#83c8e6', '#153e35'],
  ['#f5893d', '#153e35'],
  ['#b5a2dd', '#153e35'],
  ['#f7ca45', '#153e35'],
  ['#c93d2e', '#fffaec'],
  ['#1b7482', '#fffaec'],
] as const;

export const usd = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US');
/** The rules write $1200; the table writes $1,200 everywhere. */
export const sums = (text: string) => text.replace(/\$(\d+)(\d{3})\b/g, '$$$1,$2');
export const listed = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
export const upper = (text: string) => text.replace(/^./, (c) => c.toUpperCase());
export const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export const ownable = (space: Space) =>
  space.kind === 'property' || space.kind === 'ferry' || space.kind === 'utility';
/** The spaces that raise each other's rent. */
export function family(spaces: readonly Space[], at: number): readonly number[] {
  const { kind, group } = spaces[at];
  return kind === 'property' ? SETS[group!] : kind === 'ferry' ? FERRIES : kind === 'utility' ? UTILITIES : [];
}
/** "orange streets", "ferries", "utilities" */
export const kin = (space: Space) =>
  space.kind === 'property' ? `${GROUPS[space.group!]} streets` : space.kind === 'ferry' ? 'ferries' : 'utilities';

export function heldBy(lots: readonly Lot[], spaces: readonly Space[], at: number, seat: Seat) {
  return family(spaces, at).filter((i) => lots[i].owner === seat).length;
}
/** Rent as words: "$50", or "4 × the dice" for a utility. */
export function rentWords(engine: Engine, s: State, lots: Lot[], at: number) {
  const rent = engine.rent({ ...s, lots }, at, 1);
  return engine.spaces[at].kind === 'utility' ? `${rent} × the dice` : usd(rent);
}

// "You" plus the plain verb, or a name plus the verb with an s.
export const verb = (who: string, plain: string, other = plain + 's') => `${who} ${who === 'You' ? plain : other}`;
const whom = (who: string) => (who === 'You' ? 'you' : who);
export const isYou = (s: State, seat: Seat) => s.mode === 'solo' && seat === 0;

export function sideWords(engine: Engine, side: Side) {
  return (
    listed([
      ...side.lots.map((i) => engine.spaces[i].name),
      ...(side.cash ? [usd(side.cash)] : []),
      ...(side.passes ? [count(side.passes, 'jail pass', 'jail passes')] : []),
    ]) || 'nothing'
  );
}
/** Colors one player would complete with this trade. */
export function completes(engine: Engine, s: State, offer: Offer, seat: Seat) {
  const gained = seat === offer.from ? offer.get.lots : offer.give.lots;
  const groups = new Set(gained.flatMap((i) => engine.spaces[i].group ?? []));
  return [...groups].filter((g) => SETS[g].every((i) => s.lots[i].owner === seat || gained.includes(i)));
}

/** One line for the panel and how long to leave it up, in milliseconds at normal speed. */
export interface Telling {
  who: Seat;
  say: string;
  note?: string;
  hold: number;
  /** Text shown only on a drawn card, for the live region. */
  aloud?: string;
}

const WHY = {
  'too-low': 'That was not enough for it.',
  'gives-set': 'That would hand over a full color for too little.',
  'needs-it': 'That color is worth more to them.',
};

/**
 * The least extra cash, in tens, that would turn a computer rival's no into a yes: paid on top by
 * the player offering, or taken off what they asked for. Null when no amount would.
 */
export function wanted(engine: Engine, s: State, offer: Offer): number | null {
  const { give, get } = offer;
  const most = get.cash + s.players[offer.from].cash - give.cash;
  const yes = (extra: number) => {
    const asked: State = {
      ...s,
      stage: 'reply',
      seat: offer.to,
      offer: {
        ...offer,
        give: { ...give, cash: give.cash + Math.max(0, extra - get.cash) },
        get: { ...get, cash: Math.max(0, get.cash - extra) },
      },
    };
    return engine.choose(asked).type === 'accept';
  };
  if (most <= 0 || !yes(most)) return null;
  // More cash never makes an offer worse, so halve the range.
  let low = 0;
  let high = Math.ceil(most / 10);
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (yes(middle * 10)) high = middle;
    else low = middle;
  }
  return Math.min(high * 10, most);
}
export const wantsMore = (who: string, extra: number) => `${who} wants about ${usd(extra)} more.`;

/**
 * What to say for one event. `board` is the table just before it. Null leaves the last line up.
 */
export function tell(
  engine: Engine,
  before: State,
  after: State,
  events: readonly Event[],
  i: number,
  board: Shown,
): Telling | null {
  const e = events[i];
  const next = events[i + 1] as Event | undefined;
  const { spaces } = engine;
  const who = (seat: Seat) => engine.name(after, seat);
  const place = (space: number) => spaces[space].name;
  const slow = (seat: Seat, yours: number, theirs: number) => (isYou(after, seat) ? yours : theirs);
  switch (e.type) {
    case 'turn':
      return {
        who: e.seat,
        say: isYou(after, e.seat) ? 'Your turn' : `${who(e.seat)}’s turn`,
        hold: after.mode === 'solo' && e.seat !== 0 ? 350 : 0,
      };
    case 'lastCall':
      return {
        who: before.actor,
        say: `Last call: ${count(e.rounds, 'round')} left`,
        note: 'When they are over, the richest player wins.',
        hold: 1900,
      };
    case 'dice': {
      const say = `${who(e.seat)} rolled ${e.dice[0] + e.dice[1]}`;
      if (before.players[e.seat].jail) {
        if (e.double) return { who: e.seat, say, note: 'A double! That opens the jail.', hold: 500 };
        if (after.players[e.seat].jail)
          return { who: e.seat, say: `${say}, not a double`, note: `${verb(who(e.seat), 'stay')} in jail.`, hold: 1200 };
        return { who: e.seat, say: `${say}, not a double`, note: 'After three tries the $50 is due.', hold: 1000 };
      }
      if (next?.type === 'move' && next.how === 'jail')
        return { who: e.seat, say: 'A third double in a row', note: 'That means jail.', hold: 1000 };
      const to = destination(events, i + 1);
      return {
        who: e.seat,
        say,
        note: (to === null ? '' : `Moving to ${place(to)}`) + (e.double ? ', then another roll: it was a double.' : ''),
        hold: 0,
      };
    }
    case 'move':
      if (e.how !== 'jail') return null;
      return {
        who: e.seat,
        say: `${who(e.seat)} went to jail`,
        note: 'No $200 for passing Start.',
        hold: 0,
      };
    case 'jail':
      if (e.inside) return { who: e.seat, say: `${who(e.seat)} went to jail`, note: 'No $200 for passing Start.', hold: 1100 };
      return { who: e.seat, say: `${who(e.seat)} left jail`, hold: next ? 350 : 700 };
    case 'land': {
      const say = `${who(e.seat)} landed on ${place(e.space)}`;
      if (next && next.type !== 'turn') return { who: e.seat, say, hold: 200 };
      const space = spaces[e.space];
      const lot = board.lots[e.space];
      if (ownable(space)) {
        if (lot.owner === null) return { who: e.seat, say, note: 'Nobody owns it yet.', hold: slow(e.seat, 0, 600) };
        if (lot.owner === e.seat)
          return { who: e.seat, say, note: `${verb(who(e.seat), 'own')} it, so there is no rent.`, hold: slow(e.seat, 0, 1000) };
        return {
          who: e.seat,
          say,
          note: `${verb(who(lot.owner), 'own')} it, but it is mortgaged. No rent.`,
          hold: slow(e.seat, 0, 1200),
        };
      }
      return {
        who: e.seat,
        say,
        note: space.kind === 'jail' ? 'Just visiting.' : space.kind === 'start' ? '' : 'Nothing to pay here.',
        hold: slow(e.seat, 0, 900),
      };
    }
    case 'card': {
      const text = engine.cards[e.deck][e.card].text;
      return {
        who: e.seat,
        say: `${who(e.seat)} drew a card`,
        note: e.deck === 'bottle' ? 'Message in a Bottle' : 'Harbor Fund',
        aloud: text,
        hold: slow(e.seat, 2300, 1900),
      };
    }
    case 'cash':
      return cash(engine, before, after, events, i, board);
    case 'deed':
      if (e.why === 'buy' || e.why === 'auction') return null;
      return { who: e.to ?? before.seat, say: engine.say(e, after)!, hold: e.why === 'trade' ? 600 : 250 };
    case 'set': {
      const streets = listed(SETS[e.group].map(place));
      return {
        who: e.seat,
        say: engine.say(e, after)!,
        note: `Rent doubles on ${streets}, and houses can go up.`,
        hold: slow(e.seat, 1500, 1900),
      };
    }
    case 'houses': {
      // Sales are told by their payment.
      return e.to > e.from ? { ...built(engine, after, e.seat, e.space, board), hold: slow(e.seat, 300, 1000) } : null;
    }
    case 'mortgage':
      return null; // told by its payment
    case 'passes': {
      const grew = e.passes.length - board.passes[e.seat];
      if (next?.type === 'jail') return { who: e.seat, say: `${who(e.seat)} used a jail pass`, hold: 700 };
      if (grew > 0 && before.stage === 'roll')
        return { who: e.seat, say: `${who(e.seat)} kept the jail pass`, note: 'It gets you out of jail once.', hold: 700 };
      return null;
    }
    case 'auction':
      return {
        who: before.seat,
        say: `${place(e.space)} is up for auction`,
        note: `The highest bid wins. Bids start at ${usd(AUCTION_STEP)}.`,
        hold: 900,
      };
    case 'bid':
      return { who: e.seat, say: engine.say(e, after)!, hold: slow(e.seat, 150, 750) };
    case 'pass': {
      const unsold = !after.auction && !events.some((x) => x.type === 'deed');
      if (unsold)
        return {
          who: e.seat,
          say: `Nobody bid on ${place(before.auction!.space)}`,
          note: 'It stays for sale.',
          hold: 1300,
        };
      return { who: e.seat, say: engine.say(e, after)!, hold: slow(e.seat, 100, 550) };
    }
    case 'offer': {
      const { from, to } = e.offer;
      const reader = after.mode === 'together' || to === 0;
      return {
        who: from,
        say: engine.say(e, after)!,
        note: `${sideWords(engine, e.offer.give)} for ${sideWords(engine, e.offer.get)}.`,
        hold: reader ? 0 : isYou(after, from) ? 700 : 2400,
      };
    }
    case 'answer': {
      // Only a computer gives a reason, and then the offer it answered is still on `before`.
      const more = e.why && before.offer ? wanted(engine, before, before.offer) : null;
      return {
        who: e.seat,
        say: `${who(e.seat)} ${e.accepted ? 'said yes to' : 'turned down'} the trade`,
        note: more ? wantsMore(who(e.seat), more) : e.why ? WHY[e.why] : '',
        hold: e.accepted ? 900 : 1500,
      };
    }
    case 'debt':
      return {
        who: e.seat,
        say: `${verb(who(e.seat), 'owe')} ${e.to === null ? 'the bank' : whom(who(e.to))} ${usd(e.amount)}`,
        note: `${verb(who(e.seat), 'have', 'has')} ${usd(board.cash[e.seat])}, so something has to be sold or mortgaged.`,
        hold: slow(e.seat, 0, 1400),
      };
    case 'out':
      return {
        who: e.seat,
        say: `${who(e.seat)} went bankrupt`,
        note:
          e.to === null
            ? 'Those properties are for sale again.'
            : `${verb(who(e.to), 'take')} over every property.`,
        hold: 2300,
      };
    case 'over':
      return { who: e.winners[0] ?? 0, say: engine.say(e, after)!, hold: 900 };
  }
}

function cash(
  engine: Engine,
  before: State,
  after: State,
  events: readonly Event[],
  i: number,
  board: Shown,
): Telling | null {
  const e = events[i] as Extract<Event, { type: 'cash' }>;
  const { spaces } = engine;
  const seat = (e.from ?? e.to)!;
  const who = engine.name(after, seat);
  const you = isYou(after, seat);
  const plain = (hold: number, note = ''): Telling => ({ who: seat, say: engine.say(e, after)!, note, hold });
  const place = e.space === undefined ? '' : spaces[e.space].name;
  switch (e.why) {
    case 'start':
      if (e.amount !== SALARY) return null; // opening cash
      return plain(150);
    case 'rent':
      return plain(1300, rentReason(engine, after, board, e.space!, e.amount));
    case 'tax':
      return plain(1100);
    case 'card':
      return plain(700);
    case 'jail':
      return plain(300);
    case 'buy':
    case 'auction': {
      const all = family(spaces, e.space!);
      const mine = heldBy(board.lots, spaces, e.space!, seat) + 1;
      const kinds = kin(spaces[e.space!]);
      return plain(
        you ? 500 : 1000,
        mine === all.length ? `That is all ${all.length} ${kinds}.` : `That is ${mine} of the ${all.length} ${kinds}.`,
      );
    }
    case 'build':
      return { ...built(engine, after, seat, e.space!, board), hold: 0 };
    case 'sell':
      return { who: seat, say: `${who} sold a building on ${place}`, note: `The bank paid ${usd(e.amount)}.`, hold: you ? 0 : 700 };
    case 'mortgage':
      return {
        who: seat,
        say: `${who} mortgaged ${place}`,
        note: `The bank lent ${usd(e.amount)}. No rent there until it is paid back.`,
        hold: you ? 0 : 1100,
      };
    case 'lift':
      return {
        who: seat,
        say: `${who} paid off the mortgage on ${place}`,
        note: `It cost ${usd(e.amount)}. Rent is due there again.`,
        hold: you ? 0 : 900,
      };
    case 'trade':
      return plain(250);
    case 'bankrupt':
      return plain(700);
  }
}

function built(engine: Engine, s: State, seat: Seat, space: number, board: Shown) {
  // Both the payment and the new building tell the same line; count the one going up now.
  const houses = s.lots[space].houses;
  const lots = board.lots.map((l, at) => (at === space ? { ...l, houses } : l));
  return {
    who: seat,
    say: `${engine.name(s, seat)} built ${houses === HOTEL ? 'a hotel' : 'a house'} on ${engine.spaces[space].name}`,
    note: `Rent there is now ${rentWords(engine, s, lots, space)}.`,
  };
}

function rentReason(engine: Engine, s: State, board: Shown, at: number, paid: number) {
  const space = engine.spaces[at];
  const lot = board.lots[at];
  if (lot.owner === null) return '';
  const owned = heldBy(board.lots, engine.spaces, at, lot.owner);
  if (space.kind === 'ferry') {
    const usual = engine.rent({ ...s, lots: board.lots }, at);
    const base = owned === 1 ? 'One ferry owned.' : `${owned} ferries owned.`;
    return paid > usual && usual ? `${base} The card doubles the rent.` : base;
  }
  if (space.kind === 'utility') return `${owned === 2 ? 'Both utilities: 10' : 'One utility: 4'} times the dice.`;
  if (lot.houses === HOTEL) return 'There is a hotel on it.';
  if (lot.houses) return `With ${count(lot.houses, 'house')} on it.`;
  return owned === family(engine.spaces, at).length ? 'Double rent for owning the full color.' : '';
}

/** Where a walk ends, looking past the payment that splits it at Start. */
export function destination(events: readonly Event[], from: number): number | null {
  let to: number | null = null;
  for (let i = from; i < events.length; i++) {
    const e = events[i];
    if (e.type === 'move' && e.how !== 'jail') to = e.path[e.path.length - 1];
    else if (e.type === 'jail' || (e.type === 'cash' && (e.why === 'start' || e.why === 'jail'))) continue;
    else break;
  }
  return to;
}

/** What one player put up and still has standing: "built 8 houses … Rent there is now up to $750." */
function raised(engine: Engine, s: State, events: readonly Event[], seat: Seat): string[] {
  const from = new Map<number, number>(); // buildings each street began with
  for (const e of events) if (e.type === 'houses' && e.seat === seat && !from.has(e.space)) from.set(e.space, e.from);
  const at = [...from.keys()].filter((i) => s.lots[i].owner === seat && s.lots[i].houses > from.get(i)!);
  if (!at.length) return [];
  const hotels = at.filter((i) => s.lots[i].houses === HOTEL).length;
  const houses = at.reduce((n, i) => n + (s.lots[i].houses === HOTEL ? 0 : s.lots[i].houses - from.get(i)!), 0);
  const what = [
    ...(houses ? [houses === 1 ? 'a house' : `${houses} houses`] : []),
    ...(hotels ? [hotels === 1 ? 'a hotel' : `${hotels} hotels`] : []),
  ];
  const where =
    at.length === 1
      ? engine.spaces[at[0]].name
      : `the ${listed(GROUPS.filter((_, g) => at.some((i) => engine.spaces[i].group === g)))} streets`;
  const rents = at.map((i) => engine.rent(s, i));
  const most = Math.max(...rents);
  const upTo = rents.every((r) => r === most) ? '' : 'up to ';
  return [`${engine.name(s, seat)} built ${listed(what)} on ${where}. Rent there is now ${upTo}${usd(most)}.`];
}

/** A few sentences on what the rivals did since your last turn, most important first. */
export function recap(engine: Engine, s: State, events: readonly Event[], you: Seat = 0): string {
  const who = (seat: Seat) => engine.name(s, seat);
  const lines: string[] = [];
  for (const e of events) if (e.type === 'out') lines.push(`${who(e.seat)} went bankrupt.`);
  for (const e of events)
    if (e.type === 'set' && e.seat !== you)
      lines.push(`${who(e.seat)} completed the ${GROUPS[e.group]} streets.`);
  for (const p of s.players.keys()) if (p !== you) lines.push(...raised(engine, s, events, p as Seat));
  for (const p of s.players.keys()) {
    const seat = p as Seat;
    if (seat === you) continue;
    let net = 0;
    for (const e of events)
      if (e.type === 'cash' && e.why !== 'trade') {
        if (e.from === seat && e.to === you) net += e.amount;
        if (e.from === you && e.to === seat) net -= e.amount;
      }
    if (net) lines.push(net > 0 ? `${who(seat)} paid you ${usd(net)}.` : `You paid ${who(seat)} ${usd(-net)}.`);
  }
  for (const p of s.players.keys()) {
    const got = events.flatMap((e) =>
      e.type === 'deed' && e.to === p && p !== you && (e.why === 'buy' || e.why === 'auction')
        ? [engine.spaces[e.space].name]
        : [],
    );
    if (got.length) lines.push(`${who(p as Seat)} bought ${listed(got)}.`);
  }
  s.players.forEach((p, i) => {
    if (i !== you && p.jail && events.some((e) => e.type === 'jail' && e.seat === i && e.inside))
      lines.push(`${who(i as Seat)} is in jail.`);
  });
  return lines.slice(0, 3).join(' ');
}

/** What a space does, for everything without a deed. */
export function explain(space: Space): string {
  switch (space.kind) {
    case 'start':
      return `Collect ${usd(SALARY)} each time you pass or land here.`;
    case 'card':
      return space.deck === 'fund'
        ? 'Draw a card. Most pay you, some cost you.'
        : 'Draw a card. Most send you somewhere on the board.';
    case 'tax':
      return `Pay the bank ${usd(space.price!)}.`;
    case 'jail':
      return 'Land here and you are just visiting. Sent here, you get out with a double, a pass or $50.';
    case 'rest':
      return 'A free stop. Nothing to pay and nothing to collect.';
    case 'gotojail':
      return 'Go straight to jail. You do not pass Start or collect $200.';
    default:
      return '';
  }
}
export const shortName = (space: Space) =>
  space.kind === 'card' ? (space.deck === 'fund' ? 'Fund' : 'Bottle') : space.name;

/** The sentence a screen reader hears for a space. */
export function spaceLabel(engine: Engine, s: State, board: Shown, at: number) {
  const space = engine.spaces[at];
  const lot = board.lots[at];
  const here = s.players.flatMap((_, i) =>
    board.at[i] === at && !board.out[i] ? [engine.name(s, i as Seat) + (board.jailed[i] ? ' in jail' : '')] : [],
  );
  const parts = [space.name];
  if (!ownable(space)) parts.push(explain(space).replace(/\.$/, ''));
  else if (lot.owner === null) parts.push(`${kin(space)}, for sale, ${usd(space.price!)}`);
  else {
    parts.push(`${kin(space)}, owned by ${whom(engine.name(s, lot.owner))}`);
    if (lot.mortgaged) parts.push('mortgaged, no rent');
    else {
      parts.push(`rent ${rentWords(engine, s, board.lots, at)}`);
      if (lot.houses) parts.push(lot.houses === HOTEL ? 'hotel' : count(lot.houses, 'house'));
    }
  }
  if (here.length) parts.push(`here: ${listed(here)}`);
  return parts.join(', ');
}

/** Why the match ended, worked out from the final position so it also reads right after a reload. */
/** The few places this game differs from the one people already know. */
export function departures(pieces = 0): { text: string; solo?: boolean }[] {
  const rounds = ROUNDS[pieces];
  const cash = Array.from({ length: rounds ? pieces : 4 }, (_, i) => usd(START_CASH + i * SEAT_STEP));
  return [
    {
      text: `${rounds ? `The match lasts at most ${rounds} rounds` : 'The match ends after 60 rounds with two players, 42 with three or 35 with four'}, then the richest player wins. You are told when ${LAST_CALL} are left.`,
    },
    { text: 'In solo, if you go bankrupt, the match ends there.', solo: true },
    { text: 'Houses and hotels never run out.' },
    { text: 'A property that goes back to the bank is for sale again. It is not auctioned.' },
    { text: `Going later is paid for: players start with ${listed(cash)} in turn order.` },
  ];
}
export function ending(engine: Engine, s: State): string {
  const alive = s.players.filter((p) => !p.out).length;
  if (alive === 1) return 'Everyone else is bankrupt.';
  if (s.mode === 'solo' && s.players[0].out)
    return `You are out, so the match ends here. ${listed(s.winners.map((i) => engine.name(s, i)))} had the most.`;
  return `Round ${s.lastRound} is over. The richest player wins.`;
}
