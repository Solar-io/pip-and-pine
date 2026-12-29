import { describe, expect, test } from 'bun:test';
import { engine, game, own, payments, play, roll } from './harbor-kit';
import type { Offer, State } from '../src/harbor/types';

describe('building', () => {
  test('needs a whole unmortgaged color, goes up and comes down evenly, sells for half', () => {
    let s = own(game(), 0, 21, 23);
    expect(engine.options(s).build).toEqual([]);
    own(s, 0, 24);
    s.lots[24].mortgaged = true;
    expect(engine.problem(s, { type: 'build', space: 21 })).toBe('Lift the mortgages in that color first');
    s.lots[24].mortgaged = false;
    expect(engine.options(s).build).toEqual([21, 23, 24]);
    s = play(s, { type: 'build', space: 21 }).state;
    expect([s.players[0].cash, s.lots[21].houses, engine.options(s).build]).toEqual([1350, 1, [23, 24]]);
    s = play(s, { type: 'build', space: 23 }).state;
    s = play(s, { type: 'build', space: 24 }).state;
    s = play(s, { type: 'build', space: 24 }).state;
    expect(engine.options(s).sell).toEqual([24]);
    s = play(s, { type: 'sell', space: 24 }).state;
    expect(s.players[0].cash).toBe(1500 - 4 * 150 + 75);
    expect(engine.problem(s, { type: 'mortgage', space: 21 })).toBe('Sell the buildings in that color first');
  });

  test('the fifth build is a hotel and there is no sixth', () => {
    let s = own(game(), 0, 1, 3);
    for (let level = 0; level < 5; level++)
      for (const space of [1, 3]) s = play(s, { type: 'build', space }).state;
    expect([s.lots[1].houses, engine.rent(s, 3), s.players[0].cash]).toEqual([5, 550, 1000]);
    expect(engine.problem(s, { type: 'build', space: 1 })).toBe('It already has a hotel');
  });

  test('allowed before the roll and before End turn, not while buying', () => {
    const s = own(game(), 0, 1, 3);
    expect(engine.problem(s, { type: 'build', space: 1 })).toBeNull();
    const buying = roll(s, 2, 4).state;
    expect(engine.options(buying).build).toEqual([]);
    const after = play(buying, { type: 'buy' }).state;
    expect(engine.problem(after, { type: 'build', space: 1 })).toBeNull();
  });
});

describe('mortgages', () => {
  test('receive half, lift for half plus ten percent, no rent while pledged', () => {
    let s = own(game(), 0, 39, 1, 37);
    s = play(s, { type: 'mortgage', space: 39 }).state;
    expect([s.players[0].cash, engine.rent(s, 39)]).toEqual([1700, 0]);
    expect(engine.rent(s, 37)).toBe(80); // the pledged deed still completes the color
    s = play(s, { type: 'lift', space: 39 }).state;
    expect(s.players[0].cash).toBe(1700 - 220);
    s = play(s, { type: 'mortgage', space: 1 }).state;
    s = play(s, { type: 'lift', space: 1 }).state;
    expect(s.players[0].cash).toBe(1480 + 30 - 33);
    s.lots[39].mortgaged = true;
    s.players[0].cash = 219;
    expect(engine.problem(s, { type: 'lift', space: 39 })).toBe('You need $220');
  });
});

