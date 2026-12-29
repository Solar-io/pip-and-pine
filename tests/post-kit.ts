// Fixtures for Switchback Post: a match in progress with the couriers and the next card laid out.
import { pack } from '../src/post/cards';
import { engine } from '../src/post/engine';
import type { CardKind, Level, Piece, State } from '../src/post/types';
import type { Mode } from '../src/contract';

export { seeded } from '../scripts/post-balance';
export const ANIMALS: Piece[] = ['fox', 'hare', 'badger', 'goat'];

export function game(players = 2, mode: Mode = 'solo', level: Level = 'relaxed'): State {
  return engine.act(engine.create(mode), { type: 'begin', pieces: ANIMALS.slice(0, players), level }, () => 0.5).state;
}

/** `pawns` for each seat, with `card` on top of the deck. */
export function placed(pawns: number[][], card?: CardKind, mode: Mode = 'solo'): State {
  const s = game(pawns.length, mode);
  s.players.forEach((p, i) => (p.pawns = [...pawns[i]] as [number, number, number]));
  if (card) {
    const rest = pack();
    rest.splice(rest.indexOf(card), 1);
    s.deck = [card, ...rest];
  }
  return s;
}

export const draw = (s: State) => engine.act(s, { type: 'draw' });
/** The position after drawing `card`, waiting for a move. */
export const holding = (pawns: number[][], card: CardKind, mode: Mode = 'solo') => draw(placed(pawns, card, mode)).state;
export const keys = (s: State) => engine.options(s).moves.map((m) => m.key);
export const move = (s: State, key: string) => engine.act(s, { type: 'move', key });
export const pawns = (s: State) => s.players.map((p) => [...p.pawns]);
