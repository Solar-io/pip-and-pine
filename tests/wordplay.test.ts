import { expect, test } from 'bun:test';
import { decode, empty } from '../src/library';
import { wordplay } from '../src/wordplay';
import { accepts, vocabulary } from '../src/wordplay/lexicon';
import { dewdrop, dewMove, dewScore, duration, solutions, spell, trailError, type Dew } from '../src/wordplay/dew';
import { computer, dealRacks, finished, loom, loomMove, preview, setup, type Loom, type LoomAction } from '../src/wordplay/loom';
import { nearWinLoom } from './wordplay-fixtures';

const start = () => setup(dealRacks(() => 0));
const play = (letters: string, at = 110, dir = 1): LoomAction => ({
  type: 'play', tiles: [...letters].map((letter, i) => ({ at: at + i * dir, letter })),
});
const pine = play('PINE');
const board = 'PINEPINESTARLEAF';
const ready = (): Dew => ({ ...dewdrop.initial('solo'), board });
function backup(id: string, state: Dew | Loom, mode: 'solo' | 'together') {
  const book = empty();
  book.mode = mode;
  book.slots[`${mode}:${id}`] = { state, at: 1, past: [] };
  const text = JSON.stringify(book);
  expect(decode(text, wordplay)).toEqual(book);
}

test('Words listings and bundled vocabulary: exact offline matches only', () => {
  expect(wordplay.map(g => g.id)).toEqual(['dewdrop', 'loom']);
  expect(wordplay.every(g => g.noUndo)).toBe(true);
  expect(loom.privateHands).toBe(true);
  expect(dewdrop.modes).toEqual(['solo']);
  const words = vocabulary();
  expect(words.length).toBe(105636);
  expect(words.every((w, i) => /^[A-Z]{3,9}$/.test(w) && (!i || w > words[i - 1]))).toBe(true);
  for (const w of ['PINE', 'ROSES', 'WEAVING', 'BUTTERFLY', 'ZYGOTE']) expect(accepts(w)).toBe(true);
  for (const w of ['AX', 'pine', 'PINE!', 'QZX', 'BUTTERFLYS']) expect(accepts(w)).toBe(false);
});

test('Dewdrop: a bonus moves only after a distinct legal spelling, even on another path', () => {
  const s = dewMove(ready(), { type: 'start' });
  const path = [0, 1, 2, 3];
  const one = dewMove(s, { type: 'word', path, left: 100_000 });
  path.pop();
  expect(dewScore(one)).toBe(5);
  expect(s.finds).toEqual([]);
  expect(dewMove(one, { type: 'word', path: [4, 5, 6, 7], left: 90_000 })).toBe(one);
  const two = dewMove(one, { type: 'word', path: [8, 9, 10, 11], left: 90_000 });
  expect(dewScore(two)).toBe(10);
  expect(dewMove(two, { type: 'word', path: [0, 1, 2], left: 91_000 })).toBe(two);
  backup('dewdrop', two, 'solo');
});

test('Dewdrop: no reuse, wrapping, jumps, short trails, fake spelling or invalid checkpoint', () => {
  const s = dewMove(ready(), { type: 'start' });
  for (const path of [[0, 1], [0, 1, 0], [0, 2, 3], [3, 4, 5], [0, 1, 5], [0, -1, 3], [1.1, 2, 3], [0, 1, 17]]) {
    expect(dewMove(s, { type: 'word', path, left: 1 })).toBe(s);
    expect(dewdrop.valid({ ...s, finds: [path] }, 'solo')).toBe(false);
  }
  for (const bad of [null, [], {}]) expect(dewdrop.valid(bad, 'solo')).toBe(false);
  for (const bad of [{ board: 'PINE' }, { board: '<svg>'.repeat(4) }, { left: -1 }, { left: 0 },
    { left: 1.25 }, { left: duration + 1 }, { finds: [null] }, { finds: [[0, 1, 2], [4, 5, 6]] }, { phase: 'no' }])
    expect(dewdrop.valid(bad && { ...s, ...bad }, 'solo')).toBe(false);
  expect(dewdrop.valid(ready(), 'together')).toBe(false);
  expect(dewdrop.valid({ ...ready(), finds: [[0, 1, 2]] }, 'solo')).toBe(false);
});

test('Dewdrop: checkpoints never add time; practice, expiration and finish are final', () => {
  const s = dewMove(ready(), { type: 'start' });
  const paused = dewMove(s, { type: 'pause', left: 417 });
  expect(paused.phase).toBe('paused');
  expect(dewMove(paused, { type: 'word', path: [0, 1, 2], left: 300 })).toBe(paused);
  backup('dewdrop', paused, 'solo');
  const resumed = dewMove(paused, { type: 'start' });
  expect(resumed.left).toBe(417);
  expect(dewMove(resumed, { type: 'pause', left: 418 })).toBe(resumed);
  const over = dewMove(resumed, { type: 'expire', left: 0 });
  expect(dewdrop.result(over, 'solo')).toContain('0 points');
  expect(dewMove(over, { type: 'start' })).toBe(over);
  backup('dewdrop', over, 'solo');
  const practice = dewMove(ready(), { type: 'practice' });
  expect(dewMove(practice, { type: 'expire', left: 0 })).toBe(practice);
  expect(dewMove(practice, { type: 'pause', left: 300 })).toBe(practice);
  const find = dewMove(practice, { type: 'word', path: [0, 1, 2], left: duration });
  expect(dewdrop.result(dewMove(find, { type: 'finish' }), 'solo')).toContain('4 points');
  backup('dewdrop', find, 'solo');
});

