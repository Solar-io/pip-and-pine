// A careful climber. It only ever presses the game's own keys; it looks a moment ahead on a copy
// of the hike, keeps whatever does not cost a rope, and heads for the next thing it wants.
import type { Keys } from '../src/contract';
import { climb } from '../src/climb';
import { sites, untouched, type Hike } from '../src/climb-model';

type Move = { held: Keys; pressed: Keys };
const press = (held: Keys, jump = false): Move => ({ held: jump ? { ...held, a: true } : held, pressed: jump ? { a: true } : {} });
const moves = [
  press({}), press({ left: true }), press({ right: true }), press({ up: true }),
  press({}, true), press({ left: true }, true), press({ right: true }, true),
];
const BEAT = 8; // frames between decisions

export function act(s: Hike, move: Move, frames = BEAT) {
  for (let i = 0; i < frames; i++) climb.tick(s, { held: move.held, pressed: i ? {} : move.pressed }, 1 / 60);
}

/** How far the climber is from what it wants, roughly in field units. */
function wanted(s: Hike, lamps: boolean) {
  const route = sites(s),
    missing = lamps && route.lamps.length && s.lanterns !== 7 ? [0, 1].filter((i) => !((s.lanterns ?? 0) & (1 << i))) : [];
  const goat = route.goat ? (s.goat?.hp ?? route.goat.hp) : 0;
  const cost = goat * 1500 + (4 - s.row - s.steps) * 1000 + missing.length * 1500;
  // A lamp on this bridge comes before the ladder.
  const slot = (s.row - 1) / 2;
  if (missing.includes(slot) && !s.steps) return cost + 700 + Math.abs(s.x - route.lamps[slot]);
  if (s.row < 4) {
    const rails = [route.ropes[s.row], route.gold[s.row]].filter(Boolean);
    return cost + (s.steps ? 0 : Math.min(...rails.map((x) => Math.abs(s.x - x))));
  }
  if (!goat) return cost + Math.abs(s.x - (route.west ? 60 : 440));
  return cost + (s.hammer ? Math.abs(s.x - s.goat!.x) : 500 + Math.abs(s.x - 250));
}

const key = (s: Hike) =>
  [s.row, Math.round(s.x / 6), Math.round(s.steps * 12), Math.round(s.jump * 6), Math.round(s.clock * 5), s.goat?.hp, s.goat?.mode, !!s.hammer, s.lanterns].join();

/** The moves that carry this hike past this part of its peak without a fall, or null if it found none. */
export function peak(start: Hike, lamps = false, budget = 60_000) {
  type Node = { s: Hike; path: Move[]; cost: number };
  const queue: Node[] = [{ s: structuredClone(start), path: [], cost: 0 }],
    seen = new Set<string>();
  const { level, hp } = start;
  while (queue.length && budget-- > 0) {
    const node = queue.pop()!;
    for (const move of moves) {
      const s = structuredClone(node.s);
      act(s, move);
      if (s.hp < hp) continue;
      const path = [...node.path, move];
      if (s.level > level || s.low !== start.low || s.finished) return path;
      const k = key(s);
      if (seen.has(k)) continue;
      seen.add(k);
      const cost = wanted(s, lamps) + path.length * 4;
      // Cheapest last, so it is the next one taken.
      let low = 0,
        high = queue.length;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (queue[mid].cost > cost) low = mid + 1;
        else high = mid;
      }
      queue.splice(low, 0, { s, path, cost });
    }
  }
  return null;
}

/** Climb from wherever `s` stands to the last beacon, playing each found line on the real hike. */
export function climbAll(s: Hike, lamps = false, each?: (s: Hike) => void) {
  while (!climb.result(s)) {
    const path = peak(s, lamps);
    if (!path) throw Error(`No way up peak ${s.level} from row ${s.row} at ${Math.round(s.x)}${untouched(s) ? '' : ' (mid-climb)'}`);
    for (const move of path) {
      act(s, move);
      each?.(s);
      if (!climb.valid(JSON.parse(JSON.stringify(s)))) throw Error(`invalid hike on peak ${s.level}: ${JSON.stringify(s)}`);
    }
  }
  return s;
}
