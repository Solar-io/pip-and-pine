import { expect, test } from 'bun:test';
import { CHUTES, LADDERS, SAFE, SUMMIT } from '../src/post/board';
import { CARDS, COUNTS, pack } from '../src/post/cards';
import { engine } from '../src/post/engine';
import type { CardKind, Event, State } from '../src/post/types';
import { draw, game, holding, keys, move, pawns, placed, seeded } from './post-kit';

const types = (events: Event[]) => events.map((e) => e.type);

test('the board and deck match src/post/RULES.md', async () => {
  const spec = await Bun.file('src/post/RULES.md').text();
  const pairs = (m: ReadonlyMap<number, number>) => [...m].map(([a, b]) => `${a}>${b}`).join(', ');
  expect(spec).toContain(`Ladders (foot > top): ${pairs(LADDERS)}.`);
  expect(spec).toContain(`Chutes (top > bottom): ${pairs(CHUTES)}.`);
  expect(spec).toContain(`${pack().length} cards, shuffled`);
  for (const [kind, count] of Object.entries(COUNTS))
    expect(spec).toContain(`| ${kind === 'return' ? CARDS.return.title : kind} | ${count} |`);
});

test('no ladder or chute end is shared or sits on square 1 or in the safe stretch', () => {
  const ends = [...LADDERS, ...CHUTES].flat();
  expect(new Set(ends).size).toBe(ends.length);
  for (const end of ends) expect(end > 1 && end < SAFE).toBe(true);
  for (const [foot, top] of LADDERS) expect(top).toBeGreaterThan(foot);
  for (const [top, bottom] of CHUTES) expect(bottom).toBeLessThan(top);
});

test('each player begins with one courier on square 1, and seat 0 draws first', () => {
  const s = game(4);
  expect(pawns(s)).toEqual([[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0]]);
  expect([s.seat, s.stage, s.deck.length]).toEqual([0, 'draw', pack().length]);
  expect(engine.options(s)).toEqual({ draw: true, moves: [] });
});

test('a match needs 2 to 4 different animals', () => {
  const setup = engine.create('solo');
  for (const pieces of [['fox'], ['fox', 'fox'], ['fox', 'cat'], ['fox', 'hare', 'badger', 'goat', 'owl']])
    expect(engine.act(setup, { type: 'begin', pieces, level: 'relaxed' } as never).state).toBe(setup);
});

test('1 and 2 send a courier out or move; only a 2 draws again', () => {
  const one = holding([[1 + 9, 0, 0], [30, 0, 0]], '1');
  expect(keys(one)).toEqual(['o1', 'w0:1']);
  expect(move(one, 'o1').state.seat).toBe(1);
  const two = holding([[10, 0, 0], [30, 0, 0]], '2');
  const played = move(two, 'w0:2');
  expect(types(played.events)).toEqual(['walk', 'again']);
  expect([played.state.seat, played.state.turns, played.state.stage]).toEqual([0, 0, 'draw']);
});

test('a move ending on a ladder climbs it, and on a chute top slides down', () => {
  const up = move(holding([[1, 0, 0], [30, 0, 0]], '3'), 'w0:3');
  expect(up.events.slice(0, 2)).toEqual([
    { type: 'walk', seat: 0, pawn: 0, from: 1, path: [2, 3, 4], how: 'walk' },
    { type: 'ride', seat: 0, pawn: 0, from: 4, to: 14, kind: 'ladder' },
  ]);
  const down = move(holding([[15, 0, 0], [30, 0, 0]], '3'), 'w0:3');
  expect(down.events[1]).toEqual({ type: 'ride', seat: 0, pawn: 0, from: 18, to: 2, kind: 'chute' });
  expect(down.state.players[0].pawns[0]).toBe(2);
  // Passing over one does nothing.
  expect(move(holding([[1, 0, 0], [30, 0, 0]], '5'), 'w0:5').state.players[0].pawns[0]).toBe(6);
});

