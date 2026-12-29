// Fixed-step truck and race simulation. Everything in Race is plain JSON.
import { type Track, alongCut, clamp, onFork, pointAt, project, rampHeight, surfaceAt, wrapAngle } from './track';

export interface Input {
  steer: number; // -1..1, positive turns right on a y-down screen
  gas: boolean;
  brake: boolean; // also reverse; gas + brake + steer starts a drift; flips in the air
  nitro: boolean;
}
export const idle: Input = { steer: 0, gas: false, brake: false, nitro: false };
export interface Upgrades {
  engine: number; // all 0..4
  tyres: number;
  shocks: number;
  nitro: number;
}
export interface Rules {
  gravity: number; // m/s^2; lower means bigger air
  tricks: boolean; // air flips and spins, judged on landing
}
export interface AiState {
  skill: number; // 0..1
  drift: boolean; // whether this driver powerslides
  slow: number; // seconds spent barely moving
  reverse: number; // seconds of backing out left
  tries: number; // recoveries since it last made headway
  mark: number; // progress at the last headway
  since: number; // seconds since then
}
export interface Truck {
  x: number;
  y: number;
  heading: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  air: boolean;
  pitch: number; // radians, accumulates through flips
  spin: number; // yaw turned since take-off
  squash: number; // suspension compression -1..1
  squashV: number;
  drifting: boolean;
  charge: number; // drift charge in seconds
  boost: number; // seconds of drift / trick boost left
  nitro: number; // seconds of nitro left
  crash: number; // seconds without control
  cash: number;
  upgrades: Upgrades;
  s: number; // tracked distance along the loop
  progress: number; // sequential distance raced; negative on the grid
  wrong: number; // seconds driving the wrong way
  finish: number | null; // race time at the flag
  pace: number; // engine multiplier (AI catch-up), 1 for people
  ai: AiState | null;
}
export type EventKind =
  | 'lap'
  | 'finish'
  | 'jump'
  | 'land'
  | 'trick'
  | 'botch'
  | 'boost'
  | 'wall'
  | 'bump'
  | 'crush'
  | 'pickup'
  | 'reset'
  | 'wipe'; // raised by a game that knocks trucks over, never by this core
export interface RaceEvent {
  kind: EventKind;
  truck: number;
  value: number; // lap number, impact speed, turns, obstacle or pickup index
}
export interface Race {
  time: number;
  laps: number;
  rules: Rules;
  trucks: Truck[];
  pickups: number[]; // seconds until each returns, 0 = available
  crushed: boolean[];
  finished: number[]; // truck indexes in finishing order
  events: RaceEvent[]; // from the latest step only
}

export const STEP = 1 / 60;
export const RADIUS = 1.6;
export const nitroCapacity = (u: Upgrades) => 2 + u.nitro * 0.5;
export const topSpeed = (u: Upgrades) => 28 * (1 + u.engine * 0.04);
const TURN = 2.5;
const FLIP = 7;
const SPIN = 6;
const full = Math.PI * 2;
const ground = {
  dirt: { top: 1, accel: 1, grip: 1 },
  mud: { top: 0.55, accel: 0.65, grip: 0.8 },
  water: { top: 0.75, accel: 0.85, grip: 0.4 },
};

export interface Entry {
  upgrades?: Partial<Upgrades>;
  skill?: number; // present = AI driver
  drift?: boolean; // AI only; default: skill >= 0.5
}

function place(track: Track, t: Truck, s: number, side: number) {
  const p = pointAt(track, s);
  t.x = p.x - Math.sin(p.angle) * side;
  t.y = p.y + Math.cos(p.angle) * side;
  t.heading = p.angle;
  t.vx = t.vy = t.vz = t.z = t.pitch = t.spin = t.squash = t.squashV = 0;
  t.charge = t.boost = t.crash = t.wrong = 0;
  t.air = t.drifting = false;
}

export function createRace(track: Track, entries: Entry[], laps: number, rules: Partial<Rules> = {}): Race {
  const trucks = entries.map((e, i) => {
    const upgrades = { engine: 0, tyres: 0, shocks: 0, nitro: 0, ...e.upgrades };
    const back = 4 + Math.floor(i / 2) * 5;
    const t = {
      upgrades,
      nitro: nitroCapacity(upgrades),
      cash: 0,
      s: track.length - back,
      progress: -back,
      finish: null,
      pace: 1,
      ai:
        e.skill === undefined
          ? null
          : {
              skill: e.skill,
              drift: e.drift ?? e.skill >= 0.5,
              slow: 0,
              reverse: 0,
              tries: 0,
              mark: -back,
              since: 0,
            },
    } as Truck;
    place(track, t, t.s, (i % 2 ? 1 : -1) * track.width * 0.2);
    return t;
  });
  return {
    time: 0,
    laps,
    rules: { gravity: 22, tricks: false, ...rules },
    trucks,
    pickups: track.pickups.map(() => 0),
    crushed: track.obstacles.map(() => false),
    finished: [],
    events: [],
  };
}

