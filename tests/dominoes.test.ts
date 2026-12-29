import { describe, expect, test } from 'bun:test';
import { dominoRules as rules, pips } from '../src/dominoes/rules';
import { TILES, type DominoAction, type Dominoes, type End, type Laid, type Variant } from '../src/dominoes/types';
import { ending } from '../src/sound';

const VARIANTS: Variant[] = ['draw', 'block', 'fives'];
const id = (a: number, b: number) => TILES.findIndex(([x, y]) => x === Math.min(a, b) && y === Math.max(a, b));
const start = (variant: Variant, chairs = 2, seed = 1) =>
  rules.move({ ...rules.initial('solo', chairs), seed }, { type: 'variant', variant });

/** A hand-built position: enough for move() and legal(), not a save valid() would take. */
function table(variant: Variant, hands: number[][], line: Laid[] = [], extra: Partial<Dominoes> = {}): Dominoes {
  const used = new Set([...hands.flat(), ...line.map(l => l.tile)]);
  return {
    ...start(variant, hands.length), hands, line, turn: 0, stock: TILES.map((_, i) => i).filter(i => !used.has(i)),
    last: { winner: 0, points: 0, blocked: false }, hand: 2, ...extra,
  };
}
const play = (s: Dominoes, a: number, b: number, end: End) => {
  const next = rules.move(s, { type: 'play', tile: id(a, b), end });
  expect(next).not.toBe(s);
  return next;
};
const spare = (s: Dominoes) => ({ ...s, turn: 0 });

function random(seed: number) {
  let x = seed || 1;
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}
type Player = (s: Dominoes) => DominoAction;
const lazy = (pick: (s: Dominoes) => { tile: number; end: End }): Player => s => {
  if (!rules.legal(s).length) return s.variant !== 'block' && s.stock.length ? { type: 'draw' } : { type: 'pass' };
  const { tile, end } = pick(s);
  return { type: 'play', tile, end };
};
const first = lazy(s => rules.legal(s)[0]);
const heaviest = lazy(s => rules.legal(s).reduce((a, b) => pips(b.tile) > pips(a.tile) ? b : a));
const greedy = lazy(s => rules.legal(s).reduce((a, b) =>
  b.score * 100 + pips(b.tile) > a.score * 100 + pips(a.tile) ? b : a));

function match(variant: Variant, seed: number, players: Player[]) {
  let s = start(variant, players.length, seed);
  for (let i = 0; s.phase !== 'over'; i++) {
    if (i > 20000) throw Error('match does not end');
    const next = rules.move(s, s.phase === 'summary' ? { type: 'deal' } : players[s.turn](s));
    if (next === s) throw Error('illegal action');
    s = next;
  }
  return s;
}

describe('deal and opening', () => {
  test('choose, then seven tiles for two and five for three or four', () => {
    for (const chairs of [2, 3, 4]) {
      const s = rules.initial('solo', chairs);
      expect(s.phase).toBe('choose');
      expect(rules.legal(s)).toEqual([]);
      const d = rules.move(s, { type: 'variant', variant: 'draw' });
      expect(d.hands.map(h => h.length)).toEqual(Array(chairs).fill(chairs === 2 ? 7 : 5));
      expect(d.stock.length).toBe(28 - chairs * (chairs === 2 ? 7 : 5));
      expect(rules.move(s, { type: 'variant', variant: 'draw' })).toEqual(d);
    }
    expect(start('fives').target).toBe(150);
    expect(start('block').target).toBe(100);
  });

  test('the highest double, else the heaviest tile, must lead the first hand', () => {
    let without = 0;
    for (let seed = 1; seed < 3000; seed++) {
      const s = start('draw', 2, seed);
      const dealt = s.hands.flat();
      const doubles = dealt.filter(t => TILES[t][0] === TILES[t][1]);
      const want = doubles.length ? Math.max(...doubles) :
        dealt.reduce((a, b) => pips(b) * 10 + TILES[b][1] > pips(a) * 10 + TILES[a][1] ? b : a);
      if (!doubles.length) without++;
      expect(s.hands[s.turn]).toContain(want);
      expect(rules.legal(s).map(m => m.tile)).toEqual([want]);
      const other = s.hands[s.turn].find(t => t !== want)!;
      expect(rules.move(s, { type: 'play', tile: other, end: 'right' })).toBe(s);
      expect(rules.move(s, { type: 'play', tile: want, end: 'left' }).line[0]).toMatchObject({ tile: want, end: 'start' });
    }
    expect(without).toBeGreaterThan(0);
  });

  test('the winner of a hand leads the next with any tile', () => {
    let s = start('draw', 3, 5);
    while (s.phase === 'play') s = rules.move(s, first(s));
    const next = rules.move(s, { type: 'deal' });
    expect(next.hand).toBe(2);
    expect(s.last!.winner).not.toBeNull();
    expect(next.turn).toBe(s.last!.winner!);
    expect(rules.legal(next).length).toBe(5);
  });
});

