// Tall Water: one boat, one line, six trips. No drawing here.
import type { Input } from '../contract';
import { BED, H, MAX_W, MIN_W, WATER, type Angler, type Fish, type Hazard, type Fight, type HazardKind, type Prize, type Species, type Trophy, type Upgrades } from './types';

export type Mood = 'dawn' | 'day' | 'reeds' | 'reef' | 'storm' | 'night';
interface Stage {
  name: string;
  mood: Mood;
  goal: number;
  // The goal after a voyage lost beyond the second trip. It is what the trip asked before there
  // was a trophy wall, so that saves from then keep their goal.
  gentler?: number;
  seconds: number;
  hooks: number;
  // Fish and hazards in a sea 500 units wide; wider seas hold more of them.
  fish: Partial<Record<Species, number>>;
  hazards: Partial<Record<HazardKind, number>>;
}

export const stages: Stage[] = [
  { name: 'Millpond Dawn', mood: 'dawn', goal: 50, seconds: 70, hooks: 3, fish: { minnow: 7, perch: 4, darter: 3 }, hazards: { boot: 1 } },
  { name: 'Bright Shallows', mood: 'day', goal: 95, seconds: 75, hooks: 4, fish: { minnow: 6, perch: 4, darter: 3, lanternfish: 2 }, hazards: { boot: 1, can: 1 } },
  { name: 'Reed Tangle', mood: 'reeds', goal: 240, gentler: 155, seconds: 80, hooks: 4, fish: { minnow: 5, perch: 4, darter: 3, lanternfish: 3, pike: 2 }, hazards: { can: 1, jelly: 1, snag: 2, crab: 1 } },
  { name: 'Lantern Reef', mood: 'reef', goal: 300, gentler: 215, seconds: 85, hooks: 5, fish: { minnow: 4, perch: 3, darter: 3, lanternfish: 4, pike: 3, koi: 1 }, hazards: { shark: 1, jelly: 2, snag: 2, boot: 1 } },
  { name: 'Squall Water', mood: 'storm', goal: 310, gentler: 260, seconds: 90, hooks: 5, fish: { minnow: 4, perch: 3, darter: 3, lanternfish: 4, pike: 3, koi: 2 }, hazards: { shark: 1, jelly: 2, crab: 2, can: 1, snag: 1 } },
  { name: 'Old Tom’s Hole', mood: 'night', goal: 320, gentler: 300, seconds: 100, hooks: 5, fish: { minnow: 4, perch: 3, darter: 3, lanternfish: 4, pike: 3, koi: 3, oldtom: 1 }, hazards: { shark: 2, jelly: 2, crab: 2, boot: 1, snag: 2 } },
];
export const STAGES = stages;
/** Coins a trip asks for: less with `mercy`, the voyage after a late loss. */
export const goalFor = (stage: number, mercy: number) => {
  const { goal, gentler = goal } = stages[stage - 1];
  return mercy ? gentler : goal;
};

export const UPGRADES: { key: Exclude<keyof Upgrades, 'line'>; name: string; does: string; prices: number[] }[] = [
  { key: 'reel', name: 'Quicker reel', does: 'Brings the hook up faster.', prices: [45, 100, 180] },
  { key: 'strength', name: 'Stronger line', does: 'Bears more of a big fish’s surge before it snaps.', prices: [50, 110, 190] },
  { key: 'hooks', name: 'Spare hook', does: 'One more hook for every trip.', prices: [55, 120] },
];
const upgrade = (key: keyof Upgrades) => UPGRADES.find((u) => u.key === key)!;
/** Coins for the next level, or null when there is no more to buy. */
export const price = (s: Angler, key: keyof Upgrades): number | null => upgrade(key).prices[s.upgrades[key]] ?? null;
export function buy(s: Angler, key: keyof Upgrades): boolean {
  const cost = price(s, key);
  if (s.phase !== 'shop' || cost === null || s.purse < cost) return false;
  s.purse -= cost;
  s.upgrades[key]++;
  return true;
}

export const reelSpeed = (s: Angler) => [170, 215, 265, 320][s.upgrades.reel];
const STOWED = WATER - 8;
const BOAT = 260; // units a second under the arrow keys

