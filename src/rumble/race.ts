// One night's race on the shared truck core: the grid, the rules of thumb for the
// player, crowd money and how it ends. Pure and plain JSON, so it can be saved mid-air.
import {
  RADIUS, STEP, aiInput, alongCut, createRace, idle, lapOf, nitroCapacity, pointAt, project, resetTruck, standings, step, topSpeed, wrapAngle,
  type Input, type Race, type RaceEvent, type Truck, type Upgrades,
} from '../trucks';
import { FIELD, ME, eventOf, grid, type Event } from './career';
import { GRACE, WRECK, calm, causes, havocTick, type Havoc } from './havoc';
import type { Hands } from './input';
import { drive } from './rivals';
import { course, onCut, type Course } from './tracks';

export const GRAVITY = 16;
export const COUNT = 3.4; // seconds of lights before the off
// Seconds the field waits once somebody has won, town by town: longest while people are learning.
const LAST_CALL = [50, 44, 40, 36];
const FULL = Math.PI * 2;

/** Which set of courses a saved race was driven on. Races from the old ones are not resumed. */
export const COURSES = 2;

export interface Heat {
  course: typeof COURSES;
  event: string;
  havoc: Havoc;
  race: Race;
  count: number; // seconds until the off, 0 once racing
  crowd: number; // money thrown by the crowd
  stunts: number; // flips and spins landed
  air: number; // seconds in the current jump
  stuck: number; // seconds without getting anywhere
  spent: boolean; // Slide is still down from the last slide or flip
}
export interface Call {
  text: string;
  tone: 'good' | 'bad' | 'plain';
}

export const trackOf = (event: Event): Course => course(event.layout, event.mirror, event.town);

export function startHeat(event: Event, upgrades: Upgrades): Heat {
  const rivals = event.skills.map((skill) => ({
    skill,
    upgrades: { engine: event.tune, tyres: event.tune, shocks: event.tune, nitro: event.tune },
  }));
  const entries = [...rivals.slice(0, ME), { upgrades }, ...rivals.slice(ME)];
  const track = trackOf(event);
  return {
    course: COURSES,
    event: event.id,
    havoc: calm(FIELD, track.hazards.length),
    race: createRace(track, entries, event.laps, { gravity: GRAVITY, tricks: true }),
    count: COUNT,
    crowd: 0,
    stunts: 0,
    air: 0,
    stuck: 0,
    spent: false,
  };
}
export const rivalsOf = (event: Event) => {
  const list = grid(event);
  return [...list.slice(0, ME), null, ...list.slice(ME)];
};

/** Seconds a truck has left in the air from here, on flat ground. */
export function hang(t: Truck, gravity = GRAVITY) {
  return (t.vz + Math.sqrt(Math.max(0, t.vz * t.vz + 2 * gravity * t.z))) / gravity;
}
/** 0 to 1 and beyond: how far round the current flip is, and whether wheels down is safe now. */
export function flip(t: Truck) {
  const turns = Math.abs(t.pitch) / FULL;
  const off = Math.abs(t.pitch - FULL * Math.round(t.pitch / FULL));
  return { turns, safe: off < 0.7 };
}

// What the thumb meant. In the air only a firm push spins the truck, as it is rarely dead
// centre on take-off. On the ground any clear turn with Slide starts a slide, and a button
// still held after a slide or a landed flip never turns into the brakes.
function meant(heat: Heat, t: Truck, input: Input): Input {
  heat.spent = input.brake && (heat.spent || t.air || t.drifting);
  const push = Math.abs(input.steer),
    way = Math.sign(input.steer);
  if (t.air) return { ...input, nitro: false, steer: push > 0.75 ? way : 0 };
  if (!input.brake) return input;
  if (push < 0.12 || Math.hypot(t.vx, t.vy) < 13.5) return { ...input, brake: !heat.spent };
  return { ...input, steer: way * Math.max(push, t.drifting ? 0.16 : 0.42) };
}