describe('drawing, passing and scoring', () => {
  const lead: Laid[] = [{ tile: id(6, 6), end: 'start', outer: 6 }];

  test('draw one tile per action only when nothing plays; pass only with an empty boneyard', () => {
    const s = table('draw', [[id(1, 2)], [id(3, 3)]], lead);
    expect(rules.move(s, { type: 'pass' })).toBe(s);
    const drawn = rules.move(s, { type: 'draw' });
    expect(drawn.hands[0].length).toBe(2);
    expect(drawn.stock.length).toBe(s.stock.length - 1);
    expect(drawn.turn).toBe(0);
    expect(drawn.voids[0]).toBe(1 << 6);
    expect(drawn.event).toEqual({ chair: 0, kind: 'draw' });
    const able = table('draw', [[id(6, 2)], [id(3, 3)]], lead);
    expect(rules.move(able, { type: 'draw' })).toBe(able);
    expect(rules.move(able, { type: 'pass' })).toBe(able);
    const dry = rules.move({ ...s, stock: [] }, { type: 'pass' });
    expect([dry.turn, dry.passes, dry.voids[0]]).toEqual([1, 1, 1 << 6]);
  });

  test('block never draws', () => {
    const s = table('block', [[id(1, 2)], [id(3, 3)]], lead);
    expect(rules.move(s, { type: 'draw' })).toBe(s);
    expect(rules.move(s, { type: 'pass' }).passes).toBe(1);
  });

  test('going out takes the opponents’ pips; fives rounds them to five', () => {
    for (const [variant, points] of [['draw', 17], ['fives', 15]] as const) {
      const s = table(variant, [[id(6, 1)], [id(5, 5), id(3, 4)]], lead);
      const done = play(s, 6, 1, 'right');
      expect(done.phase).toBe('summary');
      expect(done.last).toEqual({ winner: 0, points, blocked: false });
      expect(done.scores[0] - (done.event!.scored ?? 0)).toBe(points);
      expect(done.turn).toBe(0);
    }
  });

  test('a blocked hand pays the lowest the difference, or nobody on a tie', () => {
    const stuck = (mine: number[], theirs: number[]) => {
      let s = table('block', [mine, theirs], lead);
      s = rules.move(rules.move(s, { type: 'pass' }), { type: 'pass' });
      return s;
    };
    expect(stuck([id(1, 1)], [id(5, 5), id(3, 4)]).last).toEqual({ winner: 0, points: 15, blocked: true });
    const tie = stuck([id(2, 3)], [id(1, 4)]);
    expect(tie.last).toEqual({ winner: null, points: 0, blocked: true });
    expect(rules.legal(rules.move(tie, { type: 'deal' })).length).toBe(1);
  });
});

