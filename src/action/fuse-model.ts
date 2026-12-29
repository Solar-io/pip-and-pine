// Fuse Run's rules. Two kinds of saved round live here. A round with no `v` comes from the
// one-yard build and is played out by the rules it began under. `v: 2` is a tournament:
// first to three wins, against the computer or between two players.
import type { Input, Keys, Mode } from '../contract';
import { advance, decay, down, fields, int, list, num, pop, scene, type Scene } from './kit';
import { dirs, distances, isWalker, move, steer, walker, wx, wy, x, y, type Walker } from './grid';
import { YARDS, type YardSpec } from './fuse-yards';

export { YARDS };
export const KINDS = ['guard', 'reach', 'kick', 'toss', 'pots', 'speed'] as const;
export type Kind = (typeof KINDS)[number];
export const PRIZE_NAMES: Record<Kind, string> = {
  guard: 'Shield',
  reach: 'Long blast',
  kick: 'Kick',
  toss: 'Throw',
  pots: 'Extra pot',
  speed: 'Speed',
};
// Two of the two that are lost or capped soonest.
const HIDDEN: Kind[] = ['guard', 'reach', 'kick', 'toss', 'pots', 'pots', 'speed', 'guard'];
export const WINS = 3;
export const HOLD = 1.2; // the last blast stays on screen before the next screen
export const AIR = 0.25; // a thrown pot's flight
const ROLL = 8; // tiles a second for a kicked pot
export const TILES = 169;
const starts = [14, 154, 24, 144];
const seats2 = [14, 154];

export type Gear = {
  guard?: boolean;
  reach?: boolean;
  grace?: number;
  pending: number;
  kick?: boolean;
  toss?: boolean;
  pots?: number; // extra pots, 0 to 2
  speed?: boolean;
  /** Seconds until the free Shield returns. */
  mend?: number;
};
export type Charge = {
  tile: number;
  owner: number;
  fuse: number;
  // Tournament pots only.
  slide?: number; // rolling direction, 0 when still
  roll?: number; // progress toward tile + slide, 0 to 1
  from?: number; // where a thrown pot left from
  air?: number; // seconds of flight left; `tile` is already the landing place
};
export type Prize = { tile: number; kind: Kind };
export type Yard = Scene & {
  yard: string;
  crew: (Walker | null)[];
  charges: Charge[];
  flame: number[];
  spare: number;
  // One-yard rounds keep their single courier's things at the top.
  pending?: number;
  drops?: any[];
  guard?: boolean;
  reach?: boolean;
  grace?: number;
  // Tournament.
  v?: 2;
  players?: 1 | 2;
  level?: 'easy' | 'normal';
  arena?: number;
  match?: number;
  wins?: [number, number];
  over?: { winner: -1 | 0 | 1; hold: number } | null;
  hands?: (Required<Omit<Gear, 'mend'>> & Pick<Gear, 'mend'>)[];
  loot?: Prize[];
  regrow?: { tile: number; wait: number }[];
  seed?: number;
  quick?: boolean; // a match against the computer was won with 30 seconds to spare
};

// Loot in a one-yard round is tied to a stamped crate.
const stamped = new Map<number, Kind>([
  [16, 'guard'],
  [40, 'reach'],
  [21, 'reach'],
  [50, 'guard'],
  [68, 'guard'],
  [74, 'reach'],
  [94, 'reach'],
  [100, 'guard'],
  [118, 'guard'],
  [128, 'reach'],
  [147, 'reach'],
  [152, 'guard'],
]);

export const yardOf = (s: Yard): YardSpec => YARDS[s.v ? s.arena! : 0]!;
const layouts = YARDS.map((y) => y.map.replaceAll('~', '.'));
export const terrain = (s: Yard, tile: number) => yardOf(s).map[tile] === '~';
export const players = (s: Yard) => (s.v ? s.players! : 1);
export const human = (s: Yard, i: number) => i < players(s);
export const gearOf = (s: Yard, i: number): Gear | undefined =>
  !human(s, i) ? undefined : s.v ? s.hands![i] : (s as Gear);
