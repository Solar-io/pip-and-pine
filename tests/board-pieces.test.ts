import { expect, test } from 'bun:test';
import { checkers, checkersActions, checkersReply } from '../src/strategy/checkers';
import { morris, morrisActions, morrisReply } from '../src/strategy/morris';
import { chess, chessReply, legal, notation } from '../src/classics/chess';

test('easy samples different legal replies from the supplied draw', () => {
  const c = checkers.move(checkers.initial('solo'), 41 * 64 + 33);
  const m = morris.move(morris.initial('solo'), 0);
  expect(checkersReply(c, 'easy', () => 0.6)).not.toBe(checkersReply(c, 'easy', () => 0.99));
  expect(morrisReply(m, 'easy', () => 0.6)).not.toBe(morrisReply(m, 'easy', () => 0.99));
});

for (const level of ['easy', 'normal'] as const) {
  test(`${level} chess takes mate in one even without looking for recaptures`, () => {
    let s = chess.initial('solo');
    for (const move of ['f2f3', 'e7e5', 'g2g4']) s = chess.move(s, move);
    expect(chessReply(s, level, () => 0.999)).toBe('d8h4');
  });

  test(`${level} checkers follows the same piece through compulsory jumps`, () => {
    const s = checkers.initial('solo');
    s.turn = 1;
    s.cells.fill(0);
    s.cells[14] = s.cells[8] = 2;
    s.cells[21] = s.cells[35] = s.cells[17] = 1;
    const first = checkers.move(s, 15 * 64 + 28);
    expect(first.forced).toBe(28);
    expect(checkersActions(first)).toEqual([29 * 64 + 42]);
    expect(checkersReply(first, level, () => 0.99)).toBe(29 * 64 + 42);
  });

  test(`${level} morris keeps the capture with the mill maker and protects mills`, () => {
    let s = morris.initial('solo');
    for (const action of [0, 8, 1, 9, 4, 3, 6, 10]) s = morris.move(s, action);
    expect(s.remove).toBe(true);
    expect(s.turn).toBe(1);
    expect(morrisActions(s)).toEqual([0, 1, 4, 6]);
    const next = morris.move(s, morrisReply(s, level, () => 0.87));
    expect(next.turn).toBe(0);
    expect(next.remove).toBe(false);
    expect(morris.valid(next, 'solo')).toBe(true);

    const protectedMill = { ...s, cells: s.cells.slice() };
    protectedMill.cells[2] = 1;
    expect(morrisActions(protectedMill)).toEqual([4, 6]);
    expect([4, 6]).toContain(morrisReply(protectedMill, level, () => 0.01));
  });

  test(`${level} chess returns a legal, reproducible escape from check`, () => {
    let s = chess.initial('solo');
    for (const move of ['e2e4', 'd7d5', 'f1b5']) s = chess.move(s, move);
    const snapshot = JSON.stringify(s);
    const reply = chessReply(s, level, () => 0.68);
    expect(reply).toBe(chessReply(s, level, () => 0.68));
    expect(legal(s).map(notation)).toContain(reply);
    expect(chess.valid(chess.move(s, reply), 'solo')).toBe(true);
    expect(JSON.stringify(s)).toBe(snapshot);
  });

  test(`${level} board replies replay with the same draw without editing history`, () => {
    const c = checkers.move(checkers.initial('solo'), 41 * 64 + 33);
    const m = morris.move(morris.initial('solo'), 0);
    for (const roll of [0, 0.999]) {
      const a = checkersReply(c, level, () => roll);
      const b = morrisReply(m, level, () => roll);
      expect(checkersActions(c)).toContain(a);
      expect(morrisActions(m)).toContain(b);
      expect(checkersReply(c, level, () => roll)).toBe(a);
      expect(morrisReply(m, level, () => roll)).toBe(b);
      expect(checkers.valid(checkers.move(c, a), 'solo')).toBe(true);
      expect(morris.valid(morris.move(m, b), 'solo')).toBe(true);
    }
    expect(c.history).toEqual([41 * 64 + 33]);
    expect(m.history).toEqual([0]);
  });
}
