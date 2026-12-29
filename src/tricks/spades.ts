import type { Mode } from '../contract';
import { chairName } from '../seats';
import { spadesChoice } from './spades-ai';
import { list, record, replays, same, table, untouched, whole } from './check';
import { dealerOf, dealt, legalNow, playCard, seats } from './common';
import type { Rules, Spades, SpadesAction, SpadesScore, TeamLine } from './types';

export function newSpades(seed: number): Spades {
  return deal(seed >>> 0, 1, [0, 0], [0, 0]);
}

function deal(seed: number, hand: number, scores: [number, number], bags: [number, number]): Spades {
  const dealer = dealerOf(hand);
  return {
    version: 1, seed, hand, dealer, turn: (dealer + 1) % 4, hands: dealt(seed, hand), trick: [], winner: null,
    tricks: [0, 0, 0, 0], taken: [[], [], [], []], phase: 'bid', bids: [null, null, null, null],
    broken: false, scores, bags, last: null,
  };
}

/**
 * One team's line. A nil bidder's tricks never help the partner's contract; they count as bags.
 * `bid` is the team's non-nil bid, `took` all its tricks, `total` the change to its score.
 */
export function teamLine(bids: number[], tricks: number[], team: number, carried: number): TeamLine {
  const pair = [team, team + 2];
  let bid = 0, took = 0, counting = 0, spare = 0, nil = 0;
  for (const c of pair) {
    took += tricks[c];
    if (bids[c] === 0) {
      nil += tricks[c] ? -100 : 100;
      spare += tricks[c];
    } else {
      bid += bids[c];
      counting += tricks[c];
    }
  }
  const made = counting >= bid;
  const contract = made ? 10 * bid : -10 * bid;
  const bags = spare + (made ? counting - bid : 0);
  const sets = Math.floor((carried + bags) / 10);
  const penalty = sets ? -100 * sets : 0;
  return { bid, took, contract, nil, bags, penalty, total: contract + nil + bags + penalty };
}

/** The winning team, or null while the match goes on. A level score plays another hand. */
export function spadesWinner([a, b]: number[]): 0 | 1 | null {
  if (a === b || (Math.max(a, b) < 500 && Math.min(a, b) > -200)) return null;
  return a > b ? 0 : 1;
}

function score(s: Spades): Spades {
  const bids = s.bids as number[];
  const teams: SpadesScore['teams'] = [teamLine(bids, s.tricks, 0, s.bags[0]), teamLine(bids, s.tricks, 1, s.bags[1])];
  const scores: [number, number] = [s.scores[0] + teams[0].total, s.scores[1] + teams[1].total];
  const bags: [number, number] = [(s.bags[0] + teams[0].bags) % 10, (s.bags[1] + teams[1].bags) % 10];
  return { ...s, turn: 0, scores, bags, last: { teams }, phase: spadesWinner(scores) === null ? 'summary' : 'over' };
}

function move(s: Spades, action: SpadesAction): Spades {
  if (!action) return s;
  if (action.type === 'bid') {
    if (s.phase !== 'bid' || !whole(action.bid, 0, 13)) return s;
    const bids = s.bids.map((b, c) => c === s.turn ? action.bid : b);
    const phase = bids.includes(null) ? 'bid' : 'play';
    return { ...s, bids, phase, turn: phase === 'bid' ? (s.turn + 1) % 4 : (s.dealer + 1) % 4 };
  }
  if (action.type === 'play') {
    if (!legalNow('spades', s).includes(action.card)) return s;
    const next: Spades = { ...s, ...playCard('spades', s, action.card) };
    return next.hands.every(h => !h.length) ? score(next) : next;
  }
  if (action.type === 'deal' && s.phase === 'summary') return deal(s.seed, s.hand + 1, s.scores, s.bags);
  return s;
}

const KEYS = 'version seed hand dealer turn hands trick winner tricks taken phase bids broken scores bags last';
const LINE = 'bid took contract nil bags penalty total';

function valid(value: unknown): value is Spades {
  if (!record(value, KEYS) || !table(value)) return false;
  const s = value as unknown as Spades;
  if (!['bid', 'play', 'summary', 'over'].includes(s.phase) || typeof s.broken !== 'boolean') return false;
  if (!list(s.bids, 4) || !s.bids.every(b => b === null || whole(b, 0, 13))) return false;
  const done = s.phase === 'summary' || s.phase === 'over';
  const played = done ? s.hand : s.hand - 1;
  if (!list(s.bags, 2) || !s.bags.every(b => whole(b, 0, 9))) return false;
  // Every point of a bag is a point of score, and penalties are whole hundreds.
  if (!list(s.scores, 2) || !s.scores.every((n, t) =>
    whole(n, -500 * played, 500 * played) && (n - s.bags[t]) % 10 === 0)) return false;
  if ((spadesWinner(s.scores) !== null) !== (s.phase === 'over')) return false;
  if (!played && (s.scores.some(n => n !== 0) || s.bags.some(n => n !== 0))) return false;
  const start = dealt(s.seed, s.hand);
  const leader = (s.dealer + 1) % 4;

  if (s.phase === 'bid') {
    const count = s.bids.filter(b => b !== null).length;
    return count < 4 && s.bids.every((b, c) => (b !== null) === ((c - leader + 4) % 4 < count))
      && s.turn === (leader + count) % 4 && untouched(s) && !s.broken && s.last === null
      && seats.every(c => same(s.hands[c], start[c]));
  }
  if (s.bids.includes(null)) return false;
  if (!done) {
    return s.last === null && s.hands.some(h => h.length) && replays('spades', s, start, leader);
  }
  if (s.hands.some(h => h.length) || !replays('spades', { ...s, turn: s.winner ?? 0 }, start, leader) || s.turn !== 0) return false;
  if (!record(s.last, 'teams') || !list(s.last.teams, 2)) return false;
  return s.last.teams.every((line, t) => {
    if (!record(line, LINE) || !whole(line.bags, 0, 13)) return false;
    const carried = (s.bags[t] - line.bags + 20) % 10;
    const want = teamLine(s.bids as number[], s.tricks, t, carried);
    return (Object.keys(want) as (keyof TeamLine)[]).every(k => line[k] === want[k])
      // The score before this hand must itself have been consistent with those bags.
      && (s.scores[t] - want.total - carried) % 10 === 0 && (s.hand > 1 || s.scores[t] === want.total);
  }) && (s.hand > 1 || s.last.teams.every((line, t) => s.bags[t] === line.bags % 10));
}

function result(s: Spades, mode: Mode): string | null {
  if (s.phase !== 'over') return null;
  const w = spadesWinner(s.scores)!;
  const names = `${chairName(w, mode)} and ${chairName(w + 2, mode)}`;
  const tally = `${s.scores[w]} to ${s.scores[1 - w]}`;
  return mode === 'solo' && w === 1 ? `Computer wins: ${names}, ${tally}` : `${names} win! ${tally}`;
}

export const spades: Rules<Spades, SpadesAction> = {
  initial: () => newSpades(Math.floor(Math.random() * 0x100000000)),
  valid: (state): state is Spades => {
    try { return valid(state); } catch { return false; }
  },
  turn: s => s.turn,
  result,
  move,
  cpu: spadesChoice,
  legal: s => legalNow('spades', s),
};