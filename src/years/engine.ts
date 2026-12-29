// Orchard Years rules. `act` handles one decision and reports what happened, in playing order.
// Every change to anything `shown` draws goes through a helper that also sends its event.
import type { Mode } from '../contract';
import {
  CAREERS, CHILD_VALUE, GIFT, HOUSES, KEEPSAKES, LOG_SIZE, MAX_CHILDREN, NOTE, NOTE_DUE,
  PIECES, RETIRE, ROADS, SPACES, START_CASH,
} from './board';
import { CARDS } from './cards';
import { choose } from './cpu';
import { lines, name } from './say';
import type { Action, Engine, Event, Options, Player, Seat, Shown, State, Tally, Why } from './types';

type Random = () => number;
interface Turn {
  s: State;
  events: Event[];
  random: Random;
}

export function create(mode: Mode, record: Tally = { games: 0, wins: 0, best: 0 }): State {
  return {
    version: 4,
    mode,
    record: { ...record },
    stage: 'setup',
    round: 0,
    seat: 0,
    players: [],
    offer: [],
    card: null,
    deck: [],
    winners: [],
    log: [],
  };
}

// ---------- questions about a position ----------

export function salary(s: State, seat: Seat): number {
  const p = s.players[seat];
  return p.career === null ? 0 : CAREERS[p.career].pay + CAREERS[p.career].raise * p.raises;
}

const seats = (s: State) => s.players.map((_, i) => i as Seat);
// Everyone else, in turn order from the player whose turn it is.
const others = (s: State) => seats(s).map((i) => ((s.seat + i) % s.players.length) as Seat).slice(1);

export function problem(s: State, a: Action): string | null {
  if (s.stage === 'done') return 'The match is over';
  if (a.type === 'begin') {
    if (s.stage !== 'setup') return 'The match has started';
    const { pieces } = a;
    if (!Array.isArray(pieces) || pieces.length < 2 || pieces.length > 4) return 'Two to four players';
    if (!pieces.every((p) => PIECES.includes(p))) return 'Pick a driver';
    return new Set(pieces).size === pieces.length ? null : 'Each player needs a different driver';
  }
  if (s.stage === 'setup') return 'Start the match first';
  switch (a.type) {
    case 'spin':
      return s.stage === 'spin' ? null : 'Make your choice first';
    case 'road':
      if (s.stage !== 'road') return 'There is no fork here';
      return ROADS.some((r) => r.from === s.players[s.seat].at && r.to === a.to) ? null : 'That road does not start here';
    case 'career':
      if (s.stage !== 'career') return 'No careers are on offer';
      return s.offer.includes(a.career) ? null : 'That career is not on offer';
    case 'house':
      if (s.stage !== 'house') return 'No houses are on offer';
      return a.house === null || s.offer.includes(a.house) ? null : 'That house is not on offer';
    case 'pick':
      if (s.stage !== 'pick') return 'There is nobody to choose now';
      return others(s).includes(a.seat) ? null : 'Choose another player';
    default:
      return 'Unknown move';
  }
}

export function options(s: State): Options {
  return {
    spin: s.stage === 'spin',
    roads: s.stage === 'road' ? ROADS.filter((r) => r.from === s.players[s.seat].at).map((r) => r.to) : [],
    careers: s.stage === 'career' ? [...s.offer] : [],
    houses: s.stage === 'house' ? [...s.offer] : [],
    rent: s.stage === 'house',
    targets: s.stage === 'pick' ? seats(s).filter((i) => i !== s.seat) : [],
  };
}

// ---------- changes, each paired with its event ----------

// A payer who is short borrows first. Nothing is sent for nothing.
function pay(t: Turn, from: Seat | null, to: Seat | null, amount: number, why: Why, space?: number) {
  if (amount <= 0) return;
  if (from !== null) {
    const p = t.s.players[from];
    if (p.cash < amount) {
      const notes = Math.ceil((amount - p.cash) / NOTE);
      p.loans += notes;
      p.cash += notes * NOTE;
      t.events.push({ type: 'loan', seat: from, amount: notes * NOTE, loans: p.loans });
    }
    p.cash -= amount;
  }
  if (to !== null) t.s.players[to].cash += amount;
  t.events.push({ type: 'cash', from, to, amount, why, ...(space === undefined ? {} : { space }) });
}

