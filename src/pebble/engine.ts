// Pebble Dash rules. One action is one decision; the events tell the table what to play.
import type { Mode } from '../contract';
import { CAMP, CORNERS, CRITTERS, END, LOG_SIZE, LOOP, NEST, PATIENCE, PIECES, launch } from './board';
import { choose } from './cpu';
import { name, say } from './say';
import type { Action, Engine, Event, Progress, Seat, Shown, State, Tally } from './types';

export function create(mode: Mode, record: Tally = { games: 0, wins: 0 }): State {
  return {
    version: 3,
    mode,
    level: 'relaxed',
    record: { ...record },
    stage: 'setup',
    seat: 0,
    players: [],
    pieces: [],
    die: null,
    turns: 0,
    winner: null,
    log: [],
  };
}

export function stone(s: State, seat: Seat, at: Progress): number | null {
  return at >= 0 && at < LOOP ? (launch(s.players[seat].corner) + at) % LOOP : null;
}

export function preview(s: State, piece: number) {
  if (s.stage !== 'move' || s.die === null) return null;
  const mine = s.pieces[s.seat];
  const at = mine[piece];
  if (at === undefined || (at === CAMP && s.die !== 6)) return null;
  const to = at === CAMP ? 0 : at + s.die;
  if (to > END || mine.includes(to)) return null;
  return { to, bumps: rival(s, to) };
}

/** The rival piece that landing here would send back to camp. */
function rival(s: State, to: Progress) {
  const here = stone(s, s.seat, to);
  let bumps: { seat: Seat; piece: number } | null = null;
  if (here !== null)
    s.pieces.forEach((theirs, i) => {
      const seat = i as Seat;
      if (seat === s.seat) return;
      const found = theirs.findIndex((p) => stone(s, seat, p) === here);
      if (found >= 0) bumps = { seat, piece: found };
    });
  return bumps as { seat: Seat; piece: number } | null;
}

export function movable(s: State): number[] {
  if (s.stage !== 'move') return [];
  const mine = s.pieces[s.seat];
  return mine
    .map((_, i) => i)
    .filter((i) => (mine[i] !== CAMP || mine.indexOf(CAMP) === i) && preview(s, i) !== null);
}

export function problem(s: State, a: Action): string | null {
  if (s.stage === 'done') return 'The match is over';
  switch (a?.type) {
    case 'begin': {
      if (s.stage !== 'setup') return 'The match has already started';
      const picked = a.critters;
      if (!Array.isArray(picked) || !CORNERS[picked.length]) return 'Pick two to four critters';
      if (!picked.every((c) => CRITTERS.includes(c)) || new Set(picked).size !== picked.length)
        return 'Each player needs a different critter';
      return a.level === 'relaxed' || a.level === 'sharp' ? null : 'Pick how the rivals play';
    }
    case 'roll':
      return s.stage === 'roll' ? null : 'The die has nothing to roll right now';
    case 'move':
      if (s.stage !== 'move') return 'Pop the die first';
      // Any piece in camp will do, though movable() lists only one of them.
      return Number.isInteger(a.piece) && preview(s, a.piece) ? null : 'That piece cannot move';
    default:
      return 'Unknown action';
  }
}

function bump(s: State, hit: { seat: Seat; piece: number }, events: Event[]) {
  const from = s.pieces[hit.seat][hit.piece];
  s.pieces[hit.seat][hit.piece] = CAMP;
  events.push({ type: 'bump', seat: hit.seat, piece: hit.piece, from, by: s.seat });
}

// A turn has ended with nothing moved. Every fourth one in a row brings a piece out for free;
// the count starts again even if camp is empty. The launch stone cannot hold your own piece
// here: with nothing able to move on a one to five, four pieces cannot block one standing on it.
function idled(s: State, events: Event[]) {
  const seat = s.seat;
  const count = ++s.idle![seat];
  if (count < PATIENCE) return;
  s.idle![seat] = 0;
  const piece = s.pieces[seat].indexOf(CAMP);
  if (piece < 0) return;
  const hit = rival(s, 0);
  s.pieces[seat][piece] = 0;
  events.push({ type: 'leave', seat, piece, free: true });
  if (hit) bump(s, hit, events);
}

