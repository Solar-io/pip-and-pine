import { expect, test } from 'bun:test';
import type { Game } from '../src/contract';
import { create, step, undo, slot, empty, decode, recover, portable, HISTORY, MAX_BYTES } from '../src/library';

const fake: Game<number, number> = {
  id: 'four',
  name: 'Fixture',
  modes: ['solo', 'together'],
  rules: [],
  blurb: '',
  minutes: '',
  initial: () => 0,
  valid: (n) => Number.isInteger(n) && Number(n) >= 0 && Number(n) <= 500,
  turn: (n) => (n % 3 ? 1 : 0),
  result: (n) => (n === 500 ? 'Done' : null),
  move: (n, a) => n + a,
  cpu: () => 1,
  render: () => {},
};
function saved() {
  const b = empty();
  b.slots[slot('four', 'solo')] = step(fake, create(fake, 'solo'), 'solo', 1);
  return b;
}
test('undo covers an entire chain of computer turns and an interrupted one', () => {
  let r = create(fake, 'solo');
  for (let i = 0; i < 6; i++) {
    r = step(fake, r, 'solo', 1);
    expect(undo(r).state).toBe(i < 3 ? 0 : 3);
  }
  expect(undo(undo(r)).state).toBe(0);
});
test('two players undo only one move, including after a finish', () => {
  const r = step(fake, step(fake, create(fake, 'together'), 'together', 1), 'together', 499);
  expect(undo(r).state).toBe(1);
  expect(step(fake, r, 'together', 1)).toBe(r);
});
test('rematches carry only an opted-in record from the same saved table', () => {
  const ranked: Game<number, number> = {
    ...fake,
    restart: (previous, mode) => (mode === 'solo' ? previous + 1 : 0),
  };
  const previous = { state: 12, past: [9], at: 1 };
  expect(create(ranked, 'solo').state).toBe(0);
  expect(create(ranked, 'solo', previous)).toMatchObject({ state: 13, past: [] });
  expect(create(ranked, 'together', previous).state).toBe(0);
  expect(create(fake, 'solo', previous).state).toBe(0);
  expect(previous).toEqual({ state: 12, past: [9], at: 1 });
});
test('private hands never retain history', () => {
  const r = step({ ...fake, privateHands: true }, create(fake, 'together'), 'together', 1);
  expect(undo(r)).toBe(r);
});
test('undo snapshots are bounded and illegal inputs do not consume them', () => {
  let r = create(fake, 'together');
  for (let i = 0; i < 100; i++) r = step(fake, r, 'together', 1);
  expect(r.past.length).toBe(HISTORY);
  expect(step(fake, r, 'together', 0)).toBe(r);
});
test('export, clear, import restores both slots, history and mode', () => {
  const b = saved();
  b.mode = 'together';
  b.slots[slot('four', 'together')] = create(fake, 'together');
  const text = JSON.stringify(b);
  let reloaded = empty();
  expect(reloaded.slots).toEqual({});
  reloaded = decode(text, [fake]);
  expect(reloaded).toEqual(b);
});
test('rejects malformed backups, unknown slots, poisoned history and invalid state', () => {
  const b = saved(),
    r = b.slots['solo:four'];
  for (const obj of [
    null,
    [],
    {},
    { ...b, format: 'v2' },
    { ...b, mode: 'weird' },
    { ...b, slots: { 'solo:four:more': r } },
    ...[
      { ...r, past: [1] },
      { ...r, past: [0, 500] },
      { ...r, state: '3' },
      { ...r, past: Array(41).fill(0) },
      { ...r, at: -1 },
      null,
    ].map((x) => ({ ...b, slots: { 'solo:four': x } })),
  ]) {
    expect(() => decode(JSON.stringify(obj), [fake])).toThrow();
  }
  expect(() => decode(' '.repeat(MAX_BYTES) + JSON.stringify(b), [fake])).toThrow();
  expect(() => decode(JSON.stringify(b), [{ ...fake, privateHands: true }])).toThrow();
});


test('local recovery isolates a throwing validator and only names catalog entries', () => {
  const b = saved();
  const r = b.slots['solo:four'];
  b.slots['together:four'] = { ...r, state: 50 };
  b.slots['solo:<img onerror=alert(1)>'] = r;
  const game = { ...fake, valid(n: unknown) { if (n === 50) throw Error('bad state'); return fake.valid(n, 'solo'); } };
  const text = JSON.stringify(b);
  const { book, skipped } = recover(text, [game]);
  expect(skipped).toEqual(['Fixture (Together)', 'Unknown game']);
  expect(book.slots).toEqual({ 'solo:four': r });
  expect(() => decode(text, [game])).toThrow();
});

test('local recovery skips poisoned history without accepting broken envelopes', () => {
  const b = saved();
  b.mode = 'together';
  b.slots['together:four'] = { ...b.slots['solo:four'], past: [500] };
  const r = recover(JSON.stringify(b), [fake]);
  expect(r.book.mode).toBe('together');
  expect(r.skipped).toEqual(['Fixture (Together)']);
  expect(Object.keys(r.book.slots)).toEqual(['solo:four']);
  for (const text of ['null', 'not json', JSON.stringify({ ...b, format: 'v2' }), ' '.repeat(MAX_BYTES) + JSON.stringify(b)])
    expect(() => recover(text, [fake])).toThrow();
});

test('portable backups count UTF-8 bytes and the review wrapper, dropping only undo when necessary', () => {
  const b = saved();
  const r = b.slots['solo:four'];
  r.past = ['☀'.repeat(700000)];
  const copy = portable(b)!;
  expect(decode(copy.backup, [fake]).slots['solo:four']).toEqual({ ...r, past: [] });
  expect(r.past).toHaveLength(1);
  r.past = [];
  r.state = '';
  r.state = 'a'.repeat(MAX_BYTES - JSON.stringify(b).length);
  expect(portable(b)?.text.length).toBe(MAX_BYTES);
  expect(portable(b, true)).toBeNull();
  r.state += 'a';
  expect(portable(b)).toBeNull();
});
