import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { personalBest, bestLabel, validRecord } from '../src/records';
import { checkpoint, create, decode, empty, slot } from '../src/library';

const brook = games.find((g) => g.id === 'brook')!;
const lost = (level: number) => {
  const r = create(brook, 'solo');
  r.state = { ...(r.state as object), level, lives: 0, remaining: 0 };
  expect(brook.valid(r.state, 'solo')).toBe(true);
  return r;
};

test('A completed Brook medal and best survive a weaker run, restart and backup', () => {
  const book = empty();
  const k = slot('brook', 'solo');
  const next = create(brook, 'solo', lost(3));
  expect(next).toMatchObject({ record: { best: 6, gold: true } });
  next.state = lost(2).state;
  book.slots[k] = create(brook, 'solo', next);
  expect(book.slots[k]).toMatchObject({ record: { best: 6, gold: true } });
  expect(decode(JSON.stringify(book), games)).toEqual(book);
});

test('Imported record fields must be bounded and only apply to cabinet games', () => {
  const book = empty();
  for (const g of [brook, games.find((g) => g.id === 'four')!]) {
    const k = slot(g.id, 'solo');
    const plain = create(g, 'solo');
    book.slots = { [k]: plain };
    expect(decode(JSON.stringify(book), games)).toEqual(book);
    for (const record of [
      null,
      [],
      {},
      { best: -1, gold: false },
      { best: 3.5, gold: true },
      { best: 6, gold: 'yes' },
      { best: 6, gold: true, code: '<tag>' },
      ...(g.cabinet ? [] : [{ best: 6, gold: true }]),
    ]) {
      book.slots[k] = Object.assign({}, plain, { record });
      expect(() => decode(JSON.stringify(book), games)).toThrow();
    }
  }
});

test('All 14 cabinets start without shelf awards and preserve a prior record on a quiet save', () => {
  const titles = games.filter((g) => g.cabinet);
  expect(titles).toHaveLength(14);
  const book = empty();
  for (const g of titles) {
    const state = g.initial('solo');
    expect(personalBest(g.cabinet!, state)).toBeUndefined();
    const record = { best: g.id === 'rally' ? 6100 : 1, gold: true };
    const saved = checkpoint(g, { state, past: [], at: 1, record }, structuredClone(state));
    expect(saved.record).toEqual(record);
    expect(bestLabel(g.id, record)).toContain('Best');
    book.slots[slot(g.id, 'solo')] = saved;
  }
  expect(decode(JSON.stringify(book), games)).toEqual(book);
});

test('The shelf uses the fastest completed race and cannot combine Runner stamps into a medal', () => {
  const race = games.find((g) => g.id === 'rally')!;
  const s = race.initial('solo');
  s.records[1] = { time: 62.781, trace: '' };
  s.records[4] = { time: 66, trace: '' };
  expect(personalBest(race.cabinet!, s, { best: 7000, gold: false })).toEqual({ best: 6278, gold: false });
  expect(bestLabel('rally', { best: 6278, gold: false })).toBe('Best 62.78 s');
  expect(validRecord(race, { best: 40000, gold: false })).toBe(false);
  const runner = games.find((g) => g.id === 'runner')!;
  const snapshot = { ...runner.initial('solo'), goals: 3, best: [250, 300, 0] };
  expect(personalBest(runner.cabinet!, snapshot)).toEqual({ best: 300, gold: false });
});

test('A pass only counts once across difficulties and only a perfect victory gives gold', () => {
  const g = games.find((g) => g.id === 'pinewatch')!;
  const s = g.initial('solo');
  s.records[0].Normal = { lives: 8, stars: 2 };
  expect(g.valid(s, 'solo')).toBe(true);
  expect(personalBest(g.cabinet!, s)).toEqual({ best: 1, gold: false });
  s.records[0].Hard = { lives: 8, stars: 3 };
  expect(g.valid(s, 'solo')).toBe(true);
  expect(personalBest(g.cabinet!, s)).toEqual({ best: 1, gold: true });
  expect(create(g, 'solo', { state: s, past: [], at: 1 })).toMatchObject({ record: { best: 1, gold: true } });
});
