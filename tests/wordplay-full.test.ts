import { expect, test } from 'bun:test';
import { loomAccepts, loomWords } from '../src/wordplay/loom-list';
import { accepts } from '../src/wordplay/lexicon';
import { loom, loomMove, dealRacks, setup, preview, computer, finished, supply, premium, goals,
  physical, value, line, historyBound, seat, type Stitch, type Loom, type LoomAction } from '../src/wordplay/loom';
import { options } from '../src/wordplay/loom-search';
import { openingLoom, contestedLoom, wildLoom, nearWinLoom } from './wordplay-fixtures';
import { begin, advance } from './wordplay-play';

const play = (text: string, at: number, d = 1): Stitch[] => [...text].map((letter, i) => ({ at: at + d * i, letter }));
test('Loom: connectors and long extensions never change the trace list', () => {
  const words = loomWords();
  expect(words.length).toBe(169266);
  expect(words.every((w, i) => /^[A-Z]{2,15}$/.test(w) && (!i || w > words[i - 1]))).toBe(true);
  const extra = words.filter(w => w.length === 2 || w.length > 9).join('\n') + '\n';
  expect(new Bun.CryptoHasher('sha256').update(extra).digest('hex')).toBe('27f749608da201dee8a9f0235794afc0455075d8a1d287b07b72e8d8d9b937df');
  for (const w of ['IT','OF','TO','AN','AX','IN','CONNECTION','INTERSECTION']) {
    expect(loomAccepts(w)).toBe(true);
    expect(accepts(w)).toBe(false);
  }
  for (const w of ['I','QI','ZA','A!','at','XX']) expect(loomAccepts(w)).toBe(false);
});

test('Loom: full weighted supply, all four-letter starts fit the right of the flower', () => {
  const s = setup(dealRacks(() => 0));
  expect(s.board.length).toBe(225);
  expect(s.deal.length).toBe(104);
  expect(s.bag.length).toBe(90);
  expect(s.hands[0]).toHaveLength(7);
  expect(s.deal.match(/\?/g)).toHaveLength(2);
  for (let i = 0; i < 9; i++) {
    const draw = setup(dealRacks(() => i / 9));
    expect(preview(draw, play(draw.hands[0].slice(0, 4), 112)).error).toBe('');
  }
});

test('Loom: 12 turns do not end play and exchanges cannot force a pass ending', () => {
  let s = setup(dealRacks(() => 0));
  for (let i = 0; i < 12; i++) s = loomMove(s, computer(s));
  expect(s.moves.length).toBe(12);
  expect(finished(s)).toBe(false);
  for (let i = 0; i < 3; i++) s = loomMove(s, { type: 'pass' });
  const next = loomMove(s, { type: 'swap', letters: s.hands[1][0] });
  expect(next.idle).toBe(0);
  expect(loom.valid(next, 'solo')).toBe(true);
});


function follow(plies: number) {
  const { state } = nearWinLoom();
  return state.moves.slice(0, plies).reduce(advance, setup(state.deal));
}
function check(s: Loom, action: LoomAction) {
  if (action.type !== 'play') throw Error('Expected a placement');
  return preview(s, action.tiles);
}
function conserved(s: Loom) {
  const all = s.hands.join('') + s.bag + [...s.board].filter(c => c !== '.').map(physical).join('');
  expect([...all].sort()).toEqual([...supply].sort());
}

