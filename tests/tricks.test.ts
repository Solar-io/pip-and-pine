import { describe, expect, test } from 'bun:test';
import { ending } from '../src/sound';
import { suit } from '../src/cards/rules';
import { dealt, playable, strength } from '../src/tricks/common';
import { hearts, newHearts, newSpades, spades, spadesWinner, teamLine } from '../src/tricks/rules';
import type { Hearts, HeartsAction, Rules, Spades, SpadesAction, TrickState } from '../src/tricks/types';

type S = Spades | Hearts;
function random(seed: number) {
  return () => (seed = (Math.imul(seed, 48271) >>> 0) % 2147483647 || 1) / 2147483647;
}
const pick = <T>(list: T[], r: () => number) => list[Math.floor(r() * list.length)];
const card = (name: string) => {
  const s = '♣♦♥♠'.indexOf(name.slice(-1));
  return s * 13 + ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf(name.slice(0, -1));
};

function anySpades(s: Spades, r: () => number): SpadesAction {
  if (s.phase === 'bid') return { type: 'bid', bid: r() < 0.15 ? 0 : 1 + Math.floor(r() * 4) };
  if (s.phase === 'play') return { type: 'play', card: pick(spades.legal(s), r) };
  return { type: 'deal' };
}
function anyHearts(s: Hearts, r: () => number): HeartsAction {
  if (s.phase === 'pass') return { type: 'pass', cards: [...s.hands[s.turn]].sort(() => r() - 0.5).slice(0, 3) };
  if (s.phase === 'play') return { type: 'play', card: pick(hearts.legal(s), r) };
  return { type: 'deal' };
}
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** Play a whole match; `check` sees every reached state. */
function match<T extends S, A>(rules: Rules<T, A>, state: T, act: (s: T) => A, check?: (s: T) => void, hands = 400): T {
  check?.(state);
  while (state.phase !== 'over' && state.hand <= hands) {
    const action = act(state);
    const before = check ? JSON.stringify(state) : '';
    const next = rules.move(state, action);
    if (next === state) throw Error(`illegal ${JSON.stringify(action)} in ${JSON.stringify(state)}`);
    if (check) {
      expect(JSON.stringify(state)).toBe(before);
      check(next);
    }
    state = next;
  }
  return state;
}

describe('deals and legal play', () => {
  test('seeded deals are complete, sorted and repeatable', () => {
    expect(dealt(7, 1)).toEqual(dealt(7, 1));
    expect(dealt(7, 1)).not.toEqual(dealt(7, 2));
    for (const seed of [0, 1, 0xffffffff]) expect(new Set(dealt(seed, 3).flat()).size).toBe(52);
    expect(newSpades(5)).toEqual(newSpades(5));
    for (const game of [spades, hearts]) expect(game.valid(game.initial('solo'), 'solo')).toBe(true);
  });
  test('spades: follow suit, and no spade lead until broken', () => {
    const hand = [card('2♣'), card('A♠')];
    expect(playable('spades', hand, [], false, false)).toEqual([card('2♣')]);
    expect(playable('spades', hand, [], true, false)).toEqual(hand);
    expect(playable('spades', [card('A♠')], [], false, false)).toEqual([card('A♠')]);
    expect(playable('spades', hand, [{ chair: 1, card: card('5♣') }], false, false)).toEqual([card('2♣')]);
  });
  test('hearts: two of clubs leads, first trick is clean, hearts must be broken', () => {
    const lead = [{ chair: 1, card: card('2♣') }];
    expect(playable('hearts', [card('2♣'), card('3♣')], [], false, true)).toEqual([card('2♣')]);
    const off = [card('Q♠'), card('A♥'), card('4♦')];
    expect(playable('hearts', off, lead, false, true)).toEqual([card('4♦')]);
    expect(playable('hearts', [card('Q♠'), card('A♥')], lead, false, true)).toEqual([card('Q♠'), card('A♥')]);
    expect(playable('hearts', [card('A♥'), card('4♦')], [], false, false)).toEqual([card('4♦')]);
    expect(playable('hearts', [card('A♥')], [], false, false)).toEqual([card('A♥')]);
  });
  test('the completed trick stays until the winner leads', () => {
    const r = random(3);
    let s = newSpades(11);
    while (s.trick.length < 4) s = spades.move(s, anySpades(s, r));
    expect(s.winner).toBe(s.turn);
    expect(s.tricks[s.turn]).toBe(1);
    s = spades.move(s, anySpades(s, r));
    expect(s.trick.length).toBe(1);
    expect(s.winner).toBeNull();
  });
  test('illegal and malformed actions return the same state', () => {
    const s = newSpades(2), h = newHearts(2);
    for (const a of [null, {}, { type: 'deal' }, { type: 'play', card: s.hands[0][0] }, { type: 'bid', bid: 14 }, { type: 'bid', bid: -1 }, { type: 'bid', bid: 1.5 }])
      expect(spades.move(s, a as SpadesAction)).toBe(s);
    const own = h.hands[0];
    for (const cards of [own.slice(0, 2), [own[0], own[0], own[1]], [...own.slice(0, 2), h.hands[1][0]], undefined])
      expect(hearts.move(h, { type: 'pass', cards: cards! })).toBe(h);
  });
});

