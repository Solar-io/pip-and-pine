import { expect, test } from 'bun:test';
import type { Game } from '../src/contract';
import { create, decode, empty, step } from '../src/library';
import { originalRelays as relays } from '../src/relays';
import { choices, race, runs, home, limit, type Dash, type Trail } from '../src/relays/pebble';
import { pebbleNearWin, pebbleContest } from './relays-fixtures';
import { emptyTeams, type Teams } from '../src/relays/common';
import { match } from './relays-play';

const [pebble] = relays;
const copy = <T>(s: T): T => JSON.parse(JSON.stringify(s));

function unchanged(game: Game, state: unknown, actions: unknown[]) {
  const snapshot = copy(state);
  for (const action of actions) expect(game.move(state, action)).toBe(state);
  expect(state).toEqual(snapshot);
}

test('The original race registers two alternating seats with no shell undo', () => {
  expect(relays.map((g) => g.id)).toEqual(['pebble']);
  for (const g of relays) {
    expect(g.modes).toEqual(['solo', 'together']);
    expect(g.noUndo).toBe(true);
    for (const mode of g.modes) {
      const s = g.initial(mode);
      expect(g.turn(s)).toBe(0);
      expect(g.result(s, mode)).toBeNull();
      expect(g.valid(copy(s), mode)).toBe(true);
      for (const bad of [null, false, 0, [], {}, 'here', { ...s, extra: true }, { ...s, log: {} }]) {
        expect(g.valid(bad, mode)).toBe(false);
      }
    }
  }
});

test('Pebble Dash · persistent roll, four launches and both split orders', () => {
  const start = pebble.initial('solo');
  unchanged(pebble, start, ['A', 'AA', 'roll!', null, [], 1]);
  const rolled = pebble.move(start, 'roll');
  expect(rolled.dice).toHaveLength(2);
  expect(pebble.turn(rolled)).toBe(0);
  expect(pebble.valid(copy(rolled), 'solo')).toBe(true);
  unchanged(pebble, rolled, ['roll', 'JA', 'AA', 'EE', null, ['AB']]);
  const s = { log: [], dice: [3, 1] };
  expect(choices(s)).toHaveLength(16);
  expect(race(pebble.move(s, 'AB').log)?.board[0]).toEqual([3, 1, 0, 0]);
  expect(race(pebble.move(s, 'BA').log)?.board[0]).toEqual([1, 3, 0, 0]);
  expect(race(['22BA'])).toBeUndefined();
});

const trail = (board: Teams, recovering = emptyTeams()): Trail => ({ board, recovering });

test('Pebble Dash · gold refuge, open wall, shielded recovery and ordered double hits', () => {
  const pair = trail([
    [8, 9, 6, 1],
    [12, 12, 11, 5],
  ]);
  const moves = runs(pair, 0, [4, 3]);
  const full = moves.find((m) => m.key === 'A')!;
  expect(full.blocked).toBe(true);
  expect(full.bump).toBe(2);
  expect(full.board).toEqual([
    [12, 9, 6, 1],
    [10, 10, 11, 5],
  ]);
  expect(full.recovering[1]).toEqual([1, 1, 0, 0]);
  const split = moves.find((m) => m.key === 'AB')!;
  expect(split.board[0]).toEqual([12, 12, 6, 1]);
  expect(split.board[1]).toEqual([10, 10, 11, 5]);
  const again = runs(full, 1, [1, 1]).find((m) => m.key === 'A')!;
  expect(again.board[0][0]).toBe(10);
  expect(again.recovering[1][0]).toBe(1);
  const shared = runs(again, 0, [1, 1]).find((m) => m.key === 'A')!;
  expect(shared.board[1][0]).toBe(12);
  expect(shared.bump).toBe(0);
  expect(runs(shared, 1, [2, 1])[0].recovering[1][0]).toBe(0);
  expect(moves.find((m) => m.key === 'D')!.board[1][3]).toBe(5);
  expect(
    runs(
      trail([
        [0, 0, 0, 0],
        [2, 3, 0, 0],
      ]),
      0,
      [2, 3],
    ).find((m) => m.key === 'AB')?.bump,
  ).toBe(2);
  expect(pair.board[1]).toEqual([12, 12, 11, 5]);
});

test('Pebble Dash · jumping clears a wall; walking or splitting can be better than jumping', () => {
  const t = trail([
    [12, 0, 0, 0],
    [14, 14, 18, 21],
  ]);
  const options = runs(t, 0, [3, 3]);
  expect(options.find((m) => m.key === 'A')?.board[1]).toEqual([10, 10, 18, 21]);
  expect(options.find((m) => m.key === 'JA')?.board).toEqual([
    [21, 0, 0, 0],
    [14, 14, 18, 20],
  ]);
  expect(runs(t, 0, [2, 2]).some((m) => m.jump)).toBe(false);
  expect(
    runs(
      trail([
        [16, 0, 0, 0],
        [0, 0, 0, 0],
      ]),
      0,
      [4, 4],
    ).some((m) => m.jump),
  ).toBe(false);
  const last = runs(
    trail([
      [32, 31, 32, 32],
      [0, 0, 0, 0],
    ]),
    0,
    [4, 4],
  );
  expect(last.map((m) => m.key)).toEqual(['B']);
  expect(last[0].board[0]).toEqual([home, home, home, home]);
});