test('Loom: full rack, once-only spool, fresh multiplier, both runs and competing pattern tracks', () => {
  const start = openingLoom();
  expect(begin(3)).toEqual(start.state);
  const one = advance(start.state, start.action);
  expect(one.motifs).toEqual([1, 0]);
  expect(goals(one).map(g => g.name)).toEqual(['Lace', 'Tassel']);
  const second = follow(2), third = follow(3);
  expect(check(one, second.moves[1])).toMatchObject({
    words: ['NAIADES', 'RIBOSES'], points: [9, 9], spools: 6, bonus: 5, sweep: 22, score: 51,
  });
  expect(second.motifs).toEqual([1, 1]);
  // This plays into both shared patterns: three words and three distinct
  // vowels laid. Only Lace +7 is claimed; the other track is preserved.
  expect(check(second, third.moves[2])).toMatchObject({
    words: ['EMERGENT', 'ED', 'ME'], points: [11, 4, 1], spools: 6, bonus: 7, sweep: 22, score: 51,
  });
  expect(third.motifs).toEqual([2, 1]);
  expect(third.board[100]).toBe('m');
  expect(value(third.board[100])).toBe(0);
  expect(third.hands[0]).not.toContain('?');
  expect(loom.valid(JSON.parse(JSON.stringify(third)), 'together')).toBe(true);
  // A different legal continuation: EME includes the assigned M worth 0.
  const reuse = preview(third, play('E', 99));
  expect(reuse).toMatchObject({ words: ['EME', 'ES'], points: [2, 2], bonus: 6, score: 10 });
  expect(reuse.board[100]).toBe('m');
  const four = follow(4);
  expect(check(third, four.moves[3])).toMatchObject({ words: ['KERF', 'FED'], points: [10, 6], spools: 6 });
  // The F on a spool and the doubled E from turn three score normally now.
  const alt = preview(four, play('AS', 72, 15));
  expect(alt).toMatchObject({ error: '', words: ['AS', 'AA', 'FEDS'], points: [2, 2, 7], spools: 0 });
  const six = follow(6);
  expect(check(follow(5), six.moves[5])).toMatchObject({ spools: 12, bonus: 6 });
  for (const state of [one, second, third, four, six]) conserved(state);
});

test('Loom: no silent wildcard substitution, misassignment or forged zero-value reuse', () => {
  const s = follow(2), a = follow(3).moves[2];
  if (a.type !== 'play') throw Error();
  const literal = a.tiles.map(t => ({ ...t, letter: t.letter.toUpperCase() }));
  for (const tiles of [literal, [...a.tiles, a.tiles[0]], [{ at: 100, letter: '?' }], play('e?', 100),
    a.tiles.map(t => t.at === 100 ? { ...t, letter: 'q' } : t), play('??', 100), play('??', 113)]) {
    expect(loomMove(s, { type: 'play', tiles })).toBe(s);
  }
  const next = advance(s, a);
  expect(loom.valid({ ...next, board: next.board.toUpperCase() }, 'solo')).toBe(false);
  expect(loom.valid({ ...next, moves: [...s.moves, { ...a, tiles: literal }] }, 'solo')).toBe(false);
  expect(loom.valid({ ...next, motifs: [1, 1] }, 'solo')).toBe(false);
  expect(loom.valid({ ...next, trades: [1, 0] }, 'solo')).toBe(false);
  expect(loom.valid({ ...next, moves: Array(historyBound + 1).fill({ type: 'pass' }) }, 'solo')).toBe(false);
});

test('Loom: an intersecting stitch spends a fresh multiplier in each new word', () => {
  const state = follow(13), next = follow(14);
  expect(premium(53)).toBe('2L');
  expect(check(state, next.moves[13])).toMatchObject({ words: ['BA', 'BE', 'AR'], points: [7, 7, 2], bonus: 7, score: 23 });
  const later = follow(20), after = follow(21);
  expect(premium(136)).toBe('3L');
  expect(check(later, after.moves[20])).toMatchObject({ words: ['EF', 'NE', 'EF'], points: [10, 2, 10] });
  const { state: wild, action } = wildLoom();
  const woven = advance(wild, action);
  expect(line(woven.board, 223, 1).word).toBe('ALLAYED');
  expect(woven.board[223]).toBe('e');
  expect(check(wild, action)).toMatchObject({ score: 20, points: [15], bonus: 5 });
});

