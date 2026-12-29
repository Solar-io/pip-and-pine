// A careful player: gathers the nearest light it can reach without going near a hunter,
// and otherwise steps to wherever the hunters are furthest off. It only presses arrows.
import { glow } from '../src/action/glow';
import { dazed, exits, maze, next, reach, type Grove } from '../src/action/glow-model';
import type { Keys } from '../src/contract';

export function careful(s: Grove): Keys {
  const m = maze[s.level],
    w = s.moth;
  const at = w.left ? next(m, w.tile, w.dir) : w.tile;
  const near = s.shades.flatMap((g, j) =>
    dazed(s, j) || s.halo > 1 ? [] : [reach(m, g.left ? next(m, g.tile, g.dir) : g.tile, s.time)],
  );
  const threat = (i: number) => Math.min(99, ...near.map((d) => d[i]));
  // A tile is good if the moth gets there well before any hunter could. Widest berth first.
  const search = (berth: number, wanted: (i: number) => boolean) => {
    const seen = new Set([at]),
      queue: [number, number, number][] = [[at, 0, 0]];
    for (const [i, first, steps] of queue) {
      if (i !== at && wanted(i)) return { first, steps };
      for (const d of exits(m, i, s.time)) {
        const to = next(m, i, d);
        if (seen.has(to) || threat(to) <= berth + (steps + 1) * 0.7) continue;
        seen.add(to);
        queue.push([to, first || d, steps + 1]);
      }
    }
  };
  for (const berth of [3, 1, 0]) {
    // Pressed by a hunter, take a golden bloom; otherwise sweep the nearest light.
    const bloom = threat(at) <= 6 && !s.halo ? search(berth, (i) => s.lights[i] === '*') : undefined;
    const found =
      bloom && bloom.steps <= 8
        ? bloom
        : (search(berth, (i) => s.lights[i] === '.' || s.lights[i] === 'o') ?? search(berth, (i) => s.lights[i] === '*'));
    if (found) return key(found.first, m.n);
  }
  const away = exits(m, at, s.time).sort((a, b) => threat(next(m, at, b)) - threat(next(m, at, a)));
  return key(away[0], m.n);
}
const key = (d: number, n: number): Keys => ({ [d === -n ? 'up' : d === n ? 'down' : d === -1 ? 'left' : 'right']: true });

export const step = (s: Grove, held: Keys = {}) => glow.tick(s, { held, pressed: {} }, 1 / 60);

/** Play from a fresh grove until every maze is done, trying again after each loss. */
export function campaign(minutes = 120) {
  const s = glow.initial();
  const times: number[] = [],
    losses: number[] = [];
  let lost = 0,
    spent = 0;
  for (let frame = 0; frame < minutes * 3600 && s.stage !== 'done'; frame++) {
    step(s, s.time < s.tries * 0.37 ? {} : careful(s));
    const now = s.stage as Grove['stage'];
    if (now === 'clear' || now === 'done') {
      times.push(s.time);
      losses.push(lost);
      lost = 0;
    }
    if (now === 'lost') {
      lost++;
      spent += s.time;
    }
    if (now === 'clear' || now === 'lost') glow.depart!(s);
  }
  return { s, times, losses, spent };
}
