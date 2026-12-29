import { expect, test } from 'bun:test';
import { deck } from '../src/deck';
import { type FreeCell, freecell, legal } from '../src/deck/freecell';
import { type Hill, type HillMove, position, pyramid, tripeaks } from '../src/deck/hills';
import { blackjack, round, value } from '../src/deck/blackjack';
import { create, decode, empty, step as dispatch, undo } from '../src/library';
import { pairs } from '../src/deck/memory';
import type { Game, Mode } from '../src/contract';

const full = Array.from({ length: 52 }, (_, i) => i);
const rest = (used: number[]) => full.filter(c => !used.includes(c));
const json = <T>(s: T): T => JSON.parse(JSON.stringify(s));
function step<S, A>(g: Game<S, A>, state: S, action: A, mode: Mode = 'solo') {
  const copy = json(state);
  const next = g.move(state, action);
  expect(state).toEqual(copy);
  expect(next).not.toBe(state);
  expect(g.valid(json(next), mode)).toBe(true);
  return next;
}

test('Deck catalog, keyboard instructions, mode boundaries and JSON shapes', () => {
  expect(deck.map(g => [g.id, g.name, g.modes, !!g.noUndo])).toEqual([
    ['freecell', 'FreeCell', ['solo'], false], ['pyramid', 'Pyramid', ['solo'], false],
    ['tripeaks', 'Tri Peaks', ['solo'], false], ['blackjack', 'Blackjack', ['solo'], true],
    ['pairs', 'Memory', ['solo', 'together'], true]
  ]);
  for (const g of deck) {
    expect(g.pitch).toBeTruthy();
    expect(g.blurb.length).toBeLessThanOrEqual(80);
    expect(g.rules.join(' ')).toContain('Keyboard');
    for (const mode of g.modes) {
      const s = json(g.initial(mode));
      expect(g.valid(s, mode)).toBe(true);
      expect(g.valid(s, mode === 'solo' ? 'together' : 'solo')).toBe(false);
      expect(g.result(s, mode)).toBeNull();
      expect(g.turn(s)).toBe(0);
      for (const bad of [null, undefined, '0', -1, 1.3, [], {}, { type: 'draw' }]) {
        expect(g.move(s, bad)).toBe(s);
        expect(g.valid(bad, mode)).toBe(false);
      }
      const extra = Object.assign(json(s), { extraneous: 1 });
      expect(g.valid(extra, mode)).toBe(false);
      if (s.deal) {
        for (const bad of [null, 52, -1, '1', s.deal[1], false, [], {}]) {
          const changed = json(s);
          changed.deal[0] = bad;
          expect(g.valid(changed, mode)).toBe(false);
        }
      }
    }
  }
});

const slots = (): FreeCell => Array.from({ length: 16 }, () => []);
test('FreeCell alternating runs use only spare cells and spare non-destination columns', () => {
  const s = slots();
  s[0] = [6, 18, 4, 16]; // black 7, red 6, black 5, red 4
  s[1] = [20];
  s[8] = [2]; s[9] = [8]; s[10] = [26];
  const remaining = rest(s.flat());
  for (let i = 2; i < 7; i++) s[i] = remaining.splice(0, 7);
  s[2].unshift(...remaining);
  expect(freecell.valid(s, 'solo')).toBe(true);
  const run = { from: 0, count: 4, to: 1 };
  expect(legal(s, run)).toBe(true);
  expect(legal(s, { ...run, to: 7 })).toBe(false);
  expect(legal(s, { ...run, to: 11 })).toBe(false);
  expect(legal(s, { ...run, count: 3 })).toBe(false);
  expect(legal(s, { ...run, count: 2, to: 7 })).toBe(true);
  expect(legal(s, { ...run, count: 0 })).toBe(false);
  expect(legal(s, { ...run, from: -1 })).toBe(false);
  expect(legal(s, { ...run, from: 0, to: 0 })).toBe(false);
  expect(freecell.move(s, 'finish')).toBe(s);
  const next = step(freecell, s, run);
  expect(next[1]).toEqual([20, 6, 18, 4, 16]);
  expect(next[0]).toEqual([]);
  expect(freecell.move(next, { from: 1, count: 5, to: 0 })).toBe(next);
  const parked = step(freecell, next, { from: 1, count: 1, to: 11 });
  expect(parked[11]).toEqual([16]);
  expect(freecell.move(parked, { from: 11, count: 1, to: 8 })).toBe(parked);
});

