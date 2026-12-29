// How long all of Pearl Rush takes: the scripted expert, then four slow and clumsy players.
//   bun scripts/rush-time.ts
import { levels } from '../src/side/rush/levels';
import { play } from '../tests/side-rush-kit';
import { players, wholeGame } from '../tests/side-rush-slow';

const minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
let expert = 0;
for (const level of levels) {
  const w = play(level);
  if (!w) throw Error(`${level.id} was not finished.`);
  expert += w.ticks / 60;
  console.log(level.id.padEnd(12), minutes(w.ticks / 60));
}
console.log('expert'.padEnd(12), minutes(expert));
for (const { rhythm, late } of players) {
  const { stages } = wholeGame(rhythm, late);
  const falls = stages.reduce((n, s) => n + s.falls, 0),
    deck = stages.reduce((n, s) => n + s.bossFalls, 0);
  console.log(`taps every ${rhythm[0]} ticks, ${late} late: ${stages.filter((s) => s.won).length}/${levels.length} acts in ${minutes(stages.reduce((n, s) => n + s.seconds, 0))}, ${falls} falls (${deck} at machines)`);
}