for (const [game, fixture, key] of [[pebble, pebbleNearWin, 'B']] as const) {
  test(`${game.name} · last decision from a legal start ends only with four home`, () => {
    const s = fixture();
    expect(game.turn(s)).toBe(0);
    expect(game.valid(copy(s), 'together')).toBe(true);
    expect(game.result(s, 'together')).toBeNull();
    const end = game.move(s, key);
    expect(game.result(end, 'together')).toContain('Player 1 wins');
    expect(game.result(end, 'solo')).toContain('You win');
    expect(game.valid(copy(end), 'solo')).toBe(true);
    expect(game.valid({ ...end, log: [...end.log, '11A'] }, 'solo')).toBe(false);
    unchanged(game, end, [key, 'roll', null, 'A']);
    expect(game.result(game.move(s, game.cpu!(s)), 'together')).toContain('Player 1 wins');
  });
}

test('Malformed replay bounds, rolls, forged turns and old prototypes are rejected', () => {
  const dash = pebbleNearWin();
  const end = pebble.move(dash, 'B');
  expect(pebble.valid({ ...end, dice: [1, 1] }, 'solo')).toBe(false);
  for (const dice of [[0, 1], [1, 5], [2], [1, 1, 1], [1.2, 4], ['2', 1], [{}, []], Array(2), null]) {
    expect(pebble.valid({ ...dash, dice }, 'solo')).toBe(false);
  }
  for (const entry of ['11JA', '11AA', '34AA', '51A', '22BA', '21A\n', '44A'.repeat(10000), [], null, 1]) {
    expect(pebble.valid({ log: [entry], dice: [] }, 'solo')).toBe(false);
  }
  expect(pebble.valid({ ...dash, log: Array(limit + 1).fill('11A') }, 'solo')).toBe(false);
});

for (const game of relays) {
  test(`${game.name} · both seats, late library replay, no undo, real finish`, () => {
    for (const mode of game.modes) {
      let round = create(game, mode);
      const key = `${mode}:${game.id}`;
      for (let i = 0; !game.result(round.state, mode); i++) {
        if (i % 10 === 0) {
          const json = JSON.stringify({ ...empty(), mode, slots: { [key]: round } });
          expect(json.length).toBeLessThan(6000);
          expect(decode(json, relays).slots[key]).toEqual(round);
        }
        const before = copy(round),
          action = game.cpu!(round.state);
        const next = step(game, round, mode, action);
        expect(next).not.toBe(round);
        expect(round).toEqual(before);
        expect(next.past).toEqual([]);
        expect(i).toBeLessThan(limit * 2);
        round = next;
      }
      expect(game.valid(copy(round.state), mode)).toBe(true);
      const book = JSON.stringify({ ...empty(), mode, slots: { [key]: round } });
      expect(decode(book, relays).slots[key]).toEqual(round);
      expect(() => decode(book.replace('"log":', '"log":false,"forged":'), relays)).toThrow();
      expect(step(game, round, mode, 'roll')).toBe(round);
    }
  });
}

test('Seed 1 · fork at the stream: break a wall or clear it to reach the far bank', () => {
  const game = match('pebble', 1, ['strategic', 'cpu']);
  const s = pebbleContest();
  expect(s.log).toEqual(game.state.log.slice(0, 18));
  expect(pebble.valid(s, 'together')).toBe(true);
  const plays = choices(s);
  expect(plays.find((m) => m.key === 'B')?.bump).toBe(2);
  expect(plays.find((m) => m.key === 'JB')?.board[0][1]).toBe(22);
  expect(plays.find((m) => m.key === 'B')?.board[0][1]).toBe(19);
  expect(match('pebble', 4, ['strategic', 'cpu']).events).toContain('wall');
  expect(game.events).toEqual(expect.arrayContaining(['jump', 'bump', 'split']));
  expect(game.behind).toBeGreaterThanOrEqual(5);
});

test('Every replayed roll has footing; neither score nor round limits can end play', () => {
  const run = match('pebble', 14, ['casual', 'casual']);
  for (let n = 0; n < run.state.log.length; n++) {
    const log = run.state.log.slice(0, n);
    const dice = run.state.log[n].slice(0, 2).split('').map(Number);
    const r = race(log)!;
    expect(r.over).toBe(false);
    for (const m of runs(r, r.seat, dice)) {
      const team = r.board[r.seat];
      expect(m.board[r.seat].some((x, i) => x > team[i])).toBe(true);
      expect(m.board[r.seat].every((x, i) => x >= team[i])).toBe(true);
    }
  }
});
