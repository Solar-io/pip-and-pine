import { describe, expect, test } from 'bun:test';
import { engine, faces, game, own, payments, play, roll } from './harbor-kit';
import type { State } from '../src/harbor/types';

const names = engine.spaces.map((s) => s.name);

describe('the board and its figures', () => {
  test('forty spaces in the agreed places', () => {
    expect(engine.spaces.length).toBe(40);
    expect([names[0], names[10], names[20], names[30]]).toEqual(['Start', 'Jail', 'Free Mooring', 'Go to Jail']);
    const kinds = (kind: string) => engine.spaces.flatMap((s, i) => (s.kind === kind ? [i] : []));
    expect(kinds('ferry')).toEqual([5, 15, 25, 35]);
    expect(kinds('utility')).toEqual([12, 28]);
    expect(kinds('tax')).toEqual([4, 38]);
    expect(engine.spaces.flatMap((s, i) => (s.deck === 'fund' ? [i] : []))).toEqual([2, 17, 33]);
    expect(engine.spaces.flatMap((s, i) => (s.deck === 'bottle' ? [i] : []))).toEqual([7, 22, 36]);
    expect(kinds('property').length).toBe(22);
  });

  test('prices, colors, house costs and rents', () => {
    const streets = engine.spaces.flatMap((s, i) =>
      s.kind === 'property' ? [[i, s.group, s.price, s.houseCost]] : [],
    );
    expect(streets).toEqual([
      [1, 0, 60, 50], [3, 0, 80, 50],
      [6, 1, 100, 50], [8, 1, 100, 50], [9, 1, 120, 50],
      [11, 2, 140, 100], [13, 2, 140, 100], [14, 2, 160, 100],
      [16, 3, 180, 100], [18, 3, 180, 100], [19, 3, 200, 100],
      [21, 4, 220, 150], [23, 4, 220, 150], [24, 4, 240, 150],
      [26, 5, 260, 150], [27, 5, 260, 150], [29, 5, 280, 150],
      [31, 6, 300, 200], [32, 6, 300, 200], [34, 6, 320, 200],
      [37, 7, 350, 200], [39, 7, 400, 200],
    ]);
    const rents = (i: number) => engine.spaces[i].rents;
    expect(rents(1)).toEqual([5, 25, 75, 200, 325, 450]);
    expect(rents(9)).toEqual([10, 50, 140, 350, 500, 650]);
    expect(rents(19)).toEqual([20, 85, 240, 600, 800, 1000]);
    expect(rents(24)).toEqual([22, 105, 300, 750, 925, 1100]);
    expect(rents(34)).toEqual([30, 150, 450, 1000, 1200, 1400]);
    expect(rents(39)).toEqual([50, 200, 600, 1400, 1700, 2000]);
    expect(engine.spaces[4].price).toBe(200);
    expect(engine.spaces[38].price).toBe(100);
  });

  test('rent: full color, houses, ferries, utilities and mortgages', () => {
    const s = own(game(), 1, 1);
    expect(engine.rent(s, 1)).toBe(5);
    own(s, 1, 3);
    expect(engine.rent(s, 1)).toBe(10);
    s.lots[1].houses = 2;
    expect([engine.rent(s, 1), engine.rent(s, 3)]).toEqual([75, 16]);
    s.lots[1].houses = 5;
    expect(engine.rent(s, 1)).toBe(450);

    const ferries = [5, 15, 25, 35].map((i) => engine.rent(own(s, 1, i), 5));
    expect(ferries).toEqual([25, 50, 100, 200]);
    s.lots[15].mortgaged = true;
    expect([engine.rent(s, 15), engine.rent(s, 5)]).toEqual([0, 200]);

    expect(engine.rent(own(s, 1, 12), 12, 7)).toBe(28);
    expect(engine.rent(own(s, 1, 28), 12, 7)).toBe(70);
    expect(engine.rent(s, 39)).toBe(0);
  });

  test('net worth is cash, deeds (half if mortgaged) and buildings at cost', () => {
    const s = own(game(), 0, 21, 23, 24, 5);
    s.lots[21].houses = 2;
    s.lots[5].mortgaged = true;
    expect(engine.worth(s, 0)).toBe(1500 + 220 + 220 + 240 + 100 + 300);
  });
});

