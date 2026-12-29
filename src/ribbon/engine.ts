// Ribbon Woods rules. `act` handles one tap and reports everything that changed, in playing order.
import type { Mode } from '../contract';
import { CARDS, FINISH, LOG_SIZE, PIECES, SPACES } from './board';
import { name, say } from './say';
import type { Action, Card, Engine, Event, Piece, Seat, State } from './types';

type Random = () => number;

function create(mode: Mode, record: State['record'] = { games: 0, wins: 0 }): State {
  return {
    version: 3,
    mode,
    stage: 'setup',
    seat: 0,
    players: [],
    deck: [],
    used: [],
    turns: 0,
    winner: null,
    record: { ...record },
    log: [],
  };
}

function shuffle(cards: number[], random: Random) {
  const deck = cards.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const seats = (x: unknown): x is Piece[] =>
  Array.isArray(x) &&
  x.length >= 2 &&
  x.length <= 4 &&
  x.every((p) => PIECES.includes(p)) &&
  new Set(x).size === x.length;

/** Where a card takes a piece standing at `at`, before any shortcut. */
function target(at: number, card: Card) {
  if (card.kind === 'place') return SPACES.findIndex((s) => s.place === card.place);
  let wanted = card.kind === 'one' ? 1 : 2;
  for (let i = at + 1; i < FINISH; i++) if (SPACES[i].colour === card.colour && --wanted === 0) return i;
  return FINISH; // no ribbon of that colour ahead
}

function act(s: State, a: Action, random: Random = Math.random): { state: State; events: Event[] } {
  const events: Event[] = [];
  const unchanged = { state: s, events: [] };

  if (a?.type === 'begin') {
    if (s.stage !== 'setup' || !seats(a.pieces)) return unchanged;
    const next: State = {
      ...s,
      stage: 'draw',
      players: a.pieces.map((piece) => ({ piece, at: 0, stuck: false })),
      deck: shuffle([...CARDS.keys()], random),
      log: [],
    };
    return { state: next, events: [{ type: 'turn', seat: 0 }] };
  }
  if (a?.type !== 'draw' || s.stage !== 'draw') return unchanged;

  const next: State = { ...s, players: s.players.map((p) => ({ ...p })), turns: s.turns + 1, log: s.log.slice() };
  const tell = (e: Event) => {
    events.push(e);
    const line = e.type === 'turn' || e.type === 'draw' ? null : say(e, next);
    if (line) next.log = [line, ...next.log].slice(0, LOG_SIZE);
  };

  let { deck, used } = s;
  if (!deck.length) {
    // Picture cards are played once a match; reshuffling them would keep sending pieces back.
    deck = shuffle(used.filter((id) => CARDS[id].kind !== 'place'), random);
    used = used.filter((id) => CARDS[id].kind === 'place');
    tell({ type: 'shuffle' });
  }
  const [id, ...rest] = deck;
  next.deck = rest;
  next.used = [id, ...used];
  const seat = s.seat;
  const card = CARDS[id];
  tell({ type: 'draw', seat, card, left: rest.length });

  const player = next.players[seat];
  const from = player.at;
  const to = target(from, card);
  player.at = to;
  if (card.kind === 'place') {
    if (to !== from) tell({ type: 'move', seat, from, path: [to], how: 'fly' });
  } else {
    tell({ type: 'move', seat, from, path: Array.from({ length: to - from }, (_, i) => from + i + 1), how: 'hop' });
    const shortcut = SPACES[to].shortcut;
    if (shortcut !== undefined) {
      player.at = shortcut;
      tell({ type: 'move', seat, from: to, path: [shortcut], how: 'shortcut' });
    }
  }

  if (player.at === FINISH) {
    next.stage = 'done';
    next.winner = seat;
    next.record = {
      games: s.record.games + 1,
      wins: s.record.wins + (s.mode === 'solo' && seat === 0 ? 1 : 0),
    };
    tell({ type: 'over', winner: seat });
    return { state: next, events };
  }
  if (SPACES[player.at].sticky) {
    player.stuck = true;
    tell({ type: 'stuck', seat });
  }

  // Missed turns play themselves, so nobody taps the deck just to sit still.
  for (;;) {
    next.seat = ((next.seat + 1) % next.players.length) as Seat;
    tell({ type: 'turn', seat: next.seat });
    const waiting = next.players[next.seat];
    if (!waiting.stuck) break;
    waiting.stuck = false;
    next.turns++;
    tell({ type: 'rest', seat: next.seat });
  }
  return { state: next, events };
}

export const engine: Engine = { spaces: SPACES, cards: CARDS, create, act, name, say };
