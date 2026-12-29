// What a Pearl Rush act is made of, and the pen that draws one from left to right.
import type { Gadget, GadgetKind, Loop, RushTheme, Track } from './contract';

export interface Point { x: number; y: number }
export type FoeKind = 'crab' | 'gull' | 'frog' | 'puffer';
export type BossKind = 'crab' | 'frog' | 'winch' | 'grinder' | 'pike';
export interface Level {
  id: string;
  name: string;
  theme: RushTheme; // also the place it belongs to
  act: 1 | 2;
  gadgets: Gadget[];
  tip: string;
  tracks: Track[];
  loops: Loop[];
  pearls: Point[]; // centres
  big: Point[]; // exactly five
  springs: (Point & { angle: number; power: number })[]; // on their base
  boosters: (Point & { face: 1 | -1 })[];
  thorns: (Point & { w: number })[];
  foes: (Point & { kind: FoeKind; range: number })[]; // feet
  bubbles: Point[];
  shields: Point[];
  water: { x: number; y: number; w: number; h: number }[];
  posts: Point[]; // the first is the start
  added?: number; // the post put in after runs had been saved by number
  goal: Point;
  sluices: { from: number; to: number; floor: number }[]; // basins with a tall way out
  boss?: { kind: BossKind; left: number; right: number; floor: number };
  pits: { from: number; to: number; y: number; end: number }[]; // gaps, with the lips' heights
  signs: { from: number; to: number; text: string }[]; // shown while Pim is between them
  height: number; // the horizon's anchor
  bottom: number; // below this is a fall
}

// A saved run names a post by number. A post added later takes the number past the old last one,
// so the numbers already saved still name the places they did.
export function savedPost({ added, posts }: Level, at: number) {
  if (added === undefined || at < added) return at;
  return at === added ? posts.length - 1 : at - 1;
}
export function worldPost({ added, posts }: Level, saved: number) {
  if (added === undefined || saved < added) return saved;
  return saved === posts.length - 1 ? added : saved + 1;
}

// The surface of a track at x, or nothing off its ends. Angle: + runs downhill to the right.
export function surface(track: Track, x: number): { y: number; angle: number } | undefined {
  const p = track.points;
  if (x < p[0].x || x > p[p.length - 1].x) return;
  let low = 0,
    high = p.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (p[mid].x <= x) low = mid;
    else high = mid;
  }
  const a = p[low],
    b = p[high];
  return { y: a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x), angle: Math.atan2(b.y - a.y, b.x - a.x) };
}

const GRAIN = 16;
type Ease = (t: number) => number;
const smooth: Ease = (t) => t * t * (3 - 2 * t);