test('Loom: choices, crossings, lead changes, contested stamps, rack-out and alternate finish from a legal deal', () => {
  const { state: s, action: main } = contestedLoom();
  expect(s.score).toEqual([151, 159]);
  expect(s.bag.length).toBe(44);
  expect(check(s, main)).toMatchObject({ score: 31, words: ['STONY', 'PEWS', 'NET'], bonus: 5, spools: 6 });
  const alt = options(s).find(o => o.words[0] === 'NASTY' && o.score === 31)!;
  expect(alt.score).toBe(31);
  const branch = advance(s, { type: 'play', tiles: alt.tiles });
  const original = advance(s, main);
  expect(branch.board).not.toBe(original.board);
  expect(branch.hands[0]).not.toBe(original.hands[0]);
  expect(original.score).toEqual([182, 159]);
  expect(loom.valid(branch, 'together')).toBe(true);
  const { state, action } = nearWinLoom();
  expect(state.bag).toBe('');
  expect(state.hands[1]).toHaveLength(7);
  expect(state.score).toEqual([315, 301]);
  expect(loomMove(state, { type: 'swap', letters: 'S' })).toBe(state);
  const alternative = options(state).find(o => o.words[0] === 'SOS')!;
  const behind = advance(state, { type: 'play', tiles: alternative.tiles });
  expect(behind.score).toEqual([315, 328]);
  expect(finished(behind)).toBe(false);
  const finish = advance(state, action);
  expect(check(state, action)).toMatchObject({ score: 32, sweep: 22 });
  expect(finish.score).toEqual([310, 338]);
  expect(finish.hands[1]).toBe('');
  expect(finish.last).toContain('rack costs 5 / 0');
  expect(loom.valid(finish, 'together')).toBe(true);
  conserved(finish);
});

test('Loom: exchanges are selected, finite and independent; no reuse or history truncation', () => {
  let s = begin(3);
  for (let n = 0; n < 4; n++) {
    for (let j = 0; j < 2; j++) s = advance(s, { type: 'pass' });
    const letters = s.hands[seat(s)];
    s = advance(s, { type: 'swap', letters });
    expect(s.bag.endsWith(letters)).toBe(true);
    conserved(s);
  }
  expect(s.trades).toEqual([2, 2]);
  expect(s.idle).toBe(0);
  expect(loomMove(s, { type: 'swap', letters: s.hands[seat(s)] })).toBe(s);
  expect(loom.valid(s, 'solo')).toBe(true);
  const connected = advance(s, computer(s));
  expect(connected.trades).toEqual([0, 0]);
  expect(connected.moves.length).toBeGreaterThan(12);
  expect(loom.valid(connected, 'solo')).toBe(true);
});

test('Loom: human or CPU seat accesses only its own letters, public counts and cloth', () => {
  for (const s of [begin(3), follow(1), follow(10), follow(12), follow(23)]) {
    const player = seat(s), move = computer(s);
    const guarded = { ...s, hands: s.hands.slice(), get bag() { return { length: s.bag.length }; },
      get deal() { throw Error('Draw order'); }, get last() { throw Error('Move description'); } } as unknown as Loom;
    // Only the public remaining count is visible. A letter peek will throw.
    guarded.hands[1 - player] = new Proxy({ length: s.hands[1 - player].length }, {
      get(target, key) {
        if (key === 'length') return target.length;
        throw Error('Private hand');
      },
    }) as unknown as string;
    expect(computer(guarded)).toEqual(move);
    expect(advance(s, move)).not.toBe(s);
    expect(move.type).toBe('play');
  }
});

test('Loom: a tiny search slice must not produce a false pass; a real brick trades or passes', () => {
  const first = setup(dealRacks(() => 0));
  const hidden = { ...first, hands: ['AAAAAQZ', 'PINEAAA'] };
  const witness = options(hidden, 1);
  expect(witness).toHaveLength(1);
  expect(witness.every(c => preview(hidden, c.tiles).error === '')).toBe(true);
  const stuck = { ...first, hands: ['BCDFGHJ', 'PINEAAA'] };
  expect(computer(stuck).type).toBe('swap');
  expect(computer({ ...stuck, bag: '' })).toEqual({ type: 'pass' });
  const seed = begin(3);
  const artificial = { ...seed, hands: ['??EIRST', seed.hands[1]] };
  const reply = computer(artificial);
  expect(reply.type).toBe('play');
  expect(check(artificial, reply).error).toBe('');
});