// `heft` is a middling weight, in tenths of an ounce.
export const species: Record<Species, { name: string; value: number; speed: number; top: number; low: number; heft: number }> = {
  minnow: { name: 'Minnow', value: 6, speed: 34, top: 225, low: 330, heft: 20 },
  perch: { name: 'Perch', value: 15, speed: 28, top: 290, low: 420, heft: 110 },
  darter: { name: 'Darter', value: 22, speed: 72, top: 340, low: 490, heft: 200 },
  lanternfish: { name: 'Lanternfish', value: 48, speed: 32, top: 440, low: 590, heft: 380 },
  pike: { name: 'Pike', value: 85, speed: 44, top: 450, low: 600, heft: 1440 },
  koi: { name: 'Koi', value: 140, speed: 30, top: 540, low: 660, heft: 1120 },
  oldtom: { name: 'Old Tom', value: 360, speed: 24, top: 610, low: 660, heft: 14400 },
};
export const kinds = Object.keys(species) as Species[];
// Weights are kept exactly as they are read out, so a record is never beaten by a hair nobody can see.
const POUND = 160;
const scales = (tenths: number) => (tenths < POUND - 0.5 ? Math.round(tenths) : Math.round(tenths / 10) * 10);
export const lightest = (kind: Species) => scales(species[kind].heft * 0.6);
export const heaviest = (kind: Species) => scales(species[kind].heft * 2.6);
/** About one fish in eight. */
export const whopper = (kind: Species, weight: number) => weight >= species[kind].heft * 1.6;
export function pounds(weight: number) {
  if (weight < POUND) return `${weight / 10} oz`;
  const ounces = (weight % POUND) / 10;
  return `${Math.floor(weight / POUND)} lb${ounces ? ` ${ounces} oz` : ''}`;
}
/** One heavy enough to be worth chasing for the wall. */
export const starred = (s: Angler, f: Fish) => whopper(f.kind, f.weight) && f.weight > (s.wall[f.kind]?.weight ?? 0);
// Fish this small can be left on the hook to tempt one this big.
export const baits: Species[] = ['minnow', 'perch', 'darter'];
export const hunters: Species[] = ['pike', 'koi', 'oldtom'];
const schooling: Species[] = ['minnow', 'perch'];
/** How far either side of a fresh catch the fish stay wary. */
export const hush = (s: Angler) => Math.min(90, s.w * 0.22);
// The first trip is for learning: fish come from farther off and take a looser cast.
const ease = (s: Angler) => (s.stage === 1 ? 1.6 : 1);
// A repeat of the same kind fetches less at the quay. After the second trip the price goes on
// falling, or a day of nothing but pike would do as well as a mixed creel.
const glut = [1, 0.7, 0.45, 0.3, 0.15, 0.05];
export const worth = (s: Angler, kind: Species) => Math.round(species[kind].value * glut[Math.min(s.stage > 2 ? 5 : 3, s.sold[kind] ?? 0)]);
/** The most one trip could ever pay, for bounding a saved game. */
export const MAX_COINS = 100_000;
const MAX_LANDED = 1_000_000;

function random(s: Angler) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lot = (n: number) => {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
};
// Weights are dealt aside from the sea's own dice, so that they never change where a fish swims.
// Most fish are middling; the last factor makes a very heavy one rare at every size.
function weigh(s: Angler, kind: Species, id: number) {
  const m = 0.6 + 0.9 * lot(s.seed + id * 2) + 1.1 * lot(s.seed * 3 + id * 2 + 1) ** 6;
  return clamp(scales(species[kind].heft * m), lightest(kind), heaviest(kind));
}
/**
 * A save from before the trophy wall: weigh its fish and hang an empty wall. A voyage already past
 * its second trip finishes on the goals it set out with, which are today's gentler ones.
 */
export function refit(s: Angler) {
  if (s.wall) return;
  const under = s.stage > 2 && (s.phase === 'fishing' || s.phase === 'shop');
  Object.assign(s, { wall: {}, fresh: [], prize: null, mercy: under ? 1 : 0 });
  for (const f of s.held ? [...s.fish, s.held] : s.fish) f.weight = weigh(s, f.kind, f.id);
}
function note(s: Angler, text: string, good: boolean, x = s.hook.x, y = s.hook.y) {
  s.notes.push({ x, y: Math.max(WATER - 30, y), text, good, t: 1.4 });
  if (s.notes.length > 8) s.notes.shift();
}

const fishTarget = (s: Angler, kind: Species) => {
  const n = stages[s.stage - 1].fish[kind] ?? 0;
  return kind === 'oldtom' || !n ? n : Math.max(1, Math.round(n * (0.6 + (0.4 * s.w) / 500)));
};
const hazardTarget = (s: Angler, kind: HazardKind) => {
  const n = stages[s.stage - 1].hazards[kind] ?? 0;
  return n && Math.max(1, Math.round((n * s.w) / 600));
};
const hazardKinds: HazardKind[] = ['shark', 'crab', 'boot', 'can', 'jelly', 'snag'];

