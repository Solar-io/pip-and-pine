// Lays a line of dominoes on a rectangle so that it always fits. Pure geometry: units are
// half-tiles, so a tile is 2 × 1. Tiles go straight until something is in the way, then the
// line turns the corner and comes back beside itself. The largest size that fits wins.
import { TILES, type Dominoes, type End, type Tile } from './types';

export interface Spot {
  x: number; y: number; // centre, in units from the middle of the field
  w: number; h: number;
  /** The half nearer the top or left shows this pip, the other half the next. */
  first: number; second: number;
}
export interface Laying {
  unit: number; // pixels per half-tile
  tiles: (Spot & { tile: Tile })[]; // in the order played
  /** Where the next tile would go on each open arm, lying straight and crosswise. */
  next: Partial<Record<End, { single: Spot; double: Spot }>>;
}
interface Way { x: number; y: number } // one unit step
interface Tip { x: number; y: number; way: Way; along: Way; drift: Way; turned: boolean }
interface Plan { flips: number; ox: number; oy: number }

const GAP = 0.07, ROOM = 0.16;
const cw = (d: Way): Way => ({ x: -d.y, y: d.x }), back = (d: Way): Way => ({ x: -d.x, y: -d.y });
const same = (a: Way, b: Way) => a.x === b.x && a.y === b.y;
const LEFT: Way = { x: -1, y: 0 }, RIGHT: Way = { x: 1, y: 0 };
const ORDER: readonly End[] = ['right', 'left', 'up', 'down'];

const MOST = 5000; // fewer than this and the tiles come out visibly smaller
let effort = 0; // steps left for one size, so that a hard line cannot stall a phone

/** Try one arrangement. Null when a tile, or the place for the next one, has no room. */
function attempt(line: Dominoes['line'], open: readonly End[], spinner: Tile | null, W: number, H: number, plan: Plan): Omit<Laying, 'unit'> | null {
  const tiles: Laying['tiles'] = [];
  const tips: Partial<Record<End, Tip>> = {};
  const clear = (s: Spot, joined: number) => {
    if (Math.abs(s.x) + s.w / 2 > W / 2 || Math.abs(s.y) + s.h / 2 > H / 2) return false;
    return tiles.every((t, i) => {
      const room = i === joined ? -0.02 : ROOM;
      return Math.abs(t.x - s.x) >= (t.w + s.w) / 2 + room || Math.abs(t.y - s.y) >= (t.h + s.h) / 2 + room;
    });
  };
  const flip = (end: End) => (plan.flips >> ORDER.indexOf(end)) & 1;
  const start = (end: End, x: number, y: number, way: Way): Tip =>
    ({ x, y, way, along: way, drift: flip(end) ? back(cw(way)) : cw(way), turned: false });

  /** A tile reaching from `tip` toward `way`, turning first if `way` is not where the tip points. */
  function put(tip: Tip, way: Way, inner: number, outer: number, cross: boolean): Spot & { to: { x: number; y: number } } {
    const straight = same(way, tip.way);
    // At a corner the first half sits beyond the tip and the second half points the new way.
    const ax = straight ? tip.x : tip.x + tip.way.x * (0.5 + GAP) - way.x * 0.5, ay = straight ? tip.y : tip.y + tip.way.y * (0.5 + GAP) - way.y * 0.5;
    const length = cross ? 1 : 2, gap = straight ? GAP : 0;
    const x = ax + way.x * (length / 2 + gap), y = ay + way.y * (length / 2 + gap);
    const flat = (way.x !== 0) !== cross;
    const ahead = way.x + way.y > 0;
    return { x, y, w: flat ? 2 : 1, h: flat ? 1 : 2, first: ahead ? inner : outer, second: ahead ? outer : inner,
      to: { x: ax + way.x * (length + gap), y: ay + way.y * (length + gap) } };
  }
  /** Every way on, best first: straight, then round the corner; a line that has just turned prefers to come back. */
  function* ways(tip: Tip, inner: number, outer: number, mustCross: boolean): Generator<{ spot: Spot; tip: Tip }> {
    const joined = tiles.findIndex(t => Math.abs(t.x - tip.x + tip.way.x * 0.5) < t.w / 2 + 0.01 && Math.abs(t.y - tip.y + tip.way.y * 0.5) < t.h / 2 + 0.01);
    for (const way of tip.turned ? [back(tip.along), tip.way, tip.along] : [tip.way, tip.drift, back(tip.drift)]) {
      const straight = same(way, tip.way);
      for (const cross of inner === outer && straight ? mustCross ? [true] : [true, false] : mustCross ? [] : [false]) {
        const { to, ...spot } = put(tip, way, inner, outer, cross);
        if (!clear(spot, joined)) continue;
        const turned = same(way, tip.drift) || same(way, back(tip.drift));
        yield { spot, tip: { ...to, way, along: turned ? tip.along : way, drift: tip.drift, turned } };
      }
    }
  }

  // One arm at a time, each finished with room for its next tile. A dead end backs up.
  const rows: Record<End, number[]> = { left: [], right: [], up: [], down: [] };
  line.forEach((laid, i) => { if (laid.end !== 'start') rows[laid.end].push(i); });
  const order: End[] = (['left', 'right'] as End[]).sort((a, b) => Number(rows[b].some(i => line[i].tile === spinner)) - Number(rows[a].some(i => line[i].tile === spinner)));
  if (spinner !== null) order.push('up', 'down');
  const placed: Laying['tiles'] = Array(line.length);
  const next: Laying['next'] = {};
  let budget = 140;
  function run(n: number, k: number, tip: Tip): boolean {
    if (budget-- < 0 || effort-- < 0) return false;
    const end = order[n], i = rows[end][k];
    if (i === undefined) {
      const slot = open.includes(end) ? room(tip) : undefined;
      if (slot === null) return false;
      if (slot) {
        next[end] = slot;
        // Reserve it, so that no other arm runs across the place for the next tile.
        tiles.push({ ...slot.single, tile: -1 });
      }
      const following = order[n + 1];
      if (following === undefined || (tips[following] ? run(n + 1, 0, tips[following]!) : !rows[following].length && !open.includes(following) && run(n + 1, 0, tip))) return true;
      if (slot) {
        tiles.pop();
        delete next[end];
      }
      return false;
    }
    const [low, high] = TILES[line[i].tile], outer = line[i].outer, inner = low === outer ? high : low;
    const spins = line[i].tile === spinner;
    for (const got of ways(tip, inner, outer, spins)) {
      tiles.push(placed[i] = { ...got.spot, tile: line[i].tile });
      if (spins) {
        // The two free ends of a double lying across the line.
        const { x, y } = got.spot, a = cw(got.tip.way), up = a.y < 0 || a.x < 0 ? a : back(a), down = back(up);
        tips.up = start('up', x + up.x, y + up.y, up);
        tips.down = start('down', x + down.x, y + down.y, down);
      }
      if (run(n, k + 1, got.tip)) return true;
      tiles.pop();
    }
    return false;
  }
  function room(tip: Tip) {
    const single = ways(tip, 0, 1, false).next().value, double = ways(tip, 0, 0, false).next().value;
    return single && double ? { single: single.spot, double: double.spot } : null;
  }
  const [low, high] = TILES[line[0].tile], double = low === high;
  const first: Spot = { x: plan.ox, y: plan.oy, w: double ? 1 : 2, h: double ? 2 : 1, first: low, second: high };
  if (!clear(first, -1)) return null;
  tiles.push(placed[0] = { ...first, tile: line[0].tile });
  tips.left = start('left', first.x - first.w / 2, first.y, LEFT);
  tips.right = start('right', first.x + first.w / 2, first.y, RIGHT);
  if (line[0].tile === spinner) {
    tips.up = start('up', first.x, first.y - 1, { x: 0, y: -1 });
    tips.down = start('down', first.x, first.y + 1, { x: 0, y: 1 });
  }
  return run(0, 0, tips[order[0]]!) ? { tiles: placed, next } : null;
}

