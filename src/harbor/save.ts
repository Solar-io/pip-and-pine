// Saved matches arrive from disk or an imported backup, so they are checked by shape, not replayed.
import type { Mode } from '../contract';
import { HOTEL, LOG_SIZE, OWNABLE, PIECES, ROUNDS, SETS, SPACES } from './board';
import { CARDS, passCard } from './cards';
import { offerProblem } from './engine';
import type { Deck, State } from './types';

const LIMIT = 100_000; // bytes of JSON
const MONEY = 10_000_000;
const STAGES = ['setup', 'roll', 'buy', 'auction', 'manage', 'reply', 'debt', 'done'];
const WHYS = ['rent', 'tax', 'card', 'jail'];

type Raw = Record<string, unknown>;
const object = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);
const int = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
const list = (x: unknown, max: number, each: (v: any) => boolean): x is any[] =>
  Array.isArray(x) && x.length <= max && x.every(each);
const unique = (x: unknown[]) => new Set(x).size === x.length;
const text = (x: unknown) => typeof x === 'string' && x.length <= 200;

function small(x: unknown) {
  try {
    return new TextEncoder().encode(JSON.stringify(x)).length < LIMIT;
  } catch {
    return false;
  }
}

/** A match from the game Harbor Houses used to be. It is kept, but cannot be played on. */
export function retired(x: unknown): boolean {
  return object(x) && (x.version === undefined || x.version === 2 || x.version === 3) && small(x);
}

export function current(x: unknown, mode: Mode): x is State {
  try {
    return object(x) && small(x) && check(x as unknown as State, mode);
  } catch {
    return false; // a hostile shape is simply not a save
  }
}

export const valid = (x: unknown, mode: Mode) => retired(x) || current(x, mode);

function check(s: State, mode: Mode): boolean {
  if (s.version !== 4 || s.mode !== mode || !STAGES.includes(s.stage)) return false;
  if (s.level !== 'relaxed' && s.level !== 'sharp') return false;
  const r = s.record;
  if (!object(r) || !int(r.games, 0, MONEY) || !int(r.wins, 0, r.games) || !int(r.best, 0, MONEY)) return false;
  if (!list(s.log, LOG_SIZE, text)) return false;
  if (s.declined !== undefined && !list(s.declined, 20, text)) return false;
  if (!Array.isArray(s.players) || !Array.isArray(s.lots) || s.lots.length !== SPACES.length) return false;
  if (!list(s.lots, SPACES.length, object) || !object(s.decks)) return false;
  if (s.dice !== null && !(list(s.dice, 2, (d) => int(d, 1, 6)) && s.dice.length === 2)) return false;
  if (!int(s.doubles, 0, 3) || typeof s.again !== 'boolean') return false;

  const n = s.players.length;
  if (s.stage === 'setup')
    return (
      n === 0 &&
      s.lots.every((l) => l.owner === null && l.houses === 0 && l.mortgaged === false) &&
      s.round === 0 &&
      s.lastRound === 0 &&
      s.actor === 0 &&
      s.seat === 0 &&
      s.auction === null &&
      s.offer === null &&
      list(s.offered, 0, () => false) &&
      list(s.debts, 0, () => false) &&
      list(s.winners, 0, () => false) &&
      list(s.decks.fund, 0, () => false) &&
      list(s.decks.bottle, 0, () => false)
    );
  if (n < 2 || n > 4 || s.lastRound !== ROUNDS[n] || !int(s.round, 1, s.lastRound)) return false;

  for (const p of s.players) {
    if (!object(p) || !PIECES.includes(p.piece) || !int(p.cash, 0, MONEY)) return false;
    if (!int(p.at, 0, SPACES.length - 1) || !int(p.jail, 0, 3) || typeof p.out !== 'boolean') return false;
    if (p.jail && SPACES[p.at].kind !== 'jail') return false;
    if (!list(p.passes, 2, (d) => d === 'fund' || d === 'bottle')) return false;
    if (p.out && (p.cash || p.jail || p.passes.length)) return false;
  }
  if (!unique(s.players.map((p) => p.piece))) return false;
  const seat = (x: unknown) => int(x, 0, n - 1);
  const playing = (x: unknown) => seat(x) && !s.players[x as number].out;
  if (!seat(s.seat) || !seat(s.actor)) return false;
  if (!list(s.offered, n, (v) => int(v, 0, ROUNDS[n])) || s.offered.length !== n) return false;

  for (let i = 0; i < SPACES.length; i++) {
    const lot = s.lots[i];
    if (typeof lot.mortgaged !== 'boolean' || !int(lot.houses, 0, HOTEL)) return false;
    if (lot.owner === null) {
      if (lot.houses || lot.mortgaged) return false;
    } else if (!OWNABLE.includes(i) || !playing(lot.owner)) return false;
    if (lot.houses && SPACES[i].kind !== 'property') return false;
  }
  for (const set of SETS) {
    const lots = set.map((i) => s.lots[i]);
    const houses = lots.map((l) => l.houses);
    if (!houses.some(Boolean)) continue;
    if (lots.some((l) => l.mortgaged || l.owner !== lots[0].owner)) return false;
    if (Math.max(...houses) - Math.min(...houses) > 1) return false;
  }

  for (const deck of ['fund', 'bottle'] as Deck[]) {
    const cards = s.decks[deck];
    if (!list(cards, CARDS[deck].length, (c) => int(c, 0, CARDS[deck].length - 1))) return false;
    // Every card is in the deck once, except a jail pass that someone is holding.
    const held = s.players.flatMap((p) => p.passes).filter((d) => d === deck).length;
    if (held > 1 || !unique(cards) || cards.length !== CARDS[deck].length - held) return false;
    if (held && cards.includes(passCard(deck))) return false;
  }

  if (!list(s.debts, 4, object) || !list(s.winners, n, seat) || !unique(s.winners)) return false;
  for (const d of s.debts) {
    if (!playing(d.seat) || (d.to !== null && (!playing(d.to) || d.to === d.seat))) return false;
    if (!int(d.amount, 1, MONEY) || !WHYS.includes(d.why)) return false;
    if (d.why === 'jail' && (d.seat !== s.actor || s.players[d.seat].jail !== 3 || !s.dice)) return false;
  }
  if ((s.stage === 'debt') !== s.debts.length > 0) return false;
  if ((s.stage === 'auction') !== (s.auction !== null)) return false;
  if ((s.stage === 'reply') !== (s.offer !== null)) return false;
  if ((s.stage === 'done') !== s.winners.length > 0) return false;
  if (s.stage === 'done') return true;

  if (s.players.filter((p) => !p.out).length < 2 || !playing(s.seat)) return false;
  switch (s.stage) {
    case 'auction': {
      const a = s.auction!;
      if (!OWNABLE.includes(a.space) || s.lots[a.space].owner !== null || !int(a.bid, 0, MONEY)) return false;
      if (!list(a.active, n, playing) || !unique(a.active) || !a.active.includes(s.seat)) return false;
      if (a.leader === null) return a.bid === 0;
      return a.active.includes(a.leader) && a.leader !== s.seat && a.bid > 0 && a.bid <= s.players[a.leader].cash;
    }
    case 'reply':
      return playing(s.actor) && s.seat === s.offer!.to && offerProblem(s, s.offer!) === null;
    case 'debt':
      return s.seat === s.debts[0].seat && s.players[s.seat].cash < s.debts[0].amount;
    case 'buy': {
      const at = s.players[s.actor].at;
      return s.seat === s.actor && OWNABLE.includes(at) && s.lots[at].owner === null;
    }
    default:
      return s.seat === s.actor;
  }
}