/** Of a dozen random places, the one with the most room round it. */
function roomiest(s: Angler, from: number, to: number, gap: (x: number) => number) {
  let best = from,
    most = -Infinity;
  for (let i = 0; i < 12; i++) {
    const x = from + random(s) * (to - from);
    const clear = gap(x);
    if (clear > most) [best, most] = [x, clear];
  }
  return best;
}
function addFish(s: Angler, kind: Species, atEdge: boolean) {
  const { top, low, speed } = species[kind];
  // Join a school of this kind that still has room, tucked in behind it.
  const mates = schooling.includes(kind) ? s.fish.filter((f) => f.kind === kind) : [];
  const last = mates.at(-1);
  if (last?.school && mates.filter((f) => f.school === last.school).length < 4) {
    const x = clamp(last.x - last.dir * 26, 12, s.w - 12);
    const y = clamp(last.y + (random(s) - 0.5) * 16, top, low);
    const id = s.nextId++;
    s.fish.push({ id, kind, x, y, dir: last.dir, speed: last.speed, mood: 0, weight: weigh(s, kind, id), school: last.school });
    return;
  }
  const dir = random(s) < 0.5 ? 1 : -1;
  const y = top + random(s) * (low - top);
  // A newcomer takes open water, well clear of the fish already at its depth.
  const x = atEdge
    ? dir === 1 ? 12 : s.w - 12
    : roomiest(s, 12, s.w - 12, (at) => Math.min(s.w, ...s.fish.map((f) => Math.hypot(f.x - at, (f.y - y) * 3))));
  const id = s.nextId++;
  s.fish.push({
    id, kind, x, y, dir, speed: speed * (0.8 + random(s) * 0.4), mood: 0, weight: weigh(s, kind, id),
    ...(schooling.includes(kind) && { school: id }),
  });
}
function hazardDepth(s: Angler, kind: HazardKind) {
  if (kind === 'crab' || kind === 'snag') return BED;
  if (kind === 'shark') return 330 + random(s) * 200;
  if (kind === 'jelly') return 310 + random(s) * 300;
  return 290 + random(s) * 250;
}
function addHazard(s: Angler, kind: HazardKind) {
  const dir = random(s) < 0.5 ? 1 : -1;
  // Its own kind gets the widest berth. Sharks may start out of sight; nothing else
  // starts right under a fresh boat.
  const [from, to] = kind === 'shark' ? [-60, s.w + 60] : [14, s.w - 14];
  const x = roomiest(s, from, to, (at) => {
    if (kind !== 'shark' && Math.abs(at - s.boat) < 60) return -1;
    return Math.min(s.w, ...s.hazards.map((h) => Math.abs(h.x - at) * (h.kind === kind ? 1 : 3)));
  });
  s.hazards.push({ id: s.nextId++, kind, x, y: hazardDepth(s, kind), dir });
}
/** Bring the sea to the numbers this width and stage call for. */
function stock(s: Angler) {
  for (const kind of kinds) {
    const want = fishTarget(s, kind) - Number(s.held?.kind === kind);
    let have = s.fish.filter((f) => f.kind === kind).length;
    let spare = have - want;
    if (spare > 0) s.fish = s.fish.filter((f) => f.kind !== kind || spare-- <= 0);
    for (; have < want; have++) addFish(s, kind, false);
  }
  for (const kind of hazardKinds) {
    const want = hazardTarget(s, kind);
    let have = s.hazards.filter((h) => h.kind === kind).length;
    let spare = have - want;
    if (spare > 0) s.hazards = s.hazards.filter((h) => h.kind !== kind || h.id === s.junk || spare-- <= 0);
    for (; have < want; have++) addHazard(s, kind);
  }
}
function stowHook(s: Angler) {
  s.hook = { x: s.boat, y: STOWED };
  s.haul = s.tension = s.still = 0;
  s.surge = false;
  s.fight = 'calm';
  s.held = null;
  s.junk = 0;
}
function startTrip(s: Angler) {
  const stage = stages[s.stage - 1];
  s.phase = 'fishing';
  s.left = s.day = stage.seconds;
  s.goal = goalFor(s.stage, s.mercy);
  s.hooks = stage.hooks + s.upgrades.hooks;
  s.takings = 0;
  s.sold = {};
  s.fresh = [];
  s.prize = null;
  s.fish = [];
  s.hazards = [];
  s.notes = [];
  s.boat = s.w / 2;
  s.grip = s.wake = s.pause = s.stall = s.rig = s.quiet = s.quietX = 0;
  s.restock = 2;
  stowHook(s);
  stock(s);
}
export function depart(s: Angler) {
  if (s.phase !== 'shop') return;
  refit(s);
  s.stage++;
  startTrip(s);
}
export function initial(seed = 7, w = 500): Angler {
  const s: Angler = {
    w, stage: 1, phase: 'fishing', boat: w / 2, face: 1, hook: { x: w / 2, y: STOWED }, held: null,
    tension: 0, surge: false, clock: 0, left: 0, day: 0, hooks: 0, takings: 0, goal: 0, purse: 0, score: 0,
    sold: {}, upgrades: { line: 0, reel: 0, strength: 0, hooks: 0 }, fish: [], hazards: [], notes: [], seed,
    haul: 0, grip: 0, still: 0, wake: 0, pause: 0, stall: 0, rig: 0, junk: 0, restock: 0, nextId: 1, tom: false, fight: 'calm', run: 1, quiet: 0, quietX: 0,
    wall: {}, fresh: [], prize: null, mercy: 0,
  };
  startTrip(s);
  return s;
}
/** Whether the next voyage's goals will be eased: from a late loss until a win. */
export const easing = ({ phase, stage, mercy }: Angler) => (phase === 'won' ? 0 : phase === 'lost' && stage > 2 ? 1 : mercy);
/** A new voyage keeps the trophy wall, sails a different sea, and asks less after a late loss. */
export function restart(old: Angler): Angler {
  const s = initial(old.seed);
  const { wall = {}, mercy = 0 } = old as Partial<Angler>;
  s.wall = structuredClone(wall);
  s.mercy = easing({ ...old, mercy });
  return s;
}
/** Fit the sea to a screen: `aspect` is width over height. Everything keeps its place across it. */
export function resize(s: Angler, aspect: number): number {
  refit(s);
  if (!Number.isFinite(aspect) || aspect <= 0) return s.w;
  const w = Math.round(clamp(H * aspect, MIN_W, MAX_W));
  if (w === s.w) return w;
  const k = w / s.w;
  // A school moves as one: its middle keeps its place and its fish keep their spacing.
  const middles = new Map<number, number>();
  for (const f of s.fish) if (f.school && !middles.has(f.school)) {
    const mates = s.fish.filter((o) => o.school === f.school);
    middles.set(f.school, mates.reduce((n, o) => n + o.x, 0) / mates.length);
  }
  s.w = w;
  s.boat *= k;
  s.hook.x *= k;
  s.quietX *= k;
  for (const item of [s.held, ...s.hazards, ...s.notes]) if (item) item.x *= k;
  for (const f of s.fish) {
    const middle = f.school && middles.get(f.school);
    f.x = middle ? clamp(middle * k + f.x - middle, 12, w - 12) : f.x * k;
  }
  for (const h of s.hazards) h.x = clamp(h.x, -70, w + 70); // sharks turn round just out of sight
  if (s.phase === 'fishing') stock(s);
  return w;
}

