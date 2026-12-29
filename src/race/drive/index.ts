import type { Input } from '../../contract';
import { courses, finish, lap, reach, sample, type Feature } from '../circuit';
import { drivers, rank, type Driver, type Grid } from '../grid';
import {
  bramble, burst, clap, crash, draw, guard, itemNames, owlFall, owlLock, patches, raise, signal, sky, thorns, use,
} from './items';

const messages = [
  'Go!',
  'Boost ready',
  'Boost',
  'Mini boost',
  'Drift boost',
  'Lift off',
  'Landing boost',
  'Sting',
  'Shield',
  'Shield up',
  'Blocked',
  'Incoming!',
  'Direct hit',
  'No target',
  'Bump',
  'Wipeout',
  'Pass',
  'Bramble',
  'Bramble!',
  'Drumclap',
  'Shockwave',
  'Kite',
  'Owl',
  'Owl overhead',
  'Owl strike',
  'Dodged',
  'Got Sting',
  'Got Bramble',
  'Got Drumclap',
  'Got Kite',
  'Got Owl',
];
const clamp = (x: number, max: number) => Math.max(-max, Math.min(max, x));
const tick = (x: number, dt: number) => Math.max(0, x - dt);
const jump = 0.88;
export const respawn = 4; // a collected pickup is gone this long, for everyone
export const boxRespawn = 1.5; // boxes come back sooner, so the pack behind gets one too
const filling = 8; // seconds of driving to fill the boost bar unaided
const pickups = ['boost', 'shield', 'box'];
export const sparks = 0.45; // drift charge that pays a mini boost; 1 pays the big one

function starter(distance: number, lane: number): Driver {
  return {
    distance,
    lane,
    speed: 0,
    steer: 0,
    boost: 0,
    charge: false,
    meter: 0,
    drift: 0,
    air: 0,
    flight: 0,
    stun: 0,
    shield: 0,
    item: null,
    threat: 0,
    cooldown: 0,
  };
}
export function grid(course: number, tier: number): Grid {
  return {
    ...starter(0, 0),
    version: 3,
    course,
    tier,
    time: 0,
    item: 'sting',
    rivals: [
      starter(12, -0.48),
      starter(12, 0.48),
      starter(6, 0),
      starter(0, -0.68),
      starter(0, 0.68),
      starter(-6, -0.43),
      starter(-6, 0.43),
    ],
    action: { flash: 0, message: 'Go!' },
    taken: [],
    drops: [],
  };
}

// The player is told by the boost bar, not by a banner.
function fill(d: Driver, amount: number) {
  d.meter = (d.meter ?? 0) + amount;
  if (d.meter < 1) return;
  d.meter = 0;
  d.charge = true;
}

function timers(s: Grid, d: Driver, dt: number) {
  d.stun = tick(d.stun, dt);
  d.shield = tick(d.shield, dt);
  d.cooldown = tick(d.cooldown, dt);
  d.boost = tick(d.boost, dt);
  if (!d.charge && !d.boost && !d.stun && d.speed > 20) fill(d, dt / filling);
  if (d.threat) {
    d.threat = tick(d.threat, dt);
    if (!d.threat) {
      if (d.shield) signal(s, d, 'Blocked');
      else if (!d.stun) crash(s, d, 'Direct hit');
    }
  }
  if (d.flight) {
    d.flight = tick(d.flight, dt);
    d.air = (12 * d.flight * (jump - d.flight)) / (jump * jump);
    if (!d.flight && !d.stun) burst(s, d, 0.9, 'Landing boost');
  }
}

function cross(s: Grid, d: Driver, id: number, from: number, features: Feature[]) {
  if (d.flight || d.stun) return;
  const start = Math.floor(from / lap) * lap;
  for (const [index, f] of features.entries()) {
    const at = start + f.at + (start + f.at <= from ? lap : 0);
    if (at <= from || at > d.distance || Math.abs(d.lane - f.lane) > reach) continue;
    switch (f.kind) {
      case 'ramp':
        d.flight = jump;
        signal(s, d, 'Lift off');
        return;
      case 'rock':
        if (!d.shield) crash(s, d);
        else signal(s, d, 'Blocked');
        return;
      case 'pad':
        burst(s, d, 0.95, 'Boost');
        break;
      default: {
        if (s.taken?.some(([i]) => i === index)) break;
        // Nothing is used up by a kart that has no room for it.
        if (f.kind === 'boost') {
          if (d.charge) break;
          fill(d, 0.5);
        } else if (f.kind === 'shield') raise(s, d);
        else {
          if (d.item) break;
          const got = draw(s, id, index);
          d.item = got;
          signal(s, d, `Got ${itemNames[got]}`);
        }
        (s.taken ??= []).push([index, f.kind === 'box' ? boxRespawn : respawn]);
      }
    }
  }
}