test('4 goes back, never below square 1, and may ride from there', () => {
  const s = holding([[20, 3, 0], [30, 0, 0]], '4');
  expect(keys(s)).toEqual(['b0:4', 'b1:4']);
  expect(move(s, 'b1:4').state.players[0].pawns).toEqual([20, 1, 0]);
  expect(move(holding([[8, 0, 0], [30, 0, 0]], '4'), 'b0:4').state.players[0].pawns[0]).toBe(14);
  // From square 1 there is nowhere to go back to, so the turn passes.
  const stuck = draw(placed([[1, 0, 0], [30, 0, 0]], '4'));
  expect(types(stuck.events)).toEqual(['card', 'stuck', 'turn']);
  expect([stuck.state.seat, stuck.state.stage, stuck.state.card]).toEqual([1, 'draw', null]);
});

test('ending on a rival sends them home, after any ride', () => {
  const s = holding([[1, 0, 0], [14, 0, 0]], '3'); // 4 climbs to 14
  expect(engine.options(s).moves[0].bumps).toEqual([{ seat: 1, pawn: 0, at: 14 }]);
  const hit = move(s, 'w0:3');
  expect(types(hit.events)).toEqual(['walk', 'ride', 'bump', 'turn']);
  expect(pawns(hit.state)).toEqual([[14, 0, 0], [0, 0, 0]]);
  // Sending out onto square 1 bumps too.
  expect(pawns(move(holding([[10, 0, 0], [1, 0, 0]], '1'), 'o1').state)).toEqual([[10, 1, 0], [0, 0, 0]]);
});

test('no courier may end on a friend below the safe stretch', () => {
  expect(keys(holding([[10, 13, 0], [30, 0, 0]], '3'))).toEqual(['w1:3']);
  // The ladder's top counts, not the foot.
  expect(keys(holding([[1, 14, 0], [30, 0, 0]], '3'))).toEqual(['w1:3']);
  expect(keys(holding([[1, 0, 0], [30, 0, 0]], '1'))).toEqual(['w0:1']);
});

test('the safe stretch is shared and nobody there is hit', () => {
  const s = holding([[57, 60, 0], [60, 60, 62]], '3');
  const played = move(s, 'w0:3');
  expect(pawns(played.state)).toEqual([[60, 60, 0], [60, 60, 62]]);
  expect(types(played.events)).not.toContain('bump');
  expect(keys(holding([[10, 0, 0], [59, 60, 63]], '11'))).toEqual(['w0:11']);
  expect(keys(holding([[60, 0, 0], [30, 0, 0]], '11'))).toEqual(['w0:11']);
  // No rival in reach: Return to Sender is a move of 4.
  expect(keys(holding([[10, 0, 0], [59, 0, 0]], 'return'))).toEqual(['w0:4']);
});

test('moving past 64 stops at the summit and delivers', () => {
  const played = move(holding([[60, 1, 0], [30, 0, 0]], '12'), 'w0:12');
  expect(played.events.slice(0, 2)).toEqual([
    { type: 'walk', seat: 0, pawn: 0, from: 60, path: [61, 62, 63, 64], how: 'walk' },
    { type: 'arrive', seat: 0, pawn: 0 },
  ]);
  // A delivered courier never moves again.
  expect(keys(holding([[SUMMIT, 5, 0], [30, 0, 0]], '10'))).toEqual(['w1:10', 'b1:1']);
});