describe('trading', () => {
  const offer = (give: Partial<Offer['give']>, get: Partial<Offer['get']>): Offer => ({
    from: 0,
    to: 1,
    give: { lots: [], cash: 0, passes: 0, ...give },
    get: { lots: [], cash: 0, passes: 0, ...get },
  });
  const table = () => {
    const s = own(own(game(3), 0, 1), 1, 3, 6);
    s.players[0].passes = ['fund'];
    s.decks.fund = s.decks.fund.filter((c) => c !== 9);
    s.lots[3].mortgaged = true;
    return s;
  };

  test('any mix of property, cash and jail passes; mortgages move unchanged', () => {
    const made = play(table(), { type: 'offer', offer: offer({ cash: 200, passes: 1 }, { lots: [3], cash: 20 }) });
    expect([made.state.stage, made.state.seat]).toEqual(['reply', 1]);
    const done = play(made.state, { type: 'accept' });
    const s = done.state;
    expect([s.lots[3].owner, s.lots[3].mortgaged, s.players[0].cash, s.players[1].cash]).toEqual([0, true, 1320, 1680]);
    expect([s.players[0].passes, s.players[1].passes, s.stage, s.seat]).toEqual([[], ['fund'], 'roll', 0]);
    expect(done.events).toContainEqual({ type: 'set', seat: 0, group: 0 });
    expect(payments(done.events)).toEqual([
      [0, 1, 200, 'trade'],
      [1, 0, 20, 'trade'],
    ]);
  });

  test('a computer rival says why it declines, and the offer is remembered', () => {
    const made = play(table(), { type: 'offer', offer: offer({ cash: 1 }, { lots: [3] }) }).state;
    const no = play(made, { type: 'decline' });
    expect(no.events).toEqual([{ type: 'answer', seat: 1, accepted: false, why: 'gives-set' }]);
    expect([no.state.stage, no.state.offer, no.state.declined?.length]).toEqual(['roll', null, 1]);
  });

  test('refused: built colors, what you do not have, other turns and while in debt', () => {
    const s = own(table(), 0, 21, 23, 24);
    s.lots[21].houses = 1;
    const no = (o: Offer) => expect(engine.problem(s, { type: 'offer', offer: o })).not.toBeNull();
    no(offer({ lots: [23] }, { lots: [6] }));
    no(offer({ lots: [6] }, {}));
    no(offer({ cash: 1501 }, { lots: [6] }));
    no(offer({ passes: 2 }, { lots: [6] }));
    no(offer({ cash: 10 }, { cash: 10 }));
    no({ ...offer({ cash: 10 }, { lots: [] }), from: 1, to: 2 });
    s.stage = 'debt';
    s.debts = [{ seat: 0, to: null, amount: 5000, why: 'card' }];
    no(offer({ cash: 10 }, { lots: [6] }));
    expect(engine.options(s).tradeWith).toEqual([]);
  });
});