function spin(t: Turn, seat: Seat, use: 'move' | 'gifts' | 'duel' | 'home') {
  const value = 1 + Math.floor(t.random() * 10);
  t.events.push({ type: 'spin', seat, value, use });
  return value;
}

function raise(t: Turn) {
  const p = t.s.players[t.s.seat];
  p.raises++;
  t.events.push({ type: 'raise', seat: t.s.seat, raises: p.raises });
}

function keepsake(t: Turn) {
  const p = t.s.players[t.s.seat];
  p.keepsakes.push(p.at);
  t.events.push({ type: 'keepsake', seat: t.s.seat, keepsakes: [...p.keepsakes] });
}

function family(t: Turn, spouse: boolean, children: number) {
  const p = t.s.players[t.s.seat];
  p.spouse = spouse;
  p.children = children;
  t.events.push({ type: 'family', seat: t.s.seat, spouse, children });
}

function shuffled(count: number, random: Random) {
  const list = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Up to `count` of what nobody holds, in printed order.
const dealt = (t: Turn, total: number, count: number, free: (i: number) => boolean) =>
  shuffled(total, t.random).filter(free).slice(0, count).sort((a, b) => a - b);

const careers = (t: Turn, school: boolean, count: number) =>
  dealt(t, CAREERS.length, count, (c) => CAREERS[c].school === school && !t.s.players.some((p) => p.career === c));

function deal(t: Turn, what: 'career' | 'house', choices: number[]) {
  t.s.stage = what;
  t.s.offer = choices;
  t.events.push({ type: 'deal', seat: t.s.seat, what, choices: [...choices] });
}

// ---------- turn flow ----------

// A stop is done; the same player spins again.
function again(t: Turn) {
  t.s.stage = 'spin';
  t.events.push({ type: 'again', seat: t.s.seat });
}

function nextTurn(t: Turn) {
  const { s } = t;
  if (s.players.every((p) => p.place)) return finale(t);
  let seat = s.seat;
  do {
    seat = ((seat + 1) % s.players.length) as Seat;
    if (seat === 0) s.round++;
  } while (s.players[seat].place);
  s.seat = seat;
  s.stage = 'spin'; // forks are stops, so a road is always chosen before the turn can pass
  if (SPACES[s.players[seat].at].stop === 'road' && s.players[seat].way === null) s.stage = 'road';
  t.events.push({ type: 'turn', seat, round: s.round });
}

// Houses, children, loans, then keepsakes, each for all players before the next.
function finale(t: Turn) {
  const { s } = t;
  t.events.push({ type: 'finale' });
  for (const seat of seats(s)) {
    const p = s.players[seat];
    if (p.house === null) continue;
    const house = HOUSES[p.house];
    pay(t, null, seat, spin(t, seat, 'home') > 5 ? house.high : house.low, 'home');
    p.house = null;
    t.events.push({ type: 'house', seat, house: null });
  }
  for (const seat of seats(s)) pay(t, null, seat, s.players[seat].children * CHILD_VALUE, 'children');
  for (const seat of seats(s)) {
    const p = s.players[seat];
    if (!p.loans) continue;
    // What cash can't cover is forgiven.
    const loans = p.loans;
    const paid = Math.min(p.cash, loans * NOTE_DUE);
    pay(t, seat, null, paid, 'loans');
    p.loans = 0;
    t.events.push({ type: 'settle', seat, loans, paid });
  }
  for (const seat of seats(s)) {
    const p = s.players[seat];
    while (p.keepsakes.length) {
      const space = p.keepsakes.shift()!;
      const value = KEEPSAKES[Math.floor(t.random() * KEEPSAKES.length)];
      t.events.push({ type: 'open', seat, space, value, keepsakes: [...p.keepsakes] });
      pay(t, null, seat, value, 'keepsake');
    }
  }
  const top = Math.max(...s.players.map((p) => p.cash));
  s.winners = seats(s).filter((i) => s.players[i].cash === top);
  s.stage = 'done';
  s.record.games++;
  if (s.mode === 'solo') {
    if (s.winners.includes(0)) s.record.wins++;
    s.record.best = Math.max(s.record.best, s.players[0].cash);
  }
  t.events.push({ type: 'over', winners: [...s.winners] });
}

// The claim or duel card in hand, played against the chosen player.
function contest(t: Turn, card: number, target: Seat) {
  const seat = t.s.seat;
  const effect = CARDS[card].effect;
  t.s.card = null;
  t.events.push({ type: 'pick', seat, target });
  if (effect.do === 'claim') pay(t, target, seat, effect.amount, 'card');
  if (effect.do === 'duel') {
    const mine = spin(t, seat, 'duel');
    const theirs = spin(t, target, 'duel');
    if (mine >= theirs) pay(t, target, seat, effect.amount, 'card');
    else pay(t, seat, target, effect.amount, 'card');
  }
  nextTurn(t);
}

function draw(t: Turn) {
  const { s } = t;
  const seat = s.seat;
  const p = s.players[seat];
  const card = s.deck.shift()!;
  s.deck.push(card);
  t.events.push({ type: 'card', seat, card });
  const effect = CARDS[card].effect;
  const bank = (amount: number) =>
    amount > 0 ? pay(t, null, seat, amount, 'card') : pay(t, seat, null, -amount, 'card');
  switch (effect.do) {
    case 'money':
      bank(effect.amount);
      break;
    case 'children':
      bank(effect.amount * p.children);
      break;
    case 'home':
      if (p.house !== null) bank(effect.amount);
      break;
    case 'each':
      for (const other of others(s)) {
        if (effect.amount > 0) pay(t, other, seat, effect.amount, 'card');
        else pay(t, seat, other, -effect.amount, 'card');
      }
      break;
    case 'raise':
      raise(t);
      break;
    case 'keepsake':
      keepsake(t);
      break;
    default:
      if (s.players.length === 2) return contest(t, card, others(s)[0]);
      s.card = card;
      s.stage = 'pick';
      return;
  }
  nextTurn(t);
}

// The move has ended here.
function land(t: Turn) {
  const { s } = t;
  const seat = s.seat;
  const p = s.players[seat];
  const at = SPACES[p.at];
  t.events.push({ type: 'land', seat, space: p.at });
  switch (at.kind) {
    case 'gain':
      pay(t, null, seat, at.amount!, 'space', p.at);
      break;
    case 'pay':
      pay(t, seat, null, at.amount!, 'space', p.at);
      break;
    case 'fee': {
      const owner = seats(s).find((i) => s.players[i].career === at.career);
      if (owner !== seat) pay(t, seat, owner ?? null, at.amount!, 'fee', p.at);
      break;
    }
    case 'tax':
      pay(t, seat, null, salary(s, seat) / 2, 'tax', p.at);
      break;
    case 'raise':
      raise(t);
      break;
    case 'keepsake':
      keepsake(t);
      break;
    case 'baby': {
      const children = Math.min(MAX_CHILDREN, p.children + at.babies!);
      if (children > p.children) family(t, p.spouse, children);
      else keepsake(t);
      break;
    }
    case 'card':
      return draw(t);
    case 'stop':
      switch (at.stop!) {
        case 'road':
          s.stage = 'road';
          return;
        case 'graduation':
          return deal(t, 'career', careers(t, true, 3));
        case 'house':
          return deal(t, 'house', dealt(t, HOUSES.length, 3, (h) => !s.players.some((q) => q.house === h)));
        case 'wedding': {
          family(t, true, p.children);
          const value = spin(t, seat, 'gifts');
          for (const other of others(s)) pay(t, other, seat, value * GIFT, 'wedding');
          return again(t);
        }
        case 'retire':
          p.place = s.players.filter((q) => q.place).length + 1;
          t.events.push({ type: 'retire', seat, place: p.place });
          pay(t, null, seat, RETIRE[p.place - 1], 'retire');
      }
  }
  nextTurn(t);
}

// Drive the number spun, collecting each payday and halting at any stop.
function drive(t: Turn) {
  const { s } = t;
  const seat = s.seat;
  const p = s.players[seat];
  const count = spin(t, seat, 'move');
  let from = p.at;
  let path: number[] = [];
  for (let step = 1; step <= count; step++) {
    p.at = p.way ?? SPACES[p.at].next[0];
    p.way = null;
    path.push(p.at);
    const { kind } = SPACES[p.at];
    if (kind !== 'payday' && kind !== 'stop' && step < count) continue;
    t.events.push({ type: 'move', seat, from, path });
    from = p.at;
    path = [];
    if (kind === 'payday') pay(t, null, seat, salary(s, seat), 'payday', p.at);
    if (kind === 'stop') break;
  }
  land(t);
}

export function act(s: State, a: Action, random: Random = Math.random): { state: State; events: Event[] } {
  if (problem(s, a)) return { state: s, events: [] };
  const t: Turn = { s: structuredClone(s), events: [], random };
  const n = t.s;
  const seat = n.seat;
  switch (a.type) {
    case 'begin':
      n.players = a.pieces.map(
        (piece): Player => ({
          piece, cash: 0, loans: 0, at: 0, way: null, career: null, raises: 0,
          spouse: false, children: 0, house: null, keepsakes: [], place: 0,
        }),
      );
      for (const i of seats(n)) pay(t, null, i, START_CASH, 'start');
      n.deck = shuffled(CARDS.length, random);
      n.round = 1;
      n.stage = 'road';
      t.events.push({ type: 'turn', seat: 0, round: 1 });
      break;
    case 'road': {
      const road = ROADS.find((r) => r.from === n.players[seat].at && r.to === a.to)!;
      n.players[seat].way = a.to;
      t.events.push({ type: 'road', seat, to: a.to });
      pay(t, seat, null, road.cost, 'road');
      if (!road.deal) again(t);
      else {
        const choices = careers(t, road.deal.school, road.deal.count);
        const held = n.players[seat].career;
        deal(t, 'career', held === null ? choices : [held, ...choices]);
      }
      break;
    }
    case 'career': {
      const p = n.players[seat];
      n.offer = [];
      if (p.career === a.career) raise(t);
      else {
        t.events.push({ type: 'career', seat, from: p.career, to: a.career });
        p.career = a.career;
      }
      again(t);
      break;
    }
    case 'house':
      n.offer = [];
      if (a.house !== null) {
        pay(t, seat, null, HOUSES[a.house].price, 'house');
        n.players[seat].house = a.house;
        t.events.push({ type: 'house', seat, house: a.house });
      }
      again(t);
      break;
    case 'pick':
      contest(t, n.card!, a.seat);
      break;
    case 'spin':
      drive(t);
      break;
  }
  for (const line of lines(t.events, n)) if (line) n.log.unshift(line);
  n.log.length = Math.min(n.log.length, LOG_SIZE);
  return { state: n, events: t.events };
}

// ---------- the board as drawn ----------

export function shown(s: State): Shown {
  const each = <K extends keyof Player>(key: K) => s.players.map((p) => p[key]);
  return {
    cash: each('cash'),
    loans: each('loans'),
    at: each('at'),
    way: each('way'),
    career: each('career'),
    raises: each('raises'),
    spouse: each('spouse'),
    children: each('children'),
    house: each('house'),
    keepsakes: s.players.map((p) => [...p.keepsakes]),
    place: each('place'),
  };
}

export function apply(board: Shown, e: Event): Shown {
  const next = structuredClone(board);
  // A seat joins the drawn board with its first payment, the opening cash.
  const join = (i: number) => {
    while (next.cash.length <= i) {
      next.cash.push(0);
      next.loans.push(0);
      next.at.push(0);
      next.way.push(null);
      next.career.push(null);
      next.raises.push(0);
      next.spouse.push(false);
      next.children.push(0);
      next.house.push(null);
      next.keepsakes.push([]);
      next.place.push(0);
    }
  };
  switch (e.type) {
    case 'cash':
      if (e.from !== null) next.cash[e.from] -= e.amount;
      if (e.to !== null) {
        join(e.to);
        next.cash[e.to] += e.amount;
      }
      break;
    case 'loan':
      next.cash[e.seat] += e.amount;
      next.loans[e.seat] = e.loans;
      break;
    case 'settle':
      next.loans[e.seat] = 0;
      break;
    case 'move':
      next.at[e.seat] = e.path[e.path.length - 1];
      next.way[e.seat] = null;
      break;
    case 'road':
      next.way[e.seat] = e.to;
      break;
    case 'career':
      next.career[e.seat] = e.to;
      break;
    case 'raise':
      next.raises[e.seat] = e.raises;
      break;
    case 'family':
      next.spouse[e.seat] = e.spouse;
      next.children[e.seat] = e.children;
      break;
    case 'house':
      next.house[e.seat] = e.house;
      break;
    case 'keepsake':
    case 'open':
      next.keepsakes[e.seat] = [...e.keepsakes];
      break;
    case 'retire':
      next.place[e.seat] = e.place;
  }
  return next;
}

export const engine: Engine = {
  spaces: SPACES,
  roads: ROADS,
  careers: CAREERS,
  houses: HOUSES,
  cards: CARDS,
  create,
  options,
  problem,
  act,
  choose,
  salary,
  name,
  lines,
  shown,
  apply,
};
