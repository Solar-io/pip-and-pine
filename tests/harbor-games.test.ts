import { expect, test } from 'bun:test';
import { current } from '../src/harbor/save';
import type { Action, Offer, Seat, State } from '../src/harbor/types';
import { engine, game, own, play, seeded } from './harbor-kit';

const pick = <T>(list: T[], random: () => number) => list[Math.floor(random() * list.length)];

function anyOffer(s: State, random: () => number): Action | null {
  const to = pick(engine.options(s).tradeWith, random);
  if (to === undefined) return null;
  const side = (seat: Seat) => {
    const p = s.players[seat];
    return {
      lots: s.lots.flatMap((l, i) => (l.owner === seat && random() < 0.2 ? [i] : [])),
      cash: random() < 0.5 ? Math.floor(random() * p.cash * 0.3) : 0,
      passes: p.passes.length && random() < 0.5 ? 1 : 0,
    };
  };
  const offer: Offer = { from: s.actor, to, give: side(s.actor), get: side(to) };
  return engine.problem(s, { type: 'offer', offer }) ? null : { type: 'offer', offer };
}

// Any legal move at all, leaning toward the ones that keep a match going.
function anyMove(s: State, random: () => number): Action {
  const may = engine.options(s);
  const moves: Action[] = [];
  for (const type of may.plain) if (type !== 'concede') moves.push({ type });
  for (const use of may.jail) moves.push({ type: 'jail', use });
  if (may.bid) moves.push({ type: 'bid', amount: Math.min(may.bid.max, may.bid.min + Math.floor(random() * 60)) });
  for (const type of ['build', 'sell', 'mortgage', 'lift'] as const) {
    const space = pick(may[type], random);
    if (space !== undefined && (s.stage === 'debt' || random() < (type === 'build' ? 0.8 : 0.1)))
      moves.push({ type, space });
  }
  const offer = random() < 0.15 ? anyOffer(s, random) : null;
  if (offer) moves.push(offer);
  if (random() < 0.0005) moves.push({ type: 'concede' });
  return pick(moves, random);
}

function run(seed: number, choose: (s: State, random: () => number) => Action, seen: Set<string>) {
  const random = seeded(seed);
  const players = 2 + (seed % 3);
  let s = game(players, seed % 2 ? 'solo' : 'together', seed % 4 < 2 ? 'sharp' : 'relaxed');
  let steps = 0;
  for (; s.stage !== 'done'; steps++) {
    if (steps > 8000) throw Error(`seed ${seed} stalled in ${s.stage}`);
    const action = choose(s, random);
    const why = engine.problem(s, action);
    if (why) throw Error(`seed ${seed}: ${action.type} in ${s.stage}: ${why}`);
    const turn = engine.act(s, action, random);
    const drawn = turn.events.reduce(engine.apply, engine.shown(s));
    expect(drawn).toEqual(engine.shown(turn.state));
    const { stage } = turn.state;
    if (!current(turn.state, turn.state.mode))
      throw Error(`seed ${seed}: ${action.type} from ${s.stage} left an unloadable ${stage}`);
    for (const e of turn.events) seen.add(e.type);
    seen.add(action.type);
    s = turn.state;
  }
  return s;
}

const EVENTS = [
  'turn', 'lastCall', 'dice', 'move', 'land', 'card', 'cash', 'deed', 'set', 'houses', 'mortgage',
  'passes', 'auction', 'bid', 'pass', 'offer', 'answer', 'jail', 'debt', 'out', 'over',
];

test('events add up to the board, and every position loads, over random full matches', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 60; seed++) run(seed, anyMove, seen);
  expect(EVENTS.filter((type) => !seen.has(type))).toEqual([]);
}, 120_000);

test('computer players finish every match with legal moves', () => {
  const seen = new Set<string>();
  const ends = [];
  for (let seed = 1; seed <= 36; seed++) ends.push(run(seed, engine.choose, seen).stage);
  expect(ends).toEqual(Array(36).fill('done'));
  for (const move of ['buy', 'auction', 'bid', 'build', 'mortgage', 'offer', 'accept', 'bankrupt', 'jail', 'sell'])
    expect(seen).toContain(move);
}, 120_000);

test('computer players cannot see the deck order or the dice to come', () => {
  let s = game(3);
  const random = seeded(5);
  for (let i = 0; i < 300 && s.stage !== 'done'; i++) {
    const hidden = structuredClone(s);
    hidden.decks.fund.reverse();
    hidden.decks.bottle.reverse();
    const never = () => {
      throw Error('a computer player asked for chance');
    };
    expect(engine.choose(hidden, never)).toEqual(engine.choose(s, never));
    s = engine.act(s, engine.choose(s), random).state;
  }
});

test('only Sharp rivals propose, not before round 3, and not twice within three rounds', () => {
  const setup = (level: 'sharp' | 'relaxed', round: number, last = 0) => {
    const s = own(own(game(2, 'solo', level), 1, 21, 23), 0, 24);
    s.actor = s.seat = 1;
    s.round = round;
    s.offered = [0, last];
    return s;
  };
  expect(engine.choose(setup('sharp', 3)).type).toBe('offer');
  expect(engine.choose(setup('sharp', 2)).type).toBe('roll');
  expect(engine.choose(setup('sharp', 6, 4)).type).toBe('roll');
  expect(engine.choose(setup('sharp', 7, 4)).type).toBe('offer');
  expect(engine.choose(setup('relaxed', 9)).type).toBe('roll');

  const made = play(setup('sharp', 3), engine.choose(setup('sharp', 3))).state;
  const refused = play(made, { type: 'decline' }).state;
  refused.round = 20;
  const again = engine.choose(refused);
  expect(again.type === 'offer' && JSON.stringify(again.offer.get.lots) === '[24]' && !again.offer.give.lots.length).toBe(false);
});

test('a rival buys to finish a color even when it leaves little cash', () => {
  const s = own(game(2, 'solo', 'relaxed'), 1, 21, 23);
  s.actor = s.seat = 1;
  s.players[1].at = 24;
  s.players[1].cash = 250;
  s.stage = 'buy';
  expect(engine.choose(s)).toEqual({ type: 'buy' });
});

// Twine Street and Cork Street are held; Bobbin Street ($120) is under the hammer.
test.each([
  ['relaxed', 180, 180],
  ['sharp', 200, 240],
] as const)('%s rivals will not let a color go for a few dollars', (level, stops, mine) => {
  const auction = (holder: Seat) => {
    const s = own(game(2, 'solo', level), holder, 6, 8);
    s.players[0].at = 9;
    s.stage = 'buy';
    return play(s, { type: 'auction' }).state;
  };
  // You hold the other two and bid $10 more than the rival every time.
  let s = auction(0);
  let highest = 0;
  s = play(s, { type: 'bid', amount: 10 }).state;
  while (s.stage === 'auction') {
    if (s.seat === 0) s = play(s, { type: 'bid', amount: s.auction!.bid + 10 }).state;
    else {
      const action = engine.choose(s);
      if (action.type === 'bid') highest = action.amount;
      s = play(s, action).state;
    }
  }
  expect(highest).toBe(stops);
  expect(s.lots[9].owner).toBe(0);
  expect(s.players[0].cash).toBe(1500 - stops - 10);

  // The same when the color is the rival's own to finish.
  s = play(auction(1), { type: 'bid', amount: mine - 10 }).state;
  expect(engine.choose(s)).toEqual({ type: 'bid', amount: mine });
  s.auction!.bid = mine;
  expect(engine.choose(s)).toEqual({ type: 'pass' });
});