// Distinct lines: jumpers, pad chasers, item hunters. Look through the stripe
// and take evasive action if a missed ramp leaves a rock on the current line.
function pilot(s: Grid, d: Driver, id: number, features: Feature[], turn: number) {
  const offset = ((d.distance % lap) + lap) % lap;
  let aim = turn * 0.45 + ((id % 3) - 1) * 0.29;
  for (const [index, f] of features.entries()) {
    if (s.taken?.some(([i]) => i === index)) continue;
    const gap = (f.at - offset + lap) % lap;
    if (!gap || gap > 46) continue;
    if (f.kind === 'rock') {
      if (gap < 23 && Math.abs(d.lane - f.lane) < 0.37 && !d.flight) return Math.sign(d.lane - f.lane || 1);
      continue;
    }
    const wants =
      f.kind === 'ramp'
        ? id !== 2 && id !== 6
        : f.kind === 'pad'
          ? id !== 3 && id !== 5
          : f.kind === 'boost'
            ? id < 5
            : f.kind === 'box'
              ? !d.item && (s.tier > 0 || id % 3 === 0) // Tour rivals carry fewer tricks
              : id === 5 || id === 7;
    if (wants) {
      aim = f.lane;
      break;
    }
  }
  // Half the field watches the road for brambles, and the sky for owls.
  if (id % 2) {
    for (const [at, lane] of s.drops ?? []) {
      const gap = (((at - d.distance) % lap) + lap) % lap;
      if (gap < 20 && Math.abs(d.lane - lane) < 0.34) return Math.sign(d.lane - lane || 1);
    }
    if (s.owl?.[0] === id && s.owl[1] < owlLock) return Math.sign(d.lane - s.owl[2] || (d.lane > 0 ? -1 : 1));
  }
  return clamp((aim - d.lane) * 4 + turn * 0.36, 1);
}

/** 0..1: how hard the wind is helping a kart that has dropped well behind the leader. */
export function tailwind(s: Grid, d: Driver): number {
  const lead = Math.max(s.distance, ...s.rivals.map((r) => r.distance));
  return Math.max(0, Math.min(1, (Math.min(finish, lead) - d.distance - 30) / 90));
}
// Bounded catch-up, per class. `help` speeds any trailing player; rivals behind the player
// press harder (`press`) and rivals far ahead ease off (`ease`). Nobody teleports.
const pack = [
  { help: 8, press: 6, surge: 7, ease: 5 },
  { help: 5, press: 5, surge: 5, ease: 4 },
  { help: 4, press: 9, surge: 3, ease: 2.5 },
];
function chase(s: Grid, d: Driver, lead: number) {
  const { press, surge, ease } = pack[s.tier];
  const behind = s.distance - d.distance;
  if (behind < -30) return -ease * Math.min(1, (-behind - 30) / 70);
  // The last stretch relaxes the pressure, so a lead that was built can be held.
  const closing = s.distance > finish - 160 ? 0.6 : 1;
  // `surge` is only for a runaway leader: rivals more than 40 m back.
  const toPlayer =
    behind > 4 ? closing * (press * Math.min(1, (behind - 4) / 36) + surge * Math.max(0, Math.min(1, (behind - 40) / 60))) : 0;
  return Math.max(toPlayer, Math.min(4, Math.max(0, lead - d.distance - 25) / 20));
}

