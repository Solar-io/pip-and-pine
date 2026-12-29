// Computer rivals. They choose from the same moves as a person, using only what is on the table:
// deck order and future dice are never read.
import { AUCTION_STEP, FERRIES, HOTEL, JAIL_FEE, OWNABLE, SETS, SPACES, UTILITIES } from './board';
import { alive, builtSet, liftCost, offerKey, options, ownsSet, problem, rent } from './engine';
import type { Action, Level, Offer, Seat, State } from './types';

interface Style {
  reserve(s: State, seat: Seat): number;
  buy: number; // worth of a deed as a share of its price
  block: number; // when it keeps another player from a full color
  complete: number; // when it finishes a color
  deny: number; // at auction, to stop another bidder finishing one
  share: number; // how much of the other side's gain counts against a trade
}

// The dearest single rent another player could charge right now.
const threat = (s: State, seat: Seat) =>
  Math.max(0, ...OWNABLE.filter((i) => s.lots[i].owner !== seat).map((i) => rent(s, i, 7)));

export const STYLES: Record<Level, Style> = {
  relaxed: { reserve: () => 500, buy: 0.6, block: 0.6, complete: 1.5, deny: 1.5, share: 0.6 },
  sharp: {
    reserve: (s, seat) => 60 + Math.min(400, Math.round(threat(s, seat) * 0.4)),
    buy: 1.15,
    block: 1.5,
    complete: 2,
    deny: 1.8,
    share: 0.5,
  },
};

const PROPOSE_AFTER = 3; // no offers before this round
const PROPOSE_EVERY = 3;

const groupOf = (space: number) => SPACES[space].group;
const setOf = (space: number) => (groupOf(space) === undefined ? [] : SETS[groupOf(space)!]);
const completes = (s: State, seat: Seat, space: number) => {
  const others = setOf(space).filter((i) => i !== space);
  return others.length > 0 && others.every((i) => s.lots[i].owner === seat);
};
// The other player who would finish a color by getting this deed, if anyone would.
const rival = (s: State, seat: Seat, space: number) => {
  const others = setOf(space).filter((i) => i !== space);
  const owner = others.length ? s.lots[others[0]].owner : null;
  return owner !== null && owner !== seat && others.every((i) => s.lots[i].owner === owner) ? owner : null;
};
const blocks = (s: State, seat: Seat, space: number) => rival(s, seat, space) !== null;

function appraise(s: State, seat: Seat, space: number) {
  const style = STYLES[s.level];
  const price = SPACES[space].price!;
  if (completes(s, seat, space)) return price * style.complete;
  if (blocks(s, seat, space)) return price * style.block;
  const friends = (setOf(space).length ? setOf(space) : SPACES[space].kind === 'ferry' ? FERRIES : UTILITIES).filter(
    (i) => i !== space && s.lots[i].owner === seat,
  ).length;
  return price * (style.buy + friends * 0.15);
}

// ---------- trading ----------

const FERRY_BONUS = [0, 0, 80, 220, 420];

// What a position is worth to its owner: money, deeds, and how close they are to earning.
function standing(s: State, seat: Seat): number {
  const mine = (i: number) => s.lots[i].owner === seat;
  let total = s.players[seat].cash + s.players[seat].passes.length * 30;
  for (const i of OWNABLE)
    if (mine(i)) {
      const price = SPACES[i].price!;
      total += (s.lots[i].mortgaged ? price / 2 : price) + s.lots[i].houses * (SPACES[i].houseCost ?? 0);
    }
  for (const set of SETS) {
    const held = set.filter(mine);
    const price = held.reduce((sum, i) => sum + SPACES[i].price!, 0);
    if (held.length === set.length) total += price * 1.5;
    else if (held.length > 1) total += price * 0.2;
  }
  total += FERRY_BONUS[FERRIES.filter(mine).length];
  if (UTILITIES.every(mine)) total += 60;
  return total;
}

