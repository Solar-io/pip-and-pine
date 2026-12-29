import type { Game, Seat } from '../contract';
import {
  active,
  best,
  clone,
  emptyTeams,
  fields,
  finish,
  finished,
  letters,
  other,
  total,
  type Teams,
} from './common';

export const home = 32,
  stream = 15;
export const shelters = [0, 5, 10, 15, 20, 25, 30, home];
// Every completed roll advances at least one step. A runner can lose at most four
// steps once per five-stone section (and one after 30) before gaining a
// shield. Even counting both teams, all lost progress is finite.
export const limit = 2 * 4 * (home + 6 * 4 + 1);
export type Dash = { log: string[]; dice: number[] };
export type Trail = { board: Teams; recovering: Teams };
export const camp = (): Trail => ({ board: emptyTeams(), recovering: emptyTeams() });
export type Run = Trail & {
  key: string;
  jump: boolean;
  bump: number;
  steps: number[];
  blocked: boolean;
  hits: string[];
};
export const safe = (n: number) => shelters.includes(n);
export const refuge = (n: number) => Math.floor(n / 5) * 5;
export const wall = (team: number[], n: number) => !safe(n) && team.filter((x) => x === n).length >= 2;

// One die each; order names the recipient of each die, not two turns.
// Resolve in die order so breaking a wall can open the second runner's road.
export function runs(trail: Trail, seat: Seat, [a, b]: number[], wanted?: string) {
  const moves: Run[] = [],
    rival = other(seat);
  function run(key: string, steps: number[], jump = false) {
    if (wanted !== undefined && key !== wanted) return;
    const board = clone(trail.board),
      recovering = clone(trail.recovering);
    const team = board[seat],
      foes = board[rival],
      hits: string[] = [];
    let blocked = false;
    for (const [i, distance] of steps.entries()) {
      const runner = letters.indexOf(key[jump ? 1 : i]);
      const from = team[runner];
      if (from === home) return;
      const end = from + distance;
      if (jump && !(distance >= 5 && from <= stream && end > stream)) return;
      let to = Math.min(home, end + (jump ? 3 : 0));
      if (!jump) {
        const gate = Math.min(...foes.filter((n) => n > from && wall(foes, n)));
        if (gate < to) {
          to = gate;
          blocked = true;
        }
      }
      team[runner] = to;
      if (refuge(to) > refuge(from)) recovering[seat][runner] = 0;
      if (safe(to)) continue;
      foes.forEach((n, j) => {
        if (n === to && !recovering[rival][j]) {
          foes[j] = refuge(to);
          recovering[rival][j] = 1;
          hits.push(`${letters[j]} → ${refuge(to)}`);
        }
      });
    }
    moves.push({ key, board, recovering, jump, bump: hits.length, hits, steps, blocked });
  }
  for (let i = 0; i < 4; i++) run(letters[i], [a + b]);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      if (i !== j && (a !== b || i < j)) run(letters[i] + letters[j], [a, b]);
    }
  for (let i = 0; i < 4; i++) run('J' + letters[i], [a + b], true);
  return moves;
}

const done = (team: number[]) => team.every((n) => n === home);
const rolled = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 4;

export function race(log: string[]) {
  if (log.length > limit) return;
  let trail = camp(),
    last: Run | undefined;
  for (const [i, entry] of log.entries()) {
    if (typeof entry !== 'string' || entry.length > 4 || !/^[1-4]{2}(J?[A-D]|[A-D]{2})$/.test(entry)) return;
    const seat = active(i);
    if (done(trail.board[other(seat)])) return;
    last = runs(trail, seat, [+entry[0], +entry[1]], entry.slice(2))[0];
    if (!last) return;
    trail = last;
  }
  return {
    board: trail.board,
    recovering: trail.recovering,
    last,
    over: trail.board.some(done),
    seat: active(log.length),
  };
}

