import { expect } from 'bun:test';
import type { Mode } from '../src/contract';
import { PIECES } from '../src/harbor/board';
import { engine } from '../src/harbor/engine';
import type { Action, Event, Level, Seat, State } from '../src/harbor/types';

export { engine };

export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Dice that come up exactly as written. */
export function faces(...list: number[]) {
  let i = 0;
  return () => {
    if (i >= list.length) throw Error('out of dice');
    return (list[i++] - 0.5) / 6;
  };
}

/** A match under way, with everyone level at $1,500 so scenarios read simply. */
export function game(players = 2, mode: Mode = 'solo', level: Level = 'sharp') {
  const s = engine.act(
    engine.create(mode),
    { type: 'begin', pieces: PIECES.slice(0, players), level },
    seeded(1),
  ).state;
  for (const p of s.players) p.cash = 1500;
  return s;
}

export const own = (s: State, seat: Seat, ...spaces: number[]) => {
  for (const i of spaces) s.lots[i].owner = seat;
  return s;
};

/** Act, require it to be legal, and require the events to add up to the new board. */
export function play(s: State, a: Action, random: () => number = seeded(7)) {
  expect(engine.problem(s, a)).toBeNull();
  const before = JSON.stringify(s);
  const turn = engine.act(s, a, random);
  expect(JSON.stringify(s)).toBe(before);
  expect(turn.events.reduce(engine.apply, engine.shown(s))).toEqual(engine.shown(turn.state));
  return turn;
}

export const roll = (s: State, a: number, b: number) => play(s, { type: 'roll' }, faces(a, b));
export const payments = (events: Event[]) =>
  events.flatMap((e) => (e.type === 'cash' ? [[e.from, e.to, e.amount, e.why]] : []));

/** A shared match one tap from the end: the last player of the last round may end the turn. */
export function harborLastTurn() {
  const state = game(2, 'together');
  state.round = state.lastRound;
  state.actor = state.seat = 1;
  state.stage = 'manage';
  state.dice = [2, 1];
  return { state, clicks: ['.hh-acts button:has-text("End turn")'] };
}
