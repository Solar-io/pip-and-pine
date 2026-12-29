// Plays computer matches to check Switchback Post's targets: match length at Slow speed, no stalls,
// and Tough beating Easy. Usage: bun scripts/post-balance.ts [matches]
import { PIECES } from '../src/post/board';
import { engine } from '../src/post/engine';
import type { Level, Seat, State } from '../src/post/types';

// Slow speed as the game models it: seconds for one draw and its move.
const HUMAN = 4;
const COMPUTER = 4;
export const STALL = 2000; // draws

export function seeded(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let x = Math.imul(n ^ (n >>> 15), 1 | n);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function match(levels: Level[], seed: number) {
  const random = seeded(seed);
  let s: State = engine.act(engine.create('solo'), { type: 'begin', pieces: PIECES.slice(0, levels.length), level: 'relaxed' }, random).state;
  let draws = 0;
  let seconds = 0;
  while (s.stage !== 'done' && draws < STALL) {
    if (s.stage === 'draw') {
      draws++;
      seconds += s.seat === 0 ? HUMAN : COMPUTER;
      s = engine.act(s, { type: 'draw' }, random).state;
    } else s = engine.act(s, engine.choose({ ...s, level: levels[s.seat] }, random), random).state;
  }
  return { winner: s.winner as Seat | null, draws, minutes: seconds / 60 };
}

const at = (sorted: number[], share: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];

export function lengths(players: number, human: Level, rival: Level, matches: number) {
  const levels = [human, ...Array<Level>(players - 1).fill(rival)];
  const runs = Array.from({ length: matches }, (_, i) => match(levels, i * 7919 + players));
  const minutes = runs.map((r) => r.minutes).sort((a, b) => a - b);
  return {
    stalls: runs.filter((r) => r.winner === null).length,
    draws: Math.round(runs.reduce((n, r) => n + r.draws, 0) / matches),
    mean: minutes.reduce((a, b) => a + b, 0) / matches,
    p10: at(minutes, 0.1),
    median: at(minutes, 0.5),
    p90: at(minutes, 0.9),
    humanWins: runs.filter((r) => r.winner === 0).length / matches,
  };
}

/** One Tough seat among Easy ones, moved round the table so going first does not count. */
export function edge(players: number, matches: number) {
  let wins = 0;
  for (let i = 0; i < matches; i++) {
    const tough = i % players;
    const levels = Array.from({ length: players }, (_, seat): Level => (seat === tough ? 'sharp' : 'relaxed'));
    if (match(levels, i * 104729 + 3).winner === tough) wins++;
  }
  return wins / matches;
}

if (import.meta.main) {
  const matches = Number(Bun.argv[2] ?? 2000);
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  console.log(`${matches} matches per row. Slow: ${HUMAN} s per human draw, ${COMPUTER} s per computer draw.`);
  console.log('players  human   rivals  draws  p10   median  mean  p90   stalls  seat0 wins');
  for (const players of [2, 3, 4])
    for (const [human, rival] of [['relaxed', 'relaxed'], ['sharp', 'relaxed'], ['relaxed', 'sharp'], ['sharp', 'sharp']] as [Level, Level][]) {
      const r = lengths(players, human, rival, matches);
      console.log(
        [String(players).padEnd(8), human.padEnd(7), rival.padEnd(7), String(r.draws).padEnd(6), r.p10.toFixed(1).padEnd(5),
          r.median.toFixed(1).padEnd(7), r.mean.toFixed(1).padEnd(5), r.p90.toFixed(1).padEnd(5), String(r.stalls).padEnd(7), pct(r.humanWins)].join(' '),
      );
    }
  console.log('One Tough seat among Easy seats:');
  for (const players of [2, 3, 4]) console.log(`  ${players} players: ${pct(edge(players, matches))} (even share ${pct(1 / players)})`);
}