/** Put a lost truck back on the centerline at its last credited point, stopped. */
export function resetTruck(track: Track, race: Race, i: number) {
  place(track, race.trucks[i], race.trucks[i].s, 0);
  race.events.push({ kind: 'reset', truck: i, value: 0 });
}

export const lapOf = (race: Race, track: Track, i: number) =>
  clamp(Math.floor(race.trucks[i].progress / track.length) + 1, 1, race.laps);

/** Truck indexes, leader first. */
export const standings = (race: Race) => [
  ...race.finished,
  ...race.trucks
    .map((_, i) => i)
    .filter((i) => !race.finished.includes(i))
    .sort((a, b) => race.trucks[b].progress - race.trucks[a].progress),
];

function drive(track: Track, race: Race, i: number, input: Input, dt: number) {
  const t = race.trucks[i];
  const u = t.upgrades;
  const emit = (kind: EventKind, value = 0) => race.events.push({ kind, truck: i, value });
  if (t.crash > 0) {
    t.crash = Math.max(0, t.crash - dt);
    input = idle;
  }
  const steer = clamp(input.steer, -1, 1);
  const boosting = input.nitro && t.nitro > 0;
  if (boosting) t.nitro = Math.max(0, t.nitro - dt);
  t.boost = Math.max(0, t.boost - dt);
  const fx = Math.cos(t.heading);
  const fy = Math.sin(t.heading);
  let vf = t.vx * fx + t.vy * fy;
  let vl = t.vy * fx - t.vx * fy;

  if (!t.air) {
    const g = ground[surfaceAt(track, t)];
    // tyres claw back part of a surface penalty
    const ease = (m: number) => m + (1 - m) * u.tyres * 0.12;
    const speed = Math.hypot(vf, vl);
    const was = t.drifting;
    t.drifting =
      input.gas && Math.abs(steer) > (was ? 0.15 : 0.35) && vf > (was ? 9 : 13) && (was || input.brake);
    if (t.drifting) {
      const slip = Math.abs(Math.atan2(vl, vf));
      t.charge = Math.min(2, t.charge + dt * clamp(slip * 4, 0, 1));
    } else if (was || t.charge > 0) {
      if (t.charge >= 0.4) {
        t.boost = Math.max(t.boost, t.charge * 1.1);
        emit('boost', t.charge);
      }
      t.charge = 0;
    }
    const kick = t.boost > 0 ? 1 : 0;
    const top = topSpeed(u) * t.pace * ease(g.top) * (1 + 0.22 * kick + (boosting ? 0.3 : 0));
    const accel =
      (15 + u.engine * 1.1) * t.pace * ease(g.accel) + 12 * kick + (boosting ? 14 + u.nitro : 0);
    if (input.brake && !t.drifting) vf -= (vf > 0.5 ? 30 : vf > -9 ? 10 : 0) * dt;
    else if (input.gas || boosting) {
      if (vf < top) vf = Math.min(top, vf + accel * dt);
    } else vf -= vf * 0.8 * dt;
    if (vf > top) vf -= (vf - top) * 2.5 * dt;

    const turn = TURN * (t.drifting ? 1.35 : 1) * clamp(vf / 8, -1, 1);
    t.heading = wrapAngle(t.heading + steer * turn * dt);
    // velocity was measured against the old heading, so turning creates slip
    const vx = fx * vf - fy * vl;
    const vy = fy * vf + fx * vl;
    const nfx = Math.cos(t.heading);
    const nfy = Math.sin(t.heading);
    vf = vx * nfx + vy * nfy;
    vl = vy * nfx - vx * nfy;
    const grip = (t.drifting ? 2.2 : 7) * ease(g.grip) * (1 + u.tyres * 0.08);
    const kept = vl * Math.exp(-grip * dt);
    // a held slide carries most of the shed sideways speed forward; gripping scrubs it off
    if (t.drifting && vf > 0) vf = Math.sqrt(vf * vf + (vl * vl - kept * kept) * 0.85);
    vl = kept;
    t.vx = nfx * vf - nfy * vl;
    t.vy = nfy * vf + nfx * vl;
  } else if (race.rules.tricks) {
    const flip = input.brake ? FLIP * dt : 0;
    const spin = steer * SPIN * dt;
    t.pitch += flip;
    t.spin += spin;
    t.heading = wrapAngle(t.heading + spin);
    // hands off: settle towards the nearest whole turn
    const level = (a: number, rate: number) => clamp(full * Math.round(a / full) - a, -rate * dt, rate * dt);
    if (!input.brake) t.pitch += level(t.pitch, 2.5);
    if (!steer) {
      const fix = level(t.spin, 2.5);
      t.spin += fix;
      t.heading = wrapAngle(t.heading + fix);
    }
  }

  const before = t.z;
  t.x += t.vx * dt;
  t.y += t.vy * dt;
  let h = rampHeight(track, t, t.vx, t.vy);
  if (h - t.z > 0.6) h = 0; // entered from the side: not a step we can climb
  if (!t.air) {
    if (h >= before - 0.05) {
      t.vz = (h - before) / dt;
      t.z = h;
    } else {
      t.air = true;
      t.drifting = false;
      t.charge = 0;
      t.spin = t.pitch = 0;
      emit('jump', t.vz);
    }
  }
  if (t.air) {
    t.vz -= race.rules.gravity * dt;
    t.z += t.vz * dt;
    if (t.z <= h) land(race, i, h);
  }

  t.squashV += (-90 * t.squash - (9 + u.shocks * 2) * t.squashV) * dt;
  t.squash = clamp(t.squash + t.squashV * dt, -1, 1);
}