export const rivals = (s: Yard) => (s.players === 2 ? 0 : s.level === 'easy' ? 2 : 3);
/** Alone on Easy the Shield is free: every match starts with it, and it returns after MEND seconds. */
export const helped = (s: Yard) => !!s.v && s.players === 1 && s.level === 'easy';
export const MEND = 10;
export const alive = (s: Yard) => s.crew.slice(players(s)).filter(Boolean).length;
export const champion = (s: Yard) => (s.v ? s.wins!.findIndex((w) => w >= WINS) : -1);
export const prizesOn = (s: Yard): Prize[] =>
  s.v ? (s.drops ?? []) : (s.drops ?? []).map((tile) => ({ tile, kind: stamped.get(tile)! }));
export const stampOn = (s: Yard, tile: number) => (s.v ? undefined : stamped.get(tile));
export const capacity = (s: Yard, owner: number) => (human(s, owner) ? 2 + (gearOf(s, owner)!.pots ?? 0) : 1);
export const reachOf = (s: Yard, owner: number) => yardOf(s).reach + (gearOf(s, owner)?.reach ? 1 : 0);

export function rays(s: Yard, tile: number, owner: number) {
  const cells = [tile],
    far = reachOf(s, owner);
  for (const d of dirs) {
    for (let n = 1; n <= far; n++) {
      const next = tile + d * n;
      if (s.yard[next] === '#') break;
      cells.push(next);
      if (s.yard[next] === '+') break;
    }
  }
  return cells;
}
const potAt = (s: Yard, tile: number) => s.charges.find((b) => b.tile === tile);
const standing = (s: Yard, tile: number) =>
  s.crew.some((w) => w && (w.tile === tile || (w.left > 0 && w.tile + w.dir === tile)));
const rollable = (s: Yard, tile: number) => s.yard[tile] === '.' && !potAt(s, tile) && !standing(s, tile);

function plant(s: Yard, owner: number, tile: number) {
  if (potAt(s, tile) || s.flame[tile]) return;
  if (s.charges.filter((b) => b.owner === owner).length >= capacity(s, owner)) return;
  const pot = { owner, tile, fuse: yardOf(s).fuse };
  s.charges.push(s.v ? { ...pot, slide: 0, roll: 0, from: tile, air: 0 } : pot);
}
// Pick up the pot underfoot and lob it up to three tiles ahead, over crates and walls.
function toss(s: Yard, w: Walker, pot: Charge) {
  if (!w.dir) return;
  let land = 0,
    t = w.tile;
  for (let n = 1; n <= 3; n++) {
    t += w.dir;
    const col = t % 13,
      row = Math.floor(t / 13);
    if (col < 1 || col > 11 || row < 1 || row > 11) break;
    if (s.yard[t] === '.' && !potAt(s, t)) land = t;
  }
  if (!land) return;
  pot.from = pot.tile;
  pot.tile = land;
  pot.air = AIR;
}
function kick(s: Yard, w: Walker, d: number) {
  const pot = potAt(s, w.tile + d);
  if (pot && !pot.slide && !pot.air && rollable(s, pot.tile + d)) {
    pot.slide = d;
    pot.roll = 0;
  }
}
function fly(s: Yard, dt: number) {
  for (const b of s.charges) {
    if (b.air) b.air = decay(b.air, dt);
    if (b.slide) {
      // A pot stops the moment the way ahead is taken, so it never overlaps anything.
      b.roll! += dt * ROLL;
      while (b.slide && b.roll! >= 1) {
        if (!rollable(s, b.tile + b.slide)) break;
        b.tile += b.slide;
        b.roll! -= 1;
      }
      if (!rollable(s, b.tile + b.slide)) {
        b.slide = 0;
        b.roll = 0;
      } else b.roll = Math.min(1, b.roll!);
    }
    if (!b.air && s.flame[b.tile]) b.fuse = 0;
  }
}