export function pen(id: string, name: string, theme: RushTheme, tip: string, act: 1 | 2 = 1) {
  let x = 0,
    y = 600,
    points: Point[] = [{ x, y }];
  const level: Level = {
    id, name, theme, act, tip,
    gadgets: [],
    tracks: [], loops: [], pearls: [], big: [], springs: [], boosters: [], thorns: [], foes: [],
    bubbles: [], shields: [], water: [], posts: [{ x: 80, y }], goal: { x: 0, y: 0 }, sluices: [], pits: [], signs: [], height: 700, bottom: 0,
  };
  const lift = () => {
    if (points.length > 1) level.tracks.push({ points, floor: 0, kind: 'ground' });
  };
  const run = (length: number, rise: number, ease: Ease) => {
    const n = Math.max(1, Math.round(length / GRAIN));
    const x0 = x,
      y0 = y;
    for (let i = 1; i <= n; i++) points.push({ x: x0 + (length * i) / n, y: y0 + rise * ease(i / n) });
    x = x0 + length;
    y = y0 + rise;
  };
  const p = {
    level,
    flat(length: number) {
      points.push({ x: (x += length), y });
      return p;
    },
    // A rounded hill or dip: rise is in screen units, so negative goes up.
    hill(length: number, rise: number) {
      run(length, rise, smooth);
      return p;
    },
    // Gentle at the foot and steep at the lip: it throws a runner into the air.
    kicker(length: number, rise: number) {
      run(length, rise, (t) => t * t);
      return p;
    },
    gap(length: number, rise = 0) {
      lift();
      if (length) level.pits.push({ from: x, to: x + length, y, end: y + rise });
      x += length;
      y += rise;
      points = [{ x, y }];
      return p;
    },
    // A sheer step: rise > 0 drops down.
    step(rise: number) {
      return p.gap(0, rise);
    },
    // A basin with a tall way out: a charged dash climbs it, running straight on does not.
    sluice() {
      p.sign('Pull down, then let go', -200, 620).step(60);
      const from = x,
        floor = y;
      p.flat(120).pearls(-60, 30, 3).flat(440);
      p.hill(230, -260);
      level.sluices.push({ from, to: x, floor });
      p.pearls(-150, 30, 4).flat(200);
      return p;
    },
    // A lesson, shown from dx for `length`.
    sign(text: string, dx = 0, length = 260) {
      level.signs.push({ from: x + dx, to: x + dx + length, text });
      return p;
    },
    loop(r: number) {
      p.flat(60);
      level.loops.push({ x: x + r, y: y - r, r });
      p.flat(r * 2 + 60);
      // A ring of pearls round the inside.
      for (let i = 1; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        level.pearls.push({ x: x - r - 60 + Math.sin(a) * (r - 16), y: y - r + Math.cos(a) * (r - 16) });
      }
      return p;
    },
    // A one-way shelf starting dx from the pen and `up` above the ground there.
    ledge(dx: number, up: number, length: number, rise = 0) {
      const n = Math.max(1, Math.round(length / GRAIN));
      const shelf: Point[] = [];
      for (let i = 0; i <= n; i++) shelf.push({ x: x + dx + (length * i) / n, y: y - up + rise * smooth(i / n) });
      level.tracks.push({ points: shelf, floor: 0, kind: 'ledge' });
      return p;
    },
    // Items are placed relative to the pen; `up` is height above the pen's ground.
    pearls(dx: number, up: number, count: number, spread = 30) {
      for (let i = 0; i < count; i++) level.pearls.push({ x: x + dx + i * spread, y: y - up });
      return p;
    },
    arc(dx: number, up: number, width: number, height: number, count = 5) {
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        level.pearls.push({ x: x + dx + width * t, y: y - up - height * 4 * t * (1 - t) });
      }
      return p;
    },
    big(dx: number, up: number) {
      level.big.push({ x: x + dx, y: y - up });
      return p;
    },
    spring(dx: number, up = 0, angle = -Math.PI / 2, power = 700) {
      level.springs.push({ x: x + dx, y: y - up, angle, power });
      return p;
    },
    booster(dx: number, up = 0, face: 1 | -1 = 1) {
      level.boosters.push({ x: x + dx, y: y - up, face });
      return p;
    },
    thorns(dx: number, w = 32, up = 0) {
      level.thorns.push({ x: x + dx, y: y - up, w });
      return p;
    },
    foe(kind: FoeKind, dx: number, up = 0, range = 60) {
      level.foes.push({ kind, x: x + dx, y: y - up, range });
      return p;
    },
    shield(dx: number, up = 30) {
      level.shields.push({ x: x + dx, y: y - up });
      return p;
    },
    bubble(dx: number, up = 30) {
      level.bubbles.push({ x: x + dx, y: y - up });
      return p;
    },
    post(dx = 0, added = false) {
      if (added) level.added = level.posts.length;
      level.posts.push({ x: x + dx, y });
      return p;
    },
    // A river pool: down a bank, along the bed and up the far side.
    pool(length: number, depth = 170) {
      const x0 = x,
        y0 = y;
      p.hill(260, depth);
      p.flat(length);
      p.bubble(-length * 0.7).bubble(-length * 0.3).pearls(-length * 0.85, 40, 8, (length * 0.7) / 8);
      p.hill(340, -depth);
      level.water.push({ x: x0 + 70, y: y0 + 24, w: x - x0 - 140, h: depth });
      return p;
    },
    // The boss's deck: walled while the fight lasts.
    arena(kind: BossKind) {
      p.deck();
      level.boss = { kind, left: x - 720, right: x, floor: y };
      return p;
    },
    // The same boards with nothing on them but pearls.
    deck() {
      p.flat(200).post(-120);
      p.pearls(120, 24, 4, 40).pearls(480, 24, 4, 40).flat(720);
      return p;
    },
    // A gadget on the pen's ground: its box starts dx on, with its foot `up` above it.
    gadget(kind: GadgetKind, dx: number, w: number, h: number, up = 0) {
      level.gadgets.push({ kind, x: x + dx, y: y - up - h, w, h });
      return p;
    },
    // A sinking pad whose top starts dx on and `up` above the ground.
    lily(dx: number, up = 0, length = 112) {
      const n = Math.max(1, Math.round(length / GRAIN));
      level.tracks.push({ points: Array.from({ length: n + 1 }, (_, i) => ({ x: x + dx + (length * i) / n, y: y - up })), floor: 0, kind: 'lily' });
      return p;
    },
    done(): Level {
      p.flat(160);
      level.goal = { x, y };
      p.flat(480);
      lift();
      level.bottom = Math.max(...level.tracks.flatMap((t) => t.points.map((q) => q.y))) + 260;
      for (const t of level.tracks) t.floor = level.bottom + 900;
      level.height = level.bottom - 160;
      return level;
    },
  };
  return p;
}