function loseHook(s: Angler, text: string) {
  note(s, text, false);
  s.hooks = Math.max(0, s.hooks - 1);
  stowHook(s);
  s.rig = 1.2;
  if (s.hooks) return;
  // A goal already met is kept: the trip ends there, as it would at dark.
  if (s.takings >= s.goal) return dusk(s);
  s.phase = 'lost';
  s.prize = null;
}
// What each fighter does between calm spells. Small fish simply come up.
const styles: Partial<Record<Species, Fight[]>> = {
  pike: ['run'],
  koi: ['dive'],
  lanternfish: ['still'],
  oldtom: ['run', 'dive', 'still'],
};
function spell(s: Angler, fight: Fight) {
  s.fight = fight;
  s.surge = fight === 'run' || fight === 'dive' || fight === 'bolt';
  const [least, more] = { calm: [0.7, 0.9], run: [1.1, 0.7], dive: [1, 0.6], still: [0.45, 0.2], bolt: [0.7, 0.35] }[fight];
  s.pause = least + random(s) * more;
}
function hook(s: Angler, f: Fish) {
  s.held = f;
  s.tension = 0;
  spell(s, 'calm');
  s.haul = Math.max(0, s.haul);
}
function fighting(s: Angler, dt: number) {
  s.pause -= dt;
  if (s.pause > 0) return;
  const moves = styles[s.held!.kind]!;
  if (s.fight === 'still') spell(s, 'bolt');
  else if (s.fight !== 'calm') spell(s, 'calm');
  else {
    spell(s, moves[Math.floor(random(s) * moves.length)]);
    // It runs for the roomier side.
    s.run = s.hook.x < 110 ? 1 : s.hook.x > s.w - 110 ? -1 : random(s) < 0.5 ? 1 : -1;
  }
}

/** How long a catch is admired: a glance for most, longer for a whopper or a record. */
export const admired = ({ kind, weight, was }: Omit<Prize, 't'>) => (weight > was ? 2.8 : whopper(kind, weight) ? 2.2 : 1.4);
function hang(s: Angler, { kind, weight }: Fish) {
  const old = s.wall[kind],
    was = old?.weight ?? 0,
    landed = Math.min(MAX_LANDED, (old?.landed ?? 0) + 1);
  s.wall[kind] = weight > was || !old ? { weight, trip: s.stage, landed } : { ...old, landed };
  if (weight > was && !s.fresh.includes(kind)) s.fresh.push(kind);
  s.prize = { kind, weight, was, t: admired({ kind, weight, was }) };
}
function land(s: Angler) {
  if (s.held) {
    const kind = s.held.kind;
    hang(s, s.held);
    const coins = worth(s, kind);
    const met = s.takings >= s.goal;
    s.takings = Math.min(MAX_COINS, s.takings + coins);
    s.purse = Math.min(MAX_COINS, s.purse + coins);
    s.score = Math.min(MAX_COINS, s.score + coins);
    s.sold[kind] = Math.min(999, (s.sold[kind] ?? 0) + 1);
    if (kind === 'oldtom') s.tom = true;
    note(s, `+${coins}`, true, s.boat, WATER - 20);
    if (!met && s.takings >= s.goal) note(s, 'Goal met!', true, s.boat, WATER - 46);
    s.held = null;
    s.tension = 0;
    s.surge = false;
    s.fight = 'calm';
    // Splashing a fish aboard spooks the water below for a while.
    s.quiet = s.stage === 1 ? 5 : 11;
    s.quietX = s.boat;
  }
  if (s.junk) {
    const junk = s.hazards.find((h) => h.id === s.junk);
    note(s, junk?.kind === 'can' ? 'Just a can' : 'Just a boot', false, s.boat, WATER - 20);
    s.hazards = s.hazards.filter((h) => h.id !== s.junk);
    s.junk = 0;
  }
}

