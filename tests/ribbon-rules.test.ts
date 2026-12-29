import { expect, test } from 'bun:test';
import { CARDS, FINISH, PLACES, SPACES } from '../src/ribbon/board';
import { engine } from '../src/ribbon/engine';
import type { Event, State } from '../src/ribbon/types';
import { begin, rigged, seeded, spaceOf } from './ribbon-kit';

const draw = (s: State) => engine.act(s, { type: 'draw' }, seeded(5));
const moves = (events: Event[]) => events.filter((e) => e.type === 'move');

test('board: six landmarks in order, three muddy spots, two shortcuts, one card each', () => {
  expect(SPACES[0].kind).toBe('start');
  expect(SPACES[FINISH].kind).toBe('finish');
  expect(SPACES.flatMap((s) => (s.place ? [s.place] : []))).toEqual([...PLACES]);
  expect(SPACES.filter((s) => s.sticky).length).toBe(3);
  expect(SPACES.filter((s) => s.kind === 'path').every((s) => s.colour !== undefined)).toBe(true);
  const shortcuts = SPACES.flatMap((s, i) => (s.shortcut === undefined ? [] : [[i, s.shortcut]]));
  expect(shortcuts.length).toBe(2);
  for (const [from, to] of shortcuts) {
    expect(to).toBeGreaterThan(from);
    expect(SPACES[to].kind).toBe('path');
    expect(SPACES[to].sticky || SPACES[to].shortcut).toBeFalsy();
  }
  expect(CARDS.filter((c) => c.kind === 'place').length).toBe(6);
  for (const colour of [0, 1, 2, 3, 4, 5])
    expect(CARDS.filter((c) => c.kind !== 'place' && c.colour === colour).map((c) => c.kind)).toEqual(['one', 'one', 'two']);
});

test('begin takes 2 to 4 different characters; anything else changes nothing', () => {
  const s = engine.create('solo');
  for (const bad of [
    { type: 'draw' },
    { type: 'begin', pieces: ['fox'] },
    { type: 'begin', pieces: ['fox', 'fox'] },
    { type: 'begin', pieces: ['fox', 'wolf'] },
    { type: 'begin', pieces: ['fox', 'frog', 'owl', 'bunny', 'turtle'] },
    { type: 'fly' },
    null,
  ]) {
    const out = engine.act(s, bad as never);
    expect(out.state).toBe(s);
    expect(out.events).toEqual([]);
  }
  const out = engine.act(s, { type: 'begin', pieces: ['owl', 'frog'] }, seeded(2));
  expect(out.events).toEqual([{ type: 'turn', seat: 0 }]);
  expect([...out.state.deck].sort((a, b) => a - b)).toEqual([...CARDS.keys()]);
  expect(engine.name(out.state, 0)).toBe('You');
  expect(engine.name(out.state, 1)).toBe('Frog');
  expect(engine.act(out.state, { type: 'begin', pieces: ['owl', 'frog'] }).state).toBe(out.state);
});

test('one ribbon goes to the next space of the colour, two to the second; input is not touched', () => {
  for (const [kind, nth] of [['one', 1], ['two', 2]] as const) {
    const s = rigged(begin(), { kind, colour: 2 }, [11]);
    const before = JSON.stringify(s);
    const { state, events } = draw(s);
    const to = spaceOf(2, 11, nth);
    expect(state.players[0].at).toBe(to);
    expect(moves(events)).toEqual([
      { type: 'move', seat: 0, from: 11, path: Array.from({ length: to - 11 }, (_, i) => 12 + i), how: 'hop' },
    ]);
    expect(events[0]).toEqual({ type: 'draw', seat: 0, card: { kind, colour: 2 }, left: CARDS.length - 1 });
    expect(state.seat).toBe(1);
    expect(state.turns).toBe(1);
    expect(JSON.stringify(s)).toBe(before);
  }
});

test('a picture card flies forward or back, and staying put is no move', () => {
  const mill = SPACES.findIndex((s) => s.place === 'mill');
  for (const from of [0, 80]) {
    const { state, events } = draw(rigged(begin(), { kind: 'place', place: 'mill' }, [from]));
    expect(state.players[0].at).toBe(mill);
    expect(moves(events)).toEqual([{ type: 'move', seat: 0, from, path: [mill], how: 'fly' }]);
  }
  expect(moves(draw(rigged(begin(), { kind: 'place', place: 'mill' }, [mill])).events)).toEqual([]);
});