export function warning(s: Yard) {
  return yardOf(s).sweeps.find((w) => w.at > s.time && w.at <= s.time + 2);
}
export function marked(w: { rows: number[]; cols: number[] }, i: number) {
  return w.rows.includes(Math.floor(i / 13)) || w.cols.includes(i % 13);
}
function explode(s: Yard, dt: number) {
  for (const b of s.charges) b.fuse = Math.max(s.v ? 0 : -Infinity, b.fuse - dt);
  // Resolve the whole chain against the same walls, independent of bomb order.
  const hit = new Set<number>();
  for (const w of yardOf(s).sweeps)
    if (s.time >= w.at && s.time - dt < w.at) {
      for (let i = 14; i <= 154; i++) if (marked(w, i) && s.yard[i] !== '#') hit.add(i);
    }
  while (true) {
    const id = s.charges.findIndex((b) => !b.air && (b.fuse <= 0 || hit.has(b.tile)));
    if (id < 0) break;
    const [b] = s.charges.splice(id, 1);
    for (const i of rays(s, b!.tile, b!.owner)) hit.add(i);
    pop(s, x(b!.tile), y(b!.tile), true);
  }
  for (const i of hit) {
    s.flame[i] = yardOf(s).flame;
    if (s.yard[i] !== '+') continue;
    s.yard = s.yard.slice(0, i) + '.' + s.yard.slice(i + 1);
    if (!s.v) {
      if (stamped.has(i)) s.drops!.push(i);
      continue;
    }
    const found = s.loot!.findIndex((p) => p.tile === i);
    if (found >= 0) s.drops!.push(...s.loot!.splice(found, 1));
    if (yardOf(s).sprout) s.regrow!.push({ tile: i, wait: yardOf(s).sprout });
  }
}
function sprout(s: Yard, dt: number) {
  if (!s.regrow?.length) return;
  for (const r of s.regrow) r.wait = decay(r.wait, dt);
  s.regrow = s.regrow.filter((r) => {
    const t = r.tile;
    if (r.wait || s.flame[t] || potAt(s, t) || standing(s, t) || s.drops!.some((p) => p.tile === t)) return true;
    s.yard = s.yard.slice(0, t) + '+' + s.yard.slice(t + 1);
    return false;
  });
}

