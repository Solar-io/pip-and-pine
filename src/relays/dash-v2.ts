import type { Game, Seat } from '../contract';
import { best, clone, emptyTeams, fields, finish, letters, other, type Teams } from './common';
import { home } from './pebble';

export type DashV2 = {
  version: 2;
  seat: Seat;
  teams: Teams;
  die: number;
  misses: [number, number];
  news: string;
  priorBlue?: string; // one public recap while Orange spends bonus rolls
};
type Choice = { key: string; label: string; pawn: number; to: number };
const colors = ['Orange', 'Blue'];
const onTrail = (n: number) => n > 0 && n < home;
const done = (team: number[]) => team.every((n) => n === home);
const special = (key: string, label: string): Choice => ({ key, label, pawn: -1, to: -1 });

export function dashMoves(s: DashV2): Choice[] {
  if (s.teams.some(done)) return [];
  if (!s.die) return [special('roll', 'Roll')];
  const team = s.teams[s.seat], foes = s.teams[other(s.seat)];
  const launch = s.die === 6 || s.misses[s.seat] === 2;
  const moves: Choice[] = [];
  team.forEach((from, pawn) => {
    if (from === home || (!from && !launch)) return;
    const to = Math.min(home, from + s.die);
    if (to !== home && team.includes(to)) return;
    const key = letters[pawn];
    const hit = to === home ? -1 : foes.indexOf(to);
    const label = `${key} → ${to === home ? 'Home' : to}` + (hit < 0 ? '' : ` · Bump ${letters[hit]}`);
    moves.push({ key, label, pawn, to });
  });
  return moves.length ? moves : [special('pass', 'Pass')];
}

const report = /^(Orange|Blue) rolled ([1-6]) · (?:Pass|([A-D]) → (Home|[1-9]|[12]\d|3[01])(?: · Bump ([A-D]))?)$/;
function valid(s: unknown): s is DashV2 {
  const keys = ['version', 'seat', 'teams', 'die', 'misses', 'news'];
  const prior = !!s && typeof s === 'object' && Object.hasOwn(s, 'priorBlue');
  if (
    !fields(s, prior ? [...keys, 'priorBlue'] : keys) ||
    s.version !== 2 ||
    (s.seat !== 0 && s.seat !== 1) ||
    typeof s.die !== 'number' || !Number.isInteger(s.die) || s.die < 0 || s.die > 6 ||
    !Array.isArray(s.teams) || s.teams.length !== 2 ||
    !Array.isArray(s.misses) || s.misses.length !== 2 ||
    typeof s.news !== 'string' || s.news.length > 48
  ) return false;
  if (prior) {
    if (s.seat !== 0 || !s.news.startsWith('Orange rolled 6 ') ||
      typeof s.priorBlue !== 'string' || s.priorBlue.length > 48) return false;
    // A runner can already be back in camp. Check the public grammar, not
    // its old destination against the new board. Never feed this into play.
    const previous = report.exec(s.priorBlue);
    if (!previous || previous[1] !== 'Blue' || (!previous[3] && previous[2] === '6') ||
        (previous[4] === 'Home' && previous[5])) return false;
  }
  const occupied = new Set<number>();
  for (const seat of [0, 1] as const) {
    const team = s.teams[seat], misses = s.misses[seat];
    if (!Array.isArray(team) || team.length !== 4 || !Number.isInteger(misses) || misses < 0 || misses > 2)
      return false;
    for (const n of team) {
      if (!Number.isInteger(n) || n < 0 || n > home) return false;
      if (!onTrail(n)) continue;
      if (occupied.has(n) || misses) return false;
      occupied.add(n);
    }
    if (done(team) && (s.seat === seat || s.die || misses)) return false;
  }
  if (!s.news) return s.seat === 0 && s.teams[0].join() === '1,0,0,0' && s.teams[1].join() === '2,0,0,0';
  const action = report.exec(s.news);
  if (!action) return false;
  const [, color, face, runner, target, hit] = action;
  // Older v2 saves handed off even on six. Respect their stored seat, but
  // validate the landing and any bump against the actual roller and rival.
  const last = color === colors[0] ? 0 : 1;
  if (last === s.seat && face !== '6') return false;
  if (!runner) return face !== '6' && s.misses[last] > 0;
  const to = target === 'Home' ? home : Number(target);
  if (s.misses[last] || s.teams[last][letters.indexOf(runner)] !== to) return false;
  if (to === home) return !hit;
  const from = to - Number(face);
  if (from < 0 || (from > 0 && occupied.has(from))) return false;
  return !hit || s.teams[other(last)][letters.indexOf(hit)] === 0;
}

