import { expect } from 'bun:test';
import type { Mode } from '../src/contract';
import { PIECES } from '../src/years/board';
import { engine } from '../src/years/engine';
import type { Action, Event, State } from '../src/years/types';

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

/** A spinner that shows exactly these numbers. */
export function spins(...list: number[]) {
  let i = 0;
  return () => {
    if (i >= list.length) throw Error('out of spins');
    return (list[i++] - 0.5) / 10;
  };
}

export const game = (players = 2, mode: Mode = 'solo') =>
  engine.act(engine.create(mode), { type: 'begin', pieces: PIECES.slice(0, players) }, seeded(1)).state;

/** A match where the current player is about to spin from `at`, holding a career. */
export function on(at: number, players = 2, career = 0): State {
  const s = game(players);
  s.stage = 'spin';
  s.players.forEach((p, i) => Object.assign(p, { at, career: career + i, cash: 500_000 }));
  return s;
}

/** Act, require it to be legal, and require the events to add up to the new board. */
export function play(s: State, a: Action, random: () => number = seeded(7)) {
  expect(engine.problem(s, a)).toBeNull();
  const before = JSON.stringify(s);
  const turn = engine.act(s, a, random);
  expect(JSON.stringify(s)).toBe(before);
  expect(turn.events.reduce(engine.apply, engine.shown(s))).toEqual(engine.shown(turn.state));
  return turn;
}

export const payments = (events: Event[]) =>
  events.flatMap((e) => (e.type === 'cash' ? [[e.from, e.to, e.amount, e.why]] : []));
export const types = (events: Event[]) => events.map((e) => e.type);

/** One spin from the end in Together: Fox is home, and any number takes Hedgehog there too. */
export function yearsLastTurn() {
  const state = on(108, 2);
  state.mode = 'together';
  Object.assign(state.players[1], { at: 109, place: 1 });
  return { state, clicks: ['.oy-acts button.oy-go'] };
}