function land(race: Race, i: number, h: number) {
  const t = race.trucks[i];
  const u = t.upgrades;
  const emit = (kind: EventKind, value = 0) => race.events.push({ kind, truck: i, value });
  const impact = -t.vz;
  t.z = h;
  t.vz = 0;
  t.air = false;
  t.squashV += impact / (3 + u.shocks);
  emit('land', impact);
  let keep = 1 - Math.max(0, impact - 11 - u.shocks * 2) * 0.02;
  if (race.rules.tricks) {
    // judged on the rotation the driver added, not on where a mid-air wall knock sent them
    const off = Math.abs(wrapAngle(t.spin));
    const turns = Math.round(Math.abs(t.pitch) / full) + Math.round(Math.abs(t.spin) / full);
    if (Math.abs(wrapAngle(t.pitch)) > 0.7 || off > 0.9) {
      keep = 0.3;
      t.crash = 0.8;
      emit('botch', impact);
    } else if (turns > 0) {
      t.nitro = nitroCapacity(u);
      t.boost = Math.max(t.boost, 0.6);
      emit('trick', turns);
    }
  }
  t.pitch = t.spin = 0;
  keep = clamp(keep, 0.3, 1);
  t.vx *= keep;
  t.vy *= keep;
}

/** Keep a truck inside the union of the track's corridors (so crossings stay open). */
function wall(track: Track, race: Race, i: number) {
  const t = race.trucks[i];
  let limit = track.width / 2 - RADIUS;
  // Long courses: look at the nearby road first, and at all of it only when that isn't enough.
  if (track.cuts.length && project(track, t, t.s).dist <= limit) return;
  let p: { x: number; y: number; dist: number } = project(track, t);
  if (p.dist <= limit) return;
  // Inside a side road is inside; otherwise go back to whichever road is nearer.
  for (const cut of track.cuts) {
    const q = alongCut(cut, t),
      room = cut.width / 2 - RADIUS;
    if (q.dist <= room) return;
    if (q.dist - room < p.dist - limit) (p = q), (limit = room);
  }
  // Inside a fork is inside too; off both, the nearer lane takes it back.
  for (const fork of track.forks ?? []) {
    const q = onFork(fork, t),
      room = fork.width / 2 - RADIUS;
    if (q.dist <= room) return;
    if (q.dist - room < p.dist - limit) [p, limit] = [q, room];
  }
  const nx = (t.x - p.x) / p.dist;
  const ny = (t.y - p.y) / p.dist;
  t.x = p.x + nx * limit;
  t.y = p.y + ny * limit;
  const out = t.vx * nx + t.vy * ny;
  if (out <= 0) return;
  const rub = 1 - Math.min(0.4, out * 0.025);
  t.vx = (t.vx - 1.25 * out * nx) * rub;
  t.vy = (t.vy - 1.25 * out * ny) * rub;
  if (out > 6) {
    t.charge = 0;
    t.drifting = false;
    race.events.push({ kind: 'wall', truck: i, value: out });
  }
}