export const occupied = (w: Walker) => w.tile + (w.left && w.left <= 0.5 ? w.dir : 0);
// Every tile a live pot threatens, including where a rolling one may end up.
export function footprint(s: Yard) {
  const cells = new Set<number>();
  for (const b of s.charges) {
    for (const i of rays(s, b.tile, b.owner)) cells.add(i);
    if (b.slide)
      for (let t = b.tile + b.slide; rollable(s, t); t += b.slide)
        for (const i of rays(s, t, b.owner)) cells.add(i);
  }
  return cells;
}
function think(s: Yard, w: Walker, index: number, open: (t: number) => boolean) {
  // Seek a clear exit from every live blast footprint, including around corners.
  const danger = footprint(s);
  const bellRing = warning(s);
  if (bellRing) for (let i = 14; i <= 154; i++) if (marked(bellRing, i)) danger.add(i);
  const floor = (t: number) => open(t) && !s.flame[t];
  const here = w.tile;
  const rival = s.crew[0]!;
  const targets = rays(s, here, index);
  const easy = s.level === 'easy';
  // Red pursues, violet cuts off the next turn, green digs for crates and lights chains.
  const quarry = occupied(rival);
  let ambush = quarry;
  if (index === 2 && !easy)
    for (let j = 0; j < 2; j++) {
      if (!rival.dir || s.yard[ambush + rival.dir] !== '.') break;
      ambush += rival.dir;
    }
  const cutoff = index === 2 && ambush !== quarry && targets.includes(ambush);
  const digging = dirs.some((d) => s.yard[here + d] === '+');
  // The miner lights the far side of a crate just before another firepot breaks it.
  const chain =
    index === 3 &&
    s.charges.some(
      (b) => b.fuse > 0.85 && rays(s, b.tile, b.owner).some((t) => s.yard[t] === '+' && targets.includes(t)),
    );
  // An easy rival only feels like lighting a pot half of the time.
  const keen = !easy || Math.floor(s.time / 1.3 + index) % 2 === 0;
  if (
    keen &&
    !danger.has(here) &&
    !s.charges.some((b) => b.owner === index) &&
    (targets.includes(quarry) || cutoff || digging || chain)
  ) {
    const reach = distances(here, (t) => floor(t) && !danger.has(t));
    const escape = reach.some((n, i) => n <= 4 && !targets.includes(i) && !danger.has(i));
    if (escape) {
      plant(s, index, here);
      targets.forEach((i) => danger.add(i));
    }
  }
  const fleeing = danger.has(here);
  // If the courier is sealed off, dig toward the closest reachable crate instead.
  const travel = (t: number) => floor(t) && (fleeing || !danger.has(t));
  const dist = distances(here, travel);
  let goal = here,
    best = Infinity;
  for (let i = 14; i <= 154; i++) {
    if (dist[i] === 999 || danger.has(i)) continue;
    const crates = dirs.filter((k) => s.yard[i + k] === '+').length;
    const score = fleeing
      ? dist[i]!
      : Math.hypot(x(i) - x(ambush), y(i) - y(ambush)) + dist[i]! * 4 - (index === 3 ? crates * 91 : 0);
    if (score < best) {
      best = score;
      goal = i;
    }
  }
  if (goal === here) return;
  const route = distances(goal, (i) => i === here || travel(i));
  const d = dirs.find((k) => route[here + k]! < route[here]!);
  if (d) {
    w.dir = d;
    w.left = 1;
  }
}

// --- building a match ---------------------------------------------------------------
const roll = (seed: number) => (seed * 48271) % 2147483647; // exact in a double
export const newSeed = () => 1 + Math.floor(Math.random() * 2147483645);
const hand = (): Required<Omit<Gear, 'mend'>> => ({
  guard: false,
  reach: false,
  grace: 0,
  pending: 0,
  kick: false,
  toss: false,
  pots: 0,
  speed: false,
});
/** Lay out the next match in `s.arena`, with prizes somewhere new. */
export function deal(s: Yard) {
  const layout = layouts[s.arena!]!;
  const crates = [...layout].flatMap((ch, i) => (ch === '+' ? [i] : []));
  let seed = s.seed!;
  s.loot = HIDDEN.slice(0, crates.length).map((kind) => {
    seed = roll(seed);
    const [tile] = crates.splice(seed % crates.length, 1);
    return { tile: tile!, kind };
  });
  s.seed = roll(seed);
  s.yard = layout;
  const two = s.players === 2;
  s.crew = [0, 1, 2, 3].map((i) =>
    two ? (i < 2 ? walker(seats2[i]!) : null) : i <= rivals(s) ? walker(starts[i]!) : null,
  );
  s.hands = Array.from({ length: s.players! }, hand);
  if (helped(s)) s.hands[0]!.guard = true;
  s.charges = [];
  s.flame = Array(TILES).fill(0);
  s.drops = [];
  s.regrow = [];
  s.over = null;
  s.spare = 90;
  s.time = 0;
  s.fx = [];
}
export function tournament(
  opts: { players?: 1 | 2; level?: 'easy' | 'normal'; arena?: number; seed?: number } = {},
): Yard {
  const s = {
    v: 2,
    players: opts.players ?? 1,
    level: opts.level ?? 'normal',
    arena: opts.arena ?? 0,
    match: 1,
    wins: [0, 0],
    quick: false,
    seed: opts.seed ?? newSeed(),
  } as Yard;
  deal(s);
  return s;
}
export const playersFor = (mode?: Mode) => (mode === 'together' ? 2 : 1) as 1 | 2;
/** Has a match of this tournament been started? Choices are only offered before that. */
export const fresh = (s: Yard) => !!s.v && s.match === 1 && !s.time && !s.over;
export const between = (s: Yard) => !!s.v && !!s.over && s.over.hold <= 0 && champion(s) < 0;
export function nextMatch(s: Yard) {
  if (!between(s)) return;
  s.arena = (s.arena! + 1) % YARDS.length;
  s.match = Math.min(999, s.match! + 1);
  deal(s);
}
export const sides = (s: Yard) => (players(s) === 2 ? ['Blue', 'Red'] : ['You', 'Rivals']) as [string, string];