describe('debt and bankruptcy', () => {
  // Seat 0 rolls onto seat 1's hotel on Anchor Court: $2,000.
  const owing = (cash: number, players = 3, mode: 'solo' | 'together' = 'together') => {
    const s = own(own(game(players, mode), 1, 37, 39), 0, 1, 3, 5);
    s.lots[39].houses = 5;
    s.lots[37].houses = 4;
    s.lots[1].houses = 1;
    s.players[0].at = 35;
    s.players[0].cash = cash;
    s.players[0].passes = ['fund'];
    s.decks.fund = s.decks.fund.filter((c) => c !== 9);
    return roll(s, 1, 3);
  };

  test('sell or mortgage until covered, then the rent is paid', () => {
    const debt = owing(1900);
    expect(debt.events.at(-1)).toEqual({ type: 'debt', seat: 0, to: 1, amount: 2000 });
    expect(payments(debt.events)).toEqual([]);
    let s = debt.state;
    expect([s.stage, s.seat, engine.options(s).build, engine.options(s).plain]).toEqual(['debt', 0, [], ['concede']]);
    s = play(s, { type: 'sell', space: 1 }).state; // 1925
    expect(s.stage).toBe('debt');
    const last = play(s, { type: 'mortgage', space: 5 }); // 2025
    expect(payments(last.events)).toEqual([
      [null, 0, 100, 'mortgage'],
      [0, 1, 2000, 'rent'],
    ]);
    expect([last.state.players[0].cash, last.state.players[1].cash, last.state.stage]).toEqual([25, 3500, 'manage']);
  });

  test('cannot cover it: buildings go, cash and deeds and passes pass to the creditor', () => {
    const debt = owing(10);
    expect(engine.options(debt.state).plain).toEqual(['bankrupt', 'concede']);
    const gone = play(debt.state, { type: 'bankrupt' });
    const s = gone.state;
    expect([s.players[0].out, s.players[0].cash, s.players[0].passes]).toEqual([true, 0, []]);
    expect([1, 3, 5].map((i) => [s.lots[i].owner, s.lots[i].houses])).toEqual([[1, 0], [1, 0], [1, 0]]);
    expect([s.players[1].cash, s.players[1].passes]).toEqual([1510, ['fund']]);
    expect(gone.events).toContainEqual({ type: 'set', seat: 1, group: 0 });
    expect(gone.events).toContainEqual({ type: 'out', seat: 0, to: 1 });
    expect([s.stage, s.actor]).toEqual(['roll', 1]);
  });

  test('bankrupt to the bank: deeds are for sale again, unmortgaged', () => {
    const s = own(game(3), 0, 1, 5);
    s.lots[5].mortgaged = true;
    s.players[0].cash = 40;
    const debt = roll(s, 1, 3).state; // $200 Harbor Dues
    let t = debt;
    t = play(t, { type: 'concede' }).state;
    expect(t.stage).toBe('done'); // solo: your leaving ends it
    const together = { ...structuredClone(debt), mode: 'together' as const };
    const gone = play(together, { type: 'concede' }).state;
    expect([gone.lots[1].owner, gone.lots[5].owner, gone.lots[5].mortgaged]).toEqual([null, null, false]);
    expect([gone.stage, gone.actor]).toEqual(['roll', 1]);
  });

  test('solo: your bankruptcy ends the match and the richest rival wins', () => {
    const s = own(game(3), 2, 39);
    s.players[0].cash = 40;
    const debt = roll(s, 1, 3).state;
    const gone = play(debt, { type: 'bankrupt' });
    expect([gone.state.stage, gone.state.winners, gone.state.record]).toEqual([
      'done',
      [2],
      { games: 1, wins: 0, best: 0 },
    ]);
    expect(gone.events.at(-1)).toEqual({ type: 'over', winners: [2], why: 'human-out' });
  });

  test('together: last player standing wins; solo win is recorded with your net worth', () => {
    for (const mode of ['together', 'solo'] as const) {
      const s = own(game(2, mode), 0, 39);
      s.actor = s.seat = 1;
      s.players[1].cash = 40;
      const gone = play(roll(s, 1, 3).state, { type: 'bankrupt' });
      expect(gone.state.winners).toEqual([0]);
      expect(gone.events.at(-1)).toEqual({ type: 'over', winners: [0], why: 'last' });
      expect(gone.state.record).toEqual(
        mode === 'solo' ? { games: 1, wins: 1, best: 1900 } : { games: 1, wins: 0, best: 0 },
      );
    }
  });
});