test('FreeCell forced finish, foundation order, blocked layout and invalid saves', () => {
  const s = slots();
  for (let i = 0; i < 4; i++) s[i] = full.slice(13 * i, 13 * i + 13).reverse();
  expect(freecell.move(s, { from: 0, count: 1, to: 13 })).toBe(s);
  const next = step(freecell, s, { from: 0, count: 1, to: 12 });
  expect(freecell.move(next, { from: 12, count: 1, to: 8 })).toBe(next);
  const won = step(freecell, next, 'finish');
  expect(freecell.result(won, 'solo')).toContain('home');
  expect(freecell.move(won, 'finish')).toBe(won);
  const wrong = json(won);
  wrong[12].reverse();
  expect(freecell.valid(wrong, 'solo')).toBe(false);
  const duplicate = json(s);
  duplicate[1][0] = duplicate[0][0];
  expect(freecell.valid(duplicate, 'solo')).toBe(false);
  const blocked = slots();
  const ends = full.slice(1, 13);
  rest(ends).forEach((card, i) => blocked[i % 8].push(card));
  ends.forEach((card, i) => blocked[i].push(card));
  expect(freecell.valid(blocked, 'solo')).toBe(true);
  expect(freecell.result(blocked, 'solo')).toContain('No moves');
});

function hill(start: number[]): Hill { return { deal: [...start, ...rest(start)], plays: [] }; }

for (const game of [pyramid, tripeaks]) {
  test(`${game.name} resumes an old slot and keeps draw and play history through backup`, () => {
    const key = `solo:${game.id}`;
    const book = empty();
    const old = { state: hill([]), past: [], at: 1 };
    // Draw a three in Tri Peaks so the two at index 27 can follow it.
    [old.state.deal[28], old.state.deal[29]] = [29, 28];
    book.slots[key] = old;
    const resumed = decode(JSON.stringify(book), deck).slots[key];
    expect(resumed).toEqual(old);
    expect(undo(resumed)).toBe(resumed);
    const drawn = dispatch(game, resumed, 'solo', 'draw');
    expect(drawn.past).toEqual([old.state]);
    const play = game === pyramid ? [26, 24] : [27];
    const played = dispatch(game, drawn, 'solo', play);
    expect(played.past).toEqual([old.state, drawn.state]);
    book.slots[key] = played;
    const saved = decode(JSON.stringify(book), deck).slots[key];
    expect(undo(saved).state).toEqual(drawn.state);
    expect(undo(undo(saved)).state).toEqual(old.state);
    book.slots[key].past[0] = { ...old.state, plays: [[0]] };
    expect(() => decode(JSON.stringify(book), deck)).toThrow();
  });
}

test('Pyramid needs two uncovered children; kings alone; waste can uncover earlier draws', () => {
  const start = full.slice();
  [start[21], start[0]] = [0, 21];
  [start[22], start[11]] = [11, 22];
  [start[23], start[12]] = [12, 23];
  const s = hill(start);
  for (const a of [[20], [21], [21, 21], [21, 23], [21, 22, 23], [23, 21], [28], [-1], [52]]) {
    expect(pyramid.move(s, a)).toBe(s);
    expect(pyramid.valid({ ...s, plays: [a] }, 'solo')).toBe(false);
  }
  const king = step(pyramid, s, [23]);
  expect(position(king, true)!.open).not.toContain(16);
  const paired = step(pyramid, king, [21, 22]);
  expect(position(paired, true)!.open).toContain(15);
  expect(position(paired, true)!.open).toContain(16);
  [start[29], start[24]] = [start[24], start[29]];
  const draw = step(pyramid, step(pyramid, hill(start), 'draw'), 'draw');
  expect(pyramid.move(draw, [28, 29])).toBe(draw);
  const pair = step(pyramid, draw, [29, 21]);
  expect(position(pair, true)!.last).toBe(28);
});

test('Pyramid and Tri Peaks both clear completely and reject extra actions in saves', () => {
  const suitsUsed = Array(13).fill(0);
  function card(r: number) { return r - 1 + 13 * suitsUsed[r - 1]++; }
  const table = [card(13)];
  for (let i = 0; i < 13; i++) table.push(card(i % 6 + 1), card(12 - i % 6));
  table.push(card(13));
  let p = step(pyramid, hill(table), [27]);
  for (let i = 26; i > 0; i -= 2) p = step(pyramid, p, [i, i - 1]);
  p = step(pyramid, p, [0]);
  let t = hill([]);
  for (let i = 27; i >= 0; i--) t = step(tripeaks, t, [i]);
  for (const [game, s] of [[pyramid, p], [tripeaks, t]] as const) {
    expect(game.result(s, 'solo')).toContain('cleared');
    expect(game.move(s, 'draw')).toBe(s);
    expect(game.valid({ ...s, plays: [...s.plays, 'draw'] }, 'solo')).toBe(false);
  }
});

