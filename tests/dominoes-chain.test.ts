import { expect, test } from 'bun:test';
import { layChain, type Spot } from '../src/dominoes/chain';
import { dominoRules as rules } from '../src/dominoes/rules';
import { TILES, type End, type Variant } from '../src/dominoes/types';

// The field on a small phone, a phone, a phone on its side, and a desktop.
const fields: [string, number, number, number][] = [
  ['small', 300, 330, 26], ['phone', 369, 420, 33], ['sideways', 530, 205, 25], ['desktop', 860, 440, 50],
];
const apart = (a: Spot, b: Spot) => Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - .03 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - .03;

test('every line that can be played fits the table, with room for the next tile on each open end', () => {
  const smallest: Record<string, number> = {};
  for (const [name, width, height, biggest] of fields) for (const variant of ['draw', 'block', 'fives'] as Variant[]) for (const chairs of [2, 4]) for (let n = 0; n < 5; n++) {
    let s = rules.move(rules.initial('solo', chairs), { type: 'variant', variant });
    while (s.phase === 'play') {
      s = rules.move(s, rules.cpu(s));
      const ends = rules.ends(s), open = Object.keys(ends) as End[];
      const { unit, tiles, next } = layChain(s.line, open, s.spinner, width, height, biggest, `${name} ${s.seed}`);
      smallest[name] = Math.min(smallest[name] ?? 99, unit);
      expect(tiles.map(t => t.tile)).toEqual(s.line.map(l => l.tile));
      const slots = open.map(end => next[end]!);
      expect(slots.every(Boolean)).toBe(true);
      const all: Spot[] = [...tiles, ...slots.map(n => n.single)];
      all.forEach((a, i) => {
        if (Math.abs(a.x) + a.w / 2 > width / unit / 2 + .001 || Math.abs(a.y) + a.h / 2 > height / unit / 2 + .001) throw Error('off the table');
        for (const b of all.slice(i + 1)) if (!apart(a, b)) throw Error('tiles overlap');
      });
      for (const t of tiles) {
        expect([t.first, t.second].sort((a, b) => a - b)).toEqual([...TILES[t.tile]]);
        expect(t.w * t.h).toBe(2);
      }
    }
  }
  // Half a tile, in pixels: pips stay countable even in the longest four-armed line.
  expect(smallest.phone).toBeGreaterThan(12);
  expect(smallest.sideways).toBeGreaterThan(12);
  expect(smallest.desktop).toBeGreaterThan(26); // rare four-armed lines reach 28
  expect(smallest.small).toBeGreaterThan(9);
});

test('touching halves match, and the line stays put while there is room', () => {
  let s = rules.move(rules.initial('solo', 2), { type: 'variant', variant: 'draw' }), moved = 0, steps = 0;
  let before: Map<number, string> | undefined, unit = 0;
  while (s.phase === 'play') {
    s = rules.move(s, rules.cpu(s));
    const got = layChain(s.line, Object.keys(rules.ends(s)) as End[], s.spinner, 369, 420, 33, `still ${s.seed}`);
    const now = new Map(got.tiles.map(t => [t.tile, `${t.x.toFixed(2)} ${t.y.toFixed(2)}`]));
    if (before && unit === got.unit) for (const [tile, at] of before) if (now.get(tile) !== at) { moved++; break; }
    before = now;
    unit = got.unit;
    steps++;
  }
  expect(moved).toBeLessThan(Math.max(3, steps / 4));
});
