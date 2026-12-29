// bun scripts/board-levels-balance.ts [count] [first seed] [ids or all] [levels or all]
// Use --trace as the last argument for a JSON example per game, suitable for UI replay.
import { games } from '../src/catalog';
import { legal, notation } from '../src/classics/chess';
import { checkersActions } from '../src/strategy/checkers';
import { morrisActions } from '../src/strategy/morris';
import { seeded } from '../src/tiles/grid';
import type { Game } from '../src/contract';

const ids = ['four', 'gomoku', 'reversi', 'morris', 'checkers', 'dots', 'chess'];
const strengths = ['easy', 'normal', 'hard'];
const [count = '20', first = '0', which = 'all', levels = 'all', option] = Bun.argv.slice(2);
const traces: object[] = [];
function filter(list: string[], option: string) {
  if (option === 'all') return list;
  if (!option.split(',').every(x => list.includes(x))) throw Error(option);
  return option.split(',');
}
if (![+count, +first].every(Number.isSafeInteger) || +count < 1 || +first < 0) throw Error('Invalid sample range');

function candidates(g: Game, s: any): (string | number)[] {
  if (g.id === 'chess') return legal(s).map(notation);
  if (g.id === 'checkers') return checkersActions(s).sort((a, b) => a - b);
  if (g.id === 'morris') return morrisActions(s).sort((a, b) => a - b);
  const length = g.id === 'four' ? 7 : g.id === 'dots' ? 40 : s.cells.length;
  return Array.from({ length }, (_, i) => i).filter(i => !s.cells[i]);
}

function advance(g: Game, s: any, a: unknown) {
  const next = g.move(s, a);
  if (next === s) throw Error(`${g.id}: illegal choice ${a} after ${s.history}`);
  return next;
}

// The six-board review policy takes a win, avoids a losing reply and otherwise
// compares raw material after the computer's actual next action. Kings count as
// one man and edges count as well as boxes. This proxy can predict a reply; it
// has no positional understanding. Chess instead grabs material without search.
function casual(g: Game, s: any, rng: ReturnType<typeof seeded>) {
  let best = -Infinity, pick: number | string | undefined;
  for (const a of candidates(g, s)) {
    const q = g.move(s, a);
    if (q === s) continue;
    let score = rng.roll(2 ** 32) / 2 ** 32;
    const end = g.result(q, 'solo');
    if (end) score += /Computer|Black|Draw/.test(end) ? -500 : 1000;
    else if (g.id === 'chess') {
      score += q.cells.reduce((sum: number, c: number) => sum + Math.sign(c) * [0,1,3,3,5,9,0][Math.abs(c)], 0);
    } else {
      const r = g.turn(q) ? advance(g, q, g.cpu!(q)) : q;
      score += 3 * r.cells.reduce((sum: number, c: number) => sum + (c === 1 || c === 3 ? 1 : c ? -1 : 0), 0);
      if (/Computer/.test(g.result(r, 'solo') ?? '')) score -= 500;
    }
    if (score > best) { best = score; pick = a; }
  }
  if (pick === undefined) throw Error(`No human action: ${g.id}`);
  return pick;
}

for (const id of filter(ids, which)) {
  const g = games.find(g => g.id === id)!;
  for (const level of filter(strengths, levels)) {
    let wins = 0, draws = 0, losses = 0, actions = 0;
    for (let n = +first; n < +first + +count; n++) {
      // Scramble adjacent sample numbers and separate the two random streams.
      const seed = Math.imul(n + 1, 0x85ebca6b) >>> 0;
      const rng = seeded((seed ^ 0xa54ff53a) >>> 0);
      let s = { ...g.initial('solo'), seed };
      s = g.move(s, { type: 'strength', level });
      if (s.level !== level || !g.valid(s, 'solo')) throw Error('Strength unavailable: ' + id);
      const plays = [];
      while (!g.result(s, 'solo')) {
        if (plays.length >= 5000) throw Error(`${id}: unfinished seed ${n}`);
        const seat = g.turn(s), a = seat ? g.cpu!(s) : casual(g, s, rng);
        plays.push({ seat, a });
        s = advance(g, s, a);
      }
      if (!g.valid(JSON.parse(JSON.stringify(s)), 'solo')) throw Error(`${id}: invalid finish at seed ${n}`);
      const result = g.result(s, 'solo')!;
      if (result.includes('Draw')) draws++;
      else if (/You|White/.test(result)) wins++;
      else if (/Computer|Black/.test(result)) losses++;
      else throw Error(result);
      actions += plays.length;
      if (n === +first && option === '--trace') traces.push({ id, level, seed, plays, result });
    }
    if (option !== '--trace') console.log(JSON.stringify({ id, level, first: +first, n: +count, wins, draws, losses, actions }));
  }
}
if (option === '--trace') console.log(JSON.stringify(traces));
