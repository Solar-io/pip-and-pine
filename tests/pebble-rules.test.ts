import { expect, test } from 'bun:test';
import { match } from '../scripts/pebble-balance';
import { engine } from '../src/pebble/engine';
import { valid } from '../src/pebble/save';
import type { Action, Level, State } from '../src/pebble/types';
import { camp, face, roll, table } from './pebble-kit';

const types = (events: { type: string }[]) => events.map((e) => e.type);
const move = (s: State, piece: number) => engine.act(s, { type: 'move', piece });

test('seats take corners, two players opposite', () => {
  for (const [critters, corners] of [
    [['duck', 'frog'], [0, 2]],
    [['duck', 'frog', 'crab'], [0, 1, 2]],
    [['duck', 'frog', 'crab', 'snail'], [0, 1, 2, 3]],
  ] as const) {
    const { state } = engine.act(engine.create('solo'), { type: 'begin', critters: [...critters], level: 'sharp' });
    expect(state.players.map((p) => p.corner)).toEqual([...corners]);
    expect(state.pieces).toEqual(critters.map(camp));
    expect(valid(state, 'solo')).toBeTrue();
  }
});

test('only a six leaves camp; without it the turn passes', () => {
  const s = table([camp(), camp()]);
  const { state, events } = roll(s, 5);
  expect(types(events)).toEqual(['roll', 'stuck', 'turn']);
  expect(events[1]).toMatchObject({ why: 'camp' });
  expect([state.seat, state.stage, state.die, state.turns]).toEqual([1, 'roll', null, 1]);

  const six = roll(s, 6).state;
  expect(engine.movable(six)).toEqual([0]); // camp pieces are interchangeable
  const out = move(six, 0);
  expect(types(out.events)).toEqual(['leave', 'again']);
  expect(out.state.pieces[0]).toEqual([0, -1, -1, -1]);
  expect([out.state.seat, out.state.turns]).toEqual([0, 0]);
});

/** Seat 0's whole turn on a five, then seat 1's. */
const fives = (s: State, turns: number) => {
  for (let i = 0; i < turns; i++) s = roll(roll(s, 5).state, 5).state;
  return s;
};

test('the fourth turn without a move brings a piece out, with no extra turn', () => {
  const three = fives(table([camp(), camp()]), 3);
  expect(three.pieces).toEqual([camp(), camp()]);
  expect(three.idle).toEqual([3, 3]);
  const { state, events } = roll(three, 5);
  expect(types(events)).toEqual(['roll', 'stuck', 'leave', 'turn']);
  expect(events[2]).toMatchObject({ seat: 0, piece: 0, free: true });
  expect(state.pieces[0]).toEqual([0, -1, -1, -1]);
  expect([state.seat, state.idle![0]]).toEqual([1, 0]);
  expect(state.log).toContain('Four turns without a move: your duck comes out');
  expect(roll(state, 5).state.log).toContain('Four turns without a move: Marlowe’s frog comes out');
  expect(valid(state, 'solo')).toBeTrue();
});

test('a free exit sends a rival on the launch stone home', () => {
  const { state, events } = roll(table([camp(), [14, -1, -1, -1]], { idle: [3, 0], moved: false }), 5);
  expect(types(events)).toEqual(['roll', 'stuck', 'leave', 'bump', 'turn']);
  expect(state.pieces).toEqual([[0, -1, -1, -1], camp()]);
});

test('a move resets the count, and a turn with its sixes is counted once', () => {
  const moved = move(roll(table([[3, -1, -1, -1], camp()], { idle: [3, 2] }), 2).state, 0).state;
  expect([moved.pieces[0], moved.idle]).toEqual([[5, -1, -1, -1], [0, 2]]);

  // Blocked on a six, then stuck on the bonus roll: one turn.
  const blocked = table([[31, 30, 29, 27], camp()], { idle: [0, 0] });
  const six = roll(blocked, 6).state;
  expect(six.idle).toEqual([0, 0]);
  expect(roll(six, 5).state.idle).toEqual([1, 0]);

  // Moved on a six, then stuck on the bonus roll: not an idle turn.
  const out = move(roll(table([camp(), camp()], { idle: [3, 0] }), 6).state, 0).state;
  const stuck = roll({ ...out, pieces: [[31, 30, 29, -1], camp()] }, 5);
  expect(types(stuck.events)).toEqual(['roll', 'stuck', 'turn']);
  expect(stuck.state.idle).toEqual([0, 0]);
});

test('nothing comes out of an empty camp, and the count starts again', () => {
  const mine = [31, 30, 29, 28];
  const { state, events } = roll(table([mine, camp()], { idle: [3, 0] }), 5);
  expect(types(events)).toEqual(['roll', 'stuck', 'turn']);
  expect([state.pieces[0], state.idle![0]]).toEqual([mine, 0]);
});

test('a match saved before free exits loads and counts from zero', () => {
  const old = table([camp(), camp()]);
  expect([old.idle, valid(old, 'solo')]).toEqual([undefined, true]);
  expect(roll(old, 5).state.idle).toEqual([1, 0]);
  expect(valid({ ...old, idle: [4, 0] }, 'solo')).toBeFalse();
  expect(valid({ ...old, idle: [0] }, 'solo')).toBeFalse();
});

