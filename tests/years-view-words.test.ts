import { expect, test } from 'bun:test';
import type { Event, State } from '../src/years/types';
import { aboard, ahead, describe, digest, journey, nextStop, tell, together } from '../src/years/view/words';
import { engine, seeded } from './years-kit';

const LEFTOVER = /undefined|NaN|\bnull\b|\[object|Player \d|\$\d{4}|\bYou (is|has|was)\b|\byou (is|has|was)\b| {2}|\.\./;
type Turn = { before: State; after: State; events: Event[] };
/** Whole matches of 2, 3 and 4 players, alone and on a shared screen. */
function matches(n: number): Turn[] {
  const turns: Turn[] = [];
  for (let g = 0; g < n; g++) {
    const random = seeded(g + 1);
    const pieces = (['fox', 'owl', 'frog', 'rabbit'] as const).slice(0, 2 + (g % 3));
    let s = engine.act(engine.create(g % 2 ? 'solo' : 'together'), { type: 'begin', pieces: [...pieces] }, random).state;
    while (s.stage !== 'done') {
      const { state, events } = engine.act(s, engine.choose(s, random), random);
      turns.push({ before: s, after: state, events });
      s = state;
    }
  }
  return turns;
}
const turns = matches(36);

/** Every moment of a turn, as the table plays it. */
function moments({ before, after, events }: Turn) {
  let board = engine.shown(before);
  const list = [];
  for (let i = 0; i < events.length; ) {
    const group = events.slice(i, i + together(events, i));
    list.push({ group, told: tell(engine, before, after, events, i, board) });
    board = group.reduce(engine.apply, board);
    i += group.length;
  }
  return { list, board };
}

test('playing the events moment by moment ends on the board the rules saved', () => {
  for (const turn of turns) expect(moments(turn).board).toEqual(engine.shown(turn.after));
});

test('every kind of event has a sentence, and none has a hole in it', () => {
  const told = new Set<string>();
  const met = new Set<string>();
  for (const turn of turns)
    for (const { group, told: line } of moments(turn).list) {
      for (const e of group) met.add(e.type);
      if (!line) continue;
      for (const e of group) told.add(e.type);
      expect(line.say).toMatch(/^\S.*[^.\s]$/);
      expect([line.say, line.note, line.aloud].filter(Boolean).join(' | ')).not.toMatch(LEFTOVER);
      expect(line.hold).toBeGreaterThanOrEqual(0);
    }
  // A move is shown hop by hop; the sentence is the spin's. Loans settled are told with their sums.
  expect([...met].filter((type) => !told.has(type))).toEqual(['move']);
});

test('money never changes hands without a sentence that names the sum', () => {
  let sums = 0;
  for (const turn of turns)
    for (const { group, told: line } of moments(turn).list) {
      const paid = group.filter((e) => e.type === 'cash');
      if (!paid.length || paid[0].why === 'start') continue;
      sums++;
      const each = paid[0].amount.toLocaleString('en-US');
      const all = paid.reduce((sum, e) => sum + e.amount, 0).toLocaleString('en-US');
      const text = `${line!.say} ${line!.note ?? ''}`;
      expect(text.includes(`$${each}`) || text.includes(`$${all}`)).toBe(true);
    }
  expect(sums).toBeGreaterThan(500);
});

test('the list of what happened reads as whole sentences and keeps the newest line first', () => {
  for (const { after } of turns) {
    const lines = digest(engine, after.log);
    expect(lines.length).toBeLessThanOrEqual(after.log.length);
    for (const line of lines) expect(line).not.toMatch(LEFTOVER);
    for (const line of lines) expect(line).not.toMatch(/ stopped at (?!the )/);
  }
  const { log } = turns[turns.length - 1].after;
  expect(digest(engine, log)[0]).toMatch(/won|tied/);
});

test('the guests of one wedding give in one line', () => {
  const log = (...names: string[]) => names.map((who) => `${who} paid Finch $4,000 as a wedding gift`);
  expect(digest(engine, [...log('You', 'Piper', 'Marlowe'), 'Finch spun 4 for wedding gifts'])).toEqual(['Marlowe, Piper and you each paid Finch $4,000 as a wedding gift', 'Finch spun 4 for wedding gifts']);
  expect(digest(engine, log('You'))).toEqual(['You paid Finch $4,000 as a wedding gift']);
});

test('a look at any space or wagon says what it does', () => {
  const s = turns[200].after;
  const board = engine.shown(s);
  engine.spaces.forEach((_, id) => {
    const { name, does } = describe(engine, s, board, id);
    expect(`${name}. ${does}`).not.toMatch(LEFTOVER);
    expect(does).toMatch(/\.$/);
  });
  s.players.forEach((_, seat) => expect(aboard(engine, s, board, seat as 0).does).not.toMatch(LEFTOVER));
});

test('the numbers ahead are the spaces a spin would reach, up to the next stop', () => {
  for (const { before, events } of turns) {
    const spin = events.findIndex((e) => e.type === 'spin' && e.use === 'move');
    const roll = spin < 0 ? null : journey(events, spin + 1);
    if (!roll) continue;
    const { value } = events[spin] as Extract<Event, { type: 'spin' }>;
    const me = before.players[before.seat];
    const path = ahead(engine, me.at, me.way);
    expect(roll.to).toBe(path[Math.min(value, path.length) - 1]);
    expect(nextStop(engine, me.at, me.way)).toMatch(/^Next stop: .+, \d+ spaces? on\.$/);
  }
});

test('the last sentence gives the gap, and your own place when it is neither first nor second', () => {
  const s = turns.find(({ after }) => after.mode === 'solo' && after.players.length === 4 && after.stage === 'done')!.after;
  const note = (cash: number[], winners: number[]) => {
    const end = { ...s, players: s.players.map((p, i) => ({ ...p, cash: cash[i] })), winners } as State;
    return tell(engine, end, end, [{ type: 'over', winners: end.winners }], 0, engine.shown(end))!.note;
  };
  expect(note([900, 400, 300, 200], [0])).toBe('Marlowe came second, $500 behind.');
  expect(note([400, 900, 300, 200], [1])).toBe('You came second, $500 behind.');
  expect(note([300, 900, 400, 200], [1])).toBe('Piper came second, $500 behind. You came third.');
  expect(note([200, 900, 400, 300], [1])).toBe('Piper came second, $500 behind. You came fourth.');
  expect(note([200, 900, 900, 300], [1, 2])).toBe('Finch came next, $600 behind. You came fourth.');
  expect(note([900, 900, 900, 900], [0, 1, 2, 3])).toBe('A perfect tie.');
});

test('the log tells a wedding once', () => {
  expect(digest(engine, ['You got married', 'You stopped at Wedding'])).toEqual(['You got married']);
});
