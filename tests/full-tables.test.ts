import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { sections } from '../src/contract';
import { create, decode, empty, HISTORY, MAX_BYTES, slot, step } from '../src/library';

// This goes through the same library path as play, not a hand-constructed late-game snapshot.
// Different games can be interrupted on different seats in one library.
test('all 101 saves coexist through the last decision, terminal replay, and rematch', () => {
  const book = empty();
  const final = empty();
  const original = Math.random;
  let seed = 6284;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  try {
    for (const game of games) {
      for (const mode of game.modes) {
        const key = slot(game.id, mode);
        let round = create(game, mode);
        if (!game.noUndo && !game.privateHands) round.past = Array(HISTORY).fill(round.state);
        if (!game.cpu || !sections.Tabletop.some((id) => id === game.id)) {
          book.slots[key] = final.slots[key] = round;
          continue;
        }
        for (let i = 0; i < 3000; i++) {
          const next = step(game, round, mode, game.cpu(round.state));
          if (next === round) throw Error(`${key}: stalled after ${i} actions`);
          if (game.result(next.state, mode) !== null) {
            book.slots[key] = round;
            final.slots[key] = next;
            const fresh = create(game, mode, next);
            expect(game.result(fresh.state, mode)).toBeNull();
            expect(game.valid(fresh.state, mode)).toBe(true);
            expect(fresh.past).toEqual([]);
            break;
          }
          round = next;
        }
        if (!final.slots[key]) throw Error(`${key}: never finished`);
      }
    }
    for (const full of [book, final]) {
      expect(Object.keys(full.slots)).toHaveLength(101);
      const text = JSON.stringify(full);
      expect(new TextEncoder().encode(text).length).toBeLessThan(MAX_BYTES);
      expect(decode(text, games)).toEqual(full);
    }
  } finally {
    Math.random = original;
  }
}, 15000);