describe('scoring', () => {
  test('contracts, nil and bags', () => {
    expect(teamLine([4, 0, 3, 0], [5, 0, 4, 0], 0, 0)).toMatchObject({ bid: 7, took: 9, contract: 70, bags: 2, total: 72 });
    expect(teamLine([4, 0, 3, 0], [3, 0, 3, 0], 0, 0).total).toBe(-70);
    expect(teamLine([0, 0, 5, 0], [0, 0, 5, 0], 0, 0)).toMatchObject({ nil: 100, contract: 50, total: 150 });
    // A failed nil's tricks are bags, and do not rescue the partner.
    expect(teamLine([0, 0, 5, 0], [2, 0, 4, 0], 0, 0)).toMatchObject({ nil: -100, contract: -50, bags: 2, total: -148 });
    expect(teamLine([2, 0, 2, 0], [4, 0, 3, 0], 0, 9)).toMatchObject({ bags: 3, penalty: -100, total: -57 });
    expect(JSON.stringify(teamLine([0, 0, 0, 0], [0, 0, 0, 0], 0, 0))).not.toContain('-0');
  });
  test('game end', () => {
    expect(spadesWinner([499, 0])).toBeNull();
    expect(spadesWinner([500, 0])).toBe(0);
    expect(spadesWinner([520, 520])).toBeNull();
    expect(spadesWinner([510, 540])).toBe(1);
    expect(spadesWinner([0, -200])).toBe(0);
    expect(spadesWinner([-250, -210])).toBe(1);
    expect(spadesWinner([-200, -200])).toBeNull();
  });
  test('hearts pass cycle, exchange and moon', () => {
    let h = newHearts(9);
    const chosen = h.hands.map(x => x.slice(0, 3));
    for (const cards of chosen) h = hearts.move(h, { type: 'pass', cards });
    expect(h.received[1]).toEqual(chosen[0]);
    expect(h.hands[1]).toEqual(expect.arrayContaining(chosen[0]));
    expect(h.hands[h.turn]).toContain(card('2♣'));
    const r = random(5);
    const seen: string[] = [];
    let moons = 0;
    for (let seed = 0; seed < 250; seed++) match(hearts, newHearts(seed), s => hearts.cpu(s), s => {
      if (s.hand < 5 && s.phase !== 'over') seen[s.hand - 1] = s.passing;
      if (s.last?.moon != null) {
        moons++;
        expect(s.last.points).toEqual([0, 1, 2, 3].map(c => c === s.last!.moon ? 0 : 26));
      }
    }, seed ? 2 : 4);
    expect(seen).toEqual(['left', 'right', 'across', 'hold']);
    // Random play against itself reaches moons; the computers rarely allow them.
    for (let seed = 0; seed < 3000 && !moons; seed++) {
      const end = match(hearts, newHearts(seed), s => anyHearts(s, r), undefined, 1);
      if (end.last?.moon != null) { moons++; expect(hearts.valid(copy(end), 'solo')).toBe(true); }
    }
    expect(moons).toBeGreaterThan(0);
  });
  test('result lines read as a win or a loss', () => {
    const s = { ...newSpades(1), phase: 'over', scores: [512, 340] } as Spades;
    expect(spades.result(s, 'solo')).toBe('You and Juniper win! 512 to 340');
    expect(spades.result(s, 'together')).toBe('Player 1 and Player 3 win! 512 to 340');
    expect(ending(spades.result(s, 'solo')!)).toBe('win');
    expect(ending(spades.result({ ...s, scores: [340, 512] }, 'solo')!)).toBe('lose');
    const h = { ...newHearts(1), phase: 'over', scores: [40, 101, 60, 70] } as Hearts;
    expect(ending(hearts.result(h, 'solo')!)).toBe('win');
    for (let c = 1; c < 4; c++) {
      const scores = [101, 90, 90, 90].map((n, i) => i === c ? 30 : n);
      expect(ending(hearts.result({ ...h, scores }, 'solo')!)).toBe('lose');
      expect(ending(hearts.result({ ...h, scores }, 'together')!)).toBe('win');
    }
    expect(spades.result(newSpades(1), 'solo')).toBeNull();
  });
});

