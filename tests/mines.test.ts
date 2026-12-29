import { expect, test } from 'bun:test';
import { mines } from '../src/puzzles';

test('old unmarked saves still play as Easy; level changes preserve flags and tool before a dig', () => {
  const old = { bombs: [], open: [], flags: [40], flagging: true };
  expect(mines.valid(old, 'solo')).toBe(true);
  const easy = mines.move(mines.move(old, -1), 0);
  expect(easy.bombs).toHaveLength(10);
  expect(mines.valid(easy, 'solo')).toBe(true);
  expect(mines.move(easy, { mineCount: 18 })).toBe(easy);
  const hard = mines.move(old, { mineCount: 18 });
  expect(hard).toEqual({ ...old, mineCount: 18 });
  expect(mines.move(hard, { mineCount: 18 })).toBe(hard);
  for (const mineCount of [null, '14', 12, 81, [], 'constructor']) {
    expect(mines.move(old, { mineCount } as Parameters<typeof mines.move>[1])).toBe(old);
    expect(mines.valid({ ...old, mineCount }, 'solo')).toBe(false);
  }
});

for (const mineCount of [10, 14, 18] as const) {
  test(`${mineCount} mines: safe opening, exact win threshold and loss survive reload`, () => {
    const ready = mines.move(mines.initial('solo'), { mineCount });
    for (const i of [0, 40, 80]) {
      const field = mines.move(ready, i);
      expect(field.bombs).toHaveLength(mineCount);
      expect(mines.valid(JSON.parse(JSON.stringify(field)), 'solo')).toBe(true);
      expect(mines.valid({ ...field, mineCount: mineCount === 10 ? 14 : 10 }, 'solo')).toBe(false);
      for (let j = 0; j < 81; j++) {
        if (Math.abs(i % 9 - j % 9) <= 1 && Math.abs(Math.floor(i / 9) - Math.floor(j / 9)) <= 1)
          expect(field.open).toContain(j);
      }
      const safe = Array.from({ length: 81 }, (_, j) => j).filter(j => !field.bombs.includes(j));
      const last = { ...field, open: safe.slice(1) };
      expect(mines.result(last, 'solo')).toBeNull();
      const won = mines.move(last, safe[0]);
      const lost = mines.move(last, field.bombs[0]);
      expect(mines.result(won, 'solo')).toBe('Field cleared!');
      expect(mines.result(lost, 'solo')).toBe('Mine hit!');
      for (const end of [won, lost]) {
        expect(mines.valid(JSON.parse(JSON.stringify(end)), 'solo')).toBe(true);
        expect(mines.move(end, -1)).toBe(end);
      }
    }
  });

  test(`${mineCount} flags: both tools respect the limit; switching cannot discard flags`, () => {
    let s = mines.move(mines.initial('solo'), { mineCount });
    for (let i = 0; i < mineCount; i++) s = mines.move(s, { flag: i });
    expect(s.flags).toHaveLength(mineCount);
    expect(mines.move(s, { flag: 80 })).toBe(s);
    const mode = mines.move(s, -1);
    expect(mines.move(mode, 80)).toBe(mode);
    expect(mines.move(mode, 0).flags).toHaveLength(mineCount - 1);
    expect(mines.move(s, { mineCount: 10 })).toBe(s);
    expect(mines.valid({ ...s, flags: [...s.flags, 80] }, 'solo')).toBe(false);
  });
}

test('a hold toggles one flag without changing the tool or generating a field', () => {
  const start = mines.initial('solo');
  for (const s of [start, mines.move(start, -1)]) {
    const marked = mines.move(s, { flag: 40 });
    expect(marked).toEqual({ ...s, flags: [40] });
    expect(s.flags).toEqual([]);
    expect(mines.valid(JSON.parse(JSON.stringify(marked)), 'solo')).toBe(true);
    expect(mines.move(marked, { flag: 40 })).toEqual(s);
    expect(mines.move(marked, 40)).toEqual(s.flagging ? s : marked);
  }
});

test('held and numeric flags share limits, protected squares and terminal locks', () => {
  let full = mines.initial('solo');
  for (let i = 0; i < 10; i++) full = mines.move(full, { flag: i });
  expect(full.flags).toHaveLength(10);
  expect(mines.move(full, { flag: 80 })).toBe(full);
  expect(mines.move(full, { flag: 1 }).flags).toHaveLength(9);
  const start = mines.initial('solo');
  for (const flag of [-1, 81, 1.5, NaN]) expect(mines.move(start, { flag })).toBe(start);
  const field = mines.move(start, 40);
  expect(mines.move(field, { flag: 40 })).toBe(field);
  const hit = mines.move(field, field.bombs[0]);
  expect(mines.move(hit, { flag: field.bombs[1] })).toBe(hit);
  const won = { ...field, open: Array.from({ length: 81 }, (_, i) => i).filter(i => !field.bombs.includes(i)) };
  expect(mines.move(won, { flag: won.bombs[0] })).toBe(won);
});