test('Dewdrop: every deal has a real opening and every missed-word example traces legally', () => {
  for (let i = 0; i < 10; i++) {
    const s = dewdrop.initial('solo');
    const all = solutions(s.board);
    expect(all.has(s.board.slice(0, 4))).toBe(true);
    for (const [word, path] of all) {
      expect(spell(s.board, path)).toBe(word);
      expect(trailError(s.board, path, new Set())).toBe('');
    }
  }
});

test('Loom: independent opening seeds vary, all 81 pairs conserve the same physical inventory', () => {
  const hands = new Set<string>();
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
    let draw = 0;
    const state = setup(dealRacks(() => (draw++ === 0 ? i : j) / 9));
    expect(loom.valid(state, 'together')).toBe(true);
    hands.add(state.hands.map(h => h.slice(0, 4)).join('-'));
  }
  expect(hands.size).toBe(81);
  expect(hands.has('PINE-PINE')).toBe(true);
});

test('Loom: center, gaps, ownership, wrapping and bad perpendicular words reject the whole turn', () => {
  const s = start();
  for (const a of [play('PIN', 0), play('PPN'), play('PNT'), play('PINE', 223), play('PINE', 118),
    { type: 'play', tiles: [{ at: 110, letter: 'P' }, { at: 112, letter: 'I' }, { at: 113, letter: 'N' }] },
    { type: 'play', tiles: [{ at: 111, letter: 'P' }, { at: 112, letter: 'I' }, { at: 127, letter: 'N' }] },
    { type: 'play', tiles: [{ at: 112, letter: 'P' }, { at: 112, letter: 'I' }] },
    { type: 'swap', letters: 'PP' }, { type: 'swap', letters: '' }, { type: 'swap', letters: 'Z' },
  ] as LoomAction[]) expect(loomMove(s, a)).toBe(s);
  const woven = loomMove(s, pine);
  expect(woven.score).toEqual([6, 0]);
  expect(s.score).toEqual([0, 0]);
  expect(woven.hands[0]).toBe(s.hands[0].slice(4) + s.bag.slice(0, 4));
  for (const a of [play('PIN', 0), play('PIN', 110), play('PIN', 95), play('PIN', 125)])
    expect(loomMove(woven, a)).toBe(woven);
  const crosses = play('PI', 95);
  if (crosses.type === 'play') expect(preview(woven, crosses.tiles).error).toContain('PP');
});

test('Loom: parallel placement scores both crossings and the main word; exchange draws before returns', () => {
  const s = loomMove(start(), pine);
  const a = play('IN', 125);
  if (a.type !== 'play') throw Error();
  expect(preview(s, a.tiles)).toMatchObject({ words: ['IN', 'PI', 'IN'], points: [2, 4, 2], score: 8, bonus: 0 });
  const woven = loomMove(s, a);
  expect(woven.score).toEqual([6, 8]);
  const letters = woven.hands[0].slice(0, 2);
  const next = loomMove(woven, { type: 'swap', letters });
  expect(next.bag).toBe(woven.bag.slice(2) + letters);
  expect(next.hands[0]).toBe(woven.hands[0].slice(2) + woven.bag.slice(0, 2));
  expect(loom.turn(next)).toBe(1);
  backup('loom', next, 'together');
});

test('Loom: replay rejects forged points, hand, draw, history, nested placement and postgame edits', () => {
  const s = loomMove(start(), pine);
  for (const bad of [null, {}, [], { ...s, score: [99, 0] }, { ...s, hands: ['AAAAAA', 'PINEST'] },
    { ...s, bag: s.bag.slice(1) }, { ...s, board: '.'.repeat(81) }, { ...s, idle: 1 }, { ...s, last: 'forged' },
    { ...s, deal: 'AAAAAA' + s.deal.slice(6) }, { ...s, moves: [null] }, { ...s, moves: [pine, pine] },
    { ...s, moves: [{ type: 'play', tiles: [null] }] }, { ...s, moves: [{ type: 'pass' }] }])
    expect(loom.valid(bad, 'together')).toBe(false);
  let state = start();
  for (let i = 0; i < 4; i++) state = loomMove(state, { type: 'pass' });
  expect(loom.result(state, 'solo')).toContain('Tie');
  expect(state.score).toEqual([-9, -9]);
  expect(loomMove(state, pine)).toBe(state);
  expect(loom.valid({ ...state, moves: [...state.moves, pine] }, 'solo')).toBe(false);
  backup('loom', state, 'solo');
});

test('Loom: CPU plays legal connected words after the human opener and continues past twelve turns', () => {
  let s = loomMove(start(), pine);
  expect(loom.turn(s)).toBe(1);
  expect(loom.cpu!(s).type).toBe('play');
  while (!finished(s)) {
    const before = JSON.stringify(s);
    const next = loomMove(s, computer(s));
    expect(next).not.toBe(s);
    expect(JSON.stringify(s)).toBe(before);
    expect(loom.valid(JSON.parse(JSON.stringify(next)), 'solo')).toBe(true);
    expect(loomMove(JSON.parse(before), next.moves.at(-1)!)).toEqual(next);
    s = next;
  }
  expect(s.moves.length).toBeGreaterThan(12);
  expect(loom.result(s, 'solo')).toContain('You');
  expect(s.bag).toBe('');
});

test('Loom: Together comeback and final response survive the real backup decoder', () => {
  const { state, action } = nearWinLoom();
  expect(loom.result(state, 'together')).toBeNull();
  expect(loom.turn(state)).toBe(1);
  expect(state.score).toEqual([315, 301]);
  backup('loom', state, 'together');
  const end = loomMove(state, action);
  expect(loom.result(end, 'together')).toBe('Player 2 wins · Player 1 310 · Player 2 338');
  expect(loomMove(end, { type: 'pass' })).toBe(end);
  backup('loom', end, 'together');
});
