import { expect, test } from 'bun:test';
import type { Game, Mode } from '../src/contract';
import { pig, shut } from '../src/dice';
import { farkle, rememberPine } from '../src/farkle';
import { create, decode, empty } from '../src/library';
import { peaks, yacht } from '../src/yacht';
import rows from './dice-old-saves.json';

// dice-old-saves.json was recorded from the two-chair (and solo box) code before
// larger tables existed. Every saved state must load and play on unchanged.
const games: Record<string, Game> = { yacht, peaks, farkle, pig, shut };
const seeded = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

for (const [id, game] of Object.entries(games))
  test(`${game.name}: saves written before larger tables load and behave identically`, () => {
    const saved = rows.filter((r) => r.id === id);
    expect(saved.length).toBeGreaterThan(40);
    const random = Math.random;
    try {
      for (const row of saved) {
        const mode = row.mode as Mode;
        const state = structuredClone(row.state) as any;
        expect(game.valid(state, mode)).toBeTrue();
        const book = empty();
        book.slots[`${mode}:${id}`] = { ...create(game, 'solo'), state };
        expect(decode(JSON.stringify(book), [{ ...game, modes: ['solo', 'together'] }]).slots[`${mode}:${id}`].state).toEqual(state);
        expect(game.turn(state)).toBe(row.turn);
        expect(game.result(state, mode)).toBe(row.result);
        if (row.cpu !== null) expect(game.cpu!(state)).toEqual(row.cpu as any);
        if (row.action === null) continue;
        Math.random = seeded(row.seed);
        let after: any = game.move(state, row.action as any);
        if (id === 'farkle' && mode === 'solo') after = rememberPine(state, after);
        expect(after).toEqual(row.after);
      }
    } finally {
      Math.random = random;
    }
  });
