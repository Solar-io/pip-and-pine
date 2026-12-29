// Plays Pearl Rush with real pads and real physics: a best-first search for the road, and a
// short policy for each machine. No state is edited; it only ever presses what a thumb can.
import type { Level } from '../src/side/rush/level';
import { hovers, opening } from '../src/side/rush/boss';
import { createWorld, step, type Pad, type World } from '../src/side/rush/world';

export const pad = (x = 0, y = 0, jump = false, jumped = false): Pad => ({ x, y, jump, jumped });
export function clone(w: World): World {
  const { level, ...rest } = w;
  return { ...structuredClone(rest), level };
}
type Macro = (w: World, watch?: (w: World) => void) => void;
const hold = (w: World, ticks: number, p: Pad, watch?: (w: World) => void) => {
  for (let i = 0; i < ticks && w.status === 'play'; i++) {
    step(w, { ...p, jumped: p.jumped && i === 0 });
    watch?.(w);
  }
};
// Stop, crouch, wind up and let go.
const charge: Macro = (w, watch) => {
  for (let i = 0; i < 90 && (!w.hero.ground || Math.abs(w.hero.gsp) > 20); i++) hold(w, 1, pad(), watch);
  hold(w, 2, pad(1), watch);
  for (let i = 0; i < 20 && Math.abs(w.hero.gsp) > 20; i++) hold(w, 1, pad(), watch);
  hold(w, 45, pad(0, 1), watch);
  hold(w, 30, pad(1), watch);
};
export const macros: Macro[] = [
  (w, watch) => hold(w, 12, pad(1), watch),
  (w, watch) => hold(w, 30, pad(1, 0, true, true), watch),
  (w, watch) => hold(w, 8, pad(1, 0, true, true), watch),
  (w, watch) => hold(w, 14, pad(1, 1), watch),
  (w, watch) => hold(w, 12, pad(), watch),
  (w, watch) => hold(w, 24, pad(-1), watch),
  charge,
];

// Best-first over held inputs. `rank` is higher when closer; older tries lose a little ground.
export function search(start: World, done: (w: World) => boolean, rank: (w: World) => number, options: { watch?: (w: World) => void; limit?: number; moves?: Macro[] } = {}): World | undefined {
  const { watch, limit = 60000, moves = macros } = options;
  type Node = { w: World; score: number; path: number[] };
  const heap: Node[] = [];
  const push = (n: Node) => {
    heap.push(n);
    let i = heap.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up].score >= heap[i].score) break;
      [heap[up], heap[i]] = [heap[i], heap[up]];
      i = up;
    }
  };
  const pop = () => {
    const top = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        let most = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c].score > heap[most].score) most = c;
        if (most === i) break;
        [heap[most], heap[i]] = [heap[i], heap[most]];
        i = most;
      }
    }
    return top;
  };
  const seen = new Set<string>();
  push({ w: clone(start), score: 0, path: [] });
  search.furthest = 0;
  for (let n = 0; heap.length && n < limit; n++) {
    const node = pop();
    for (let m = 0; m < moves.length; m++) {
      const w = clone(node.w);
      let finished = false;
      moves[m](w, (q) => (finished ||= done(q)));
      if (finished) {
        // Replay with the watcher along the one road taken.
        const again = clone(start);
        for (const k of [...node.path, m]) moves[k](again, watch);
        return again;
      }
      if (w.status !== 'play') continue;
      const h = w.hero;
      const key = [Math.round(h.x / 20), Math.round(h.y / 20), Math.round((h.ground ? h.gsp : h.vx) / 80), Number(h.ground), Math.round(h.vy / 150), h.loop ? Math.round(h.loop.phi * 2) : -1, w.level.gadgets.some((g) => g.kind === 'stamper' && Math.abs(g.x - h.x) < 300) ? Math.floor((w.t % 2.8) * 3) : 0, w.sink.map((t) => (t ? Math.ceil(t) : 0)).join('')].join();
      if (seen.has(key)) continue;
      seen.add(key);
      search.furthest = Math.max(search.furthest, h.x);
      push({ w, score: rank(w) - (w.ticks - start.ticks) * 0.25, path: [...node.path, m] });
    }
  }
}
search.furthest = 0;

export const travel = (start: World, goal: number, watch?: (w: World) => void, limit?: number) =>
  search(start, (w) => w.status === 'clear' || w.hero.x >= goal, (w) => w.hero.x, { watch, limit });