describe('All Fives', () => {
  test('counts doubles whole, and opens the spinner’s side arms only after both sides', () => {
    const hand = [id(5, 5), id(5, 0), id(5, 3), id(5, 1), id(0, 0), id(6, 6)];
    let s = table('fives', [hand, [id(6, 4), id(2, 2)]]);
    s = play(s, 5, 5, 'right');
    expect([rules.count(s), s.scores[0], s.event!.scored, s.spinner]).toEqual([10, 10, 10, id(5, 5)]);
    s = play(spare(s), 5, 0, 'right');
    expect([rules.count(s), s.scores[0]]).toEqual([10, 20]);
    expect(Object.keys(rules.ends(s))).toEqual(['left', 'right']);
    s = play(spare(s), 0, 0, 'right'); // the double blank counts nothing: the spinner's ten remains
    expect(rules.count(s)).toBe(10);
    s = play(spare(s), 5, 3, 'left'); // both sides played: 3 + 0
    expect(rules.count(s)).toBe(3);
    expect(rules.ends(s)).toEqual({ left: 3, right: 0, up: 5, down: 5 });
    s = play(spare(s), 5, 1, 'up');
    expect(rules.count(s)).toBe(4);
  });

  test('a spinner played on an arm counts both halves until the line passes it', () => {
    let s = table('fives', [[id(1, 3), id(3, 3), id(3, 2), id(3, 6), id(0, 1)], [id(6, 4)]]);
    s = play(s, 1, 3, 'right');
    s = play(spare(s), 3, 3, 'right');
    expect([rules.count(s), s.spinner]).toEqual([7, id(3, 3)]);
    expect(rules.ends(s).up).toBeUndefined();
    s = play(spare(s), 0, 1, 'left');
    expect(rules.ends(s).up).toBeUndefined();
    s = play(spare(s), 3, 2, 'right');
    expect(rules.ends(s)).toEqual({ left: 0, right: 2, up: 3, down: 3 });
    expect(rules.count(s)).toBe(2);
    s = play(spare(s), 3, 6, 'down');
    expect(rules.count(s)).toBe(8);
  });

  test('reaching 150 in mid-hand ends the match at once', () => {
    const s = table('fives', [[id(5, 5), id(1, 2)], [id(6, 4)]], [], { scores: [140, 100] });
    const done = play(s, 5, 5, 'right');
    expect(done.phase).toBe('over');
    expect(done.hands[0].length).toBe(1);
    expect(rules.result(done, 'solo')).toBe('You win! 150 points');
  });

  test('draw and block have no spinner', () => {
    let s = table('draw', [[id(5, 5), id(5, 0), id(5, 3), id(1, 1)], [id(6, 4)]]);
    s = play(s, 5, 5, 'right');
    s = play(spare(s), 5, 0, 'right');
    s = play(spare(s), 5, 3, 'left');
    expect(s.spinner).toBeNull();
    expect(Object.keys(rules.ends(s))).toEqual(['left', 'right']);
    expect(s.scores).toEqual([0, 0]);
  });
});

test('result names the winner, and ending() hears every rival as a loss', () => {
  const s = table('draw', [[], [], [], []], [], { phase: 'over' });
  for (let winner = 0; winner < 4; winner++) {
    const scores = [0, 0, 0, 0];
    scores[winner] = 104;
    const solo = rules.result({ ...s, scores }, 'solo')!;
    expect(ending(solo)).toBe(winner ? 'lose' : 'win');
    if (winner) expect(solo).toStartWith(['Pine', 'Juniper', 'Alder'][winner - 1]);
    expect(rules.result({ ...s, scores }, 'together')).toBe(`Player ${winner + 1} wins! 104 points`);
  }
});

test('every reachable state survives a JSON round trip, and moves never mutate', () => {
  const seen = new Set<string>();
  for (let game = 0; game < 360; game++) {
    const rand = random(game + 7);
    const variant = VARIANTS[game % 3], chairs = 2 + Math.floor(game / 3) % 3;
    let s: Dominoes = { ...rules.initial('solo', chairs), seed: (rand() * 4294967296) >>> 0 };
    expect(rules.valid(s, 'solo')).toBeTrue();
    s = rules.move(s, { type: 'variant', variant });
    for (let i = 0; s.phase !== 'over'; i++) {
      const copy = JSON.parse(JSON.stringify(s)) as Dominoes;
      if (!rules.valid(copy, 'solo')) throw Error(`rejected ${variant}/${chairs} game ${game}: ${JSON.stringify(s)}`);
      const moves = rules.legal(s);
      const action: DominoAction = s.phase === 'summary' ? { type: 'deal' } :
        !moves.length ? { type: s.variant !== 'block' && s.stock.length ? 'draw' : 'pass' } :
        { type: 'play', ...moves[Math.floor(rand() * moves.length)] };
      const next = rules.move(s, action);
      expect(next).not.toBe(s);
      expect(JSON.stringify(s)).toBe(JSON.stringify(copy));
      expect(i).toBeLessThan(5000);
      s = next;
    }
    expect(rules.valid(JSON.parse(JSON.stringify(s)), 'together')).toBeTrue();
    expect(rules.move(s, { type: 'deal' })).toBe(s);
    seen.add(`${variant}:${s.last!.blocked}:${s.hands.some(h => !h.length)}`);
  }
  // Every way a match can finish was reached, the mid-hand All Fives win included.
  expect(seen).toContain('fives:false:false');
  expect(seen).toContain('fives:false:true');
  expect(seen).toContain('block:true:false');
}, 60000);

