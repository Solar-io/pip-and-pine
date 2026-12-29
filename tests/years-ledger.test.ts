// Every change to anyone's cash or loans must be readable in "What happened": the sentences on
// screen are parsed back into money and held to the board the rules saved.
import { expect, test } from 'bun:test';
import { PIECES } from '../src/years/board';
import { CARDS } from '../src/years/cards';
import type { Event, State } from '../src/years/types';
import { digest, tell, together } from '../src/years/view/words';
import { engine, on, play, seeded, spins } from './years-kit';

type Purse = { cash: number; loans: number };
const amount = (text: string) => Number(text.replace(/[$,]/g, ''));

/** What the sentences say happened to each player. */
function ledger(names: string[], sentences: readonly string[]): Purse[] {
  const book = names.map(() => ({ cash: 0, loans: 0 }));
  const seat = (name: string) => names.findIndex((n) => n.toLowerCase() === name.toLowerCase());
  const move = (name: string, sum: number) => {
    expect(seat(name)).toBeGreaterThanOrEqual(0);
    book[seat(name)].cash += sum;
  };
  const list = (text: string) => text.split(/, | and /);
  const loan = (name: string, text: string) => {
    for (const [, one, many] of text.matchAll(/took (?:a \$([\d,]+) loan|(\d+) loans of \$10,000)/g)) {
      const notes = one ? amount(one) / 10_000 : Number(many);
      move(name, notes * 10_000);
      book[seat(name)].loans += notes;
    }
  };
  for (const sentence of sentences) {
    const who = sentence.split(/[ ,]/)[0];
    let found: RegExpMatchArray | null;
    if ((found = sentence.match(/^(.+?) (?:each )?(?:paid (\S+) (\$[\d,]+) as a wedding gift|started with (\$[\d,]+))(?: \((.+)\))?$/))) {
      const [, payers, to, gift, start, loans = ''] = found;
      for (const name of list(payers)) {
        if (to) {
          move(name, -amount(gift));
          move(to, amount(gift));
        } else move(name, amount(start));
      }
      for (const part of loans ? loans.split(', ') : []) loan(part.split(' ')[0], part);
      continue;
    }
    if ((found = sentence.match(/^\S+ (?:paid (\$[\d,]+) to settle|had no cash, so the bank forgave) (\d+) loans?/))) {
      move(who, -amount(found[1] ?? '0'));
      book[seat(who)].loans -= Number(found[2]);
      continue;
    }
    if ((found = sentence.match(/ opened a keepsake: (\$[\d,]+)\./))) move(who, amount(found[1]));
    else if ((found = sentence.match(/ bought the .+ for (\$[\d,]+)/))) move(who, -amount(found[1]));
    else if ((found = sentence.match(/ sold the house for (\$[\d,]+)/))) move(who, amount(found[1]));
    else
      for (const [, verb, other, sum] of sentence.matchAll(/\b(paid|collected)(?: (\S+))? (\$[\d,]+)/g)) {
        move(who, verb === 'paid' ? -amount(sum) : amount(sum));
        if (other) move(other, amount(sum));
      }
    loan(who, sentence);
  }
  return book;
}

const purses = (s: State): Purse[] => s.players.map(({ cash, loans }) => ({ cash, loans }));
const diff = (a: Purse[], b: Purse[]) => a.map((p, i) => ({ cash: p.cash - (b[i]?.cash ?? 0), loans: p.loans - (b[i]?.loans ?? 0) }));

test('over many whole matches, every change in cash or loans is in a sentence with the name and the sum', () => {
  const seen = { loans: 0, forgiven: 0, weddings: 0 };
  for (let g = 0; g < 600; g++) {
    const random = seeded(g + 1);
    const pieces = PIECES.slice(0, 2 + (g % 3));
    let s = engine.create(g % 2 ? 'solo' : 'together');
    let before: Purse[] = [];
    const log: string[] = [];
    let names: string[] = [];
    while (s.stage !== 'done') {
      const action = s.stage === 'setup' ? { type: 'begin' as const, pieces } : engine.choose(s, random);
      const { state, events } = engine.act(s, action, random);
      names = state.players.map((_, i) => engine.name(state, i as 0));
      const said = engine.lines(events, state).filter((line): line is string => !!line).reverse();
      const told = digest(engine, said);
      expect([g, told, ledger(names, told)]).toEqual([g, told, diff(purses(state), before)]);
      for (const line of told) {
        if (line.includes('took ')) seen.loans++;
        if (line.includes('forgave')) seen.forgiven++;
        if (line.includes('wedding gift')) seen.weddings++;
      }
      log.unshift(...said);
      before = purses(state);
      s = state;
    }
    // Read as one long list, where lines from neighboring turns can be folded together.
    expect([g, ledger(names, digest(engine, log))]).toEqual([g, purses(s)]);
  }
  expect(seen.loans).toBeGreaterThan(100);
  expect(seen.weddings).toBeGreaterThan(100);
}, 30_000);

test('a wedding with three guests takes a gift from each, and one without cash borrows', () => {
  const s = on(29, 4);
  s.players[2].cash = 0;
  const { state, events } = play(s, { type: 'spin' }, spins(10, 9));
  expect(state.players.map((p) => p.cash)).toEqual([527_000, 491_000, 1_000, 491_000]);
  const told = digest(engine, engine.lines(events, state).filter((line): line is string => !!line).reverse());
  expect(told).toContain('Marlowe, Piper and Finch each paid you $9,000 as a wedding gift (Piper took a $10,000 loan)');
});

test('a card for homeowners or parents says who gets money, and why someone does not', () => {
  for (const [card, { effect }] of CARDS.entries()) {
    if (effect.do !== 'home' && effect.do !== 'children') continue;
    for (const has of [false, true]) {
      const s = on(1);
      Object.assign(s.players[0], { house: has ? 0 : null, children: has ? 2 : 0 });
      s.deck = [card];
      s.players[0].at = 3; // one short of a mailbox
      const { state, events } = play(s, { type: 'spin' }, spins(1));
      const i = events.findIndex((e) => e.type === 'card');
      const note = tell(engine, s, state, events, i, engine.shown(s))!.note!;
      const line = engine.lines(events, state)[i]!;
      expect(note).toContain(has ? 'You have' : 'no');
      expect(note).not.toContain('nothing happens');
      expect(line.includes('No money moved')).toBe(!has);
    }
  }
});

test('a payment that needed a loan is one sentence', () => {
  const s = on(8); // two short of the library book
  s.players[0].cash = 0;
  const { state, events } = play(s, { type: 'spin' }, spins(1));
  const lines = engine.lines(events, state).filter(Boolean);
  expect(lines).toContain('You paid $10,000 (took a $10,000 loan)');
  expect(lines.join()).not.toContain('borrowed');
  const i = events.findIndex((e) => e.type === 'loan');
  expect(together(events as Event[], i)).toBe(2);
  expect(tell(engine, s, state, events, i, engine.shown(s))!.say).toBe('You returned a very late library book and paid $10,000 (took a $10,000 loan)');
});