const spooked = (s: Angler, f: Fish) => s.quiet > 0 && Math.abs(f.x - s.quietX) < hush(s);
// A fish only takes what is in front of its nose.
const ahead = (s: Angler, f: Fish) => (s.hook.x - f.x) * f.dir > -6;
function turn(s: Angler, f: Fish, dir: 1 | -1) {
  if (!f.school) f.dir = dir;
  else for (const mate of s.fish) if (mate.school === f.school) mate.dir = dir;
}
function swim(s: Angler, f: Fish, speed: number, dt: number) {
  const { kind } = f;
  const { top, low } = species[kind];
  const dx = s.hook.x - f.x,
    dy = s.hook.y - f.y;
  const free = !s.held && !s.junk && !s.rig && s.hook.y > WATER + 10;
  // Wariness comes first.
  if (kind === 'darter' && speed > 110 && Math.hypot(dx, dy) < 75) {
    f.mood = 1.2;
    f.dir = dx > 0 ? -1 : 1;
  }
  if (kind === 'koi' && s.wake > 90 && Math.abs(dx) < 100 && s.hook.y > WATER) {
    f.mood = 1.5;
    f.dir = dx > 0 ? -1 : 1;
  }
  f.mood = Math.max(0, f.mood - dt);
  // A big fish turns from far off for a live one on the hook.
  const hungry = !f.mood && !s.rig && !!s.held && baits.includes(s.held.kind) && hunters.includes(kind) && s.hook.y > WATER + 30 && Math.abs(dx) < 150 && Math.abs(dy) < 70;
  const curious =
    free &&
    !f.mood &&
    !spooked(s, f) &&
    ahead(s, f) &&
    Math.abs(dy) < 30 * ease(s) &&
    Math.abs(dx) < 70 * ease(s) &&
    (kind === 'minnow' || kind === 'pike' || (kind === 'perch' && s.still > 0.3));
  if (hungry) turn(s, f, dx < 0 ? -1 : 1);
  if (hungry || curious) f.y = clamp(f.y + clamp(dy, -24 * dt, 24 * dt), top - 30, low + 12);
  f.x += f.dir * f.speed * (f.mood ? 2.4 : hungry ? 1.6 : 1) * dt;
  if (f.x < 12) {
    f.x = 12;
    turn(s, f, 1);
  } else if (f.x > s.w - 12) {
    f.x = s.w - 12;
    turn(s, f, -1);
  }
}
function bites(s: Angler, f: Fish, vy: number, speed: number) {
  if (f.mood || spooked(s, f) || !ahead(s, f)) return false;
  const big = (f.kind === 'oldtom' ? 26 : f.kind === 'pike' ? 20 : 15) * ease(s);
  if (Math.abs(f.x - s.hook.x) > big || Math.abs(f.y - s.hook.y) > big * 0.75) return false;
  switch (f.kind) {
    case 'perch':
      return s.still >= 0.6 / ease(s) ** 2;
    case 'darter':
      return speed < 70;
    case 'lanternfish':
      return vy < -40;
    case 'koi':
      return s.still >= 1.8;
    case 'oldtom':
      return false; // only live bait will do
    default:
      return true;
  }
}

