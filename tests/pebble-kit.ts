import { CORNERS, CRITTERS } from '../src/pebble/board';
import { engine } from '../src/pebble/engine';
import type { Mode } from '../src/contract';
import type { Progress, Seat, State } from '../src/pebble/types';

/** A match in progress with the pieces put where a test wants them. */
export function table(pieces: Progress[][], extra: Partial<State> = {}, mode: Mode = 'solo'): State {
  const n = pieces.length;
  return {
    ...engine.create(mode),
    stage: 'roll',
    players: CRITTERS.slice(0, n).map((critter, i) => ({ critter, corner: CORNERS[n][i] })),
    pieces: pieces.map((p) => [...p]),
    seat: 0 as Seat,
    ...extra,
  };
}
export const camp = (): Progress[] => [-1, -1, -1, -1];
/** A random source that rolls this number. */
export const face = (die: number) => () => (die - 0.5) / 6;
export const roll = (s: State, die: number) => engine.act(s, { type: 'roll' }, face(die));
