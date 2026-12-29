// How long all of Tansy's Trail takes to play: the route finder as an expert, then three slow and
// clumsy players going through the real save rules.   bun scripts/tansy-time.ts
import { levels } from '../src/side/hop/levels';
import { createWorld } from '../src/side/hop/world';
import { expert, players, wholeGame } from '../tests/side-hop-slow';

const minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const row = (name: string, wood: number, isles: number, more = '') => console.log(`${name.padEnd(12)} wood ${minutes(wood)}  isles ${minutes(isles)}  all ${minutes(wood + isles)}${more}`);
const split = levels.findIndex((l) => l.id === 'brine');

const best = levels.map((def) => {
  const out = expert(createWorld(def));
  if (out?.status !== 'clear') throw Error(`${def.id} was not finished.`);
  console.log(def.id.padEnd(10), out.t.toFixed(1));
  return out.t;
});
const sum = (list: number[]) => list.reduce((n, v) => n + v, 0);
row('expert', sum(best.slice(0, split)), sum(best.slice(split)));
for (const player of players) {
  const out = wholeGame(player, undefined, (o) => console.log(`  ${o.id.padEnd(10)} ${o.won ? '' : 'NOT FINISHED '}${o.seconds.toFixed(1)}s, ${o.falls} falls`));
  row(`slow ${player.seed}`, sum(out.slice(0, split).map((o) => o.seconds)), sum(out.slice(split).map((o) => o.seconds)),
    `  ${out.filter((o) => o.won).length}/${levels.length} finished, ${sum(out.map((o) => o.falls))} falls`);
}