function hazards(s: Angler, dt: number) {
  const crabSpeed = 18 + s.stage * 3;
  for (const h of [...s.hazards]) {
    if (h.id === s.junk) {
      h.x = s.hook.x;
      h.y = s.hook.y + 12;
      continue;
    }
    const dx = s.hook.x - h.x,
      dy = s.hook.y - h.y;
    const wet = !s.rig && s.hook.y > WATER + 20;
    if (h.kind === 'shark') {
      // A hooked fish draws the shark. Move the boat, or get it up before the shark arrives.
      const hunting = !!s.held && s.hook.y > WATER + 50;
      if (hunting && Math.abs(dx) < 150) {
        h.dir = dx < 0 ? -1 : 1;
        h.y += clamp(dy, -(10 + s.stage * 3) * dt, (10 + s.stage * 3) * dt);
      }
      h.x += h.dir * (32 + s.stage * 4) * dt;
      if (h.x < -70) h.dir = 1;
      else if (h.x > s.w + 70) h.dir = -1;
      if (hunting && Math.abs(s.hook.x - h.x) < 26 && Math.abs(s.hook.y - h.y) < 20) return loseHook(s, 'Shark took it!');
      continue;
    }
    if (h.kind === 'snag') {
      if (wet && s.hook.y > BED - 30 && Math.abs(dx) < 13) return loseHook(s, 'Snagged!');
      continue;
    }
    const pace = h.kind === 'crab' ? crabSpeed : h.kind === 'jelly' ? 14 : 22;
    h.x += h.dir * pace * dt;
    if (h.x < 14) h.dir = 1;
    else if (h.x > s.w - 14) h.dir = -1;
    h.x = clamp(h.x, 14, s.w - 14);
    if (h.kind === 'crab') {
      if (wet && !s.held && s.hook.y > BED - 26 && Math.abs(dx) < 16 && s.still > 0.35) return loseHook(s, 'Crab snipped it!');
    } else if (h.kind === 'jelly') {
      h.y = clamp(h.y + Math.sin(s.clock * 1.3 + h.id) * 26 * dt, 280, 640);
      if (wet && !s.stall && Math.abs(dx) < 17 && Math.abs(s.hook.y - h.y) < 18) {
        s.stall = 1;
        s.haul = 0;
        if (s.held) {
          s.fish.push({ ...s.held, mood: 3 });
          s.held = null;
          s.tension = 0;
          s.surge = false;
          s.fight = 'calm';
        }
        note(s, 'Stung!', false);
      }
    } else if (wet && !s.held && !s.junk && Math.abs(dx) < 16 && Math.abs(dy) < 14) {
      s.junk = h.id;
      note(s, h.kind === 'can' ? 'A tin can' : 'An old boot', false);
    }
  }
}

function dusk(s: Angler) {
  s.phase = s.takings < s.goal ? 'lost' : s.stage === stages.length ? 'won' : 'shop';
  stowHook(s);
  s.notes = [];
  s.prize = null;
}

export function tick(s: Angler, input: Input, dt: number) {
  refit(s);
  if (s.phase !== 'fishing' || !(dt > 0)) return;
  const { held: keys, dragX = [], dragY = [], stow } = input;
  s.clock = Math.min(1e6, s.clock + dt);
  s.left = Math.max(0, s.left - dt);
  for (const n of s.notes) n.t -= dt;
  s.notes = s.notes.filter((n) => n.t > 0);
  s.rig = Math.max(0, s.rig - dt);
  s.stall = Math.max(0, s.stall - dt);
  s.quiet = Math.max(0, s.quiet - dt);
  if (s.prize && (s.prize.t -= dt) <= 0) s.prize = null;

  const before = s.boat;
  for (const dx of dragX) s.boat = clamp(s.boat + dx, 16, s.w - 16);
  s.boat = clamp(s.boat + (Number(!!keys.right) - Number(!!keys.left)) * BOAT * dt, 16, s.w - 16);
  const moved = s.boat - before;
  if (moved) s.face = moved < 0 ? -1 : 1;
  s.wake += (Math.abs(moved) / dt - s.wake) * Math.min(1, dt * 6);

  const from = { ...s.hook };
  s.grip = stow ? Math.min(10, s.grip + dt) : 0;
  const reeling = !!(keys.up || keys.a) || s.grip > 0.25;
  const small = !!s.held && baits.includes(s.held.kind);
  const up = reelSpeed(s) * (s.junk ? 0.45 : s.held && !small ? 1 : 1.35);
  let step = 0;
  if (s.rig) s.haul = 0;
  else {
    for (const dy of dragY) s.haul += dy;
    // A dragged line pays out at once, but it only reels in as fast as the reel turns.
    s.haul = clamp(s.haul, -up * 0.2, BED);
    if (reeling) {
      step = -up * dt;
      s.haul = 0;
    } else if (keys.down) {
      step = 230 * dt;
      s.haul = 0;
    } else if (s.haul) {
      step = clamp(s.haul, -up * dt, 620 * dt);
      s.haul -= step;
      if (Math.abs(s.haul) < 0.5) s.haul = 0;
    }
    if (s.stall && step < 0) step = 0;
  }
  const pulling = step < -0.01;

  if (s.held && styles[s.held.kind]) fighting(s, dt);
  else {
    s.fight = 'calm';
    s.surge = false;
  }
  const fighter = s.held && styles[s.held.kind] ? s.held : null;
  // A fish that dives, stiffens or bolts will not come up, however hard the reel turns.
  if (fighter && pulling && (s.fight === 'dive' || s.fight === 'bolt' || s.fight === 'still')) step = 0;
  s.hook.y = clamp(s.hook.y + step, STOWED, BED);

  if (fighter) {
    const give = 1 + 0.35 * s.upgrades.strength;
    let strain = 0;
    if (pulling && s.fight === 'dive') strain = 1.8;
    if (pulling && s.fight === 'bolt') strain = 2.8;
    if (s.fight === 'dive' && !pulling) s.hook.y = Math.min(BED, s.hook.y + 95 * dt);
    if (s.fight === 'bolt' && !pulling) s.hook.y = Math.min(BED, s.hook.y + 60 * dt);
    if (s.fight === 'run') s.hook.x = clamp(s.hook.x + s.run * (105 + s.stage * 6) * dt, 8, s.w - 8);
    else s.hook.x += (s.boat - s.hook.x) * Math.min(1, dt * 1.4);
    // The farther the fish pulls from under the boat, the harder the line works.
    const off = Math.abs(s.hook.x - s.boat);
    if (off > 45) strain += ((off - 45) / 120) * (pulling ? 2.2 : 0.9);
    if (strain) s.tension += (strain * dt) / give;
    else s.tension = Math.max(0, s.tension - (s.surge ? 0.2 : 0.45) * dt);
    s.tension = Math.min(1, s.tension);
    if (s.tension >= 1) loseHook(s, 'Line snapped!');
    else if (off > 190) loseHook(s, 'It ran off!');
  } else {
    s.tension = 0;
    s.hook.x += (s.boat - s.hook.x) * Math.min(1, dt * 9);
  }

  const vy = (s.hook.y - from.y) / dt;
  const speed = Math.hypot(vy, (s.hook.x - from.x) / dt);
  s.still = speed < 24 && s.hook.y > WATER ? Math.min(60, s.still + dt) : 0;

  for (const f of s.fish) swim(s, f, speed, dt);
  if (!s.held && !s.junk && !s.rig && !s.stall && s.hook.y > WATER + 10) {
    const i = s.fish.findIndex((f) => bites(s, f, vy, speed));
    if (i >= 0) {
      const [f] = s.fish.splice(i, 1);
      hook(s, f);
      note(s, `${species[f.kind].name}!`, true);
    }
  } else if (s.held && !s.rig && baits.includes(s.held.kind) && s.hook.y > WATER + 30) {
    const i = s.fish.findIndex((f) => hunters.includes(f.kind) && !f.mood && Math.abs(f.x - s.hook.x) < 22 && Math.abs(f.y - s.hook.y) < 18);
    if (i >= 0) {
      const [f] = s.fish.splice(i, 1);
      hook(s, f);
      note(s, `${species[f.kind].name} took the bait!`, true);
    }
  }
  if (s.held) {
    s.held.x = s.hook.x;
    s.held.y = s.hook.y;
  }
  hazards(s, dt);
  if (s.hook.y <= STOWED + 1) land(s);

  s.restock -= dt;
  if (s.restock <= 0) {
    s.restock = 2.5;
    const short = kinds.find((k) => k !== 'oldtom' && s.fish.filter((f) => f.kind === k).length + Number(s.held?.kind === k) < fishTarget(s, k));
    if (short) addFish(s, short, true);
  }
  if (s.phase === 'fishing' && !s.left) dusk(s);
}