// A wall under somebody who is steering turns the nose down the road and takes less speed.
function cushion(track: Course, heat: Heat, help: number, before: number) {
  const t = heat.race.trucks[ME];
  if (t.air || t.crash > 0 || onCut(track, t) || project(track, t, t.s).dist < track.width / 2 - RADIUS - 0.3) return;
  const along = pointAt(track, t.s).angle;
  const off = wrapAngle(along - t.heading);
  const turn = Math.max(-1, Math.min(1, off / 0.5)) * 2.4 * help * STEP;
  t.heading = wrapAngle(t.heading + turn);
  if (!heat.race.events.some((e) => e.kind === 'wall' && e.truck === ME)) return;
  t.heading = wrapAngle(t.heading + wrapAngle(along - t.heading) * 0.5 * help);
  const speed = Math.max(Math.hypot(t.vx, t.vy), before * 0.85 * help);
  t.vx = Math.cos(t.heading) * speed;
  t.vy = Math.sin(t.heading) * speed;
}

const words = ['', 'One turn', 'Double', 'Triple', 'Quadruple'];
const wiped: Record<(typeof causes)[number], string> = {
  landing: 'Wiped out!', sideswipe: 'Sideswiped!', wall: 'Into the wall!', pit: 'In the junk!',
  barrel: 'Kaboom!', fire: 'Toasted!', ball: 'Smacked!', roller: 'Flattened!',
};
/** One tick. Returns what the announcer has to say about the player. */
export function tick(event: Event, heat: Heat, input: Hands): Call[] {
  const track = trackOf(event);
  const { race } = heat;
  const calls: Call[] = [];
  if (heat.count > 0) {
    heat.count = Math.max(0, heat.count - STEP);
    race.events = [];
    return calls;
  }
  const me = race.trucks[ME];
  const before = { flips: Math.round(Math.abs(me.pitch) / FULL), spins: Math.round(Math.abs(me.spin) / FULL), air: heat.air };
  const rolling = Math.hypot(me.vx, me.vy);
  const inputs = race.trucks.map((t, i) => {
    if (i === ME) return t.ai ? aiInput(track, race, i) : meant(heat, t, input);
    // Home already: cruise round out of everybody's way.
    if (t.finish !== null) return aiInput(track, race, i);
    const buttons = drive(track, race, i, ME, event.town / 3);
    t.pace *= event.ease;
    return buttons;
  });
  step(track, race, inputs);
  havocTick(track, race, heat.havoc);
  if (input.help && !input.brake) cushion(track, heat, input.help, rolling);
  heat.air = me.air ? heat.air + STEP : 0;
  for (const e of race.events) {
    if (e.truck !== ME) continue;
    if (e.kind === 'wipe') calls.push({ text: wiped[causes[e.value]], tone: 'bad' });
    else if (e.kind === 'trick') {
      heat.stunts += e.value;
      heat.crowd += 40 * e.value;
      const name = before.flips && before.spins ? 'Corkscrew' : before.flips ? 'Backflip' : 'Full spin';
      calls.push({ text: `${e.value > 1 && !(before.flips && before.spins) ? words[Math.min(4, e.value)] + ' ' + name.toLowerCase() : name}! Nitro full`, tone: 'good' });
    } else if (e.kind === 'land' && before.air > 1.15 && !race.events.some((x) => x.truck === ME && (x.kind === 'trick' || x.kind === 'botch'))) {
      heat.crowd += 10;
      calls.push({ text: 'Big air', tone: 'plain' });
    } else if (e.kind === 'boost') calls.push({ text: e.value > 0.9 ? 'Long slide! Boost' : 'Slide boost', tone: 'good' });
    else if (e.kind === 'crush') {
      heat.crowd += 20;
      me.nitro = Math.min(nitroCapacity(me.upgrades), me.nitro + 0.5);
      calls.push({ text: 'Crushed it! Nitro up', tone: 'good' });
    } else if (e.kind === 'pickup' && track.pickups[e.value].kind === 'cash') heat.crowd += 25;
    else if (e.kind === 'lap' && e.value === race.laps - 1) calls.push({ text: 'Last lap', tone: 'plain' });
  }
  // Through a fire hoop in mid-air: the crowd loves it.
  if (me.air)
    for (const ring of track.rings) {
      const fore = (me.x - ring.x) * Math.cos(ring.angle) + (me.y - ring.y) * Math.sin(ring.angle);
      const across = (me.y - ring.y) * Math.cos(ring.angle) - (me.x - ring.x) * Math.sin(ring.angle);
      const step_ = Math.hypot(me.vx, me.vy) * STEP;
      if (fore >= 0 && fore < step_ && Math.abs(across) < 3 && me.z > 1) {
        heat.crowd += 30;
        calls.push({ text: 'Through the fire!', tone: 'good' });
      }
    }
  // Nose in a wall or turned about for too long: a marshal puts you straight.
  const speed = Math.hypot(me.vx, me.vy);
  heat.stuck = me.finish === null && !me.air && me.crash <= 0 && (speed < 2.5 || me.wrong > 1.5) ? heat.stuck + STEP : 0;
  // The marshal comes quickly to somebody at the wheel, and in their own time to an empty one.
  if (heat.stuck > (input.help ? 1.3 : input.steer ? 2.2 : 30)) {
    heat.stuck = 0;
    resetTruck(track, race, ME);
    calls.push({ text: 'Back on track', tone: 'plain' });
  }
  return calls;
}