// --- one step -------------------------------------------------------------------------
const idle: { held: Keys; pressed: Keys } = { held: {}, pressed: {} };
function drive(s: Yard, i: number, w: Walker, input: Input, open: (t: number) => boolean) {
  const gear = gearOf(s, i)!;
  if (gear.pending && !w.left) {
    const under = potAt(s, w.tile);
    if (under && under.owner === i && gear.toss && !under.air && !under.slide) toss(s, w, under);
    else plant(s, i, w.tile);
    gear.pending = 0;
  }
  if (gear.kick && !w.left) {
    const d = input.held.up || input.pressed.up ? -13
      : input.held.down || input.pressed.down ? 13
      : input.held.left || input.pressed.left ? -1
      : input.held.right || input.pressed.right ? 1
      : w.queued;
    if (d) kick(s, w, d);
  }
  steer(w, input, open);
}
function decide(s: Yard) {
  let winner: -1 | 0 | 1 | undefined;
  if (s.players === 2) {
    const [a, b] = s.crew;
    if (!a || !b) winner = a ? 0 : b ? 1 : -1;
  } else if (!s.crew[0]) winner = alive(s) ? 1 : -1;
  else if (!alive(s)) winner = 0;
  if (winner === undefined && !s.spare) winner = -1;
  if (winner === undefined) return;
  s.over = { winner, hold: HOLD };
  if (winner !== -1) s.wins![winner]++;
  if (s.players === 1 && winner === 0 && s.spare >= 30) s.quick = true;
}

export function step(s: Yard, input: Input, dt: number) {
  if (result(s)) return;
  if (s.over) {
    // Only the fire keeps going: nobody can be hurt once the match is decided.
    s.over.hold = decay(s.over.hold, dt);
    s.flame = s.flame.map((f) => decay(f, dt));
    for (const f of s.fx) f.life -= dt;
    s.fx = s.fx.filter((f) => f.life > 0);
    return;
  }
  if (!s.v && !s.drops) Object.assign(s, { drops: [], guard: false, reach: false, grace: 0 });
  const count = players(s);
  const gears = Array.from({ length: count }, (_, i) => gearOf(s, i)!);
  for (const g of gears) {
    g.grace = decay(g.grace!, dt);
    if (g.mend === undefined) continue;
    g.mend = decay(g.mend, dt);
    if (g.mend) continue;
    g.guard = true;
    delete g.mend;
  }
  advance(s, dt);
  s.spare = Math.max(0, s.spare - dt);
  s.flame = s.flame.map((f) => Math.max(0, f - dt));
  const inputs: Input[] = [input, { ...(input.other ?? idle) }];
  for (let i = 0; i < count; i++)
    // A tournament pot answers the press itself, so a held key cannot lay and throw it.
    if (s.v ? inputs[i]!.pressed.a : down(inputs[i]!, 'a')) gears[i]!.pending = 0.3;
  const open = (t: number) => s.yard[t] === '.' && !potAt(s, t);
  for (const [i, w] of s.crew.entries()) {
    if (!w) continue;
    if (i < count) drive(s, i, w, inputs[i]!, open);
    else if (!w.left) think(s, w, i, open);
    if (w.left) {
      const base = i < count ? (gears[i]!.speed ? 6.75 : 5.25) : (s.level === 'easy' ? 2.5 : 3.25) + i * 0.15;
      move(w, dt * base * (terrain(s, w.tile) ? yardOf(s).pace : 1));
    }
  }
  for (const g of gears) g.pending = Math.max(0, g.pending - dt);
  if (s.v) fly(s, dt);
  explode(s, dt);
  for (const [i, w] of s.crew.entries()) {
    if (!w) continue;
    const cell = occupied(w);
    const gear = i < count ? gears[i]! : undefined;
    if (s.flame[cell]) {
      if (gear?.grace) continue;
      if (gear?.guard) {
        gear.guard = false;
        gear.grace = 1;
        if (helped(s)) gear.mend = MEND;
        pop(s, wx(w), wy(w));
        continue;
      }
      pop(s, wx(w), wy(w), true);
      s.crew[i] = null;
    } else if (gear) {
      const at = prizesOn(s).findIndex((p) => p.tile === cell);
      if (at < 0) continue;
      const { kind } = prizesOn(s)[at]!;
      s.drops!.splice(at, 1);
      if (kind === 'pots') gear.pots = Math.min(2, (gear.pots ?? 0) + 1);
      else gear[kind] = true;
      pop(s, wx(w), wy(w));
    }
  }
  if (s.v) {
    sprout(s, dt);
    decide(s);
  }
}