test('7 moves one courier or splits between two, the second after the first', () => {
  const s = holding([[5, 20, 0], [30, 0, 0]], '7');
  const moves = engine.options(s).moves;
  expect(moves.filter((m) => m.steps.length === 1).map((m) => m.key)).toEqual(['w0:7', 'w1:7']);
  expect(keys(s)).toContain('w0:3,w1:4');
  expect(keys(s)).toContain('w1:4,w0:3');
  for (const m of moves.filter((m) => m.steps.length === 2)) {
    expect(m.steps[0].pawn).not.toBe(m.steps[1].pawn);
    expect(m.steps.reduce((n, x) => n + x.via - x.from, 0)).toBe(7);
  }
  // The first courier bumps, which the second step then sees.
  const bump = move(holding([[22, 27, 0], [25, 0, 0]], '7'), 'w0:3,w1:4');
  expect(pawns(bump.state)).toEqual([[25, 31, 0], [0, 0, 0]]);
  // 5 to 8 would sit on a friend until that friend has left.
  const order = keys(holding([[5, 8, 0], [30, 0, 0]], '7'));
  expect(order).toContain('w1:4,w0:3');
  expect(order).not.toContain('w0:3,w1:4');
});

test('10 goes forward 10 or back 1', () => {
  expect(keys(holding([[20, 0, 0], [40, 0, 0]], '10'))).toEqual(['w0:10', 'b0:1']);
});

test('11 moves or trades places with a rival, without riding', () => {
  const s = holding([[5, 0, 0], [20, 61, 0]], '11');
  expect(keys(s)).toEqual(['w0:11', 's0:1.0']);
  const swap = engine.options(s).moves[1];
  expect(swap.swaps).toEqual({ seat: 1, pawn: 0, from: 20, to: 5 });
  expect(swap.bumps).toEqual([{ seat: 1, pawn: 0, at: 20 }]);
  const played = move(s, swap.key);
  expect(types(played.events)).toEqual(['jump', 'jump', 'turn']);
  expect(pawns(played.state)).toEqual([[20, 0, 0], [5, 61, 0]]);
});

test('Return to Sender takes a rival’s square from the depot', () => {
  const s = holding([[10, 0, 0], [33, 45, 61]], 'return');
  expect(keys(s)).toEqual(['r1:1.0', 'r1:1.1']);
  const played = move(s, 'r1:1.1');
  expect(types(played.events)).toEqual(['jump', 'bump', 'turn']);
  expect(pawns(played.state)).toEqual([[10, 45, 0], [33, 0, 61]]);
  expect(keys(holding([[10, 20, 30], [45, 0, 0]], 'return'))).toEqual(['w0:4', 'w1:4', 'w2:4']);
});

test('the third delivery wins and counts once toward the solo record', () => {
  const s = holding([[64, 64, 60], [30, 0, 0]], '5');
  const won = move(s, 'w2:5');
  expect(types(won.events)).toEqual(['walk', 'arrive', 'over']);
  expect([won.state.stage, won.state.winner]).toEqual(['done', 0]);
  expect(won.state.record).toEqual({ games: 1, wins: 1 });
  expect(engine.options(won.state)).toEqual({ draw: false, moves: [] });
  expect(draw(won.state).state).toBe(won.state);
  expect(move(holding([[64, 64, 60], [30, 0, 0]], '5', 'together'), 'w2:5').state.record).toEqual({ games: 0, wins: 0 });
});

test('the discards are shuffled into a new deck when the deck is spent', () => {
  const s = game();
  s.discard = s.deck;
  s.deck = [];
  const drawn = engine.act(s, { type: 'draw' }, seeded(1));
  expect(types(drawn.events).slice(0, 2)).toEqual(['shuffle', 'card']);
  expect(drawn.state.deck.length + drawn.state.discard.length + (drawn.state.card ? 1 : 0)).toBe(pack().length);
});

test('illegal actions return the same state and no events', () => {
  const waiting = holding([[10, 0, 0], [30, 0, 0]], '3');
  const ready = game();
  for (const [s, a] of [
    [waiting, { type: 'draw' }],
    [waiting, { type: 'move', key: 'w0:4' }],
    [waiting, { type: 'begin', pieces: ['fox', 'owl'], level: 'relaxed' }],
    [ready, { type: 'move', key: 'w0:3' }],
    [ready, { type: 'nonsense' }],
  ] as const) {
    const result = engine.act(s as State, a as never);
    expect(result.state).toBe(s as State);
    expect(result.events).toEqual([]);
  }
});