describe('setup and moving', () => {
  test('opening cash steps up by $25 a place, round limit by table size, names', () => {
    expect([2, 3, 4].map((n) => game(n).lastRound)).toEqual([60, 42, 35]);
    const s = game(4);
    const begun = engine.act(engine.create('solo'), {
      type: 'begin',
      pieces: ['gull', 'crab', 'lantern', 'whale'],
      level: 'relaxed',
    });
    expect(begun.state.players.map((p) => p.cash)).toEqual([1500, 1525, 1550, 1575]);
    expect(begun.events.reduce(engine.apply, engine.shown(engine.create('solo')))).toEqual(engine.shown(begun.state));
    expect([0, 1, 2, 3].map((i) => engine.name(s, i as 0))).toEqual(['You', 'Marlowe', 'Piper', 'Finch']);
    expect([0, 1].map((i) => engine.name(game(2, 'together'), i as 0))).toEqual(['Gull', 'Crab']);
    const setup = engine.create('solo');
    expect(engine.shown(setup).cash).toEqual([]);
    expect(engine.problem(setup, { type: 'begin', pieces: ['gull', 'gull'], level: 'relaxed' })).not.toBeNull();
    expect(engine.problem(setup, { type: 'begin', pieces: ['gull'], level: 'relaxed' })).not.toBeNull();
    play(setup, { type: 'begin', pieces: ['teapot', 'whale', 'octopus'], level: 'relaxed' });
  });

  test('passing Start splits the walk and pays $200', () => {
    const s = game();
    s.players[0].at = 37;
    const { state, events } = roll(s, 2, 4);
    expect(events.filter((e) => e.type === 'move')).toEqual([
      { type: 'move', seat: 0, from: 37, path: [38, 39, 0], how: 'walk' },
      { type: 'move', seat: 0, from: 0, path: [1, 2, 3], how: 'walk' },
    ]);
    expect(events.map((e) => e.type)).toEqual(['dice', 'move', 'cash', 'move', 'land']);
    expect(state.players[0].cash).toBe(1700);
    expect(state.stage).toBe('buy');
  });

  test('landing on Start pays $200 once; Free Mooring and visiting Jail do nothing', () => {
    const s = game();
    s.players[0].at = 34;
    expect(payments(roll(s, 2, 4).events)).toEqual([[null, 0, 200, 'start']]);
    for (const [from, to] of [
      [17, 20],
      [7, 10],
    ]) {
      s.players[0].at = from;
      const { state, events } = roll(s, 1, 2);
      expect([state.players[0].at, state.players[0].jail, payments(events)]).toEqual([to, 0, []]);
      expect(state.stage).toBe('manage');
    }
  });

  test('taxes', () => {
    expect(roll(game(), 1, 3).state.players[0].cash).toBe(1300);
    const s = game();
    s.players[0].at = 35;
    expect(roll(s, 1, 2).state.players[0].cash).toBe(1400);
  });

  test('doubles roll again; the third goes to jail without moving on', () => {
    let s = own(game(), 0, 4, 6);
    s.players[0].at = 14;
    s = roll(s, 3, 3).state; // to 20
    expect([s.stage, s.again, s.seat]).toEqual(['roll', true, 0]);
    s = roll(s, 5, 5).state; // to 30: Go to Jail ends the run
    expect([s.players[0].at, s.players[0].jail, s.stage, s.again]).toEqual([10, 1, 'manage', false]);
    expect(s.players[0].cash).toBe(1500);

    s = game();
    s.players[0].at = 4;
    s = roll(s, 3, 3).state; // 10
    s = roll(s, 5, 5).state; // 20
    const third = roll(s, 1, 1);
    expect(third.events.map((e) => e.type)).toEqual(['dice', 'move', 'jail']);
    expect([third.state.players[0].at, third.state.players[0].jail, third.state.stage]).toEqual([10, 1, 'manage']);
  });

  test('turns pass in order, rounds count, and Last call comes with five left', () => {
    let s = game();
    s.round = 55;
    s.stage = 'manage';
    s.actor = s.seat = 1;
    const next = play(s, { type: 'end' });
    expect(next.events).toEqual([
      { type: 'lastCall', rounds: 5 },
      { type: 'turn', seat: 0, round: 56 },
    ]);
  });

  test('after the last round the richest player wins and ties are shared', () => {
    const s = game(3);
    s.round = 42;
    s.stage = 'manage';
    s.actor = s.seat = 2;
    own(s, 1, 39);
    own(s, 2, 37);
    s.players[2].cash = 1550;
    const { state, events } = play(s, { type: 'end' });
    expect([state.stage, state.winners]).toEqual(['done', [1, 2]]);
    expect(events).toEqual([{ type: 'over', winners: [1, 2], why: 'rounds' }]);
    expect(state.record).toEqual({ games: 1, wins: 0, best: 1500 });
    expect(engine.act(state, { type: 'roll' }).state).toBe(state);
  });

  test('a turn in which nothing is legal changes nothing', () => {
    const s = game();
    for (const a of [{ type: 'end' }, { type: 'buy' }, { type: 'bid', amount: 10 }, { type: 'bankrupt' }] as const) {
      const turn = engine.act(s, a, faces());
      expect(turn.state).toBe(s);
      expect(turn.events).toEqual([]);
    }
  });
});