test('Tri Peaks joins the valleys, wraps through ace, rejects covered cards and has no redeal', () => {
  const s = hill([]);
  expect(position(s, false)!.layout[11].below).toEqual([20, 21]);
  expect(position(s, false)!.layout[12].below).toEqual([21, 22]);
  for (const a of [[17], [20, 21], [28], [23], []]) expect(tripeaks.move(s, a)).toBe(s);
  let t = step(tripeaks, step(tripeaks, s, [27]), [26]);
  t = step(tripeaks, t, [25]); // ace to king
  expect(position(t, false)!.open).toContain(17);
  expect(tripeaks.move(t, [26])).toBe(t);
  for (const game of [pyramid, tripeaks]) {
    let state = game.initial('solo');
    for (let n = 0; n < (game === pyramid ? 24 : 23); n++) state = step(game, state, 'draw');
    expect(game.move(state, 'draw')).toBe(state);
    expect(game.valid({ ...state, plays: [...state.plays, 'draw'] }, 'solo')).toBe(false);
    for (const a of [null, {}, 1, [null], [[1]], ['1'], 'skip', '']) {
      expect(game.valid({ ...state, plays: [a] }, 'solo')).toBe(false);
    }
  }
});

test('Both hills lose when the deck runs out with no playable card', () => {
  for (const g of [pyramid, tripeaks]) {
    const deal = full.slice();
    // Pyramid: sevens through queens cannot pair with each other. Tri Peaks:
    // expose a four against six through king, ace and two.
    const changes = g === pyramid ? [[21, 6], [22, 7], [23, 8], [24, 9], [25, 10], [26, 11], [27, 19], [51, 20]] : [[51, 3]];
    for (const [i, j] of changes) [deal[i], deal[j]] = [deal[j], deal[i]];
    const ending = { deal, plays: Array(g === pyramid ? 24 : 23).fill('draw') };
    expect(g.valid(ending, 'solo')).toBe(true);
    expect(g.result(ending, 'solo')).toContain('No moves');
    expect(g.move(ending, 'draw')).toBe(ending);
  }
});

test('One-pass hillside games stop when draws and all plays are exhausted', () => {
  for (const g of [pyramid, tripeaks]) {
    let s = hill([]);
    for (let n = 0; n < 55 && !g.result(s, 'solo'); n++) {
      const p = position(s, g === pyramid)!;
      let play: HillMove = 'draw';
      for (const i of p.playable) {
        if (p.legal([i])) { play = [i]; break; }
        play = [i, p.open.find(j => p.legal([i, j]))!];
      }
      s = step(g, s, play);
    }
    expect(g.result(s, 'solo')).not.toBeNull();
    expect(g.move(s, 'draw')).toBe(s);
  }
});

const hand = (...opening: number[]) => ({ deal: [...opening, ...rest(opening)], hits: 0, stood: false });
const stake = (chips: number, bet: number, ...opening: number[]) => ({
  version: 2 as const, chips, hand: { ...hand(...opening), bet, doubled: false }
});
function resume(state: unknown) {
  const book = empty();
  book.slots['solo:blackjack'] = { at: 1, state, past: [] };
  return decode(JSON.stringify(book), [blackjack]).slots['solo:blackjack'].state;
}

test('Blackjack starts with 20 chips each and requires a covered wager before dealing', () => {
  const start = blackjack.initial('solo');
  expect(start).toEqual({ version: 2, chips: 20, hand: null });
  for (const a of ['hit', 'stand', 'double', 'next', 3, 0, 21, '5', null, {}] as any[])
    expect(blackjack.move(start, a)).toBe(start);
  for (const a of [1, 2, 5, 'max'] as const) {
    const live = step(blackjack, start, a);
    expect(live).toMatchObject({ chips: 20, hand: { bet: a === 'max' ? 20 : a, hits: 0, stood: false, doubled: false } });
    expect(blackjack.result(live, 'solo')).toBeNull();
    expect(blackjack.move(live, 2)).toBe(live);
    expect(blackjack.move(live, 'next')).toBe(live);
  }
  for (const chips of [3, 37]) {
    const short = { version: 2 as const, chips, hand: null };
    expect(blackjack.move(short, 5)).toBe(short);
    expect(step(blackjack, short, 'max')).toMatchObject({ hand: { bet: 3 } });
  }
});