test('friends never stack on square 1 by swapping or returning there', () => {
  // Everyone starts on square 1, so a rival can stand beside a friend.
  expect(keys(holding([[1, 20, 0], [1, 0, 0]], '11'))).toEqual(['w0:11', 'w1:11']);
  expect(keys(holding([[1, 0, 0], [1, 0, 0]], 'return'))).toEqual(['w0:4']);
  // Nor may the swapped rival be sent onto its own friend there.
  expect(keys(holding([[1, 0, 0], [1, 20, 0]], '11'))).toEqual(['w0:11']);
  // With no friend there, the returning courier sends only that rival home.
  const s = holding([[20, 0, 0], [1, 0, 0], [1, 0, 0]], 'return');
  expect(pawns(move(s, 'r1:1.0').state)).toEqual([[20, 1, 0], [0, 0, 0], [1, 0, 0]]);
});

test('over many matches events rebuild the board, cards are conserved and nothing is mutated', () => {
  for (let seed = 0; seed < 150; seed++) {
    const random = seeded(seed);
    let s = engine.create(seed % 2 ? 'together' : 'solo');
    let steps = 0;
    while (s.stage !== 'done') {
      const action = engine.choose({ ...s, level: seed % 3 ? 'sharp' : 'relaxed' }, random);
      const before = JSON.stringify(s);
      const { state, events } = engine.act(s, action, random);
      expect(state).not.toBe(s);
      expect(JSON.stringify(s)).toBe(before);
      expect(events.reduce(engine.apply, engine.shown(s))).toEqual(engine.shown(state));
      if (state.players.length) {
        expect(state.deck.length + state.discard.length + (state.card ? 1 : 0)).toBe(pack().length);
        const low = state.players.flatMap((p) => p.pawns).filter((at) => at > 0 && at < SAFE);
        // Square 1, where everyone starts, is the only one rivals share.
        expect(new Set(low.filter((at) => at > 1)).size).toBe(low.filter((at) => at > 1).length);
        for (const p of state.players) {
          const own = p.pawns.filter((at) => at > 0 && at < SAFE);
          expect(new Set(own).size).toBe(own.length);
        }
        for (const at of low) expect(LADDERS.has(at) || CHUTES.has(at)).toBe(false);
        const names = engine.options(state).moves.map((m) => m.key);
        expect(new Set(names).size).toBe(names.length);
      }
      expect(state.log.length).toBeLessThanOrEqual(40);
      s = state;
      expect(++steps).toBeLessThan(4000);
    }
    expect(s.players[s.winner!].pawns).toEqual([64, 64, 64]);
  }
});

test('sentences name the animal on a shared screen and “You” in solo', () => {
  const solo = move(holding([[1, 0, 0], [14, 0, 0]], '3'), 'w0:3');
  expect(solo.state.log.slice(0, 4)).toEqual([
    'You sent Marlowe’s hare back to the depot.',
    'Your fox climbed a ladder to square 14.',
    'Your fox moved from 1 to square 4.',
    'You drew a 3.',
  ]);
  const shared = move(holding([[1, 0, 0], [14, 0, 0]], '3', 'together'), 'w0:3');
  expect(shared.state.log[0]).toBe('Fox sent Hare back to the depot.');
  expect(engine.name(shared.state, 1)).toBe('Hare');
  expect(engine.name(solo.state, 1)).toBe('Marlowe');
  for (const card of ['8', '11', 'return'] as CardKind[]) {
    const line = engine.say({ type: 'card', seat: 1, card }, solo.state);
    expect(line).toBe(`Marlowe drew ${card === 'return' ? 'Return to Sender' : `an ${card}`}.`);
  }
});

test('move labels say where the courier goes', () => {
  expect(engine.options(holding([[1, 0, 0], [30, 0, 0]], '3')).moves[0].label).toBe('Square 1 to square 4, climbs to 14');
  expect(engine.options(holding([[60, 0, 0], [30, 0, 0]], '8')).moves[0].label).toBe('Square 60 to the summit');
});
