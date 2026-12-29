// Switchback Post rules. `act` handles one decision and reports what happened, in playing order.
import type { Mode } from '../contract';
import { CHUTES, LADDERS, LOG_SIZE, PAWNS, PIECES, SUMMIT } from './board';
import { CARDS, pack } from './cards';
import { choose } from './cpu';
import { movesFor } from './moves';
import { name, say } from './say';
import type { Action, CardKind, Engine, Event, Move, Options, Seat, Shown, Spot, State, Tally } from './types';

type Random = () => number;

export function create(mode: Mode, record: Tally = { games: 0, wins: 0 }): State {
  return {
    version: 4,
    mode,
    level: 'relaxed',
    record: { ...record },
    stage: 'setup',
    seat: 0,
    players: [],
    deck: [],
    discard: [],
    card: null,
    turns: 0,
    winner: null,
    log: [],
  };
}

const pawnsOf = (s: State) => s.players.map((p) => p.pawns);

export function options(s: State): Options {
  return {
    draw: s.stage === 'draw',
    moves: s.stage === 'choose' && s.card ? movesFor(pawnsOf(s), s.seat, s.card) : [],
  };
}

function shuffled(cards: CardKind[], random: Random): CardKind[] {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function begin(s: State, a: Extract<Action, { type: 'begin' }>, events: Event[], random: Random): boolean {
  const { pieces, level } = a;
  if (s.stage !== 'setup' || !Array.isArray(pieces) || pieces.length < 2 || pieces.length > 4) return false;
  if (pieces.some((p) => !PIECES.includes(p)) || new Set(pieces).size !== pieces.length) return false;
  if (level !== 'relaxed' && level !== 'sharp') return false;
  s.level = level;
  s.stage = 'draw';
  s.players = pieces.map((piece) => ({ piece, pawns: [1, 0, 0] }));
  s.deck = shuffled(pack(), random);
  pieces.forEach((_, seat) => events.push({ type: 'out', seat: seat as Seat, pawn: 0 }));
  events.push({ type: 'turn', seat: 0 });
  return true;
}

/** The card is spent: the same player draws again after a 2, otherwise play passes on. */
function pass(s: State, events: Event[]) {
  const again = s.card === '2';
  s.discard.push(s.card!);
  s.card = null;
  s.stage = 'draw';
  if (again) events.push({ type: 'again', seat: s.seat });
  else {
    s.turns++;
    s.seat = ((s.seat + 1) % s.players.length) as Seat;
    events.push({ type: 'turn', seat: s.seat });
  }
}

function draw(s: State, events: Event[], random: Random) {
  if (!s.deck.length) {
    s.deck = shuffled(s.discard, random);
    s.discard = [];
    events.push({ type: 'shuffle' });
  }
  s.card = s.deck.shift()!;
  s.stage = 'choose';
  events.push({ type: 'card', seat: s.seat, card: s.card });
  if (options(s).moves.length) return;
  events.push({ type: 'stuck', seat: s.seat, card: s.card });
  pass(s, events);
}

const between = (from: Spot, to: Spot): Spot[] =>
  Array.from({ length: Math.abs(to - from) }, (_, i) => from + Math.sign(to - from) * (i + 1));

function play(s: State, move: Move, events: Event[]) {
  const put = (seat: Seat, pawn: number, at: Spot) => (s.players[seat].pawns[pawn] = at);
  for (const step of move.steps) {
    const { seat, pawn, from, via, to, how } = step;
    // Whoever stands where this courier comes to rest goes home; a swap trades places instead.
    const hit = move.bumps.filter((b) => b.at === to && b.seat !== seat && s.players[b.seat].pawns[b.pawn] === to);
    put(seat, pawn, to);
    if (how === 'out') events.push({ type: 'out', seat, pawn });
    else if (how === 'swap' || how === 'return') events.push({ type: 'jump', seat, pawn, from, to, how });
    else {
      events.push({ type: 'walk', seat, pawn, from, path: between(from, via), how });
      if (to !== via) events.push({ type: 'ride', seat, pawn, from: via, to, kind: to > via ? 'ladder' : 'chute' });
    }
    if (how === 'swap') {
      const other = move.swaps!;
      put(other.seat, other.pawn, other.to);
      events.push({ type: 'jump', seat: other.seat, pawn: other.pawn, from: other.from, to: other.to, how });
      continue;
    }
    for (const b of hit) {
      put(b.seat, b.pawn, 0);
      events.push({ type: 'bump', seat: b.seat, pawn: b.pawn, from: b.at, by: seat });
    }
    if (to === SUMMIT) events.push({ type: 'arrive', seat, pawn });
  }
}

export function act(s: State, a: Action, random: Random = Math.random): { state: State; events: Event[] } {
  const same = { state: s, events: [] as Event[] };
  const n = structuredClone(s);
  const events: Event[] = [];
  if (a.type === 'begin') {
    if (!begin(n, a, events, random)) return same;
  } else if (a.type === 'draw') {
    if (n.stage !== 'draw') return same;
    draw(n, events, random);
  } else if (a.type === 'move') {
    const move = options(n).moves.find((m) => m.key === a.key);
    if (!move) return same;
    play(n, move, events);
    const seat = n.seat;
    if (n.players[seat].pawns.every((at) => at === SUMMIT)) {
      n.discard.push(n.card!);
      n.card = null;
      n.turns++;
      n.stage = 'done';
      n.winner = seat;
      if (n.mode === 'solo') {
        n.record.games++;
        if (seat === 0) n.record.wins++;
      }
      events.push({ type: 'over', winner: seat });
    } else pass(n, events);
  } else return same;
  for (const e of events) {
    const line = say(e, n);
    if (line) n.log.unshift(line);
  }
  n.log.length = Math.min(n.log.length, LOG_SIZE);
  return { state: n, events };
}

export function shown(s: State): Shown {
  return { pawns: s.players.map((p) => p.pawns.slice()) };
}

export function apply(board: Shown, e: Event): Shown {
  const next = { pawns: board.pawns.map((own) => own.slice()) };
  const put = (seat: Seat, pawn: number, at: Spot) => {
    // Before the match begins there is nobody on the board yet.
    for (let i = 0; i <= seat; i++) next.pawns[i] ??= Array<Spot>(PAWNS).fill(0);
    next.pawns[seat][pawn] = at;
  };
  switch (e.type) {
    case 'walk':
      put(e.seat, e.pawn, e.path[e.path.length - 1]);
      break;
    case 'out':
      put(e.seat, e.pawn, 1);
      break;
    case 'ride':
    case 'jump':
      put(e.seat, e.pawn, e.to);
      break;
    case 'bump':
      put(e.seat, e.pawn, 0);
      break;
    case 'arrive':
      put(e.seat, e.pawn, SUMMIT);
  }
  return next;
}

export const engine: Engine = {
  ladders: LADDERS,
  chutes: CHUTES,
  cards: CARDS,
  create,
  options,
  act,
  choose: (s, random) => choose(s, random),
  name,
  say,
  shown,
  apply,
};