/** Equal-mass impulse: momentum is kept, energy is never added. */
export function collide(race: Race, i: number, j: number) {
  const a = race.trucks[i];
  const b = race.trucks[j];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d >= RADIUS * 2 || Math.abs(a.z - b.z) > 2) return;
  const nx = d ? dx / d : 1;
  const ny = d ? dy / d : 0;
  const push = (RADIUS * 2 - d) / 2;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return;
  const k = closing * 0.75; // (1 + restitution 0.5) / 2
  a.vx -= k * nx;
  a.vy -= k * ny;
  b.vx += k * nx;
  b.vy += k * ny;
  if (closing > 4) race.events.push({ kind: 'bump', truck: i, value: closing });
}

function collect(track: Track, race: Race, i: number) {
  const t = race.trucks[i];
  track.obstacles.forEach((o, n) => {
    if (race.crushed[n] || t.z > 2 || Math.hypot(t.x - o.x, t.y - o.y) > o.r + RADIUS) return;
    race.crushed[n] = true;
    t.vx *= 0.9;
    t.vy *= 0.9;
    t.squashV += 4;
    race.events.push({ kind: 'crush', truck: i, value: n });
  });
  track.pickups.forEach((p, n) => {
    if (race.pickups[n] > 0 || t.z > 3 || Math.hypot(t.x - p.x, t.y - p.y) > RADIUS + 1) return;
    race.pickups[n] = 10;
    if (p.kind === 'cash') t.cash++;
    else t.nitro = Math.min(nitroCapacity(t.upgrades), t.nitro + 1);
    race.events.push({ kind: 'pickup', truck: i, value: n });
  });
}

function follow(track: Track, race: Race, i: number, dt: number) {
  const t = race.trucks[i];
  let p: { s: number; dist: number } = project(track, t, t.s);
  let way: number | undefined;
  if (p.dist > track.width / 2 - RADIUS + 0.1)
    for (const cut of track.cuts) {
      const into = t.s - cut.from;
      if (into < -30 || t.s > cut.to + 30) continue;
      const q = alongCut(cut, t);
      if (q.dist > cut.width / 2) continue;
      p = { s: cut.from + (q.run / q.length) * (cut.to - cut.from), dist: q.dist };
      way = q.angle;
    }
  // Off the loop's own lane and on a fork: credit the stretch being skipped.
  if (track.forks && (p.dist > track.width / 2 - RADIUS + 0.2)) {
    for (const fork of track.forks) {
      const q = onFork(fork, t);
      if (q.dist > fork.width / 2) continue;
      const skip = (fork.to - fork.from + track.length) % track.length;
      const s = (fork.from + q.u * skip) % track.length;
      // Only for a truck that came in by one of the mouths.
      if (Math.abs(s - t.s - track.length * Math.round((s - t.s) / track.length)) > 30) continue;
      p = { s, dist: q.dist };
      way = q.angle;
    }
  }
  // off the tracked stretch (another branch of a crossing): no credit until back
  if (p.dist > track.width / 2 + 1) return;
  let moved = p.s - t.s;
  moved -= track.length * Math.round(moved / track.length);
  const lap = Math.floor(t.progress / track.length);
  t.s = p.s;
  t.progress += moved;
  const along = way ?? pointAt(track, t.s).angle;
  const backwards = t.vx * Math.cos(along) + t.vy * Math.sin(along) < -3;
  t.wrong = backwards ? t.wrong + dt : 0;
  const now = Math.floor(t.progress / track.length);
  if (t.finish !== null || now <= lap || now < 1) return;
  if (now >= race.laps) {
    t.finish = race.time;
    race.finished.push(i);
    race.events.push({ kind: 'finish', truck: i, value: race.finished.length });
  } else race.events.push({ kind: 'lap', truck: i, value: now });
}

/** Advance one tick. Mutates `race`; same state + inputs + dt always gives the same result. */
export function step(track: Track, race: Race, inputs: Input[], dt = STEP) {
  race.events = [];
  race.time += dt;
  race.pickups = race.pickups.map((s) => Math.max(0, s - dt));
  race.trucks.forEach((_, i) => drive(track, race, i, inputs[i] ?? idle, dt));
  for (let i = 0; i < race.trucks.length; i++)
    for (let j = i + 1; j < race.trucks.length; j++) collide(race, i, j);
  race.trucks.forEach((_, i) => {
    wall(track, race, i);
    collect(track, race, i);
    follow(track, race, i, dt);
  });
}