describe('cards', () => {
  // Draw one named card from the space before it and see what it did.
  function draw(deck: 'fund' | 'bottle', card: number, from = deck === 'fund' ? 14 : 19, setup?: (s: State) => void) {
    const s = game(3);
    s.decks[deck] = [card, ...s.decks[deck].filter((c) => c !== card)];
    s.players[0].at = from;
    setup?.(s);
    return roll(s, 1, 2);
  }
  const cash = (deck: 'fund' | 'bottle', card: number) => draw(deck, card).state.players.map((p) => p.cash);

  test('twelve cards a deck, drawn in order, used cards to the bottom', () => {
    expect([engine.cards.fund.length, engine.cards.bottle.length]).toEqual([12, 12]);
    const s = draw('fund', 0).state;
    expect([s.decks.fund.length, s.decks.fund[11]]).toEqual([12, 0]);
  });

  test('money cards', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((c) => cash('fund', c)[0] - 1500)).toEqual([
      200, 100, 100, 50, 50, 25, -50, -100, -50,
    ]);
    expect([8, 9, 10].map((c) => cash('bottle', c)[0] - 1500)).toEqual([150, 50, -50]);
  });

  test('both jail passes stay out of the deck while held', () => {
    for (const [deck, card] of [
      ['fund', 9],
      ['bottle', 7],
    ] as const) {
      const s = draw(deck, card).state;
      expect([s.players[0].passes, s.decks[deck].length, s.decks[deck].includes(card)]).toEqual([[deck], 11, false]);
    }
  });

  test('birthday: every other player pays $25, and a short one raises it', () => {
    expect(cash('fund', 10)).toEqual([1550, 1475, 1475]);
    const short = draw('fund', 10, 14, (s) => {
      own(s, 1, 39);
      s.players[1].cash = 5;
    });
    expect([short.state.stage, short.state.seat, short.state.players[0].cash]).toEqual(['debt', 1, 1525]);
    const paid = play(short.state, { type: 'mortgage', space: 39 }).state;
    expect([paid.players[0].cash, paid.players[1].cash, paid.stage, paid.seat]).toEqual([1550, 180, 'manage', 0]);
  });

  test('cards that travel', () => {
    const at = (deck: 'fund' | 'bottle', card: number, from?: number) => {
      const s = draw(deck, card, from).state;
      return [s.players[0].at, s.players[0].cash, s.stage];
    };
    expect(at('fund', 11)).toEqual([0, 1700, 'manage']);
    expect(at('bottle', 0)).toEqual([0, 1700, 'manage']);
    expect(at('bottle', 1)).toEqual([39, 1500, 'buy']);
    expect(at('bottle', 2)).toEqual([24, 1500, 'buy']);
    expect(at('bottle', 2, 33)).toEqual([24, 1700, 'buy']); // passing Start on the way
    expect(at('bottle', 3)).toEqual([25, 1500, 'buy']);
    expect(at('bottle', 4, 33)).toEqual([5, 1700, 'buy']);
    expect(at('bottle', 5)).toEqual([19, 1500, 'buy']);
  });

  test('the next ferry charges double when owned', () => {
    for (const card of [3, 4]) {
      const hit = draw('bottle', card, 19, (s) => own(s, 1, 25, 35));
      expect(payments(hit.events)).toEqual([[0, 1, 100, 'rent']]);
    }
  });

  test('go back three: no Start money, and the space counts', () => {
    const back = draw('bottle', 5, 4); // Bottle at 7, back to Harbor Dues
    expect(back.events).toContainEqual({ type: 'move', seat: 0, from: 7, path: [6, 5, 4], how: 'back' });
    expect([back.state.players[0].at, back.state.players[0].cash]).toEqual([4, 1300]);
  });

  test('go to jail', () => {
    const s = draw('bottle', 6).state;
    expect([s.players[0].at, s.players[0].jail, s.players[0].cash]).toEqual([10, 1, 1500]);
  });

  test('storm repairs: $25 a house, $100 a hotel', () => {
    const hit = draw('bottle', 11, 19, (s) => {
      own(s, 0, 1, 3);
      s.lots[1].houses = 5;
      s.lots[3].houses = 4;
    });
    expect(payments(hit.events)).toEqual([[0, null, 200, 'card']]);
    expect(payments(draw('bottle', 11).events)).toEqual([]);
  });
});

describe('plain sentences', () => {
  test('who paid whom, and where', () => {
    const s = own(game(), 1, 21);
    s.players[0].at = 17;
    const { state } = roll(s, 1, 3);
    expect(state.log.slice(0, 3)).toEqual([
      'You paid Marlowe $20 rent at Bell Street',
      'You landed on Bell Street',
      'You rolled 1 and 3',
    ]);
    const back = own(game(), 0, 21);
    back.actor = back.seat = 1;
    back.players[1].at = 17;
    const said = roll(back, 1, 3).events.map((e) => engine.say(e, back));
    expect(said).toContain('Marlowe paid you $20 rent at Bell Street');
  });

  test('the log is newest first and holds forty', () => {
    let s = game();
    s.log = Array(40).fill('old');
    s = roll(s, 1, 3).state;
    expect([s.log.length, s.log[0]]).toEqual([40, 'You paid $200 at Harbor Dues']);
  });
});
