// Saved matches arrive from disk or an imported backup, so they are checked by shape, not replayed.
import type { Mode } from '../contract';
import { CAREERS, HOUSES, LOG_SIZE, MAX_CHILDREN, PIECES, ROADS, SPACES } from './board';
import { CARDS } from './cards';
import type { State } from './types';

const LIMIT = 100_000; // bytes of JSON
const MONEY = 1_000_000_000;
const STAGES = ['setup', 'road', 'career', 'house', 'pick', 'spin', 'done'];
const GRADUATION = SPACES.findIndex((s) => s.stop === 'graduation');
const HOUSE_STOP = SPACES.findIndex((s) => s.stop === 'house');
const NIGHT = ROADS.find((r) => r.deal?.school)!;
const MARKET = ROADS.find((r) => r.deal && !r.deal.school)!;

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

/** A match from the game Orchard Years used to be. It is kept, but cannot be played on. */
export function retired(x: unknown): boolean {
  return object(x) && (x.version === undefined || x.version === 2) && small(x);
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
  const r = s.record;
  if (!object(r) || !int(r.games, 0, MONEY) || !int(r.wins, 0, r.games) || !int(r.best, 0, MONEY)) return false;
  if (!list(s.log, LOG_SIZE, text) || !Array.isArray(s.players)) return false;

  const n = s.players.length;
  const none = () => false;
  if (s.stage === 'setup')
    return (
      n === 0 && s.round === 0 && s.seat === 0 && s.card === null &&
      list(s.offer, 0, none) && list(s.deck, 0, none) && list(s.winners, 0, none)
    );

  if (n < 2 || n > 4 || !list(s.players, 4, object)) return false;
  if (!int(s.round, 1, 10_000) || !int(s.seat, 0, n - 1)) return false;
  const player = (p: State['players'][number]) =>
    PIECES.includes(p.piece) &&
    int(p.cash, 0, MONEY) &&
    int(p.loans, 0, 10_000) &&
    int(p.at, 0, SPACES.length - 1) &&
    (p.way === null || (SPACES[p.at].next.length === 2 && SPACES[p.at].next.includes(p.way))) &&
    (p.career === null ? p.at <= GRADUATION : int(p.career, 0, CAREERS.length - 1)) &&
    int(p.raises, 0, 100) &&
    typeof p.spouse === 'boolean' &&
    int(p.children, 0, MAX_CHILDREN) &&
    (p.house === null || int(p.house, 0, HOUSES.length - 1)) &&
    list(p.keepsakes, 100, (i) => int(i, 0, SPACES.length - 1)) &&
    int(p.place, 0, n) &&
    (p.place > 0) === (SPACES[p.at].stop === 'retire');
  if (!s.players.every(player)) return false;
  const held = <T>(values: (T | null)[]) => unique(values.filter((v) => v !== null));
  if (!unique(s.players.map((p) => p.piece))) return false;
  if (!held(s.players.map((p) => p.career)) || !held(s.players.map((p) => p.house))) return false;
  // Places are handed out in order: 1, 2, 3 with no gaps and no ties.
  const places = s.players.map((p) => p.place).filter((p) => p > 0);
  if (!unique(places) || places.some((p) => p > places.length)) return false;
  if (!list(s.deck, CARDS.length, (c) => int(c, 0, CARDS.length - 1))) return false;
  if (s.deck.length !== CARDS.length || !unique(s.deck)) return false;

  if (s.stage === 'done') {
    const top = Math.max(...s.players.map((p) => p.cash));
    const winners = s.players.flatMap((p, i) => (p.cash === top ? [i] : []));
    return (
      places.length === n && s.card === null && list(s.offer, 0, none) &&
      s.players.every((p) => !p.loans && p.house === null && !p.keepsakes.length) &&
      list(s.winners, n, (w) => int(w, 0, n - 1)) && String(s.winners) === String(winners)
    );
  }
  if (!list(s.winners, 0, none)) return false;

  const me = s.players[s.seat];
  if (me.place) return false;
  const fork = SPACES[me.at].stop === 'road' && me.way === null;
  if ((s.stage === 'road') !== fork && (s.stage === 'road' || s.stage === 'spin')) return false;
  if (s.stage === 'pick') {
    const effect = int(s.card, 0, CARDS.length - 1) ? CARDS[s.card!].effect.do : null;
    if (n < 3 || SPACES[me.at].kind !== 'card' || (effect !== 'claim' && effect !== 'duel')) return false;
  } else if (s.card !== null) return false;

  if (s.stage === 'career') return careersOffered(s);
  if (s.stage === 'house')
    return (
      me.at === HOUSE_STOP && me.house === null &&
      list(s.offer, 3, (h) => int(h, 0, HOUSES.length - 1) && !s.players.some((p) => p.house === h)) &&
      s.offer.length === 3 && unique(s.offer)
    );
  return list(s.offer, 0, none);
}

// Careers are dealt in three places, and only Night School lets the present one be kept.
function careersOffered(s: State): boolean {
  const me = s.players[s.seat];
  const night = me.at === NIGHT.from && me.way === NIGHT.to;
  const market = me.at === MARKET.from && me.way === MARKET.to;
  if (!night && !market && me.at !== GRADUATION) return false;
  if (night === (me.career === null)) return false;
  if (!list(s.offer, 3, (c) => int(c, 0, CAREERS.length - 1)) || s.offer.length !== 3 || !unique(s.offer))
    return false;
  if (night && s.offer[0] !== me.career) return false;
  return s.offer
    .slice(night ? 1 : 0)
    .every((c) => CAREERS[c].school === !market && !s.players.some((p) => p.career === c));
}