test('Loom: the cloth consumes the last draws, plays on short and can deadlock legally without an arbitrary move limit', () => {
  let s = setup(dealRacks(() => 0)), drained = false, after = 0;
  while (!finished(s)) {
    const player = seat(s), action = computer(s);
    if (!s.bag.length) {
      if (!drained) {
        expect(s.hands.some(h => h.length < 7)).toBe(true);
        drained = true;
      }
      after++;
      if (action.type === 'pass') expect(options(s)).toEqual([]);
    }
    const next = advance(s, action);
    if (action.type === 'play') {
      expect(next.hands[player].length).toBe(Math.min(7, s.hands[player].length - action.tiles.length + s.bag.length));
      expect(next.idle).toBe(0);
    }
    conserved(next);
    s = next;
  }
  expect(after).toBeGreaterThan(4);
  expect(s.bag).toBe('');
  expect(s.idle).toBe(4);
  expect(s.hands.every(Boolean)).toBe(true);
  expect(loom.valid(s, 'solo')).toBe(true);
  expect(loomMove(s, { type: 'pass' })).toBe(s);
});

test('Loom: long replay retains every action across the entire supply and rejects a stale intermediate placement', () => {
  let s = begin(3);
  // Legally stall between scores with two passes, an exchange and another pass.
  // Trading changes future letters, so use the live search to find each play.
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 2; j++) s = advance(s, { type: 'pass' });
    const front = s.hands[seat(s)][0];
    s = advance(s, { type: 'swap', letters: front });
    s = advance(s, { type: 'pass' });
    s = advance(s, computer(s));
  }
  expect(s.moves.length).toBe(80);
  expect(s.moves[0]).toEqual({ type: 'pass' });
  expect(loom.valid(JSON.parse(JSON.stringify(s)), 'together')).toBe(true);
  const moves = s.moves.slice();
  moves[4] = { type: 'pass' };
  expect(loom.valid({ ...s, moves }, 'solo')).toBe(false);
  expect(loom.valid({ ...s, moves: [...s.moves, { type: 'swap', letters: 'A'.repeat(99999) }] }, 'solo')).toBe(false);
  expect(loom.valid({ ...s, score: [s.score[0], NaN] }, 'solo')).toBe(false);
  expect(loom.valid({ ...s, moves: [...s.moves, { type: 'play', tiles: [{ at: 112, letter: 'A'.repeat(99999) }] }] }, 'solo')).toBe(false);
});

test('Loom: late public-count endgame searches both seats even if private leaves are unreadable', () => {
  const { state } = nearWinLoom();
  const leave = state.hands[0];
  const changed = { ...state, hands: state.hands.slice() };
  changed.hands[0] = new Proxy({ length: leave.length }, {
    get(object, key) {
      if (key === 'length') return object.length;
      throw Error('No peeking even with a dry bag');
    },
  }) as unknown as string;
  expect(computer(changed)).toEqual(computer(state));
  const witness = options(state, 1);
  expect(witness).toHaveLength(1);
  expect(preview(state, witness[0].tiles).error).toBe('');
  expect(options(state).length).toBeGreaterThan(50);
});

test('Loom: declared letters and all placement coordinates are strictly bounded', () => {
  const { state } = openingLoom();
  const first = play('ROSE', 112);
  expect(preview(state, first).error).toBe('');
  const next = advance(state, { type: 'play', tiles: first });
  const malformed = [
    { at: '112', letter: 'R' }, { at: -1, letter: 'R' }, { at: 225, letter: 'R' }, { at: 112.5, letter: 'R' },
    { at: 112, letter: 'R\n' }, { at: 112, letter: '?' }, { at: 112, letter: [] }, { at: 112, letter: null },
  ];
  for (const t of malformed) {
    const a = { type: 'play', tiles: [t, ...first.slice(1)] } as unknown as LoomAction;
    expect(loomMove(state, a)).toBe(state);
    expect(loom.valid({ ...next, moves: [a] }, 'together')).toBe(false);
  }
  expect(loom.valid({ ...next, moves: [{ type: 'play', tiles: [...first, ...first] }] }, 'together')).toBe(false);
  expect(loom.valid({ ...next, board: next.board.replace('ROSE', 'ROsE') }, 'solo')).toBe(false);
  expect(loom.valid({ ...next, hands: [next.hands[0], state.hands[0]] }, 'solo')).toBe(false);
});