function move(s: Grid, d: Driver, id: number, axis: number, down: boolean, pace: number, dt: number) {
  const { bend, grade, width } = sample(s.course, d.distance);
  d.steer += ((d.stun ? 0 : axis) - d.steer) * Math.min(1, 12 * dt);
  const sliding = down && Math.abs(axis) > 0.12 && !d.stun && !d.flight && Math.abs(d.lane) < 1;
  if (sliding && d.speed > 29) {
    // Charge against the outside pull, not by wiggling on a straight.
    if (axis * bend > 0.12) d.drift = Math.min(1, d.drift + dt * 1.3);
  } else if (!sliding) {
    if (!d.stun && !d.flight && Math.abs(d.lane) < 1) {
      if (d.drift === 1) {
        burst(s, d, 1.1, 'Drift boost');
        if (!d.charge) fill(d, 0.12);
      } else if (d.drift >= sparks) burst(s, d, 0.5, 'Mini boost');
    }
    d.drift = 0;
  }
  const brake = down && !sliding;
  const pull = bend * 0.82 * (d.speed / 46) ** 2;
  const lateral = d.flight ? 0.84 * d.steer : (sliding ? 1.13 : 1.68) * d.steer - pull;
  d.lane = clamp(d.lane + lateral * dt, 1.18);
  const grass = Math.abs(d.lane) > 1 && !d.flight;
  const corner = sliding || d.flight ? 0 : 6 * Math.max(0, Math.abs(bend) - bend * d.lane);
  const target = d.stun
    ? 15
    : brake
      ? 20
      : grass
        ? 24
        : Math.min(75, pace + (d.boost ? 15 : 0) - 10 * grade - corner - (sliding ? 1 : 0));
  const accel = d.boost ? 56 : 25;
  d.speed = Math.max(d.speed - (brake || grass ? 55 : 34) * dt, Math.min(target, d.speed + accel * dt));
  // Integrate centreline metres, not wheel travel. Inside lines are shorter.
  const before = d.distance;
  d.distance += (dt * d.speed) / (1 - (bend * d.lane * width) / 64);
  cross(s, d, id, before, courses[s.course].features);
  thorns(s, d, before);
}

function contact(s: Grid, a: Driver, b: Driver) {
  if (a.cooldown || b.cooldown || Math.abs(a.distance - b.distance) >= 3.2 || Math.abs(a.air - b.air) > 1.5)
    return;
  const width = sample(s.course, a.distance).width;
  if (Math.abs(a.lane - b.lane) * width >= 2.5) return;
  const push = (Math.sign(a.lane - b.lane || 1) * 1.4) / width;
  for (const d of [a, b]) {
    d.cooldown = 0.62;
    if (d.shield) continue;
    d.lane = clamp(d.lane + (d === a ? push : -push), 1.18);
    d.speed *= d.boost ? 0.97 : 0.84;
    d.drift = 0;
  }
  signal(s, a, 'Bump');
}

function step(s: Grid, input: Input, dt: number) {
  const field = drivers(s),
    before = rank(s);
  s.time += dt;
  s.action.flash = tick(s.action.flash, dt);
  const flash = s.action.flash;
  if (s.taken) s.taken = s.taken.map(([i, t]): [number, number] => [i, tick(t, dt)]).filter(([, t]) => t > 1e-9);
  const axis =
    input.wheel ??
    Number(!!(input.held.right || input.pressed.right)) - Number(!!(input.held.left || input.pressed.left));
  const pace = 43 + s.tier * 4;
  const lead = Math.min(finish, Math.max(...field.map((d) => d.distance)));
  const active = lead >= finish ? field.filter((d) => d.distance < finish) : field;
  for (const d of active) use(s, d, active, input);
  sky(s, active, dt);
  // After the stripe everyone coasts at the same rate. Distance beyond the
  // finish thus preserves finish order without a second saved clock per kart.
  const coast = 45 * dt;
  const start = s.distance;
  let fraction = 1;
  field.forEach((d, id) => {
    if (d.distance >= finish) {
      d.distance += coast;
      return;
    }
    timers(s, d, dt);
    if (!id) {
      const wind = pack[s.tier].help * tailwind(s, d);
      move(s, d, id, clamp(axis, 1), !!(input.held.down || input.pressed.down), pace + wind, dt);
      if (s.distance >= finish) fraction = (finish - start) / (s.distance - start);
      return;
    }
    const turn = sample(s.course, d.distance + 12).bend;
    const wheel = pilot(s, d, id, courses[s.course].features, turn);
    const rhythm = Math.sin(d.distance / 95 + id * 2);
    const speed = pace - 6.6 + s.tier * 2.25 - id * 0.64 + chase(s, d, lead) + 1.5 * rhythm;
    const from = d.distance;
    move(s, d, id, wheel, false, speed, dt);
    if (d.distance >= finish) {
      const crossing = (finish - from) / (d.distance - from);
      d.distance = finish + coast * (fraction - crossing);
      d.threat = 0;
    }
  });
  for (let i = 0; i < active.length; i++)
    for (let j = i + 1; j < active.length; j++) contact(s, active[i], active[j]);
  if (rank(s) < before && s.action.flash === flash) signal(s, s, 'Pass');
  s.distance = Math.min(s.distance, finish);
}

