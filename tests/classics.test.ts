import { test, expect } from 'bun:test';
import { classics } from '../src/classics';
import { apply, chess, legal, notation, type Position } from '../src/classics/chess';
import { backgammon as race, choices, off, rolled, remaining, pip } from '../src/classics/backgammon';
import { mahjong, free, matches } from '../src/classics/mahjong';

const json = <T>(s: T): T => JSON.parse(JSON.stringify(s));
for (const g of classics)
  test(`${g.name}: slots are JSON-only, malformed actions and saves rejected`, () => {
    const s = g.initial('solo');
    expect(g.valid(json(s), 'solo')).toBe(true);
    expect(g.result(s, 'solo')).toBeNull();
    for (const bad of [null, 0, '', {}, [], false, { ...s, turn: 1 }, { ...s, extra: 1 }]) {
      expect(g.valid(bad, 'solo')).toBe(false);
      expect(g.move(s, bad)).toBe(s);
    }
  });

function play(line: string) {
  let s = chess.initial('together');
  for (const m of line.split(' ')) {
    const next = chess.move(s, m);
    expect(next).not.toBe(s);
    s = next;
    expect(chess.valid(json(s), 'together')).toBe(true);
  }
  return s;
}
function setup(pieces: Record<string, number>, turn: 0 | 1 = 0) {
  const s = chess.initial('solo');
  s.cells.fill(0);
  s.rights = 0;
  s.turn = turn;
  for (const [spot, piece] of Object.entries(pieces))
    s.cells[spot.charCodeAt(0) - 97 + 8 * (8 - Number(spot[1]))] = piece;
  return s;
}
test('Chess: opening perft through three plies, safe king and CPU reply', () => {
  function perft(s: Position, depth: number): number {
    return depth ? legal(s).reduce((sum, m) => sum + perft(apply(s, m), depth - 1), 0) : 1;
  }
  expect(perft(chess.initial('solo'), 3)).toBe(8902);
  const s = play('e2e4 b7b6 d2d4 c8b7 g1f3');
  expect(chess.move(s, 'e4e5')).toBe(s);
  expect(chess.valid({ ...s, rights: 0 }, 'solo')).toBe(false);
  const before = json(s);
  expect(chess.move(s, chess.cpu!(s))).not.toBe(s);
  expect(s).toEqual(before);
});
test('Chess: mate, stalemate, repetition, 50 moves, insufficient material', () => {
  const s = play('f2f3 e7e5 g2g4 d8h4');
  expect(chess.result(s, 'together')).toMatch(/Checkmate.*Black/);
  expect(chess.move(s, 'e2e4')).toBe(s);
  const stalemate = setup({ a8: -6, c6: 6, c7: 5 }, 1);
  expect(chess.result(stalemate, 'solo')).toContain('stalemate');
  const repetition = play('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
  expect(chess.result(repetition, 'solo')).toContain('repetition');
  expect(chess.move(repetition, 'e2e3')).toBe(repetition);
  expect(
    chess.result(
      { ...chess.initial('solo'), positions: Array.from({ length: 101 }, (_, i) => String(i)) },
      'solo',
    ),
  ).toContain('50');
  expect(chess.result(setup({ e3: 6, e8: -6, f3: 2 }), 'solo')).toContain('material');
});
test('Chess: castle moves both pieces, not through check; en passant cannot expose a king', () => {
  const s = play('e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1');
  expect(s.cells.slice(60)).toEqual([0, 4, 6, 0]);
  expect(s.rights).toBe(12);
  const through = setup({ a8: -6, f8: -4, e1: 6, h1: 4 });
  through.rights = 1;
  expect(chess.move(through, 'e1g1')).toBe(through);
  const ep = play('e2e4 a7a6 e4e5 d7d5 e5d6');
  expect(ep.cells[27]).toBe(0);
  expect(ep.cells[19]).toBe(1);
  const pin = setup({ a8: -6, e8: -4, e5: 1, d5: -1, e1: 6 });
  pin.ep = 19;
  expect(chess.move(pin, 'e5d6')).toBe(pin);
});
test('Chess: all promotion choices and replay including a subsequent b-file move', () => {
  const s = setup({ a7: 1, e1: 6, e8: -6 });
  expect(
    legal(s)
      .map(notation)
      .filter((m) => m.startsWith('a7'))
      .sort(),
  ).toEqual(['a7a8b', 'a7a8n', 'a7a8q', 'a7a8r']);
  expect(chess.move(s, 'a7a8')).toBe(s);
  expect(play('a2a4 h7h5 a4a5 h5h4 a5a6 h4h3 a6b7 h3g2 b7a8b b8c6').cells[0]).toBe(3);
});

function raceAt(points: Record<number, number>, a: number, b: number, turn: 0 | 1 = 0) {
  const cells = Array(26).fill(0);
  for (const [k, n] of Object.entries(points)) cells[Number(k)] = n;
  return rolled({ ...race.initial('solo'), opening: false, turn, cells }, a, b);
}
test('Backgammon: either side opens; bar first, blot hit, blocked pass and higher die', () => {
  const opening = race.initial('solo');
  expect(pip(opening.cells, 0)).toBe(167);
  expect(pip(opening.cells, 1)).toBe(167);
  expect(rolled(opening, 2, 5).turn).toBe(1);
  const s = raceAt({ 25: 1, 12: 1, 24: -2, 23: -1 }, 1, 2);
  expect(choices(s)).toEqual([{ from: 25, to: 23, die: 2 }]);
  const next = race.move(s, choices(s)[0]);
  expect(next.cells[0]).toBe(-1);
  expect(next.cells[23]).toBe(1);
  expect(next.cells[25]).toBe(0);
  expect(race.move(s, 'pass')).toBe(s);
  const trapped = raceAt({ 25: 1, 23: -2, 24: -2 }, 1, 2);
  expect(choices(trapped)).toHaveLength(0);
  expect(race.move(trapped, 'pass').turn).toBe(1);
  expect(choices(raceAt({ 25: 1, 22: -2 }, 1, 2))).toEqual([{ from: 25, to: 23, die: 2 }]);
});
test('Backgammon: force both dice when possible; doubles use four steps', () => {
  // A lone checker on 3 must step to 1 first, then use 3 to bear off.
  const s = raceAt({ 3: 1, 10: -2 }, 3, 2);
  expect(choices(s)).not.toContainEqual({ from: 3, to: off, die: 3 });
  const d = raceAt({ 10: 1, 19: -1 }, 2, 2);
  let state = d;
  for (let k = 4; k; k--) {
    expect(remaining(state)).toHaveLength(k);
    expect(race.valid(json(state), 'together')).toBe(true);
    state = race.move(state, choices(state)[0]);
  }
  expect(state.turn).toBe(1);
  expect(state.cells[2]).toBe(1);
  expect(d.cells[10]).toBe(1);
});
test('Backgammon: bear off exact or furthest once all are in, both colors, game ends', () => {
  expect(choices(raceAt({ 1: 1, 7: 1, 18: -1 }, 1, 6)).some((m) => m.to === off)).toBe(false);
  const s = raceAt({ 2: 1, 5: 1, 19: -1 }, 6, 6);
  expect(choices(s)).toEqual([{ from: 5, to: off, die: 6 }]);
  const last = raceAt({ 2: 1, 19: -15 }, 2, 3);
  expect(choices(last)).toEqual([{ from: 2, to: off, die: 3 }]);
  const win = race.move(last, choices(last)[0]);
  expect(race.result(win, 'together')).toContain('gammon');
  const pine = raceAt({ 6: 2, 24: -1 }, 1, 2, 1);
  expect(race.result(race.move(pine, race.cpu!(pine)), 'solo')).toContain('Pine');
});
test('Backgammon: CPU action, JSON mid-turn replay, tampered stack and die', () => {
  const s = rolled(race.initial('solo'), 2, 6);
  const next = race.move(s, race.cpu!(s));
  expect(next).not.toBe(s);
  expect(race.valid(json(next), 'solo')).toBe(true);
  for (const bad of [
    { ...next, roll: [7, 1] },
    { ...next, used: [] },
    { ...next, cells: Array(26).fill(1) },
    { ...next, used: [null] },
  ])
    expect(race.valid(bad, 'solo')).toBe(false);
});
test('Mahjong: every deal carries a complete solution, blocked and mismatched pairs are illegal', () => {
  for (let k = 0; k < 12; k++) {
    let s = mahjong.initial('solo');
    expect(s.tiles).toHaveLength(72);
    expect(matches(s).length).toBeGreaterThan(0);
    const a = s.order[0],
      b = s.tiles.findIndex((t, i) => free(s.tiles, i) && t !== s.tiles[a]);
    if (b !== -1) expect(mahjong.move(s, [a, b])).toBe(s);
    expect(mahjong.move(s, [a, a])).toBe(s);
    expect(free(s.tiles, 21)).toBe(false);
    expect(mahjong.valid({ ...s, order: Array(72).fill(0) }, 'solo')).toBe(false);
    for (let j = 0; j < 72; j += 2) {
      const next = mahjong.move(s, s.order.slice(j, j + 2));
      expect(next).not.toBe(s);
      expect(mahjong.valid(json(next), 'solo')).toBe(true);
      s = next;
    }
    expect(mahjong.result(s, 'solo')).toContain('cleared');
  }
});