// Estimate exposure to the rival's next roll, even when we roll again first.
// Count the biggest possible bump per face, then prefer the leader on ties.
function score(s: DashV2, move: Choice) {
  const next = complete(s, move);
  const team = next.teams[s.seat];
  const rival = other(s.seat);
  let loss = 0;
  for (let die = 1; die <= 6; die++) {
    const replies = dashMoves({ ...next, seat: rival, die });
    loss += Math.max(0, ...replies.map(({ to }) => to !== home && team.includes(to) ? to : 0));
  }
  const hit = s.teams[rival].includes(move.to) && move.to !== home;
  const gain = move.to - s.teams[s.seat][move.pawn];
  return gain + (hit ? move.to + 2 : 0) + (move.to === home ? 6 : move.to / home) - loss / 6;
}

function complete(s: DashV2, move: Choice): DashV2 {
  const teams = clone(s.teams), rival = other(s.seat);
  const misses: [number, number] = [...s.misses];
  if (move.pawn === -1) {
    misses[s.seat]++;
  } else {
    misses[s.seat] = 0;
    teams[s.seat][move.pawn] = move.to;
    const hit = teams[rival].indexOf(move.to);
    if (move.to !== home && hit >= 0) teams[rival][hit] = 0;
  }
  const seat = s.die === 6 && !done(teams[s.seat]) ? s.seat : rival;
  const news = `${colors[s.seat]} rolled ${s.die} · ${move.label}`;
  const next: DashV2 = { version: 2, seat, teams, die: 0, misses, news };
  if (seat === 0 && s.seat === 0) {
    if (s.news.startsWith('Blue ')) next.priorBlue = s.news;
    else if (s.priorBlue) next.priorBlue = s.priorBlue;
  }
  return next;
}

export const dashV2: Omit<Game<DashV2, string>, 'render'> & { cpu(s: DashV2): string } = {
  id: 'pebble',
  name: 'Pebble Dash',
  modes: ['solo', 'together'],
  noUndo: true,
  blurb: 'Four runners on the meadow trail',
  minutes: 'Full match',
  pitch: 'Race four runners home. Land on a rival to send them back to camp.',
  rules: [
    'Orange starts on 1, Blue on 2. First to get all four runners home at 32 wins.',
    'Roll and pick a runner. Move that many stones. A six can bring a runner from camp to stone 6 instead.',
    'Jump past anyone. You can’t land on a teammate. Land on a rival to bump them back to camp. Spare steps at home don’t matter.',
    'Pass only if stuck. After two passes, any roll gets you out of camp. After every six, move and roll again.',
  ],
  initial() {
    const teams = emptyTeams();
    teams[0][0] = 1;
    teams[1][0] = 2;
    return { version: 2, seat: 0, teams, die: 0, misses: [0, 0], news: '' };
  },
  valid,
  turn: (s) => s.seat,
  result: (s, mode) => finish(s.teams, home, mode),
  move(s, key) {
    const move = dashMoves(s).find((m) => m.key === key);
    if (!move) return s;
    if (key === 'roll') return { ...s, die: Math.floor(Math.random() * 6) + 1 };
    return complete(s, move);
  },
  cpu(s) {
    const moves = dashMoves(s);
    return moves.length > 1 ? best(moves, (m) => score(s, m)).key : moves[0]?.key ?? '';
  },
};