describe('saves', () => {
  test('every state of long random and computer games survives JSON', () => {
    const phases = new Set<string>();
    const run = <T extends S, A>(rules: Rules<T, A>, start: T, act: (s: T) => A) =>
      match(rules, start, act, s => {
        phases.add(s.phase);
        const loaded = copy(s);
        expect(loaded).toEqual(s);
        if (!rules.valid(loaded, 'solo')) throw Error(`rejected ${JSON.stringify(s)}`);
      }, 40);
    for (let seed = 1; seed <= 6; seed++) {
      const r = random(seed);
      run(spades, newSpades(seed), s => seed % 2 ? anySpades(s, r) : spades.cpu(s));
      run(hearts, newHearts(seed), s => seed % 2 ? anyHearts(s, r) : hearts.cpu(s));
    }
    expect([...phases].sort()).toEqual(['bid', 'over', 'pass', 'play', 'summary']);
  }, 60_000);

  test('tampered saves are refused', () => {
    const r = random(8);
    const states: [Rules<any, any>, S][] = [];
    let s = newSpades(4), h = newHearts(4);
    for (let i = 0; i < 140; i++) {
      s = spades.move(s, anySpades(s, r));
      h = hearts.move(h, anyHearts(h, r));
      if (i % 9 === 0 || s.phase === 'summary') states.push([spades, s]);
      if (i % 9 === 0 || h.phase === 'summary') states.push([hearts, h]);
    }
    const breaks: ((x: any) => void)[] = [
      x => x.version = 2, x => x.seed++, x => x.seed = -1, x => x.hand = 0, x => x.hand = 1e9, x => x.turn = (x.turn + 1) % 4,
      x => x.hands.pop(), x => x.hands[0].push(x.hands[1][0] ?? 0), x => x.broken = 'yes', x => x.tricks[0]++,
      x => x.taken[0].push(0), x => x.extra = 1, x => x.scores[0] += 1, x => x.phase = 'other', x => x.scores[0] = 1e9,
      x => x.trick.push({ chair: 0, card: 0 }), x => x.hands[0] = Array(1_000_000).fill(1),
    ];
    for (const [rules, state] of states) {
      for (const [i, spoil] of breaks.entries()) {
        const bad: any = copy(state);
        spoil(bad);
        if (rules.valid(bad, 'solo')) throw Error(`accepted change ${i} of ${JSON.stringify(state)}`);
      }
      // Trading unplayed cards between hands must not pass.
      const bad: any = copy(state);
      const [a, b] = [0, 1, 2, 3].filter(c => bad.hands[c].length);
      if (b !== undefined) {
        [bad.hands[a][0], bad.hands[b][0]] = [bad.hands[b][0], bad.hands[a][0]];
        expect(rules.valid(bad, 'solo')).toBe(false);
      }
    }
    for (const junk of [null, 3, 'x', [], {}, Object.create(null)]) {
      expect(spades.valid(junk, 'solo')).toBe(false);
      expect(hearts.valid(junk, 'solo')).toBe(false);
    }
    expect(spades.valid(h, 'solo')).toBe(false);
  });
});

/** Change everything chair `turn` cannot see, keeping hand sizes. */
function reshuffle<T extends TrickState>(state: T, r: () => number): T {
  const s: any = copy(state);
  const others = [0, 1, 2, 3].filter(c => c !== s.turn);
  const hidden = others.flatMap(c => s.hands[c]).sort(() => r() - 0.5);
  for (const c of others) s.hands[c] = hidden.splice(0, s.hands[c].length);
  s.seed = Math.floor(r() * 1e9);
  if (s.passed) {
    for (const c of others) if (s.passed[c]) s.passed[c] = s.hands[c].slice(0, 3);
    for (const c of others) s.received[c] = [0, 1, 2];
  }
  return s;
}
test('computers choose from their own hand and public play only', () => {
  const r = random(12);
  let checked = 0;
  for (let seed = 0; seed < 12; seed++) {
    match(spades, newSpades(seed), s => {
      const a = spades.cpu(s);
      expect(spades.cpu(reshuffle(s, r))).toEqual(a);
      checked++;
      return a;
    }, undefined, 2);
    match(hearts, newHearts(seed), s => {
      const a = hearts.cpu(s);
      expect(hearts.cpu(reshuffle(s, r))).toEqual(a);
      checked++;
      return a;
    }, undefined, 4);
  }
  expect(checked).toBeGreaterThan(2000);
});

