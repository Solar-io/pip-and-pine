// A path with a number missing still draws most of itself, so only the browser console notices.
import { expect, test } from 'bun:test';
import { Glob } from 'bun';

const ARITY: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
function broken(d: string) {
  for (const [, command, rest] of d.matchAll(/([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g)) {
    const count = rest!.match(/-?(\d+\.?\d*|\.\d+)(e-?\d+)?/g)?.length ?? 0;
    const need = ARITY[command!.toLowerCase()]!;
    if (need ? !count || count % need : count) return true;
  }
  return false;
}

test('every drawn path written out in the source has whole commands', async () => {
  const bad: string[] = [];
  let seen = 0;
  for await (const file of new Glob('src/**/*.ts').scan('.')) {
    // Whole literals only: anything built with ${} or by joining strings is left alone.
    for (const [, , d] of (await Bun.file(file).text()).matchAll(/(['"`])(M ?-?[\d.][-\d .,eMmLlHhVvCcSsQqTtAaZz]*[Zz])\1/g)) {
      seen++;
      if (broken(d!)) bad.push(`${file}: ${d}`);
    }
  }
  expect(seen).toBeGreaterThan(200);
  expect(bad).toEqual([]);
});