test('Blackjack settles once across backup and Next hand, including pushes and naturals', () => {
  for (const [opening, chips] of [
    [[0, 7, 12, 2, 9], 25], // natural beats a dealer who could draw to 21
    [[0, 13, 9, 22], 20], [[9, 8, 7, 6, 1], 20], [[9, 8, 5, 6, 1], 15], [[9, 8, 7, 6, 10], 25]
  ] as const) {
    const settled = step(blackjack, stake(20, 5, ...opening), 'stand');
    expect(blackjack.result(settled, 'solo')).toBeNull();
    expect(blackjack.move(settled, 'stand')).toBe(settled);
    expect(blackjack.move(settled, 'double')).toBe(settled);
    const saved = resume(settled) as typeof settled;
    expect(saved).toEqual(settled);
    const next = step(blackjack, saved, 'next');
    expect(next).toEqual({ version: 2, chips, hand: null });
    expect(blackjack.move(next, 'next')).toBe(next);
  }
  const drawn = step(blackjack, stake(20, 1, 9, 13, 4, 22, 5), 'hit');
  expect(blackjack.move(drawn, 'hit')).toBe(drawn);
  expect(step(blackjack, step(blackjack, drawn, 'stand'), 'next')).toMatchObject({ chips: 19 });
});

test('Blackjack double draws exactly once, uses both stacks and ends only at bankruptcy', () => {
  const opening = [4, 9, 5, 7, 10]; // 11 draws a jack against 18
  for (const chips of [9, 31]) {
    const short = stake(chips, 5, ...opening);
    expect(blackjack.move(short, 'double')).toBe(short);
  }
  const full = stake(20, 5, 0, 7, 12, 2);
  expect(blackjack.move(full, 'double')).toBe(full);
  const live = stake(20, 5, 1, 9, 2, 7, 3);
  const hit = step(blackjack, live, 'hit');
  expect(blackjack.move(hit, 'double')).toBe(hit);
  const win = step(blackjack, stake(20, 5, ...opening), 'double');
  expect(win).toMatchObject({ hand: { hits: 1, doubled: true, stood: true } });
  expect(step(blackjack, win, 'next')).toMatchObject({ chips: 30 });
  const bust = step(blackjack, stake(20, 5, 9, 0, 8, 3, 11), 'double');
  expect(step(blackjack, bust, 'next')).toMatchObject({ chips: 10 });
  for (const [state, move, winner] of [
    [stake(30, 5, ...opening), 'double', 'You win'], [stake(39, 1, 0, 7, 12, 2), 'stand', 'You win'],
    [stake(1, 1, 9, 0, 8, 3, 11), 'hit', 'Dealer wins'], [stake(10, 5, 9, 0, 8, 3, 11), 'double', 'Dealer wins']
  ] as const) {
    const final = step(blackjack, state, move);
    expect(blackjack.result(resume(final) as typeof final, 'solo')).toContain(winner);
    expect(blackjack.move(final, 'next')).toBe(final);
    expect(create(blackjack, 'solo', { state: final, past: [], at: 1 }).state).toEqual(blackjack.initial('solo'));
  }
  const tie = dispatch(blackjack, { state: stake(20, 20, 0, 13, 9, 22), past: [], at: 1 }, 'solo', 'stand');
  expect(tie.past).toEqual([]);
  expect(dispatch(blackjack, tie, 'solo', 'next').state).toEqual(blackjack.initial('solo'));
});