export function drive(s: Grid, input: Input, dt: number): void {
  if (!Number.isFinite(dt)) return;
  while (dt > 1e-10 && s.distance < finish) {
    const frame = Math.min(dt, 1 / 60);
    step(s, input, frame);
    dt -= frame;
  }
}

const fields = Object.keys(starter(0, 0)).filter((k) => k !== 'meter');
// `later` names fields added since the first v3 saves; they may be absent.
function exact(value: unknown, keys: string[], later: string[] = []): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype &&
    Reflect.ownKeys(value).length === keys.length + later.filter((k) => Object.hasOwn(value, k)).length &&
    keys.every((k) => Object.hasOwn(value, k))
  );
}
function range(n: number, max: number, min = 0) {
  return Number.isFinite(n) && min <= n && n <= max;
}
function validDriver(d: Driver) {
  return (
    range(d.speed, 75) &&
    range(d.steer, 1, -1) &&
    range(d.lane, 1.18, -1.18) &&
    range(d.boost, 3) &&
    typeof d.charge === 'boolean' &&
    (!Object.hasOwn(d, 'meter') || range(d.meter!, 1)) &&
    range(d.drift, 1) &&
    range(d.air, 3) &&
    range(d.flight, jump) &&
    range(d.stun, 0.53) &&
    range(d.shield, guard) &&
    (d.item === null || Object.hasOwn(itemNames, d.item)) &&
    range(d.threat, 0.85) &&
    range(d.cooldown, 0.62)
  );
}
function validTaken(taken: unknown, features: Feature[]) {
  return (
    Array.isArray(taken) &&
    taken.length <= features.length &&
    Array.from(taken).every(
      (e) =>
        Array.isArray(e) &&
        e.length === 2 &&
        pickups.includes(features[e[0]]?.kind) &&
        Number.isInteger(e[0]) &&
        range(e[1], respawn),
    ) &&
    new Set(taken.map(([i]) => i)).size === taken.length
  );
}
const triple = (e: unknown, ok: (a: number, b: number, c: number) => boolean) =>
  Array.isArray(e) && e.length === 3 && ok(e[0], e[1], e[2]);
const onRoad = (at: number, lane: number) => range(at, 18000, -20) && range(lane, 1.18, -1.18);
function validItems(s: Grid) {
  return (
    (!Object.hasOwn(s, 'drops') ||
      (Array.isArray(s.drops) &&
        s.drops.length <= patches &&
        Array.from(s.drops).every((e) => triple(e, (at, lane, t) => onRoad(at, lane) && range(t, bramble))))) &&
    (!Object.hasOwn(s, 'ring') || triple(s.ring, (at, lane, t) => onRoad(at, lane) && range(t, clap))) &&
    (!Object.hasOwn(s, 'owl') ||
      triple(s.owl, (id, t, lane) => Number.isInteger(id) && range(id, 7) && range(t, owlFall) && range(lane, 1.18, -1.18)))
  );
}
export function validGrid(value: unknown): value is Grid {
  const later = ['meter', 'taken', 'drops', 'ring', 'owl'];
  if (!exact(value, [...fields, 'version', 'course', 'tier', 'time', 'rivals', 'action'], later))
    return false;
  const s = value as Grid;
  return (
    s.version === 3 &&
    validItems(s) &&
    Number.isInteger(s.course) &&
    range(s.course, courses.length - 1) &&
    (!Object.hasOwn(s, 'taken') || validTaken(s.taken, courses[s.course].features)) &&
    Number.isInteger(s.tier) &&
    range(s.tier, 2) &&
    range(s.time, 300) &&
    range(s.distance, finish) &&
    validDriver(s) &&
    exact(s.action, ['flash', 'message']) &&
    range(s.action.flash, 0.85) &&
    messages.includes(s.action.message) &&
    Array.isArray(s.rivals) &&
    Object.getPrototypeOf(s.rivals) === Array.prototype &&
    s.rivals.length === 7 &&
    Reflect.ownKeys(s.rivals).length === 8 &&
    Array.from(s.rivals).every((r) => exact(r, fields, ['meter']) && validDriver(r) && range(r.distance, 18000, -6))
  );
}