function pass(s: State, events: Event[]) {
  if (s.die === 6) events.push({ type: 'again', seat: s.seat });
  else {
    if (!s.moved) idled(s, events);
    s.moved = false;
    s.turns++;
    s.seat = ((s.seat + 1) % s.players.length) as Seat;
    events.push({ type: 'turn', seat: s.seat });
  }
  s.stage = 'roll';
  s.die = null;
}

function roll(s: State, events: Event[], random: () => number) {
  const die = 1 + Math.floor(random() * 6);
  s.die = die;
  s.stage = 'move';
  events.push({ type: 'roll', seat: s.seat, die });
  if (movable(s).length) return;
  const mine = s.pieces[s.seat];
  const waiting = die !== 6 && mine.includes(CAMP) && !mine.some((at) => at >= 0 && at < NEST);
  events.push({ type: 'stuck', seat: s.seat, die, why: waiting ? 'camp' : 'blocked' });
  pass(s, events);
}

function move(s: State, piece: number, events: Event[]) {
  const seat = s.seat;
  // Camp pieces are interchangeable.
  const from = s.pieces[seat][piece];
  const { to, bumps } = preview(s, piece)!;
  s.pieces[seat][piece] = to;
  s.moved = true;
  s.idle![seat] = 0;
  if (from === CAMP) events.push({ type: 'leave', seat, piece });
  else events.push({ type: 'move', seat, piece, from, path: Array.from({ length: to - from }, (_, i) => from + i + 1) });
  if (bumps) bump(s, bumps, events);
  if (from < NEST && to >= NEST) events.push({ type: 'nest', seat, piece });
  if (s.pieces[seat].every((at) => at >= NEST)) {
    s.stage = 'done';
    s.die = null;
    s.winner = seat;
    if (s.mode === 'solo') {
      s.record.games++;
      if (seat === 0) s.record.wins++;
    }
    events.push({ type: 'over', winner: seat });
    return;
  }
  pass(s, events);
}

export function act(s: State, a: Action, random: () => number = Math.random): { state: State; events: Event[] } {
  if (problem(s, a)) return { state: s, events: [] };
  const n: State = { ...s, record: { ...s.record }, pieces: s.pieces.map((p) => [...p]), log: [...s.log] };
  const events: Event[] = [];
  n.idle = s.players.map((_, i) => s.idle?.[i] ?? 0);
  if (a.type === 'begin') {
    const corners = CORNERS[a.critters.length];
    n.level = a.level;
    n.players = a.critters.map((critter, i) => ({ critter, corner: corners[i] }));
    n.pieces = a.critters.map(() => Array<Progress>(PIECES).fill(CAMP));
    n.idle = a.critters.map(() => 0);
    n.stage = 'roll';
    events.push({ type: 'turn', seat: 0 });
  } else if (a.type === 'roll') roll(n, events, random);
  else move(n, a.piece, events);
  for (const e of events) {
    const line = say(e, n);
    if (line) n.log.unshift(line);
  }
  n.log.length = Math.min(n.log.length, LOG_SIZE);
  return { state: n, events };
}

export function shown(s: State): Shown {
  return { pieces: s.pieces.map((p) => [...p]) };
}

export function apply(board: Shown, e: Event): Shown {
  const pieces = board.pieces.map((p) => [...p]);
  if (e.type === 'leave') pieces[e.seat][e.piece] = 0;
  else if (e.type === 'move') pieces[e.seat][e.piece] = e.path[e.path.length - 1];
  else if (e.type === 'bump') pieces[e.seat][e.piece] = CAMP;
  return { pieces };
}

export const engine: Engine = { create, movable, preview, problem, act, choose, stone, name, say, shown, apply };
