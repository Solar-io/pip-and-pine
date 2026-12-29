import { expect, test } from 'bun:test';
import { strategy } from '../src/strategy';
import { step, create, undo } from '../src/library';

const [checkers, gomoku, dots, tic, morris] = strategy;
const play = (g: typeof tic, actions: number[]) => actions.reduce((s, a) => {
  const next = g.move(s, a);
  expect(next).not.toBe(s);
  return next;
}, g.initial('together'));
const jump = (from: number, to: number) => (from + 1) * 64 + to;
const slide = (from: number, to: number) => (from + 1) * 24 + to;

test('both modes: CPU replies, immutable moves and strict replay of untrusted saves', () => {
  expect(strategy.map(g => g.name)).toEqual(['Checkers','Gomoku','Dots & Boxes','Tic Tac Toe','Nine Men’s Morris']);
  for (const [index, g] of strategy.entries()) {
    expect(g.modes).toEqual(['solo', 'together']);
    const start = g.initial('solo');
    Object.freeze(start.cells);
    Object.freeze(start.history);
    Object.freeze(start);
    for (const bad of [-1, '4', NaN, null, {}, [], 1.1, 4200]) expect(g.move(start, bad)).toBe(start);
    const s = g.move(start, [jump(42,33),84,0,4,0][index]);
    expect(g.turn(s)).toBe(1);
    const reply = g.move(s, g.cpu!(s));
    expect(reply).not.toBe(s);
    expect(g.valid(JSON.parse(JSON.stringify(reply)), 'solo')).toBe(true);
    for (const bad of [null, [], {}, { ...reply, turn: 1 }, { ...reply, bonus: 0 }, { ...reply, history: [null] },
      { ...reply, cells: [] }, { ...reply, cells: [...reply.cells].fill(0) }, { ...reply, history: Array(5000).fill(0) }]) {
      expect(g.valid(bad, 'together')).toBe(false);
    }
  }
});

test('Tic Tac Toe: draw, diagonals, no post-win moves, perfect defense', () => {
  expect(tic.result(play(tic, [0,1,2,4,3,5,7,6,8]), 'solo')).toBe('Draw');
  const won = play(tic, [2,0,4,8,6]);
  expect(tic.result(won, 'solo')).toBe('You win!');
  expect(tic.move(won, 5)).toBe(won);
  expect(tic.cpu!(play(tic, [0]))).toBe(4);
  expect(tic.cpu!(play(tic, [0,4,1]))).toBe(2);
});

test('Gomoku: edges do not wrap, overlines win, AI wins or blocks', () => {
  const wrapped = play(gomoku, [11,0,12,1,13,2,14,3,15]);
  expect(gomoku.result(wrapped, 'solo')).toBeNull();
  expect(gomoku.cpu!(wrapped)).toBe(4);
  const threat = play(gomoku, [0,13,14,26,28,39,42]);
  expect(gomoku.cpu!(threat)).toBe(56);
  const line = play(gomoku, [0,20,1,24,2,50,4,60,5,90,3]);
  expect(gomoku.result(line, 'together')).toBe('Player 1 wins!');
  expect(gomoku.move(line, 7)).toBe(line);
});

test('Dots: two boxes share one edge, same player continues, last edge ends play', () => {
  const s = play(dots, [0,1,4,5,20,22]);
  expect(dots.cpu!({ ...s, turn: 1 })).toBe(21);
  const double = dots.move(s, 21);
  expect(double.cells.slice(40,42)).toEqual([1,1]);
  expect(double.turn).toBe(0);
  expect(dots.move(double, 21)).toBe(double);
  const end = play(dots, Array.from({ length: 40 }, (_, i) => i));
  expect(dots.result(end, 'together')).toBe('Draw · 8–8');
  expect(end.cells.slice(40).every(Boolean)).toBe(true);
});

