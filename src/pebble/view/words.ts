// What the table says on its own account: whose turn, what to press and what each piece can do.
// Everything that happened is told by the rules in one sentence; these only fill the gaps.
import { captainName } from '../../journeys/captains';
import type { Critter, Engine, Event, Progress, Seat, State } from '../types';
import { LOOP, NEST } from './map';

export const title = (word: string) => word[0].toUpperCase() + word.slice(1);
const one = (critter: Critter) => `${critter === 'otter' ? 'an' : 'a'} ${critter}`;
export const many = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
/** On one screen people are their critters. Nobody is a number. */
export const nameOf = (s: State, seat: Seat) =>
  s.mode === 'together' ? title(s.players[seat].critter) : seat ? captainName(seat) : 'You';
export const isYou = (s: State, seat: Seat) => s.mode === 'solo' && seat === 0;
/** One piece, in the middle of a sentence. */
export const piece = (s: State, seat: Seat, name: string) => {
  const { critter } = s.players[seat];
  return isYou(s, seat) ? `your ${critter}` : s.mode === 'solo' ? `${name}’s ${critter}` : one(critter);
};

export function where(at: Progress) {
  if (at < 0) return 'in camp';
  if (at >= NEST) return 'home in the nest';
  return `${many(LOOP - at, 'stone')} from the nest`;
}

/** The rules' own sentence, or a plain one where they leave it to the board. */
export function tell(engine: Engine, e: Event, after: State): string | null {
  const said = engine.say(e, after);
  if (said) return said;
  if (e.type === 'over') return `${engine.name(after, e.winner)} won the match`;
  if (e.type === 'turn') return isYou(after, e.seat) ? null : `${engine.name(after, e.seat)}’s turn`;
  const name = engine.name(after, e.seat);
  switch (e.type) {
    case 'roll':
      return `${name} rolled a ${e.die}`;
    case 'leave':
      return `${title(piece(after, e.seat, name))} came out of camp`;
    case 'move':
      return `${title(piece(after, e.seat, name))} hopped ${many(e.path.length, 'stone')}`;
    case 'bump':
      return `${title(piece(after, e.seat, name))} went back to camp`;
    case 'nest':
      return `${title(piece(after, e.seat, name))} reached the nest`;
    case 'stuck':
      return `${name} rolled a ${e.die} and cannot move`;
    case 'again':
      return `${name} rolled a 6 and goes again`;
  }
}
/** Why nothing moved, for people still learning. Needing a six says it all by itself. */
export const reason = (e: Extract<Event, { type: 'stuck' }>, critter: Critter) =>
  e.why === 'camp' ? undefined : `${title(one(critter))} can’t land on another ${critter} or hop past the end of the nest.`;

export interface Option {
  piece: number;
  from: Progress;
  to: Progress;
  path: Progress[];
  bumps: { seat: Seat; piece: number } | null;
}
export function options(engine: Engine, s: State): Option[] {
  return engine.movable(s).flatMap((which) => {
    const next = engine.preview(s, which);
    if (!next) return [];
    const from = s.pieces[s.seat][which];
    const path = from < 0 ? [next.to] : Array.from({ length: next.to - from }, (_, i) => from + i + 1);
    return [{ piece: which, from, to: next.to, path, bumps: next.bumps }];
  });
}
/** What one choice does, read out for its button. */
export function offer(engine: Engine, s: State, o: Option) {
  const mine = `your ${s.players[s.seat].critter}`;
  const does = o.from < 0 ? `Bring ${mine} out of camp` : `Hop ${mine} ${many(o.path.length, 'stone')}${o.from >= NEST ? ' in the nest' : ''}`;
  const then = o.bumps
    ? `, and knock ${piece(s, o.bumps.seat, engine.name(s, o.bumps.seat))} back to camp`
    : o.to >= NEST && o.from < NEST
      ? ', into the nest'
      : '';
  return does + then;
}

export function askRoll(s: State): string {
  const mine = s.pieces[s.seat];
  if (mine.every((at) => at < 0 || at >= NEST)) return 'Press the dome. You need a six to leave camp.';
  return 'Press the dome to pop the die.';
}
export function askMove(engine: Engine, s: State, list: Option[]): string {
  const { critter } = s.players[s.seat];
  const hits = list.filter((o) => o.bumps);
  if (hits.length) {
    const { seat } = hits[0].bumps!;
    const them = hits.length > 1 ? 'a rival' : piece(s, seat, engine.name(s, seat));
    if (list.length === 1) return `Tap your ${critter} and knock ${them} back to camp.`;
    return hits.length === list.length ? `Tap a glowing ${critter} to knock ${them} back to camp.` : `Tap a glowing ${critter}. One can knock ${them} back to camp.`;
  }
  if (list.length > 1) return `Tap the ${critter} you want to move.`;
  const [only] = list;
  if (only.from < 0) return `Tap ${one(critter)} in camp to bring it out.`;
  return only.to >= NEST && only.from < NEST ? `Tap your ${critter} to hop into the nest.` : `Tap your glowing ${critter} to hop ${many(only.path.length, 'stone')}.`;
}
