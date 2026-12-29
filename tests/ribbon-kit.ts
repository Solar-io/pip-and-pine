// Seeded matches and hand-made positions for the Ribbon Woods tests and the browser smoke.
import type { Mode } from '../src/contract';
import { CARDS, PIECES, SPACES } from '../src/ribbon/board';
import { engine } from '../src/ribbon/engine';
import type { Card, State } from '../src/ribbon/types';

export function seeded(seed: number) {
  let n = (seed * 7919 + 13) % 2147483647;
  return () => (n = (n * 48271) % 2147483647) / 2147483647;
}

export function begin(mode: Mode = 'together', players = 2, random = seeded(1)): State {
  return engine.act(engine.create(mode), { type: 'begin', pieces: PIECES.slice(0, players) }, random).state;
}

export const cardId = (want: Card) => CARDS.findIndex((c) => JSON.stringify(c) === JSON.stringify(want));

/** The same match with `card` on top of the deck and the pieces where asked. */
export function rigged(s: State, card: Card, at: number[] = []): State {
  const id = cardId(card);
  return {
    ...s,
    players: s.players.map((p, i) => ({ ...p, at: at[i] ?? p.at })),
    deck: [id, ...s.deck.filter((c) => c !== id)],
    used: s.used.filter((c) => c !== id),
  };
}

export const spaceOf = (colour: number, after: number, nth = 1) =>
  SPACES.findIndex((s, i) => i > after && s.colour === colour && --nth === 0);

/** One tap from a win: seat 0 stands on the last space and any ribbon carries it home. */
export function ribbonLastTurn() {
  const state = rigged(begin(), { kind: 'one', colour: 0 }, [SPACES.length - 2]);
  return { state, clicks: ['.rw-deck.rw-ready'] };
}