test('Checkers: compulsory capture, continuation, crown ends turn, blocked player loses', () => {
  const s = checkers.initial('solo');
  s.cells.fill(0);
  s.cells[49] = s.cells[55] = 1;
  s.cells[42] = s.cells[28] = s.cells[12] = 2;
  expect(checkers.move(s, jump(55,46))).toBe(s);
  const first = checkers.move(s, jump(49,35));
  expect(first.turn).toBe(0);
  expect(first.cells[42]).toBe(0);
  expect(checkers.move(first, jump(55,46))).toBe(first);
  const next = checkers.move(first, jump(35,21));
  expect(next.turn).toBe(0);
  next.cells[10] = 2; // The new king could jump back, but not this turn.
  const crown = checkers.move(next, jump(21,3));
  expect(crown.cells[3]).toBe(3);
  expect(crown.turn).toBe(1);
  expect(checkers.result(crown, 'solo')).toBeNull(); // Black still has a man on 10.
  const final = checkers.move({ ...next, cells: next.cells.map((n: number, i: number) => i === 10 ? 0 : n) }, jump(21,3));
  expect(checkers.result(final, 'solo')).toBe('You win!');
  s.cells.fill(0);
  s.cells[1] = 1;
  s.cells[8] = 2;
  expect(checkers.result(s, 'solo')).toBe('Computer wins!');
});

test('Morris: protected mill, mandatory removal, undo, flight and loss at two', () => {
  let round = create(morris, 'together');
  for (const a of [0,8,1,9,4,3,6,10,4,2]) round = step(morris, round, 'together', a);
  expect(morris.turn(round.state)).toBe(0);
  expect(morris.valid(round.state, 'solo')).toBe(true);
  expect(step(morris, round, 'together', 8)).toBe(round);
  const taken = step(morris, round, 'together', 3);
  expect(morris.turn(taken.state)).toBe(1);
  expect(undo(taken).state).toEqual(round.state);
  const s = morris.initial('solo');
  s.reserve = [0,0];
  for (const i of [0,1,4]) s.cells[i] = 1;
  for (const i of [8,9,10]) s.cells[i] = 2;
  const mill = morris.move(s, slide(4,2));
  expect(mill.turn).toBe(0);
  expect(morris.result(morris.move(mill,9), 'solo')).toBe('You win!');
  s.cells[6] = 1;
  expect(morris.move(s, slide(4,2))).toBe(s);
});


test('solo: legal CPU play to a final, replayable position, including extra actions', () => {
  for (const g of strategy) {
    let s = g.initial('solo');
    while (!g.result(s, 'solo') && s.history.length < 500) {
      const old = JSON.stringify(s);
      let next = s;
      if (s.turn) next = g.move(s, g.cpu!(s));
      else {
        // First legal placement, edge or removal, otherwise a slide or jump.
        const width = s.cells.length;
        for (let i = 0; next === s && i < width; i++) next = g.move(s, i);
        for (let i = 0; next === s && i < width; i++) {
          if (s.cells[i] !== 1 && s.cells[i] !== 3) continue;
          for (let j = 0; next === s && j < width; j++) {
            if (!s.cells[j]) next = g.move(s, (i + 1) * width + j);
          }
        }
      }
      expect(next).not.toBe(s);
      expect(JSON.stringify(s)).toBe(old);
      s = next;
    }
    expect(g.result(s, 'solo')).not.toBeNull();
    expect(g.valid(JSON.parse(JSON.stringify(s)), 'solo')).toBe(true);
    expect(g.move(s, 0)).toBe(s);
    expect(g.valid({ ...s, history: [...s.history, 0] }, 'solo')).toBe(false);
  }
});

test('Checkers and Morris: third occurrence with matching turn draws and stops play', () => {
  const kings = checkers.initial('together');
  kings.cells.fill(0);
  kings.cells[56] = 3;
  kings.cells[7] = 4;
  const men = morris.initial('together');
  men.reserve = [0,0];
  for (const p of [0,3,5]) men.cells[p] = 1;
  for (const p of [8,11,13]) men.cells[p] = 2;
  for (const [g, start, loop] of [
    [checkers, kings, [jump(56,49),jump(7,14),jump(49,56),jump(14,7)]],
    [morris, men, [slide(0,1),slide(8,9),slide(1,0),slide(9,8)]],
  ] as const) {
    start.positions = [start.turn + start.cells.join('')];
    let s = start;
    for (const action of [...loop,...loop]) {
      expect(g.result(s, 'together')).toBeNull();
      const next = g.move(s, action);
      expect(next).not.toBe(s);
      s = next;
    }
    expect(g.result(s, 'together')).toBe('Draw');
    expect(g.move(s, loop[0])).toBe(s);
  }
});
