// Match length and level gap, measured on the real engine and computer players.
//   bun scripts/harbor-balance.ts [matches per row]
// Minutes are modeled from the events, not timed. Levels are set per seat for the gap test.
import { engine } from '../src/harbor/engine';
import type { Action, Level, State } from '../src/harbor/types';

const PIECES = ['gull', 'crab', 'lantern', 'octopus'] as const;

export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Assumed seconds a person spends on each decision (the slow column doubles these).
const THINK: Partial<Record<Action['type'], number>> = {
  roll: 2,
  end: 2,
  jail: 4,
  buy: 6,
  auction: 6,
  bid: 5,
  pass: 3,
  build: 4,
  sell: 4,
  mortgage: 4,
  lift: 4,
  offer: 25,
  accept: 20,
  decline: 15,
  bankrupt: 5,
};

interface Match {
  end: State;
  watch: number; // seconds of animation
  think: number; // seconds of the human's decisions
  early: boolean;
}

function play(levels: Level[], seed: number, noTrades = false): Match {
  const random = seeded(seed);
  let s = engine.act(
    engine.create('solo'),
    { type: 'begin', pieces: PIECES.slice(0, levels.length), level: 'sharp' },
    random,
  ).state;
  let watch = 0;
  let think = 0;
  let early = true;
  for (let steps = 0; s.stage !== 'done'; steps++) {
    if (steps > 20000) throw Error(`match ${seed} did not finish`);
    const seat = s.seat;
    let action = engine.choose({ ...s, level: levels[seat] }, random);
    if (noTrades && seat === 0) {
      if (action.type === 'accept') action = { type: 'decline' };
      // A person who never trades: hide the chance to propose.
      if (action.type === 'offer')
        action = engine.choose({ ...s, level: levels[seat], offered: s.offered.map(() => s.round) }, random);
    }
    if (seat === 0) think += THINK[action.type] ?? 2;
    const turn = engine.act(s, action, random);
    if (turn.state.stage === s.stage && !turn.events.length && action.type !== 'end')
      throw Error(`match ${seed}: ${engine.problem(s, action)}`);
    s = turn.state;
    for (const e of turn.events) {
      if (e.type === 'dice') watch += 0.9;
      else if (e.type === 'move') watch += 0.13 * e.path.length;
      else if (e.type === 'land') watch += 1.3;
      else if (e.type === 'card') watch += 1.8;
      else if (e.type === 'cash' && e.why === 'rent') watch += 0.9;
      else if (e.type === 'over') early = e.why !== 'rounds';
    }
  }
  return { end: s, watch, think, early };
}

const quantile = (list: number[], q: number) =>
  [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))];
const percent = (n: number, of: number) => `${Math.round((100 * n) / of)}%`;

if (import.meta.main) {
  const matches = Number(process.argv[2]) || 1000;
  console.log(`${matches} matches per row\n`);
  for (const level of ['relaxed', 'sharp'] as const) {
    console.log(`All ${level}  median / 90th   slow median / 90th   ends early   wins by seat`);
    for (const players of [2, 3, 4]) {
      const list = Array.from({ length: matches }, (_, i) => play(Array(players).fill(level), i + 1));
      const minutes = (slow: number) => list.map((m) => (m.watch + slow * m.think) / 60);
      const cell = (slow: number) =>
        `${quantile(minutes(slow), 0.5).toFixed(0)} / ${quantile(minutes(slow), 0.9).toFixed(0)} min`;
      const seats = Array.from({ length: players }, (_, seat) =>
        percent(list.filter((m) => m.end.winners.includes(seat as 0)).length, matches),
      );
      console.log(
        `${players} players    ${cell(1).padEnd(15)} ${cell(2).padEnd(20)} ${percent(list.filter((m) => m.early).length, matches).padEnd(12)} ${seats.join(' / ')}`,
      );
    }
    console.log('');
  }
  console.log('Seat 0 win rate (seats rotate only through the dice; shared wins count)');
  const row = (label: string, mine: Level, theirs: Level, rivals: number, noTrades = false) => {
    let won = 0;
    for (let i = 0; i < matches; i++)
      if (play([mine, ...Array<Level>(rivals).fill(theirs)], 100000 + i, noTrades).end.winners.includes(0)) won++;
    console.log(`  ${label.padEnd(36)} ${rivals} rival${rivals > 1 ? 's' : ' '}  ${percent(won, matches)}`);
  };
  for (const rivals of [1, 3]) {
    row('Sharp player vs Relaxed rivals', 'sharp', 'relaxed', rivals);
    row('Sharp player vs Sharp rivals', 'sharp', 'sharp', rivals);
    row('Relaxed player vs Relaxed rivals', 'relaxed', 'relaxed', rivals);
    row('Relaxed player vs Sharp rivals', 'relaxed', 'sharp', rivals);
    row('Never trades, vs Sharp rivals', 'sharp', 'sharp', rivals, true);
  }
}