test('Blackjack rejects malformed tagged saves and preserves exact 0.9.2 live and finished saves', () => {
  const active = hand(9, 0, 8, 3, 11);
  expect(resume(active)).toEqual(active);
  const bust = step(blackjack, active, 'hit');
  expect(resume(bust)).toEqual(bust);
  expect(blackjack.result(bust, 'solo')).toContain('Bust');
  expect(blackjack.move(active, 'double')).toBe(active);
  expect(blackjack.move(bust, 'next')).toBe(bust);
  const live = stake(20, 5, 9, 0, 8, 3, 11);
  for (const bad of [
    { ...active, version: 2 }, { ...active, version: 1 }, { ...live, version: '2' }, { ...live, version: 3 },
    { ...live, payout: 10 }, { ...live, hand: active }, { ...live, hand: false }, { ...live, hand: { ...live.hand, paid: true } },
    ...[0, 40, -1, 1.5, '20', 36].map(chips => ({ ...live, chips })),
    ...[{ bet: 0 }, { bet: 6 }, { bet: 21 }, { bet: '1' }, { doubled: 1 }, { doubled: true }, { hits: 2 },
      { hits: 1, stood: true }, { deal: Array(52).fill(0) }, { stood: 0 }].map(change => ({ ...live, hand: { ...live.hand, ...change } })),
    { ...stake(31, 5, 4, 9, 5, 7, 10), hand: { ...hand(4, 9, 5, 7, 10), bet: 5, hits: 1, stood: true, doubled: true } },
    { ...live, hand: { ...hand(4, 9, 5, 7, 10), bet: 5, hits: 1, stood: false, doubled: true } }
  ]) {
    expect(blackjack.valid(bad, 'solo')).toBe(false);
    expect(() => resume(bad)).toThrow();
  }
});
test('Blackjack soft aces, live hole card, natural priority, push, bust, dealer hits and stands on soft 17', () => {
  function legacy(s: ReturnType<typeof hand>, move: 'hit' | 'stand') {
    const next = step(blackjack, s, move);
    if ('version' in next) throw Error('Legacy hand changed format');
    return next;
  }
  expect(value([0, 13, 8])).toEqual({ total: 21, soft: true });
  expect(value([0, 13, 9])).toEqual({ total: 12, soft: false });
  const natural = hand(0, 7, 12, 2, 9);
  expect(round(natural).dealer).toEqual([7]);
  expect(blackjack.move(natural, 'hit')).toBe(natural);
  expect(round(legacy(natural, 'stand')).result).toContain('Blackjack');
  const reveal = (...cards: number[]) => round(legacy(hand(...cards), 'stand'));
  expect(reveal(0, 13, 9, 22).result).toContain('Tie');
  expect(reveal(9, 0, 7, 5, 1).dealer).toEqual([0, 5]);
  expect(reveal(9, 8, 7, 6, 10).result).toContain('bust');
  expect(reveal(9, 8, 7, 6, 1).result).toContain('Tie');
  expect(reveal(9, 8, 5, 6, 1).result).toContain('Dealer wins');
  const drawn = legacy(hand(9, 13, 4, 22, 5), 'hit');
  expect(round(legacy(drawn, 'stand')).result).toContain('Dealer blackjack');
  expect(blackjack.valid({ ...drawn, hits: 2 }, 'solo')).toBe(false);
  const bust = legacy(hand(9, 0, 8, 3, 11), 'hit');
  expect(round(bust).result).toContain('Bust');
  expect(blackjack.move(bust, 'stand')).toBe(bust);
  expect(blackjack.valid({ ...bust, stood: true }, 'solo')).toBe(false);
});

const memory = (mode: Mode) => ({ ...pairs.initial(mode), deal: [...full.slice(0, 8), ...full.slice(13, 21)] });
test('Memory holds a miss until it turns back, changes seats only then, retains matches and ends tied', () => {
  const m = 'together';
  let s = memory(m);
  const play = (a: number | 'continue') => { s = step(pairs, s, a, m); };
  play(0);
  expect(pairs.move(s, 0)).toBe(s);
  expect(pairs.move(s, 'continue')).toBe(s);
  play(1);
  expect(pairs.turn(s)).toBe(0);
  expect(pairs.move(s, 2)).toBe(s);
  play('continue');
  expect(pairs.turn(s)).toBe(1);
  for (let i = 0; i < 4; i++) { play(i); play(i + 8); }
  expect(pairs.move(s, 0)).toBe(s);
  expect(pairs.turn(s)).toBe(1);
  play(4); play(5); play('continue');
  expect(pairs.turn(s)).toBe(0);
  for (let i = 4; i < 8; i++) { play(i + 8); play(i); }
  expect(pairs.result(s, m)).toContain('Tie');
  expect(pairs.move(s, 7)).toBe(s);
  expect(pairs.valid({ ...s, tries: 7 }, m)).toBe(false);
  expect(pairs.valid({ ...s, up: [0] }, m)).toBe(false);
});

test('Memory solo and together endgames, bad owner and impossible face-up saves', () => {
  for (const m of pairs.modes) {
    let s = memory(m);
    for (const up of [[1, 1], [0, 8], [16], [-1], [0, 1, 2]]) expect(pairs.valid({ ...s, tries: 1, up }, m)).toBe(false);
    const malformed = { ...s, found: [1, ...s.found.slice(1)], tries: 1 };
    expect(pairs.valid(malformed, m)).toBe(false);
    for (let i = 0; i < 8; i++) {
      s = step(pairs, step(pairs, s, i, m), i + 8, m);
      expect(pairs.turn(s)).toBe(0);
    }
    expect(pairs.result(s, m)).toContain(m === 'solo' ? '8 tries' : 'Player 1');
  }
});
