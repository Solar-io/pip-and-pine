import type { Game, Seat } from '../contract';
import { other, range } from '../strategy/core';
import { record } from './table';
import { renderRace } from './race-table';

// Points 1..24 count down for ivory. 0 and 25 are bars; 26 is the tray.
export const off = 26;
export const bar = (seat: Seat) => (seat ? 0 : 25);
export const side = (seat: Seat) => (seat ? -1 : 1);
const distance = (seat: Seat, i: number) => (seat ? 25 - i : i);
export const colors = ['Ivory', 'Pine'];
interface Board {
  cells: number[];
  turn: Seat;
}
export interface Step {
  from: number;
  to: number;
  die: number;
}
export interface Race extends Board {
  opening: boolean;
  roll: number[];
  used: Step[];
  start: number[];
  last: string;
}
function initial(): Race {
  const cells = Array(26).fill(0);
  for (const [i, n] of [
    [24, 2],
    [13, 5],
    [8, 3],
    [6, 5],
  ]) {
    cells[i] = n;
    cells[25 - i] = -n;
  }
  return { cells, turn: 0, opening: true, roll: [], used: [], start: [], last: '' };
}
export const count = (cells: number[], turn: Seat) =>
  cells.reduce((n, p) => n + Math.max(0, p * side(turn)), 0);
export const pip = (cells: number[], turn: Seat) =>
  cells.reduce((n, p, i) => n + Math.max(0, p * side(turn)) * distance(turn, i), 0);