function after(s: State, o: Offer): State {
  const lots = s.lots.map((l) => ({ ...l }));
  for (const i of o.give.lots) lots[i].owner = o.to;
  for (const i of o.get.lots) lots[i].owner = o.from;
  const players = s.players.map((p) => ({ ...p, passes: [...p.passes] }));
  const from = players[o.from];
  const to = players[o.to];
  from.cash += o.get.cash - o.give.cash;
  to.cash += o.give.cash - o.get.cash;
  const given = from.passes.splice(0, o.give.passes);
  from.passes.push(...to.passes.splice(0, o.get.passes));
  to.passes.push(...given);
  return { ...s, lots, players };
}

// Positive when the trade is good for `seat`: their gain less part of the other side's.
export function appeal(s: State, seat: Seat, o: Offer): number {
  const next = after(s, o);
  const other = seat === o.from ? o.to : o.from;
  const gain = (who: Seat) => standing(next, who) - standing(s, who);
  return gain(seat) - STYLES[s.level].share * Math.max(0, gain(other));
}

export function refusal(s: State, o: Offer): 'too-low' | 'gives-set' | 'needs-it' {
  const next = after(s, o);
  const sets = (from: State, who: Seat) => SETS.filter((_, g) => ownsSet(from, who, g)).length;
  if (sets(next, o.from) > sets(s, o.from) && sets(next, o.to) <= sets(s, o.to)) return 'gives-set';
  if (o.get.lots.some((i) => setOf(i).filter((j) => s.lots[j].owner === o.to).length > 1)) return 'needs-it';
  return 'too-low';
}

function propose(s: State): Offer | null {
  const me = s.actor;
  const last = s.offered[me];
  if (s.level !== 'sharp' || s.round < PROPOSE_AFTER || (last && s.round - last < PROPOSE_EVERY)) return null;
  const cash = s.players[me].cash;
  const floor = Math.min(cash, STYLES.sharp.reserve(s, me));
  const loose = OWNABLE.filter(
    (i) => s.lots[i].owner === me && !builtSet(s, i) && !setOf(i).some((j) => j !== i && s.lots[j].owner === me),
  );
  let best: Offer | null = null;
  let score = 0;
  for (const set of SETS) {
    const missing = set.filter((i) => s.lots[i].owner !== me);
    if (missing.length !== 1) continue;
    const want = missing[0];
    const to = s.lots[want].owner;
    if (to === null || s.players[to].out || builtSet(s, want)) continue;
    // Cash alone, or one spare deed with cash to balance it.
    for (const spare of [null, ...loose.filter((i) => groupOf(i) !== groupOf(want))]) {
      const offer: Offer = {
        from: me,
        to,
        give: { lots: spare === null ? [] : [spare], cash: 0, passes: 0 },
        get: { lots: [want], cash: 0, passes: 0 },
      };
      if (s.declined?.includes(offerKey(offer))) continue;
      // The least cash, in $20 steps, that wins a yes: more money only makes it more welcome.
      const steps = Math.max(0, Math.floor((cash - floor) / 20));
      let low = 0;
      let high = steps + 1;
      while (low < high) {
        const mid = (low + high) >> 1;
        offer.give.cash = mid * 20;
        if (appeal(s, to, offer) > 0) high = mid;
        else low = mid + 1;
      }
      if (low > steps) continue;
      offer.give.cash = low * 20;
      const mine = appeal(s, me, offer);
      if (mine > score) [best, score] = [offer, mine];
    }
  }
  return best;
}

// ---------- decisions ----------

// The next house to put up: the best earner first, three to a street before any hotel.
function nextBuild(s: State, seat: Seat): number | null {
  for (const target of [3, HOTEL]) {
    let best: number | null = null;
    let score = 0;
    SETS.forEach((set, g) => {
      if (!ownsSet(s, seat, g) || set.some((i) => s.lots[i].mortgaged)) return;
      const fewest = Math.min(...set.map((i) => s.lots[i].houses));
      if (fewest >= target) return;
      const space = [...set].reverse().find((i) => s.lots[i].houses === fewest)!;
      const at = SPACES[space];
      const value = (at.rents![fewest + 1] - at.rents![fewest]) / at.houseCost!;
      if (value > score) [best, score] = [space, value];
    });
    if (best !== null) return best;
  }
  return null;
}

// Deeds that earn little and can be pledged: anything outside a full color.
const spare = (s: State, list: number[]) =>
  list
    .filter((i) => groupOf(i) === undefined || !ownsSet(s, s.lots[i].owner!, groupOf(i)!))
    .sort((a, b) => rent(s, a, 7) - rent(s, b, 7));