export function result(s: Angler): string | null {
  if (s.phase === 'won') return `All six trips landed! · ${s.score}`;
  if (s.phase === 'lost') return `${s.hooks ? 'Short of the goal' : 'Out of hooks'} · ${s.score}`;
  return null;
}
export function status(s: Angler) {
  const time = Math.ceil(s.left);
  return `${s.stage}/${stages.length} · ${s.takings}/${s.goal} coins · ${time}s · ${s.hooks} ${s.hooks === 1 ? 'hook' : 'hooks'}`;
}

const between = (v: unknown, a: number, b: number) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const whole = (v: unknown, a: number, b: number) => Number.isInteger(v) && between(v, a, b);
function shaped(value: unknown, keys: string[]): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((k) => Object.hasOwn(value, k));
}
const names = (text: string) => text.split(' ');
const stateKeys = names(
  'w stage phase boat face hook held tension surge clock left day hooks takings goal purse score sold upgrades fish hazards notes seed haul grip still wake pause stall rig junk restock nextId tom fight run quiet quietX',
);
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function hung(s: Angler, weighed: (kind: Species, w: unknown) => boolean) {
  if (!plain(s.wall) || !whole(s.mercy, 0, 1)) return false;
  for (const [kind, t] of Object.entries(s.wall) as [Species, Trophy][])
    if (!kinds.includes(kind) || !shaped(t, names('weight trip landed')) || !weighed(kind, t.weight) || !whole(t.landed, 1, MAX_LANDED) || !whole(t.trip, 1, stages.length) || !stages[t.trip - 1].fish[kind]) return false;
  if (!Array.isArray(s.fresh) || new Set(s.fresh).size !== s.fresh.length || !s.fresh.every((k) => kinds.includes(k) && Object.hasOwn(s.wall, k))) return false;
  const p = s.prize;
  return p === null || (shaped(p, names('kind weight was t')) && kinds.includes(p.kind) && weighed(p.kind, p.weight) && (p.was === 0 || weighed(p.kind, p.was)) && between(p.t, 0, admired(p)));
}
const wallKeys = names('wall fresh prize mercy');
/** Saved and backed-up games are untrusted JSON. */
export function valid(value: unknown): value is Angler {
  // Saves from before the trophy wall have none of its fields; later ones have them all.
  const walled = !!value && typeof value === 'object' && Object.hasOwn(value, 'wall');
  if (!shaped(value, walled ? [...stateKeys, ...wallKeys] : stateKeys)) return false;
  const s = value as unknown as Angler;
  const weighed = (kind: Species, w: unknown) => whole(w, lightest(kind), heaviest(kind)) && scales(w as number) === w;
  if (!whole(s.w, MIN_W, MAX_W) || !whole(s.stage, 1, stages.length) || !['fishing', 'shop', 'won', 'lost'].includes(s.phase)) return false;
  const x = (v: unknown) => between(v, -100, s.w + 100);
  const direction = (v: unknown) => v === 1 || v === -1;
  const fish = (f: unknown): f is Fish =>
    !!f &&
    typeof f === 'object' &&
    shaped(f, names('id kind x y dir speed mood' + (walled ? ' weight' : '') + (Object.hasOwn(f, 'school') ? ' school' : ''))) &&
    (f.school === undefined || whole(f.school, 1, s.nextId - 1)) &&
    whole(f.id, 1, s.nextId - 1) &&
    kinds.includes(f.kind as Species) &&
    (!walled || weighed(f.kind as Species, f.weight)) &&
    x(f.x) &&
    between(f.y, STOWED, BED) &&
    direction(f.dir) &&
    between(f.speed, 0, 200) &&
    between(f.mood, 0, 5);
  const hazard = (h: unknown): h is Hazard =>
    shaped(h, names('id kind x y dir')) &&
    whole(h.id, 1, s.nextId - 1) &&
    hazardKinds.includes(h.kind as HazardKind) &&
    x(h.x) &&
    between(h.y, STOWED, BED + 12) &&
    direction(h.dir);
  const stage = stages[s.stage - 1];
  const u = s.upgrades;
  if (!shaped(u, names('line reel strength hooks')) || !whole(u.line, 0, 3) || !UPGRADES.every(({ key, prices }) => whole(u[key], 0, prices.length))) return false;
  if (!(
    whole(s.nextId, 1, 1e9) &&
    between(s.boat, 0, s.w) &&
    direction(s.face) &&
    shaped(s.hook, ['x', 'y']) &&
    x(s.hook.x) &&
    between(s.hook.y, STOWED, BED) &&
    between(s.tension, 0, 1) &&
    typeof s.surge === 'boolean' &&
    typeof s.tom === 'boolean' &&
    between(s.clock, 0, 1e6) &&
    s.day === stage.seconds &&
    between(s.left, 0, s.day) &&
    [0, 1].some((mercy) => s.goal === goalFor(s.stage, mercy)) &&
    // Spare hooks bought in the shop arrive with the next trip.
    whole(s.hooks, 0, stage.hooks + u.hooks) &&
    whole(s.takings, 0, MAX_COINS) &&
    whole(s.purse, 0, MAX_COINS) &&
    whole(s.score, s.takings, MAX_COINS) &&
    s.purse <= s.score &&
    whole(s.seed, 0, 4294967295) &&
    between(s.haul, -100, BED) &&
    between(s.grip, 0, 10) &&
    between(s.still, 0, 60) &&
    between(s.wake, 0, 1e6) &&
    between(s.pause, -1, 3) &&
    ['calm', 'run', 'dive', 'still', 'bolt'].includes(s.fight) &&
    direction(s.run) &&
    between(s.quiet, 0, 11) &&
    between(s.quietX, 0, s.w) &&
    between(s.stall, 0, 1) &&
    between(s.rig, 0, 1.2) &&
    between(s.restock, -1, 3) &&
    whole(s.junk, 0, s.nextId - 1)
  ))
    return false;
  if (walled && !hung(s, weighed)) return false;
  if (!plain(s.sold)) return false;
  if (!Object.entries(s.sold).every(([k, n]) => kinds.includes(k as Species) && whole(n, 1, 999))) return false;
  if (!Array.isArray(s.fish) || s.fish.length > 200 || !s.fish.every(fish)) return false;
  if (!Array.isArray(s.hazards) || s.hazards.length > 80 || !s.hazards.every(hazard)) return false;
  if (s.held !== null && !fish(s.held)) return false;
  if (s.junk && (s.held || !s.hazards.some((h) => h.id === s.junk && (h.kind === 'boot' || h.kind === 'can')))) return false;
  if (
    !Array.isArray(s.notes) ||
    s.notes.length > 8 ||
    !s.notes.every(
      (n) => shaped(n, names('x y text good t')) && x(n.x) && between(n.y, 0, H) && typeof n.text === 'string' && n.text.length <= 40 && typeof n.good === 'boolean' && between(n.t, 0, 1.4),
    )
  )
    return false;
  if (s.phase === 'fishing') return s.hooks > 0 && (s.left > 0);
  // The last hook may go after the goal is met, so a finished trip can have none.
  if (s.phase === 'shop') return s.stage < stages.length && s.takings >= s.goal;
  if (s.phase === 'won') return s.stage === stages.length && s.takings >= s.goal;
  return s.hooks === 0 || s.takings < s.goal;
}