// One decision a tick: what a player reading the machine would press.
export function duel(w: World, watch?: (w: World) => void, seconds = 180) {
  const b = w.boss!;
  const think = reader();
  for (let i = 0; i < seconds * 60 && w.status === 'play' && b.state !== 'dead'; i++) {
    step(w, think(w));
    watch?.(w);
  }
  return b.state === 'dead';
}
// The floor machines: jump what comes, then answer it while it rests.
function grounded(w: World): Pad {
  const b = w.boss!,
    h = w.hero,
    { left, right } = b.arena;
  const mid = (left + right) / 2;
  const side = Math.sign(b.x - h.x) || 1,
    gap = Math.abs(b.x - h.x);
  const wave = b.parts.find((q) => q.pose === 'wave' && Math.abs(q.x - h.x) < 70 && (q.x - h.x) * q.vx < 0);
  const marks = b.parts.filter((q) => q.pose === 'shadow' || q.pose === 'cog');
  // Steer for it in the air, but not so hard as to sail over.
  if (!h.ground) return pad(b.state === 'open' && b.kind !== 'grinder' && h.vx * side < 150 ? side : 0, 0, true);
  if (wave) return pad(0, 0, true, true);
  if (b.state === 'open') {
    if (b.kind === 'grinder') {
      // Take a run at it and curl up.
      if (h.roll) return pad();
      return pad(side, h.gsp * side > 200 && gap < 200 ? 1 : 0);
    }
    if (gap < 120) return pad(side, 0, true, true);
    return pad(h.gsp * side < 160 ? side : 0);
  }
  if (b.kind === 'frog') {
    const shadow = b.parts.find((q) => q.pose === 'shadow');
    const at = shadow?.x ?? b.x;
    if (b.state !== 'hurt' && Math.abs(at - h.x) < 120) return pad(at > mid ? -1 : 1);
    return pad();
  }
  if (b.kind === 'grinder') {
    const near = marks.find((q) => Math.abs(q.x - h.x) < 50);
    if (near) {
      const step = [-85, 85].map((d) => near.x + d).find((x) => x > left + 20 && x < right - 20 && marks.every((m) => Math.abs(m.x - x) >= 50));
      return pad(Math.sign((step ?? mid) - h.x));
    }
    if (marks.length) return pad();
  }
  // A machine crossing the deck: jump it.
  if (b.state === 'attack' && gap < 120) return pad(side, 0, true, true);
  return pad();
}
// One decision a tick: what a player reading the machine would press.
export function reader() {
  let winding = 0;
  return (w: World): Pad => {
    const b = w.boss!;
    if (!hovers(b.kind)) return grounded(w);
    const h = w.hero;
    const side = Math.sign(b.x - h.x) || 1;
    const gap = Math.abs(b.x - h.x);
    let p = pad();
    const ball = b.parts.find((q) => q.pose === 'ball' && Math.abs(q.x - h.x) < 110 && (q.x - h.x) * q.vx < 0);
    const column = b.parts.find((q) => q.pose !== 'ball' && Math.abs(q.x - h.x) < 70);
    const open = b.state === 'open' && b.t < 3.6;
    if (ball && h.ground && winding <= 0) p = pad(0, 0, true, true);
    else if (!h.ground) p = pad(open && opening(b) === 'high' ? side : 0, 0, true);
    else if (column || (b.state === 'warn' && b.attack !== 'roll' && b.t > 0.6 && Math.abs(b.aim - h.x) < 80)) {
      const from = column?.x ?? b.aim;
      const away = from > (b.arena.left + b.arena.right) / 2 ? -1 : from < (b.arena.left + b.arena.right) / 2 ? 1 : -1;
      p = pad(away);
    } else if (open && opening(b) === 'high') {
      if (b.t > 0.5 && gap < 190) p = pad(side, 0, true, true);
      else p = pad(side);
    } else if (open) {
      // Wind up facing it, from far enough away, and let go.
      if (winding > 0) {
        winding--;
        p = winding > 0 ? pad(0, 1) : pad(side);
      } else if (h.roll && Math.abs(h.gsp) > 300) p = pad(side);
      else if (h.face !== side) p = pad(side);
      else if (Math.abs(h.gsp) > 30) p = pad();
      else if (b.t < 2.6) {
        winding = 40;
        p = pad(0, 1);
      }
    } else {
      winding = 0;
      // Keep to the far end from where it will open.
      const stand = b.x > (b.arena.left + b.arena.right) / 2 ? b.arena.left + 180 : b.arena.right - 180;
      if (Math.abs(stand - h.x) > 40) p = pad(Math.sign(stand - h.x));
    }
    return p;
  };
}

// Road, deck and finish. Returns the finished world, or nothing if any part failed.
export function play(level: Level, watch?: (w: World) => void): World | undefined {
  let w = createWorld(level);
  const deck = level.boss;
  const road = travel(w, deck ? deck.left + 30 : level.goal.x, watch);
  if (!road) return;
  w = road;
  if (deck) {
    if (!duel(w, watch)) return;
    for (let i = 0; i < 1200 && w.status === 'play'; i++) {
      step(w, pad(1));
      watch?.(w);
    }
  }
  return w.status === 'clear' ? w : undefined;
}
