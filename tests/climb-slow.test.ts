import { expect, test } from 'bun:test';
import { routes } from '../src/climb-model';
import { hike, kid, slow, survey } from './climb-slow';
import { climb } from '../src/climb';

// The careful bot shows each peak can be climbed; this shows an ordinary thumb can climb it too.
// A try is one rope. Seeds are fixed, so a change of rules or tuning is what moves these numbers.
const parts = routes.flatMap((r, i) => (r.low ? [[i + 1, true], [i + 1, false]] : [[i + 1, false]]) as [number, boolean][]);

test('a slow, clumsy player gets up both parts of every peak in a handful of tries, four minutes in all', () => {
  let clean = 0;
  for (const [level, low] of parts) {
    const run = survey(level, 100, climb, low);
    clean += run.clean;
    expect({ level, low, stuck: run.stuck, median: run.median <= 2, nine_in_ten: run.p90 <= 4 }).toEqual({
      level, low, stuck: 0, median: true, nine_in_ten: true,
    });
  }
  expect(clean).toBeGreaterThanOrEqual(240);
}, 60_000);

test('a child gets through the hardest lower part now and then, and reaches the top in the end', () => {
  expect(survey(9, 200, climb, true, kid).first).toBeGreaterThanOrEqual(0.12);
  for (const skill of [slow, kid]) expect(Array.from({ length: 10 }, (_, i) => hike(i + 1, skill).finished)).toEqual(Array(10).fill(true));
}, 60_000);

test('the first peak is nearly always passed at the first try', () => {
  // Rocks come 3.6 s apart here; this player passes about 0.9 of hikes at the first rope.
  expect(survey(1, 200).first).toBeGreaterThanOrEqual(0.8);
}, 30_000);