function furthest({ cells, turn }: Board) {
  return cells.reduce((d, n, i) => (n * side(turn) > 0 ? Math.max(d, distance(turn, i)) : d), 0);
}
function single({ turn, cells }: Board, die: number) {
  const own = side(turn),
    start = bar(turn),
    far = furthest({ cells, turn });
  const moves: Step[] = [];
  for (const from of cells[start] ? [start] : range(24).map((i) => i + 1)) {
    if (cells[from] * own <= 0) continue;
    const to = from - die * own;
    if (distance(turn, to) <= 0) {
      if (far <= 6 && (distance(turn, from) === die || distance(turn, from) === far))
        moves.push({ from, to: off, die });
    } else if (cells[to] * own >= -1) moves.push({ from, to, die });
  }
  return moves;
}
function advance(s: Board, m: Step) {
  const cells = s.cells.slice(),
    own = side(s.turn);
  cells[m.from] -= own;
  if (m.to !== off) {
    if (cells[m.to] === -own) {
      cells[bar(other(s.turn))] -= own;
      cells[m.to] = 0;
    }
    cells[m.to] += own;
  }
  return { cells, turn: s.turn };
}
export function remaining(s: Race) {
  const dice = s.roll.length && s.roll[0] === s.roll[1] ? Array(4).fill(s.roll[0]) : s.roll.slice();
  for (const m of s.used) dice.splice(dice.indexOf(m.die), 1);
  return dice as number[];
}
// Doubles have interchangeable pips. For unequal dice, discard any first step
// that strands the second die if some ordering plays both.
export function choices(s: Race) {
  const dice = remaining(s);
  if (!dice.length) return [];
  const first = single(s, dice[0]);
  if (dice.length === 1 || dice[0] === dice[1]) return first;
  const second = single(s, dice[1]);
  const both = [...first, ...second].filter(
    (m) => single(advance(s, m), m.die === dice[0] ? dice[1] : dice[0]).length,
  );
  if (both.length) return both;
  if (!first.length || !second.length) return [...first, ...second];
  return dice[0] > dice[1] ? first : second;
}
export function raceResult(s: Race) {
  if (count(s.cells, s.turn)) return null;
  const rival = other(s.turn);
  const kind =
    count(s.cells, rival) < 15
      ? 'wins'
      : s.cells[bar(rival)] || s.cells.some((p, i) => p * side(rival) > 0 && distance(s.turn, i) <= 6)
        ? 'backgammon'
        : 'gammon';
  return `${colors[s.turn]} · ${kind}`;
}
export function rolled(s: Race, a: number, b: number): Race {
  return {
    ...s,
    turn: s.opening ? (a > b ? 0 : 1) : s.turn,
    opening: false,
    roll: [a, b],
    start: s.cells.slice(),
    used: [],
    last: '',
  };
}
const same = (a: Step, b: Step) => a.from === b.from && a.to === b.to && a.die === b.die;
function move(s: Race, action: 'roll' | 'pass' | Step) {
  if (raceResult(s)) return s;
  if (!s.roll.length) {
    if (action !== 'roll') return s;
    const die = () => 1 + Math.floor(Math.random() * 6);
    const a = die();
    let b = die();
    // Conditional on a non-tie, each of the five other faces is equally likely.
    if (s.opening && a === b) b = ((a + Math.floor(Math.random() * 5)) % 6) + 1;
    return rolled(s, a, b);
  }
  const options = choices(s);
  if (!options.length && action === 'pass')
    return {
      ...s,
      turn: other(s.turn),
      roll: [],
      used: [],
      start: [],
      last: `${colors[s.turn]} blocked · ${remaining(s).join(' + ')}`,
    };
  if (!action || typeof action !== 'object' || !options.some((m) => same(m, action))) return s;
  const next = advance(s, action);
  const after = { ...s, ...next, used: [...s.used, { from: action.from, to: action.to, die: action.die }] };
  if (remaining(after).length && !raceResult(after)) return after;
  const last = after.used
    .map((m) => `${m.from === bar(s.turn) ? 'Bar' : m.from}→${m.to === off ? 'Off' : m.to}`)
    .join('  ');
  return { ...after, turn: raceResult(after) ? s.turn : other(s.turn), roll: [], used: [], start: [], last };
}
function board(cells: unknown): cells is number[] {
  return (
    Array.isArray(cells) &&
    cells.length === 26 &&
    cells.every((n) => Number.isInteger(n) && Math.abs(n) <= 15) &&
    cells[0] <= 0 &&
    cells[25] >= 0 &&
    count(cells, 0) <= 15 &&
    count(cells, 1) <= 15
  );
}
function valid(s: unknown) {
  if (
    !record(s, 'cells last opening roll start turn used') ||
    !board(s.cells) ||
    !Array.isArray(s.start) ||
    typeof s.last !== 'string' ||
    typeof s.opening !== 'boolean' ||
    (s.turn !== 0 && s.turn !== 1) ||
    !Array.isArray(s.roll) ||
    !Array.isArray(s.used) ||
    !count(s.cells, other(s.turn))
  )
    return false;
  if (s.opening)
    return (
      !s.roll.length &&
      !s.used.length &&
      !s.start.length &&
      !s.turn &&
      !s.last &&
      initial().cells.every((p, i) => p === (s.cells as number[])[i])
    );
  if (!s.roll.length)
    return (
      !s.start.length &&
      !s.used.length &&
      /^(?:(?:Pine|Ivory) blocked · [1-6](?: \+ [1-6]){0,3}|(?:Bar|[1-9]|1\d|2[0-4])→(?:Off|[1-9]|1\d|2[0-4])(?:  (?:Bar|[1-9]|1\d|2[0-4])→(?:Off|[1-9]|1\d|2[0-4])){0,3})$/.test(
        s.last,
      )
    );
  if (
    s.roll.length !== 2 ||
    !s.roll.every((d) => Number.isInteger(d) && d > 0 && d <= 6) ||
    !board(s.start) ||
    s.used.length > 3 ||
    s.last !== '' ||
    !count(s.start, s.turn)
  )
    return false;
  let state: Race = {
    opening: false,
    cells: s.start,
    turn: s.turn,
    start: s.start,
    roll: s.roll,
    used: [],
    last: '',
  };
  for (const m of s.used) {
    if (!record(m, 'die from to')) return false;
    const next = move(state, m as unknown as Step);
    if (next === state || !next.roll.length) return false;
    state = next;
  }
  const cells = s.cells;
  return state.cells.every((n, i) => n === cells[i]);
}
function value(s: Board) {
  let total = pip(s.cells, 0) - pip(s.cells, 1);
  for (let i = 1; i <= 24; i++) {
    const p = s.cells[i];
    if (p) total -= Math.sign(p) * (Math.abs(p) > 1 ? 6 : -4);
  }
  return total + (s.cells[0] + s.cells[25]) * 14;
}
function cpu(s: Race) {
  if (!s.roll.length) return 'roll' as const;
  let best: 'pass' | Step = 'pass',
    score = -Infinity;
  function search(state: Race, first?: Step) {
    const actions = state.roll.length ? choices(state) : [];
    if (actions.length) {
      for (const m of actions) search(move(state, m), first || m);
    } else if (first && value(state) > score) {
      score = value(state);
      best = first;
    }
  }
  search(s);
  return best;
}
export const backgammon: Game<Race, 'roll' | 'pass' | Step> = {
  id: 'backgammon',
  name: 'Backgammon',
  modes: ['solo', 'together'],
  minutes: '10–25 min',
  blurb: 'Race home over a field of points.',
  pitch:
    'Roll two dice to move your checkers around the board. Get all fifteen home and off before your rival.',
  rules: [
    'Ivory (you or Player 1) moves from 24 down to 1; Pine (computer or Player 2) from 1 up to 24. The first roll is one die each, ties rerolled. The higher die starts and uses both. Then alternate rolls.',
    'Select a gold point, then a marked destination, or use Tab and Enter or Space. Each die is a separate step. Doubles give four steps. Use as many dice as possible, and the higher one if only one can be used. The board enforces this. Pass only when blocked.',
    'Land on empty points, your own stack or a single rival (a blot). Hit a blot to send it to the bar. Two or more rivals block a point. A stack badge counts all checkers there.',
    'Bar first: re-enter Ivory on 24 for a one through 19 for a six; Pine enters on 1 through 6. Once all your remaining checkers are in your last six points you may bear off into your tray. Roll the exact distance, or use a larger die only from your farthest occupied point.',
    'First off wins. If the loser took none off, it’s a gammon, or a backgammon if they also have checkers on the bar or in the winner’s home. One game, no doubling cube.',
  ],
  initial,
  turn: (s) => s.turn,
  valid,
  result: raceResult,
  move,
  cpu,
  render: renderRace,
};