describe('computer habits', () => {
  const table = (mine: string[], trick: [number, string][]) => ({
    hands: [mine.map(card), [], [], []], trick: trick.map(([chair, c]) => ({ chair, card: card(c) })),
    turn: 0, winner: null,
  });
  const spadesAt = (mine: string[], trick: [number, string][], bids = [3, 3, 3, 3]) =>
    spades.cpu({ ...newSpades(1), ...table(mine, trick), phase: 'play', bids });
  const heartsAt = (mine: string[], trick: [number, string][]) =>
    hearts.cpu({ ...newHearts(1), ...table(mine, trick), phase: 'play', tricks: [1, 0, 0, 0] });
  const play = (name: string) => ({ type: 'play' as const, card: card(name) });
  test('spades: leave partner the trick', () => {
    expect(spadesAt(['A♣', '3♣'], [[1, '4♣'], [2, 'K♣'], [3, '5♣']])).toEqual(play('3♣'));
  });
  test('spades: cover a partner on nil, and leave an opponent on nil holding it', () => {
    expect(spadesAt(['A♣', '3♣'], [[1, '4♣'], [2, '9♣'], [3, '5♣']], [3, 3, 0, 3])).toEqual(play('A♣'));
    expect(spadesAt(['A♣', '3♣'], [[1, '4♣'], [2, '2♣'], [3, '9♣']], [3, 3, 3, 0])).toEqual(play('3♣'));
  });
  test('hearts: duck, and dump the queen when void or under an ace', () => {
    expect(heartsAt(['Q♣', '3♣'], [[3, '8♣']])).toEqual(play('3♣'));
    expect(heartsAt(['Q♠', 'A♥', '3♦'], [[3, '8♣']])).toEqual(play('Q♠'));
    expect(heartsAt(['Q♠', '2♠'], [[3, 'A♠']])).toEqual(play('Q♠'));
  });
});

const lowest = (cards: number[]) => [...cards].sort((a, b) => strength(a) - strength(b) || suit(a) - suit(b))[0];
const highest = (cards: number[]) => [...cards].sort((a, b) => strength(b) - strength(a) || suit(b) - suit(a))[0];
const MATCHES = 400;

test('lazy Spades partnerships win far less than half', () => {
  const rate = (name: string, bid: number | null, choose: ((c: number[]) => number) | null) => {
    let wins = 0;
    for (let seed = 0; seed < MATCHES; seed++) {
      const end = match(spades, newSpades(seed + 1000), (s): SpadesAction => {
        if (s.turn === 0 && s.phase === 'bid' && bid !== null) return { type: 'bid', bid };
        if (s.turn === 0 && s.phase === 'play' && choose) return { type: 'play', card: choose(spades.legal(s)) };
        return spades.cpu(s);
      });
      expect(end.phase).toBe('over');
      if (spadesWinner(end.scores) === 0) wins++;
    }
    console.log(`spades ${name}: ${(100 * wins / MATCHES).toFixed(1)}%`);
    return wins / MATCHES;
  };
  expect(rate('computer in chair 0 (baseline)', null, null)).toBeGreaterThan(0.4);
  for (const [label, choose] of [['lowest', lowest], ['highest', highest]] as const)
    for (const bid of [0, 1, 3, 5]) expect(rate(`${label} card, always bids ${bid}`, bid, choose)).toBeLessThan(0.3);
}, 120_000);

test('lazy Hearts players win less than their quarter share', () => {
  const rate = (name: string, choose: ((c: number[]) => number) | null) => {
    let wins = 0;
    for (let seed = 0; seed < MATCHES; seed++) {
      const end = match(hearts, newHearts(seed + 5000), (s): HeartsAction => {
        if (s.turn === 0 && choose) {
          if (s.phase === 'pass') {
            const rest = [...s.hands[0]], cards: number[] = [];
            while (cards.length < 3) cards.push(...rest.splice(rest.indexOf(choose(rest)), 1));
            return { type: 'pass', cards };
          }
          if (s.phase === 'play') return { type: 'play', card: choose(hearts.legal(s)) };
        }
        return hearts.cpu(s);
      });
      expect(end.phase).toBe('over');
      if (end.scores[0] === Math.min(...end.scores)) wins++;
    }
    console.log(`hearts ${name}: ${(100 * wins / MATCHES).toFixed(1)}%`);
    return wins / MATCHES;
  };
  const baseline = rate('computer in chair 0 (baseline)', null);
  expect(baseline).toBeGreaterThan(0.18);
  expect(rate('lowest card', lowest)).toBeLessThan(0.15);
  expect(rate('highest card', highest)).toBeLessThan(0.05);
}, 120_000);