/** The field waits a while for stragglers, then the flag comes down. */
export function outOfTime(heat: Heat) {
  const first = heat.race.finished[0];
  return first !== undefined && heat.race.trucks[ME].finish === null && heat.race.time - heat.race.trucks[first].finish! > LAST_CALL[eventOf(heat.event)!.town];
}
export const placeOf = (heat: Heat, i = ME) => standings(heat.race).indexOf(i) + 1;
/** Home, or at least half the laps done when the flag fell. Sitting still earns nothing. */
export const earned = (heat: Heat, event: Event) => heat.race.trucks[ME].finish !== null || Math.floor(heat.race.trucks[ME].progress / trackOf(event).length) * 2 >= heat.race.laps;
export const done = (heat: Heat) => heat.race.trucks[ME].finish !== null || outOfTime(heat);
export const lap = (heat: Heat, event: Event) => lapOf(heat.race, trackOf(event), ME);

export const prizes = [500, 340, 230, 150, 100, 70];
export const purse = (event: Event, scale: number, place: number) => Math.round((prizes[place - 1] * scale * (event.boss ? 1.3 : 1)) / 10) * 10;

// ---- Untrusted saves -------------------------------------------------------------
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: object) => Object.keys(v).sort().join();
const within = (v: unknown, low: number, high: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= low && v <= high;
const whole = (v: unknown, low: number, high: number): v is number => within(v, low, high) && Number.isInteger(v);

const limits: Record<string, [number, number]> = {
  x: [-400, 400], y: [-400, 400], heading: [-4, 4], vx: [-90, 90], vy: [-90, 90], z: [0, 60], vz: [-60, 60],
  pitch: [-60, 60], spin: [-60, 60], squash: [-1, 1], squashV: [-99, 99], charge: [0, 2], boost: [0, 3], nitro: [0, 4],
  crash: [0, WRECK], cash: [0, 9999], s: [0, 4000], progress: [-20000, 20000], wrong: [0, 9000], pace: [0.55, 1.2],
};
const aiLimits: Record<string, [number, number]> = {
  skill: [0, 1], slow: [0, 60], reverse: [-1, 2], tries: [0, 20], mark: [-20000, 20000], since: [0, 9000],
};
const truckKeys = [...Object.keys(limits), 'air', 'drifting', 'upgrades', 'finish', 'ai'].sort().join();
export const validUpgrades = (v: unknown): v is Upgrades =>
  plain(v) && keys(v) === 'engine,nitro,shocks,tyres' && Object.values(v).every((n) => whole(n, 0, 4));

function validTruck(v: unknown, player: boolean): v is Truck {
  if (!plain(v) || keys(v) !== truckKeys) return false;
  if (!Object.entries(limits).every(([k, [low, high]]) => within(v[k], low, high))) return false;
  if (typeof v.air !== 'boolean' || typeof v.drifting !== 'boolean' || !validUpgrades(v.upgrades)) return false;
  if (v.finish !== null && (player || !within(v.finish, 0, 3600))) return false;
  if (player) return v.ai === null;
  return (
    plain(v.ai) &&
    keys(v.ai) === 'drift,mark,reverse,since,skill,slow,tries' &&
    typeof v.ai.drift === 'boolean' &&
    Object.entries(aiLimits).every(([k, [low, high]]) => within((v.ai as Record<string, unknown>)[k], low, high))
  );
}

/** A race saved on the old courses. It loads, and is then dropped: the roads have moved. */
export const oldHeat = (v: unknown, event: Event) =>
  plain(v) && keys(v) === 'air,count,crowd,event,race,spent,stuck,stunts' && v.event === event.id && plain(v.race) && Array.isArray(v.race.trucks) && v.race.trucks.length === FIELD;

function validHavoc(v: unknown, hazards: number) {
  if (!plain(v) || keys(v) !== 'down,safe,slick,wipes,wreck') return false;
  const list = (a: unknown, n: number, low: number, high: number) => Array.isArray(a) && a.length === n && a.every((x) => within(x, low, high));
  return list(v.wreck, FIELD, 0, WRECK) && list(v.safe, FIELD, 0, GRACE) && list(v.slick, FIELD, -1, 1) && list(v.wipes, FIELD, 0, 9999) && list(v.down, hazards, 0, 20);
}

/** Only a race that could still be running: right field, right course, nobody's numbers made up. */
export function validHeat(v: unknown, event: Event | undefined, upgrades: Upgrades): v is Heat {
  if (!event || !plain(v) || keys(v) !== 'air,count,course,crowd,event,havoc,race,spent,stuck,stunts' || v.course !== COURSES || typeof v.spent !== 'boolean' || v.event !== event.id) return false;
  if (!within(v.count, 0, COUNT) || !whole(v.crowd, 0, 99_999) || !whole(v.stunts, 0, 9999) || !within(v.air, 0, 60) || !within(v.stuck, 0, 31)) return false;
  const r = v.race;
  if (!plain(r) || keys(r) !== 'crushed,events,finished,laps,pickups,rules,time,trucks') return false;
  const track = trackOf(event);
  if (!validHavoc(v.havoc, track.hazards.length)) return false;
  if (r.laps !== event.laps || !within(r.time, 0, 3600)) return false;
  if (!plain(r.rules) || keys(r.rules) !== 'gravity,tricks' || r.rules.gravity !== GRAVITY || r.rules.tricks !== true) return false;
  if (!Array.isArray(r.events) || r.events.length) return false;
  if (!Array.isArray(r.pickups) || r.pickups.length !== track.pickups.length || !r.pickups.every((n) => within(n, 0, 10))) return false;
  if (!Array.isArray(r.crushed) || r.crushed.length !== track.obstacles.length || !r.crushed.every((n) => typeof n === 'boolean')) return false;
  if (!Array.isArray(r.trucks) || r.trucks.length !== FIELD || !r.trucks.every((t, i) => validTruck(t, i === ME))) return false;
  const trucks = r.trucks as Truck[];
  // Everybody is on this course's road: a race from another course has its trucks in the infield.
  const onRoad = (t: Truck) => project(track, t).dist <= track.width / 2 + 2 || track.cuts.some((c) => alongCut(c, t).dist <= c.width / 2 + 2);
  if (!trucks.every(onRoad)) return false;
  if (keys(trucks[ME].upgrades) !== keys(upgrades) || (Object.keys(upgrades) as (keyof Upgrades)[]).some((k) => trucks[ME].upgrades[k] !== upgrades[k])) return false;
  if (trucks.some((t) => t.s > track.length || t.progress > track.length * (event.laps + (t.finish === null ? 0.05 : 40)))) return false;
  if (!Array.isArray(r.finished) || new Set(r.finished).size !== r.finished.length) return false;
  return (
    r.finished.every((i) => whole(i, 0, FIELD - 1) && i !== ME && trucks[i].finish !== null) &&
    trucks.every((t, i) => (t.finish === null) !== (r.finished as number[]).includes(i))
  );
}
/** A copy that can be stored: this tick's events are news, not state. */
export function keep(heat: Heat): Heat {
  const copy = structuredClone(heat);
  copy.race.events = [];
  return copy;
}
export { FULL, idle, topSpeed, type RaceEvent };
