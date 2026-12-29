import old from './fuse-old-saves.json';
import { distances, dirs } from '../src/action/grid';
import { between, footprint, marked, nextMatch, rays, result, step, warning, type Yard } from '../src/action/fuse-model';
import type { Input, Keys } from '../src/contract';

/** The round the one-yard build began with, for the rules saved rounds still play by. */
export const oneYard = () => structuredClone(old.saves.fresh) as unknown as Yard;
export const still: Input = { held: {}, pressed: {} };
export const press = (keys: Keys): Input => ({ held: keys, pressed: keys });
const names = new Map([
  [-13, 'up'],
  [13, 'down'],
  [-1, 'left'],
  [1, 'right'],
]);

/** A careful player: leaves blasts, lights a pot only with a way out, and hunts. */
export function hunter(seed = 0) {
  let wait = 0;
  return (s: Yard): Input => {
    const w = s.crew[0]!;
    if (!w || w.left || s.over) return still;
    const danger = footprint(s);
    const bell = warning(s);
    if (bell) for (let i = 14; i <= 154; i++) if (marked(bell, i)) danger.add(i);
    const floor = (t: number) => s.yard[t] === '.' && !s.flame[t] && !s.charges.some((b) => b.tile === t);
    const here = w.tile,
      fleeing = danger.has(here);
    const dist = distances(here, (t) => floor(t) && (fleeing || !danger.has(t)));
    const walk = (goal: number): Input => {
      const back = distances(goal, (i) => i === here || (floor(i) && (fleeing || !danger.has(i))));
      const d = dirs.find((k) => back[here + k]! < back[here]!);
      return d ? press({ [names.get(d)!]: true }) : still;
    };
    const open = [...dist.keys()].filter((i) => i >= 14 && i <= 154 && dist[i]! < 999 && !danger.has(i));
    if (fleeing) return open.length ? walk(open.sort((a, b) => dist[a]! - dist[b]!)[0]!) : still;
    const foes = s.crew.slice(1).flatMap((r) => (r ? [r.tile] : []));
    const blast = rays(s, here, 0);
    const worth = dirs.some((d) => s.yard[here + d] === '+') || foes.some((t) => blast.includes(t));
    if (worth && !s.charges.some((b) => !b.owner) && !s.flame[here] && wait-- <= 0) {
      const out = distances(here, (t) => floor(t) && !danger.has(t));
      if (out.some((n, i) => n <= 4 && !blast.includes(i) && !danger.has(i))) {
        wait = seed % 7;
        return press({ a: true });
      }
    }
    // Stay a few steps off the nearest rival and let them walk into it.
    const want = (i: number) =>
      dist[i]! + 2 * Math.min(...foes.map((f) => Math.abs((f % 13) - (i % 13)) + Math.abs(Math.floor(f / 13) - Math.floor(i / 13))));
    open.sort((a, b) => want(a) - want(b));
    return open.length && open[0] !== here ? walk(open[0]!) : still;
  };
}
export function masher(seed: number) {
  let n = seed,
    hold: Keys = {},
    i = 0;
  const roll = () => (n = (n * 48271) % 2147483647);
  return (_: Yard): Input => {
    if (i++ % 12) return { held: hold, pressed: {} };
    hold = { [['left', 'right', 'up', 'down', 'a'][roll() % 5]!]: true };
    return press(hold);
  };
}

/** Play until the match or cup is decided. Returns the winner of each match. */
export function cup(s: Yard, player: (s: Yard) => Input, matches = 40) {
  const winners: number[] = [];
  for (let tick = 0; tick < matches * 6000 && !result(s); tick++) {
    if (between(s)) {
      if (winners.length >= matches) break;
      nextMatch(s);
    }
    const open = !s.over;
    step(s, player(s), 1 / 60);
    if (open && s.over) {
      winners.push(s.over.winner);
      if (matches === 1) break;
    }
  }
  return winners;
}
