import { expect, test } from 'bun:test';
import { edge, lengths } from '../scripts/post-balance';
import { engine } from '../src/post/engine';
import type { CardKind, Level } from '../src/post/types';
import { holding, keys, placed, seeded } from './post-kit';

test('rivals choose a legal move and never read the deck order', () => {
  for (const level of ['relaxed', 'sharp'] as Level[])
    for (let seed = 0; seed < 40; seed++) {
      const random = seeded(seed);
      const cards: CardKind[] = ['1', '4', '7', '10', '11', 'return'];
      const s = holding([[12, 25, 0], [20, 41, 0], [5, 0, 0]], cards[seed % cards.length]);
      const turned = { ...s, level, deck: [...s.deck].reverse(), discard: [] };
      const a = engine.choose({ ...s, level }, seeded(seed));
      expect(a).toEqual(engine.choose(turned, seeded(seed)));
      if (a.type !== 'move') throw Error('no move');
      expect(keys(s)).toContain(a.key);
      expect(engine.choose({ ...placed([[1, 0, 0], [1, 0, 0]]), level }, random)).toEqual({ type: 'draw' });
    }
});

test('Tough takes a bump and avoids a chute', () => {
  const pick = (pawns: number[][], card: CardKind) => {
    const a = engine.choose({ ...holding(pawns, card), level: 'sharp' }, seeded(1));
    return a.type === 'move' ? a.key : '';
  };
  expect(pick([[10, 45, 0], [13, 0, 0]], '3')).toBe('w0:3');
  expect(pick([[15, 40, 0], [5, 0, 0]], '3')).toBe('w1:3'); // square 18 is a chute
});

test('Easy rarely swaps or returns on purpose; Tough does when it pays', () => {
  const s = holding([[5, 0, 0], [50, 0, 0]], '11');
  const share = (level: Level) =>
    Array.from({ length: 300 }, (_, i) => engine.choose({ ...s, level }, seeded(i))).filter(
      (a) => a.type === 'move' && a.key.startsWith('s'),
    ).length / 300;
  expect(share('sharp')).toBe(1);
  expect(share('relaxed')).toBeLessThan(0.2);
});

test('Tough clearly beats Easy', () => {
  expect(edge(2, 200)).toBeGreaterThan(0.68);
  expect(edge(4, 100)).toBeGreaterThan(0.4);
}, 30_000);

// Seeded, so these are exact figures: they fail when the layout, deck or rivals drift.
test('matches finish without stalls, in the length src/post/RULES.md records', () => {
  const two = lengths(2, 'relaxed', 'relaxed', 200);
  const four = lengths(4, 'relaxed', 'relaxed', 100);
  expect(two.stalls + four.stalls).toBe(0);
  expect(two.median).toBeGreaterThan(7.5);
  expect(four.median).toBeLessThan(21);
}, 30_000);