test('a ribbon landing takes the shortcut in a second move', () => {
  const entry = SPACES.findIndex((s) => s.shortcut !== undefined);
  const exit = SPACES[entry].shortcut!;
  const { state, events } = draw(rigged(begin(), { kind: 'one', colour: SPACES[entry].colour! }, [entry - 1]));
  expect(state.players[0].at).toBe(exit);
  expect(moves(events)).toEqual([
    { type: 'move', seat: 0, from: entry - 1, path: [entry], how: 'hop' },
    { type: 'move', seat: 0, from: entry, path: [exit], how: 'shortcut' },
  ]);
});

test('mud costs exactly one turn, which plays itself', () => {
  const mud = SPACES.findIndex((s) => s.sticky);
  const landed = draw(rigged(begin(), { kind: 'one', colour: SPACES[mud].colour! }, [mud - 1]));
  expect(landed.state.players[0].stuck).toBe(true);
  expect(landed.events.map((e) => e.type)).toEqual(['draw', 'move', 'stuck', 'turn']);
  const other = draw(rigged(landed.state, { kind: 'one', colour: 0 }));
  expect(other.events.slice(2)).toEqual([
    { type: 'turn', seat: 0 },
    { type: 'rest', seat: 0 },
    { type: 'turn', seat: 1 },
  ]);
  expect(other.state.seat).toBe(1);
  expect(other.state.players[0]).toMatchObject({ at: mud, stuck: false });
  expect(other.state.turns).toBe(3);
});

test('no space of the colour ahead wins; records count solo wins only', () => {
  for (const [mode, wins] of [['solo', 1], ['together', 0]] as const) {
    const { state, events } = draw(rigged(begin(mode), { kind: 'two', colour: 4 }, [FINISH - 2]));
    expect(state).toMatchObject({ stage: 'done', winner: 0, seat: 0, record: { games: 1, wins } });
    expect(state.players[0].at).toBe(FINISH);
    expect(events.at(-1)).toEqual({ type: 'over', winner: 0 });
    expect(state.log[0]).toBe(mode === 'solo' ? 'You win!' : 'Fox wins!');
    expect(draw(state).state).toBe(state);
  }
});

test('picture cards are played once: a reshuffle brings back ribbon cards only', () => {
  const begun = engine.act(engine.create('together'), { type: 'begin', pieces: ['fox', 'frog'] }).state;
  const spent = { ...begun, deck: [], used: [...begun.deck] };
  const { state } = engine.act(spent, { type: 'draw' }, () => 0);
  const places = [...CARDS.keys()].filter((id) => CARDS[id].kind === 'place');
  for (const id of places) expect(state.used).toContain(id);
  expect(state.deck.every((id) => CARDS[id].kind !== 'place')).toBe(true);
  expect([...state.deck, ...state.used]).toHaveLength(CARDS.length);
});

test('an empty deck reshuffles the used cards first', () => {
  const s = begin();
  const spent = { ...s, deck: [], used: [...s.deck] };
  const { state, events } = draw(spent);
  expect(events[0]).toEqual({ type: 'shuffle' });
  expect(events[1]).toMatchObject({ type: 'draw', left: CARDS.length - 7 }); // six pictures stay spent
  expect(state.used.length).toBe(7);
  expect([...state.deck, ...state.used].sort((a, b) => a - b)).toEqual([...CARDS.keys()]);
});

test('events alone rebuild every position, and matches stay in the tuned length', () => {
  for (const [players, low, high] of [[2, 30, 45], [4, 40, 58]]) {
    const turns: number[] = [];
    for (let game = 0; game < 1500; game++) {
      const random = seeded(game + players * 10_000);
      let s = begin('solo', players, random);
      const seen = s.players.map((p) => ({ ...p }));
      let due = 0;
      while (s.stage === 'draw') {
        const out = engine.act(s, { type: 'draw' }, random);
        for (const e of out.events) {
          if (e.type === 'move') {
            expect(seen[e.seat].at).toBe(e.from);
            seen[e.seat].at = e.path.at(-1)!;
          } else if (e.type === 'stuck') seen[e.seat].stuck = true;
          else if (e.type === 'rest') seen[e.seat].stuck = false;
          else if (e.type === 'turn') due = e.seat;
          expect(engine.say(e, out.state)).toBeTruthy();
        }
        s = out.state;
        expect(s.players).toEqual(seen);
        expect(s.seat).toBe(due as State['seat']);
        expect(s.log.length).toBeLessThanOrEqual(30);
        if (s.turns > 2000) throw Error('Unfinished match');
      }
      turns.push(s.turns);
    }
    turns.sort((a, b) => a - b);
    const median = turns[turns.length >> 1];
    expect(median).toBeGreaterThanOrEqual(low);
    expect(median).toBeLessThanOrEqual(high);
  }
});