function manage(s: State): Action {
  const seat = s.actor;
  const me = s.players[seat];
  const reserve = STYLES[s.level].reserve(s, seat);
  const may = options(s);
  const build = nextBuild(s, seat);
  const early = build !== null && s.lots[build].houses < 3;
  if (build !== null) {
    const cost = SPACES[build].houseCost!;
    const keep = early ? reserve : reserve * 1.5;
    if (me.cash - cost >= keep) return { type: 'build', space: build };
    if (early && s.level === 'sharp') {
      const pledge = spare(s, may.mortgage);
      const raised = pledge.reduce((sum, i) => sum + SPACES[i].price! / 2, 0);
      if (pledge.length && me.cash + raised - cost >= reserve) return { type: 'mortgage', space: pledge[0] };
    }
  }
  // Not while houses are waiting on the cash.
  if (!early) {
    const lift = [...may.lift]
      .sort((a, b) => Number(completes(s, seat, b)) - Number(completes(s, seat, a)))
      .find((i) => me.cash - liftCost(i) >= reserve * 1.5);
    if (lift !== undefined) return { type: 'lift', space: lift };
  }
  const offer = propose(s);
  if (offer && !problem(s, { type: 'offer', offer })) return { type: 'offer', offer };
  if (s.stage === 'manage') return { type: 'end' };
  if (me.jail) {
    // Early on, get out and buy. Once the board is dear, jail is a safe place to sit.
    const dear = threat(s, seat) >= 200 || OWNABLE.filter((i) => s.lots[i].owner === null).length < 6;
    if (!dear && may.jail.includes('pass')) return { type: 'jail', use: 'pass' };
    if (!dear && may.jail.includes('cash') && me.cash - JAIL_FEE >= reserve / 2) return { type: 'jail', use: 'cash' };
  }
  return { type: 'roll' };
}

function raise(s: State): Action {
  const may = options(s);
  const loose = spare(s, may.mortgage);
  if (loose.length) return { type: 'mortgage', space: loose[0] };
  if (may.sell.length) return { type: 'sell', space: may.sell[0] };
  if (may.mortgage.length) return { type: 'mortgage', space: may.mortgage[0] };
  return { type: 'bankrupt' };
}

function bid(s: State): Action {
  const a = s.auction!;
  const me = s.players[s.seat];
  const price = SPACES[a.space].price!;
  // A color is at stake when this deed finishes one, for us or for someone still bidding.
  const holder = rival(s, s.seat, a.space);
  const denying = holder !== null && a.active.includes(holder);
  const value = denying ? price * STYLES[s.level].deny : appraise(s, s.seat, a.space);
  const floor = denying || completes(s, s.seat, a.space) ? 0 : STYLES[s.level].reserve(s, s.seat) / 2;
  const limit = Math.floor(Math.min(value, me.cash - floor) / 10) * 10;
  const min = a.bid + AUCTION_STEP;
  if (limit < min || alive(s).length < 2) return { type: 'pass' };
  // Bigger raises than the minimum keep an auction short.
  const raiseTo = a.bid + Math.ceil(price / 100) * 10 * 2;
  return { type: 'bid', amount: Math.max(min, Math.min(limit, raiseTo)) };
}

export function choose(s: State, _random: () => number = Math.random): Action {
  switch (s.stage) {
    case 'setup':
      return { type: 'begin', pieces: ['gull', 'crab'], level: s.level };
    case 'auction':
      return bid(s);
    case 'reply':
      return { type: appeal(s, s.seat, s.offer!) > 0 && !problem(s, { type: 'accept' }) ? 'accept' : 'decline' };
    case 'debt':
      return raise(s);
    case 'buy': {
      const space = s.players[s.seat].at;
      const price = SPACES[space].price!;
      const me = s.players[s.seat];
      const wanted =
        completes(s, s.seat, space) ||
        (s.level === 'sharp' && blocks(s, s.seat, space)) ||
        me.cash - price >= STYLES[s.level].reserve(s, s.seat);
      return { type: wanted && me.cash >= price ? 'buy' : 'auction' };
    }
    default:
      return manage(s);
  }
}