let last: { key: string; plan: Plan; share: number } | undefined;
/**
 * The largest arrangement of `line` inside `width` × `height` pixels, with room for one more
 * tile on every open end. Keeps the previous arrangement while it still fits, so the line
 * grows instead of jumping about; `key` names the hand being played.
 */
export function layChain(line: Dominoes['line'], open: readonly End[], spinner: Tile | null, width: number, height: number, biggest: number, key = ''): Laying {
  const smallest = Math.max(7, biggest * 0.26);
  effort = MOST;
  const at = (unit: number, plan: Plan) => {
    const got = attempt(line, open, spinner, width / unit, height / unit, plan);
    return got && { unit, ...got };
  };
  const name = `${key} ${Math.round(width)} ${Math.round(height)}`;
  if (last?.key === name) {
    const kept = at(last.share, last.plan);
    if (kept) return kept;
  }
  const arms = open.length > 2 ? 4 : 2;
  const spread = [0, -0.16, 0.16, -0.3, 0.3];
  function fit(unit: number) {
    effort = MOST;
    for (const fy of spread) for (const fx of spread) for (let flips = 0; flips < 1 << arms; flips++) {
      const plan = { flips, ox: fx * width / unit, oy: fy * height / unit };
      const got = at(unit, plan);
      if (got) return { got, plan };
    }
    return null;
  }
  // Never grow again within a hand. Bigger tiles are harder to fit, so halve the range.
  const top = last?.key === name ? last.share : biggest;
  let best = fit(top), low = smallest, high = top;
  for (let i = 0; !best || (i < 6 && best.got.unit < top); i++) {
    const unit = i ? (low + high) / 2 : smallest;
    const found = fit(unit);
    if (found) { best = found; low = unit; }
    else if (!i) break;
    else high = unit;
  }
  if (best) {
    last = { key: name, plan: best.plan, share: best.got.unit };
    return best.got;
  }
  // Unreachable in play (see dominoes-chain.test.ts); a tiny straight line is still a line.
  const unit = Math.min(width / (line.length * 2 + 4), biggest);
  let x = -line.length;
  return { unit, next: {}, tiles: line.map(l => {
    const [first, second] = TILES[l.tile];
    x += 2;
    return { x: x - 1, y: 0, w: 2, h: 1, first, second, tile: l.tile };
  }) };
}