test('tampered and impossible saves are refused', () => {
  let s = start('fives', 2, 11);
  for (let i = 0; i < 6; i++) s = rules.move(s, first(s));
  expect(rules.valid(s, 'solo')).toBeTrue();
  const swapped = [[s.hands[1][0], ...s.hands[0].slice(1)], [s.hands[0][0], ...s.hands[1].slice(1)]];
  const bad: unknown[] = [
    null, 4, [], {},
    { ...s, version: 2 }, { ...s, seed: s.seed + 1 }, { ...s, seed: -1 }, { ...s, chairs: 3 }, { ...s, hand: 0 },
    { ...s, variant: 'draws' }, { ...s, phase: 'summary' }, { ...s, phase: 'over' }, { ...s, turn: 1 - s.turn },
    { ...s, target: 100 }, { ...s, spinner: s.spinner === null ? 0 : null }, { ...s, passes: 1 },
    { ...s, scores: [s.scores[0] + 1, s.scores[1]] }, { ...s, scores: [150, 150] },
    { ...s, hands: swapped }, { ...s, hands: [s.hands[0].slice(1), s.hands[1]] },
    { ...s, hands: [[...s.hands[0], s.hands[1][0]], s.hands[1]] }, { ...s, hands: [Array(1e5).fill(0), s.hands[1]] },
    { ...s, stock: [...s.stock].reverse() }, { ...s, line: s.line.slice(0, -1) },
    { ...s, line: s.line.map((l, i) => i ? l : { ...l, outer: (l.outer + 1) % 7 }) },
    { ...s, line: [null] }, { ...s, voids: [0, 128] }, { ...s, event: null },
    { ...s, last: { winner: 0, points: 0, blocked: false } }, { ...rules.initial('solo'), scores: [5, 0] },
  ];
  bad.forEach((b, i) => expect([i, rules.valid(b, 'solo')]).toEqual([i, false]));
});

describe('computer', () => {
  test('its choice does not change when the tiles it cannot see are reshuffled', () => {
    const rand = random(99);
    let checked = 0;
    for (let game = 0; game < 90; game++) {
      let s = start(VARIANTS[game % 3], 2 + game % 3, game + 1);
      while (s.phase === 'play') {
        const hidden = [...s.hands.flatMap((h, i) => i === s.turn ? [] : h), ...s.stock];
        for (let i = hidden.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [hidden[i], hidden[j]] = [hidden[j], hidden[i]];
        }
        let at = 0;
        const shuffled: Dominoes = {
          ...s, seed: (s.seed + 12345) >>> 0,
          hands: s.hands.map((h, i) => i === s.turn ? h : h.map(() => hidden[at++])),
          stock: s.stock.map(() => hidden[at++]),
        };
        // The forced opening is decided by who holds what, so it is not a free choice.
        if (s.line.length) {
          expect(rules.cpu(shuffled)).toEqual(rules.cpu(s));
          checked++;
        }
        s = rules.move(s, rules.cpu(s));
      }
    }
    expect(checked).toBeGreaterThan(500);
  });

  test('takes the score and the way out', () => {
    const lead: Laid[] = [{ tile: id(6, 4), end: 'start', outer: 6 }];
    const s = table('fives', [[id(4, 4), id(4, 1), id(6, 1)], [id(0, 0), id(1, 1), id(2, 2)]], lead);
    const choice = rules.cpu(s);
    expect(rules.move(s, choice).scores[0]).toBeGreaterThan(0);
    const out = table('draw', [[id(6, 0)], [id(5, 5)]], lead);
    expect(rules.cpu(out)).toEqual({ type: 'play', tile: id(6, 0), end: 'right' });
  });

  test('beats lazy players over many matches', () => {
    const rates: string[] = [];
    for (const variant of VARIANTS) {
      for (const [name, rival] of [['first', first], ['heaviest', heaviest], ['greedy', greedy]] as const) {
        let won = 0;
        const matches = 600;
        for (let i = 0; i < matches; i++) {
          const seat = i % 2; // both seats see each deal
          const done = match(variant, (i >> 1) * 7919 + 3, seat ? [rival, rules.cpu] : [rules.cpu, rival]);
          if (done.scores[seat] >= done.target) won++;
        }
        rates.push(`${variant} vs ${name}: ${(100 * won / matches).toFixed(1)}%`);
        expect(won / matches).toBeGreaterThan(0.65);
      }
      for (const chairs of [3, 4]) {
        let won = 0;
        const matches = 600;
        for (let i = 0; i < matches; i++) {
          const seat = i % chairs;
          const players = Array.from({ length: chairs }, (_, c) => c === seat ? rules.cpu : heaviest);
          const done = match(variant, Math.floor(i / chairs) * 7919 + 3, players);
          if (done.scores[seat] >= done.target) won++;
        }
        rates.push(`${variant} ${chairs} chairs vs heaviest: ${(100 * won / matches).toFixed(1)}% (even share ${(100 / chairs).toFixed(0)}%)`);
        expect(won / matches).toBeGreaterThan(1.4 / chairs);
      }
    }
    console.log(rates.join('\n'));
  }, 120000);
});