export function result(s: Yard) {
  if (!s.v)
    return !s.crew[0] ? 'Caught in the blast' : !alive(s) ? 'Last one standing!' : !s.spare ? 'The bell rang' : null;
  const won = champion(s);
  if (won < 0 || s.over!.hold > 0) return null;
  const [a, b] = s.wins!;
  const score = won ? `${b}–${a}` : `${a}–${b}`;
  if (s.players === 2) return `${sides(s)[won]} wins the Orchard Cup ${score}`;
  return won ? `The rivals take the cup ${score}` : `You win the Orchard Cup ${score}`;
}

// --- untrusted saves ---------------------------------------------------------------------
function yardMatches(s: Yard, layout: string) {
  return (
    typeof s.yard === 'string' &&
    s.yard.length === TILES &&
    [...s.yard].every((ch, i) => ch === layout[i] || (ch === '.' && layout[i] === '+'))
  );
}
const clocks = (s: Yard) =>
  num(s.time, 0, 90.1) && num(s.spare, 0, 90) && Math.abs(90 - s.time - s.spare) <= 0.02;
const unique = (items: number[]) => new Set(items).size === items.length;

function validRound(s: Yard) {
  const base = 'yard crew charges flame spare pending time fx';
  if (
    !(fields(s, base) || fields(s, base + ' drops guard reach grace')) ||
    !scene(s) ||
    !clocks(s) ||
    !num(s.pending, 0, 0.3) ||
    !yardMatches(s, layouts[0]!)
  )
    return false;
  const clear = (t: number) => s.yard[t] === '.';
  if (
    Object.hasOwn(s, 'drops') &&
    !(
      typeof s.guard === 'boolean' &&
      typeof s.reach === 'boolean' &&
      num(s.grace, 0, 1) &&
      list(s.drops, stamped.size, (i) => int(i, 14, 154) && stamped.has(i) && clear(i)) &&
      unique(s.drops!)
    )
  )
    return false;
  return (
    list(s.crew, 4, (w) => w === null || isWalker(w, clear), 4) &&
    list(s.flame, TILES, (f) => num(f, 0, 0.46), TILES) &&
    s.flame.every((f, i) => !f || clear(i)) &&
    list(
      s.charges,
      5,
      (b) =>
        fields(b, 'tile owner fuse') &&
        int(b.tile, 14, 154) &&
        clear(b.tile) &&
        int(b.owner, 0, 3) &&
        num(b.fuse, 0, 2.25) &&
        !s.flame[b.tile],
    ) &&
    unique(s.charges.map((b) => b.tile)) &&
    starts.every((_, i) => s.charges.filter((b) => b.owner === i).length <= (i ? 1 : 2))
  );
}
function validCup(s: Yard, mode?: Mode) {
  if (
    !fields(s, 'v players level arena match wins quick seed loot yard crew hands charges flame drops regrow over spare time fx') ||
    s.v !== 2 ||
    !int(s.players, 1, 2) ||
    (mode && s.players !== playersFor(mode)) ||
    (s.level !== 'easy' && s.level !== 'normal') ||
    !int(s.arena, 0, YARDS.length - 1) ||
    !int(s.match, 1, 999) ||
    !list(s.wins, 2, (w) => int(w, 0, WINS), 2) ||
    (s.wins![0] === WINS && s.wins![1] === WINS) ||
    typeof s.quick !== 'boolean' ||
    !int(s.seed, 1, 2147483646) ||
    !scene(s) ||
    !clocks(s) ||
    !yardMatches(s, layouts[s.arena!]!)
  )
    return false;
  const o = s.over;
  if (
    o !== null &&
    !(fields(o, 'winner hold') && int(o!.winner, -1, 1) && num(o!.hold, 0, HOLD) && (o!.winner === -1 || s.wins![o!.winner] > 0))
  )
    return false;
  if (champion(s) >= 0 && !o) return false;
  const spec = yardOf(s);
  const clear = (t: number) => s.yard[t] === '.';
  const tile = (t: unknown) => int(t, 14, 154);
  const prize = (p: any, ok: (t: number) => boolean) =>
    fields(p, 'tile kind') && tile(p.tile) && ok(p.tile) && KINDS.includes(p.kind);
  return (
    list(s.drops, HIDDEN.length, (p) => prize(p, clear)) &&
    list(s.loot, HIDDEN.length, (p) => prize(p, (t) => s.yard[t] === '+')) &&
    unique([...s.drops!, ...s.loot!].map((p) => p.tile)) &&
    list(
      s.regrow,
      TILES,
      (r) =>
        !!spec.sprout &&
        fields(r, 'tile wait') &&
        tile(r.tile) &&
        clear(r.tile) &&
        layouts[s.arena!]![r.tile] === '+' &&
        num(r.wait, 0, spec.sprout),
    ) &&
    unique(s.regrow!.map((r) => r.tile)) &&
    list(
      s.hands,
      s.players!,
      (h) =>
        (fields(h, 'guard reach grace pending kick toss pots speed') ||
          (helped(s) && fields(h, 'guard reach grace pending kick toss pots speed mend') && num(h.mend, 0, MEND))) &&
        [h.guard, h.reach, h.kick, h.toss, h.speed].every((b) => typeof b === 'boolean') &&
        int(h.pots, 0, 2) &&
        num(h.grace, 0, 1) &&
        num(h.pending, 0, 0.3),
      s.players!,
    ) &&
    list(s.crew, 4, (w) => w === null || isWalker(w, clear), 4) &&
    s.crew.every((w, i) => !w || i <= (s.players === 2 ? 1 : rivals(s))) &&
    list(s.flame, TILES, (f) => num(f, 0, spec.flame), TILES) &&
    s.flame.every((f, i) => !f || clear(i)) &&
    list(
      s.charges,
      12,
      (b) =>
        fields(b, 'tile owner fuse slide roll from air') &&
        tile(b.tile) &&
        clear(b.tile) &&
        int(b.owner, 0, s.players === 2 ? 1 : rivals(s)) &&
        num(b.fuse, 0, spec.fuse) &&
        [0, ...dirs].includes(b.slide) &&
        num(b.roll, 0, 1) &&
        tile(b.from) &&
        num(b.air, 0, AIR) &&
        (b.air > 0 || !!o || !s.flame[b.tile]),
    ) &&
    unique(s.charges.map((b) => b.tile)) &&
    [0, 1, 2, 3].every((i) => s.charges.filter((b) => b.owner === i).length <= (human(s, i) ? capacity(s, i) : 1))
  );
}
export function valid(v: unknown, mode?: Mode) {
  if (!v || typeof v !== 'object') return false;
  const s = v as Yard;
  return Object.hasOwn(s, 'v') ? validCup(s, mode) : mode !== 'together' && validRound(s);
}
