// bun scripts/pebble-balance.ts [matches] — match length and sharp against relaxed, with seeded dice.
import { CRITTERS } from '../src/pebble/board';
import { engine } from '../src/pebble/engine';
import type { Level, State } from '../src/pebble/types';

const SECONDS = 4 * 1.5; // one roll played out at Slow speed

export function seeded(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function match(levels: Level[], seed: number) {
  const dice = seeded(seed);
  const hunch = seeded(seed ^ 0x5eed);
  let s: State = engine.act(engine.create('together'), {
    type: 'begin',
    critters: CRITTERS.slice(0, levels.length),
    level: 'relaxed',
  }).state;
  let rolls = 0;
  while (s.stage !== 'done') {
    const action = engine.choose({ ...s, level: levels[s.seat] }, hunch);
    const next = engine.act(s, action, dice).state;
    if (next === s || rolls > 5000) throw Error(`stalled at seed ${seed}: ${JSON.stringify(s)}`);
    if (action.type === 'roll') rolls++;
    s = next;
  }
  return { state: s, rolls };
}

if (import.meta.main) {
  const count = Number(Bun.argv[2] ?? 2000);
  const sorted = (list: number[]) => list.sort((a, b) => a - b);
  const at = (list: number[], share: number) => list[Math.floor((list.length - 1) * share)];
  const minutes = (rolls: number) => ((rolls * SECONDS) / 60).toFixed(1);

  for (const level of ['relaxed', 'sharp'] as const)
    for (const players of [2, 3, 4]) {
      const turns: number[] = [];
      const rolls: number[] = [];
      for (let i = 0; i < count; i++) {
        const m = match(Array<Level>(players).fill(level), i * 7 + players);
        turns.push(m.state.turns + 1);
        rolls.push(m.rolls);
      }
      sorted(turns);
      sorted(rolls);
      console.log(
        `${level} x${players}: turns ${at(turns, 0.5)} (90% under ${at(turns, 0.9)}), ` +
          `rolls ${at(rolls, 0.5)} (90% under ${at(rolls, 0.9)}), ` +
          `minutes ${minutes(at(rolls, 0.5))} (90% under ${minutes(at(rolls, 0.9))}, longest ${minutes(at(rolls, 1))})`,
      );
    }

  for (const players of [2, 3, 4]) {
    let wins = 0;
    for (let i = 0; i < count; i++) {
      const seat = i % players; // the sharp player takes each seat in turn
      const levels = Array.from({ length: players }, (_, p): Level => (p === seat ? 'sharp' : 'relaxed'));
      if (match(levels, i * 13 + players).state.winner === seat) wins++;
    }
    console.log(`one sharp among ${players}: wins ${((100 * wins) / count).toFixed(1)}% (even share ${(100 / players).toFixed(1)}%)`);
  }
}