test('a six rolls again even when nothing can move', () => {
  const { state, events } = roll(table([[31, 30, 29, 28 - 6 + 5], camp()]), 6);
  expect(types(events)).toEqual(['roll', 'stuck', 'again']);
  expect(events[1]).toMatchObject({ why: 'blocked' });
  expect([state.seat, state.stage]).toEqual([0, 'roll']);
});

test('landing knocks a rival home, passing does not, own pieces block', () => {
  // Corner 2 starts at stone 14: the rival's progress 18 is our stone 4.
  const s = roll(table([[1, 6, -1, -1], [18, 17, -1, -1]]), 3).state;
  expect(engine.preview(s, 0)).toEqual({ to: 4, bumps: { seat: 1, piece: 0 } });
  const hit = move(s, 0);
  expect(types(hit.events)).toEqual(['move', 'bump', 'turn']);
  expect(hit.events[0]).toMatchObject({ from: 1, path: [2, 3, 4] });
  expect(hit.state.pieces).toEqual([[4, 6, -1, -1], [-1, 17, -1, -1]]); // the one on stone 3 was only passed
  expect(hit.state.log).toContain('Your duck knocked Marlowe’s frog back to camp');

  const blocked = roll(table([[1, 6, -1, -1], camp()]), 5).state;
  expect(engine.preview(blocked, 0)).toBeNull();
  expect(engine.movable(blocked)).toEqual([1]);
});

test('coming out of camp knocks a rival off the launch stone', () => {
  const s = roll(table([camp(), [14, -1, -1, -1]]), 6).state;
  const out = move(s, 0);
  expect(types(out.events)).toEqual(['leave', 'bump', 'again']);
  expect(out.state.pieces[1]).toEqual(camp());
});

test('the nest takes an exact count or shorter and is safe', () => {
  const s = roll(table([[26, 31, -1, -1], [12, -1, -1, -1]]), 4).state;
  expect(engine.preview(s, 0)).toEqual({ to: 30, bumps: null });
  expect(engine.stone(s, 0, 30)).toBeNull();
  expect(types(move(s, 0).events)).toEqual(['move', 'nest', 'turn']);
  const long = roll(table([[26, 31, -1, -1], camp()]), 5).state;
  expect(long.seat).toBe(1); // 31 is taken and nothing else can move
});

test('the fourth piece home wins, counts the record and ends the match', () => {
  const s = roll(table([[31, 30, 29, 25], camp()]), 3).state;
  const won = move(s, 3);
  expect(types(won.events)).toEqual(['move', 'nest', 'over']);
  expect([won.state.stage, won.state.winner, won.state.die]).toEqual(['done', 0, null]);
  expect(won.state.record).toEqual({ games: 1, wins: 1 });
  expect(valid(won.state, 'solo')).toBeTrue();
  expect(engine.act(won.state, { type: 'roll' }).state).toBe(won.state);
});

test('illegal actions change nothing and never touch the dice', () => {
  const rolling = table([[3, -1, -1, -1], camp()]);
  const moving = roll(rolling, 2).state;
  const setup = engine.create('solo');
  const bad: [State, unknown][] = [
    [setup, { type: 'roll' }],
    [setup, { type: 'begin', critters: ['duck'], level: 'sharp' }],
    [setup, { type: 'begin', critters: ['duck', 'duck'], level: 'sharp' }],
    [setup, { type: 'begin', critters: ['duck', 'newt'], level: 'sharp' }],
    [setup, { type: 'begin', critters: ['duck', 'frog'], level: 'cruel' }],
    [rolling, { type: 'move', piece: 0 }],
    [rolling, { type: 'begin', critters: ['duck', 'frog'], level: 'sharp' }],
    [moving, { type: 'roll' }],
    [moving, { type: 'move', piece: 1 }],
    [moving, { type: 'move', piece: 9 }],
    [moving, { type: 'move', piece: '0' }],
    [moving, { type: 'fly' }],
  ];
  for (const [s, a] of bad) {
    const out = engine.act(s, a as Action, () => {
      throw Error('rolled');
    });
    expect(out.state).toBe(s);
    expect(out.events).toEqual([]);
    expect(engine.problem(s, a as Action)).toBeString();
  }
});

test('computer players finish many matches, and events draw what the state holds', () => {
  for (let seed = 0; seed < 60; seed++) {
    const players = 2 + (seed % 3);
    const level: Level = seed % 2 ? 'sharp' : 'relaxed';
    expect(match(Array<Level>(players).fill(level), seed).state.stage).toBe('done');
  }
  for (let seed = 0; seed < 12; seed++) {
    let n = seed;
    const random = () => (n = (n * 75 + 74) % 65537) / 65537;
    let s = engine.act(engine.create('together'), { type: 'begin', critters: ['otter', 'snail', 'crab'], level: 'sharp' }).state;
    for (let step = 0; s.stage !== 'done'; step++) {
      expect(step).toBeLessThan(4000);
      const next = engine.act(s, engine.choose(s, random), random);
      expect(next.events.reduce(engine.apply, engine.shown(s))).toEqual(engine.shown(next.state));
      expect(valid(JSON.parse(JSON.stringify(next.state)), 'together')).toBeTrue();
      s = next.state;
    }
  }
});

test('a roll of every face is reachable', () => {
  for (let die = 1; die <= 6; die++) expect(engine.act(table([[0, -1, -1, -1], camp()]), { type: 'roll' }, face(die)).state.die).toBe(die);
});