export function choices(s: Dash) {
  const r = race(s.log)!;
  return !r.over && s.dice.length ? runs(r, r.seat, s.dice) : [];
}

// Compare the strongest legal response on each roll, not just exact hits.
// A formation that cuts a long stride short may be worth leaving exposed.
function value(m: Run, seat: Seat) {
  const foe = other(seat),
    team = m.board[seat];
  if (done(team)) return 1000;
  let risk = 0;
  for (let a = 1; a <= 4; a++)
    for (let b = a; b <= 4; b++) {
      let worst = -Infinity;
      for (const reply of runs(m, foe, [a, b])) {
        const score = done(reply.board[foe]) ? 100 : total(reply.board[foe]) - total(reply.board[seat]);
        worst = Math.max(worst, score);
      }
      risk += worst * (a === b ? 1 : 2);
    }
  const formation = team.map((n) => (wall(team, n) ? 0.45 : safe(n) ? 0.14 : 0));
  return (
    -risk / 16 +
    total(formation) +
    team.filter((n) => n >= 8 && n <= stream).length * 0.6 +
    finished(team, home) * 0.5 +
    0.2 * total(m.recovering[seat])
  );
}

const die = () => 1 + Math.floor(Math.random() * 4);
export const pebble: Omit<Game<Dash, string>, 'render'> = {
  id: 'pebble',
  name: 'Pebble Dash',
  modes: ['solo', 'together'],
  noUndo: true,
  blurb: 'Four runners on the river trail',
  minutes: 'Full match',
  pitch: 'Bring four runners home. Split dice to build a roadblock or take a running jump over the stream.',
  rules: [
    'Orange starts. First team with A, B, C and D home on stone 32 wins. Roll two four-sided dice, then choose a landing. A runner at camp can set off on any roll. No exact count at home; spare steps are lost.',
    'Full spends the sum on one runner. Split gives the first die to one runner and the second to another, in that order. The letters show who gets each die. Matching dice need only one order. You can move any runner not yet home.',
    'Circles are Orange; squares are Blue. Select a runner, then a landing. Choose another runner to give them the first die instead. Home runners retire. Splits resolve in die order: the first bump may open the second road.',
    'Gold shelters every five stones, camp and home are safe for both teams. Land on open rivals to bump them to the last gold stone (or camp). They get a shield until the next gold stone: they can share with you, but cannot be bumped again in that stretch.',
    'Stack two or more teammates on an open stone to make a wall. A rival walking past must stop on it, bumping all unshielded runners there. Moving one away can break your wall. Teammates never block each other.',
    'The stream runs after 15. When a full 5+ crosses from 15 or below to 16 or above, you can jump instead: skip walls and land 3 extra stones ahead. Only the landing bumps. Check the choices for safe landings, jumps, walls and setbacks.',
  ],
  initial: () => ({ log: [], dice: [] }),
  turn: (s) => active(s.log.length),
  result: (s, mode) => finish(race(s.log)!.board, home, mode),
  valid(s) {
    if (
      !fields(s, ['log', 'dice']) ||
      !Array.isArray(s.log) ||
      s.log.length > limit ||
      !Array.isArray(s.dice) ||
      ![0, 2].includes(s.dice.length) ||
      (s.dice.length && (!rolled(s.dice[0]) || !rolled(s.dice[1])))
    )
      return false;
    const r = race(s.log);
    return !!r && (!r.over || !s.dice.length);
  },
  move(s, action) {
    const r = race(s.log)!;
    if (r.over) return s;
    if (!s.dice.length) return action === 'roll' ? { log: s.log, dice: [die(), die()] } : s;
    if (typeof action !== 'string' || action.length > 2 || !runs(r, r.seat, s.dice, action).length) return s;
    return { log: [...s.log, s.dice.join('') + action], dice: [] };
  },
  cpu(s) {
    if (!s.dice.length) return 'roll';
    const seat = active(s.log.length);
    return best(choices(s), (m) => value(m, seat)).key;
  },
};
