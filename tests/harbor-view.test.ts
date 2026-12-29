import { expect, test } from 'bun:test';
import { SETS } from '../src/harbor/board';
import type { Seat, State } from '../src/harbor/types';
import { destination, ending, explain, kin, recap, spaceLabel, sums, tell } from '../src/harbor/view/words';
import { harbor } from '../src/shelf/tabletop';
import { engine, faces, game, own, play, seeded } from './harbor-kit';

const broken = /undefined|NaN|null|\[object|Player \d|\$\d{4}/;

/** Everything the panel says for one decision, as [who, sentence, note]. */
function told(before: State, after: State, events: ReturnType<typeof play>['events']) {
  let board = engine.shown(before);
  return events.flatMap((e, i) => {
    const line = tell(engine, before, after, events, i, board);
    board = engine.apply(board, e);
    return line ? [{ e, ...line, say: sums(line.say) }] : []; // as the panel prints it
  });
}
const lines = (s: State, a: Parameters<typeof play>[1], random?: () => number) => {
  const { state, events } = play(s, a, random);
  return told(s, state, events).map((l) => [l.say, l.note ?? '']);
};

test('a rival’s turn says who rolled, where they went and what they paid', () => {
  const s = own(game(4), 2, 6, 8, 9);
  s.lots[8].houses = 1;
  s.actor = s.seat = 1;
  s.stage = 'roll';
  s.players[1].at = 1;
  expect(lines(s, { type: 'roll' }, faces(3, 4))).toEqual([
    ['Marlowe rolled 7', 'Moving to Cork Street'],
    ['Marlowe landed on Cork Street', ''],
    ['Marlowe paid Piper $45 rent at Cork Street', 'With 1 house on it.'],
  ]);
});

test('passing Start, a double and jail are all explained', () => {
  const s = game(3);
  s.actor = s.seat = 1;
  s.stage = 'roll';
  s.players[1].at = 35;
  own(s, 1, 3);
  expect(lines(s, { type: 'roll' }, faces(4, 4))).toEqual([
    ['Marlowe rolled 8', 'Moving to Limpet Row, then another roll: it was a double.'],
    ['Marlowe collected $200 at Start', ''],
    ['Marlowe landed on Limpet Row', 'Marlowe owns it, so there is no rent.'],
  ]);
  const jailed = game(3);
  jailed.actor = jailed.seat = 1;
  jailed.stage = 'roll';
  jailed.players[1].at = 25;
  expect(lines(jailed, { type: 'roll' }, faces(2, 3)).slice(0, 3)).toEqual([
    ['Marlowe rolled 5', 'Moving to Go to Jail'],
    ['Marlowe landed on Go to Jail', ''],
    ['Marlowe went to jail', 'No $200 for passing Start.'],
  ]);
});

test('on a shared screen the pieces are the names', () => {
  const s = own(game(3, 'together'), 1, 5, 15);
  s.stage = 'roll';
  s.players[0].at = 0;
  expect(lines(s, { type: 'roll' }, faces(2, 3))).toEqual([
    ['Gull rolled 5', 'Moving to North Ferry'],
    ['Gull landed on North Ferry', ''],
    ['Gull paid Crab $50 rent at North Ferry', '2 ferries owned.'],
  ]);
});

test('whole matches: every decision is told, by name, with nothing broken', () => {
  let decisions = 0;
  const seen = new Set<string>();
  for (const mode of ['solo', 'together'] as const)
    for (let seed = 1; seed <= 12; seed++) {
      const random = seeded(seed);
      let s = game(4, mode, seed % 2 ? 'sharp' : 'relaxed');
      const names = s.players.map((_, i) => engine.name(s, i as Seat));
      while (s.stage !== 'done') {
        const before = s;
        const turn = engine.act(s, engine.choose(s), random);
        s = turn.state;
        decisions++;
        const said = told(before, s, turn.events);
        expect(said.length).toBeGreaterThan(0);
        for (const line of said) {
          seen.add(line.e.type);
          const text = `${line.say} | ${line.note ?? ''}`;
          expect(text).not.toMatch(broken);
          // The panel shows this player's face, and the sentence is about them or names the news.
          expect(names[line.who]).toBeDefined();
          if (['dice', 'land', 'card', 'bid', 'answer', 'out', 'houses', 'set', 'debt'].includes(line.e.type))
            expect(line.say.startsWith(names[line.who]) || /^A third double/.test(line.say)).toBe(true);
          if (mode === 'solo' && line.who !== 0) expect(line.say).not.toMatch(/^You /);
        }
        turn.events.forEach((e, i) => {
          if (e.type !== 'dice') return;
          const land = turn.events.find((x, k) => k > i && x.type === 'land');
          const to = destination(turn.events, i + 1);
          if (to !== null && land?.type === 'land') expect(to).toBe(land.space);
        });
      }
      expect(ending(engine, s)).not.toMatch(broken);
    }
  expect(decisions).toBeGreaterThan(5000);
  for (const type of ['turn', 'dice', 'land', 'cash', 'card', 'set', 'houses', 'jail', 'lastCall', 'over']) expect(seen).toContain(type);
});

test('your turn opens with what the others did', () => {
  const s = game(4);
  expect(
    recap(engine, s, [
      { type: 'cash', from: 2, to: 0, amount: 1100, why: 'rent', space: 39 },
      { type: 'deed', space: 6, from: null, to: 1, why: 'buy' },
      { type: 'deed', space: 8, from: null, to: 1, why: 'auction' },
      { type: 'set', seat: 3, group: 0 },
    ]),
  ).toBe('Finch completed the green streets. Piper paid you $1,100. Marlowe bought Twine Street and Cork Street.');
  expect(recap(engine, s, [])).toBe('');
});

test('every space says what it is, who owns it and what it costs to land there', () => {
  const s = own(game(4), 2, 6, 8, 9);
  s.lots[9].houses = 5;
  s.lots[8].houses = 4;
  own(s, 3, 28);
  s.lots[28].mortgaged = true;
  s.players[1].at = 9;
  const say = (at: number) => spaceLabel(engine, s, engine.shown(s), at);
  expect(say(9)).toBe('Bobbin Street, pink streets, owned by Piper, rent $650, hotel, here: Marlowe');
  expect(say(28)).toBe('Ice House, utilities, owned by Finch, mortgaged, no rent');
  expect(say(5)).toBe('North Ferry, ferries, for sale, $200');
  for (const [i, space] of engine.spaces.entries()) {
    expect(say(i).startsWith(space.name)).toBe(true);
    expect(say(i)).not.toMatch(broken);
    if (space.kind !== 'property' && space.kind !== 'ferry' && space.kind !== 'utility')
      expect(explain(space).length).toBeGreaterThan(15);
  }
});

test('the cover is complete artwork with no holes', () => {
  const art = harbor();
  expect(art).not.toMatch(/undefined|NaN|var\(/);
  expect(art.match(/<g[ >]/g)?.length).toBe(art.match(/<\/g>/g)?.length);
});

test('your turn opens with what rivals built, before smaller news', () => {
  const s = own(own(game(4), 1, 16, 18, 19), 2, 37, 39);
  for (const i of [16, 18]) s.lots[i].houses = 3;
  s.lots[19].houses = 2;
  const up = (seat: Seat, space: number, from: number, to: number) => ({ type: 'houses', seat, space, from, to }) as const;
  const eight = [0, 1, 2].flatMap((n) => [16, 18, 19].filter((i) => s.lots[i].houses > n).map((i) => up(1, i, n, n + 1)));
  expect(eight).toHaveLength(8);
  expect(recap(engine, s, eight)).toBe('Marlowe built 8 houses on the orange streets. Rent there is now up to $550.');
  expect(
    recap(engine, s, [{ type: 'cash', from: 3, to: 0, amount: 50, why: 'rent', space: 5 }, { type: 'deed', space: 6, from: null, to: 3, why: 'buy' }, ...eight]),
  ).toBe('Marlowe built 8 houses on the orange streets. Rent there is now up to $550. Finch paid you $50. Finch bought Twine Street.');

  // One street, a hotel and two colors.
  expect(recap(engine, s, [up(1, 19, 1, 2)])).toBe('Marlowe built a house on Rudder Road. Rent there is now $240.');
  s.lots[37].houses = 4;
  s.lots[39].houses = 5;
  expect(recap(engine, s, [up(2, 39, 4, 5), up(2, 37, 3, 4)])).toBe('Piper built a house and a hotel on the teal streets. Rent there is now up to $2,000.');
  own(s, 1, 37);
  expect(recap(engine, s, [up(1, 37, 3, 4), up(1, 16, 2, 3)])).toBe('Marlowe built 2 houses on the orange and teal streets. Rent there is now up to $1,300.');

  // Your own buildings, and any sold or lost since, are not news.
  expect(recap(engine, s, [up(0, 16, 2, 3)])).toBe('');
  expect(recap(engine, s, [up(1, 19, 2, 3), up(1, 19, 3, 2)])).toBe('');
  expect(recap(engine, s, [up(3, 16, 2, 3)])).toBe('');
});

test('a color has one name everywhere', () => {
  const s = own(game(4), 0, 16, 18, 19);
  const won = { type: 'set', seat: 0, group: 3 } as const;
  expect(engine.say(won, s)).toBe('You completed the orange streets');
  expect(recap(engine, s, [{ ...won, seat: 1 }])).toBe('Marlowe completed the orange streets.');
  expect(spaceLabel(engine, s, engine.shown(s), 16)).toContain('orange streets');
  SETS.forEach(([at], group) => expect(engine.say({ ...won, group }, s)).toBe(`You completed the ${kin(engine.spaces[at])}`));
});