describe('buying and auctions', () => {
  const offered = () => roll(game(3), 2, 4).state; // Twine Street, space 6

  test('buy at the price', () => {
    const { state, events } = play(offered(), { type: 'buy' });
    expect([state.lots[6].owner, state.players[0].cash, state.stage]).toEqual([0, 1400, 'manage']);
    expect(payments(events)).toEqual([[0, null, 100, 'buy']]);
    expect(state.log[0]).toBe('You bought Twine Street for $100');
  });

  test('bids start at $10, rise by $10 or more, and passing is final', () => {
    let s = play(offered(), { type: 'auction' }).state;
    expect(engine.options(s).bid).toEqual({ min: 10, max: 1500 });
    expect(engine.problem(s, { type: 'bid', amount: 5 })).not.toBeNull();
    s = play(s, { type: 'bid', amount: 10 }).state;
    expect(s.seat).toBe(1);
    expect(engine.problem(s, { type: 'bid', amount: 19 })).not.toBeNull();
    s = play(s, { type: 'bid', amount: 40 }).state;
    s = play(s, { type: 'pass' }).state; // seat 2 is out of it
    expect(s.seat).toBe(0);
    s = play(s, { type: 'bid', amount: 50 }).state;
    expect([s.seat, s.auction!.active]).toEqual([1, [0, 1]]);
    const won = play(s, { type: 'pass' });
    expect([won.state.lots[6].owner, won.state.players[0].cash, won.state.stage]).toEqual([0, 1450, 'manage']);
    expect(payments(won.events)).toEqual([[0, null, 50, 'auction']]);
  });

  test('nobody bids: it stays unowned, and a double still rolls again', () => {
    const start = game(3);
    start.players[0].at = 2;
    let s = roll(start, 2, 2).state;
    s = play(s, { type: 'auction' }).state;
    for (let i = 0; i < 3; i++) s = play(s, { type: 'pass' }).state;
    expect([s.lots[6].owner, s.stage, s.seat, s.auction]).toEqual([null, 'roll', 0, null]);
  });
});

describe('jail', () => {
  const jailed = (): State => {
    const s = game();
    Object.assign(s.players[0], { at: 10, jail: 1 });
    return s;
  };

  test('pay $50 then roll as usual', () => {
    const paid = play(jailed(), { type: 'jail', use: 'cash' }).state;
    expect([paid.players[0].cash, paid.players[0].jail, paid.stage]).toEqual([1450, 0, 'roll']);
  });

  test('a pass goes back under its deck', () => {
    const s = jailed();
    s.players[0].passes = ['bottle'];
    s.decks.bottle = s.decks.bottle.filter((c) => c !== 7);
    const used = play(s, { type: 'jail', use: 'pass' }).state;
    expect([used.players[0].passes, used.players[0].cash, used.decks.bottle.length, used.decks.bottle[11]]).toEqual([
      [],
      1500,
      12,
      7,
    ]);
  });

  test('doubles free you, move you, and do not roll again', () => {
    const free = roll(jailed(), 3, 3).state;
    expect([free.players[0].at, free.players[0].jail, free.stage, free.again]).toEqual([16, 0, 'buy', false]);
    expect(play(free, { type: 'buy' }).state.stage).toBe('manage');
  });

  test('after a third failed roll, pay $50 and move', () => {
    let s = jailed();
    for (const jail of [2, 3]) {
      s = roll(s, 1, 2).state;
      expect([s.players[0].jail, s.players[0].at, s.stage]).toEqual([jail, 10, 'manage']);
      s.stage = 'roll';
    }
    const third = roll(s, 4, 6);
    expect([third.state.players[0].jail, third.state.players[0].at, third.state.players[0].cash]).toEqual([0, 20, 1450]);
  });

  test('a third failure without $50 raises the money first, then moves', () => {
    const s = own(jailed(), 0, 39);
    Object.assign(s.players[0], { jail: 3, cash: 20 });
    const owing = roll(s, 4, 6);
    expect([owing.state.stage, owing.state.players[0].at, payments(owing.events)]).toEqual(['debt', 10, []]);
    const paid = play(owing.state, { type: 'mortgage', space: 39 });
    expect(payments(paid.events)).toEqual([
      [null, 0, 200, 'mortgage'],
      [0, null, 50, 'jail'],
    ]);
    expect([paid.state.players[0].at, paid.state.players[0].cash, paid.state.stage]).toEqual([20, 170, 'manage']);
  });

  test('rent still comes in from jail', () => {
    const s = own(jailed(), 0, 6);
    s.actor = s.seat = 1;
    expect(payments(roll(s, 2, 4).events)).toEqual([[1, 0, 10, 'rent']]);
  });
});
