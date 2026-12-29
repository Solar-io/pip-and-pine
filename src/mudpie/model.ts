// The season: six races, points, prize money and the garage. Plain JSON, saved as it stands.
import {
  type Input, type Race, type Track, type Truck, type Upgrades,
  RADIUS, STEP, createRace, idle, lapOf, nitroCapacity, resetTruck, standings, step, wrapAngle,
} from '../trucks';
import { type Pad, command, forward } from './drive';
import { type Spill, DOWN, perils, upright } from './perils';
import { type Night, rival } from './rivals';
import { type Circuit, circuit, outside, plans } from './tracks';

export const ROUNDS = plans.length;
export const COUNT = 3.2; // seconds of starting lights
export const POINTS = [10, 7, 4, 2];
export const COIN = 5;
export const parts = ['engine', 'tyres', 'shocks', 'nitro'] as const;
export type Part = (typeof parts)[number];
export const PRICES = [60, 95, 140, 200];
/** You, then the three who are there every season. */
export const drivers = ['You', 'Marl', 'Juniper', 'Biscuit'] as const;

export interface Outcome {
  order: number[]; // truck indexes, winner first
  prize: number; // 0 if the flag fell before half the laps were done
  coins: number;
  time: number | null; // hundredths; null if the flag fell first
  record: boolean;
}
export interface Mudpie {
  kind: 'mudpie-1';
  season: number; // 1 up
  cups: number; // seasons won; each one makes the next season harder
  round: number; // the race on the card, 0-5
  phase: 'garage' | 'race' | 'result' | 'cup';
  cash: number;
  upgrades: Upgrades;
  points: number[];
  places: number[]; // yours so far this season, 1-4
  best: (number | null)[]; // hundredths, per circuit
  steering: 'point' | 'wheel';
  autoGas: boolean;
  drifts: number; // boosts earned, so that the coaching can stop
  outcome: Outcome | null;
  count: number;
  race: Race | null;
  layout: 2; // which set of circuits the lap times and any race in hand belong to
  spills: Spill[]; // one a truck: who is tumbling
}

export const initial = (): Mudpie => ({
  kind: 'mudpie-1',
  season: 1,
  cups: 0,
  round: 0,
  phase: 'garage',
  cash: 0,
  upgrades: { engine: 0, tyres: 0, shocks: 0, nitro: 0 },
  points: [0, 0, 0, 0],
  places: [],
  best: plans.map(() => null),
  steering: 'point',
  autoGas: true,
  drifts: 0,
  outcome: null,
  count: 0,
  race: null,
  layout: 2,
  spills: upright(),
});
/**
 * A season saved on the first circuits. The season carries over; their lap times cannot be
 * compared with laps of the new ones, and a race in hand starts again from the grid.
 */
export function upgrade(old: Mudpie): Mudpie {
  if (old.layout === 2) return old;
  const s: Mudpie = { ...old, best: plans.map(() => null), layout: 2, spills: upright() };
  if (s.phase === 'race') lineUp(s);
  if (s.outcome) s.outcome = { ...s.outcome, record: false };
  return s;
}
/** New game keeps lap records and how you like to drive. */
export const restart = (old: Mudpie): Mudpie => ({ ...initial(), best: [...upgrade(old).best], steering: old.steering, autoGas: old.autoGas, drifts: old.drifts });

export const track = (s: Mudpie): Circuit => circuit(s.round, s.cups % 2 === 1);
export const night = (s: Mudpie): Night => ({ seed: s.season * 64 + s.round, stage: stage(s.round, s.cups), trim: plans[s.round].trim });
export const wins = (s: Mudpie) => s.places.filter((p) => p === 1).length;

/** 0 for a first race, 15 for the hardest final there is. */
const stage = (round: number, cups: number) => round + Math.min(5, cups) * 2;
/** Three drivers with their own nerve; all of them improve through a season and with every cup. */
export function rivals(round: number, cups: number) {
  const step = stage(round, cups);
  return [0.38, 0.24, 0.1].map((nerve, i) => {
    const level = (offset: number) => Math.max(0, Math.min(4, Math.floor((step + offset - i) / 2.6)));
    return {
      skill: Math.round(Math.min(1, nerve + step * 0.075) * 100) / 100,
      drift: false,
      upgrades: { engine: level(0), tyres: level(1), shocks: level(-1), nitro: level(0) },
    };
  });
}
export function lineUp(s: Mudpie) {
  s.phase = 'race';
  s.outcome = null;
  s.count = COUNT;
  s.spills = upright();
  const field = rivals(s.round, s.cups);
  s.race = createRace(track(s), [{ upgrades: s.upgrades }, ...field], plans[s.round].laps);
}

export const price = (s: Mudpie, part: Part): number | null => PRICES[s.upgrades[part]] ?? null;
export function buy(s: Mudpie, part: Part): boolean {
  const cost = price(s, part);
  if (cost === null || cost > s.cash || s.phase !== 'garage') return false;
  s.cash -= cost;
  s.upgrades = { ...s.upgrades, [part]: s.upgrades[part] + 1 };
  return true;
}
export const purse = (round: number, place: number) => [110, 80, 55, 40][place - 1] + round * [16, 12, 9, 6][place - 1];

/** How long the flag waits for you once all three rivals are home, in seconds. */
const PATIENCE = 30;
/** Everyone home, or the marshals wave the last of them in. */
export function settled(race: Race) {
  const you = race.trucks[0].finish;
  if (you !== null) return race.time - you > 1.6;
  if (race.finished.length < race.trucks.length - 1) return false;
  return race.time - race.trucks[race.finished[race.finished.length - 1]].finish! > PATIENCE;
}
export function finish(s: Mudpie) {
  const race = s.race!;
  const order = standings(race);
  const place = order.indexOf(0) + 1;
  const you = race.trucks[0];
  const time = you.finish === null ? null : Math.round(you.finish * 100);
  // Caught by the flag short of half the laps: no points and no money, or sitting still would pay.
  const paid = time !== null || Math.floor(you.progress / track(s).length) * 2 >= race.laps;
  const old = s.best[s.round];
  const record = time !== null && (old === null || time < old);
  if (record) s.best = s.best.map((t, i) => (i === s.round ? time : t));
  const prize = paid ? purse(s.round, place) : 0,
    coins = paid ? you.cash : 0;
  s.cash = Math.min(99_999, s.cash + prize + coins * COIN);
  s.points = s.points.map((p, i) => p + (i === 0 && !paid ? 0 : POINTS[order.indexOf(i)]));
  s.places = [...s.places, place];
  s.outcome = { order, prize, coins, time, record };
  s.phase = 'result';
  s.race = null;
  s.count = 0;
}
/** Truck indexes on season points. Level on points, the better last race decides. */
export function table(s: Mudpie): number[] {
  const last = s.outcome?.order ?? [0, 1, 2, 3];
  return [0, 1, 2, 3].sort((a, b) => s.points[b] - s.points[a] || last.indexOf(a) - last.indexOf(b));
}
export const champion = (s: Mudpie) => s.phase === 'cup' && table(s)[0] === 0;
/** On from the result card: the garage, or the prize-giving after the sixth race. */
export function carryOn(s: Mudpie) {
  if (s.phase === 'result') {
    if (s.places.length >= ROUNDS) s.phase = 'cup';
    else {
      s.round = s.places.length;
      s.phase = 'garage';
      s.outcome = null;
    }
  } else if (s.phase === 'cup') {
    if (champion(s)) s.cups = Math.min(99, s.cups + 1);
    s.season = Math.min(999, s.season + 1);
    s.round = 0;
    s.points = [0, 0, 0, 0];
    s.places = [];
    s.outcome = null;
    s.phase = 'garage';
  }
}

/** On the wrong lane past a crossing nothing counts, so the marshals bring you back. */
const LOST = 2.6;
function marshal(race: Race, on: Track) {
  const you = race.trucks[0];
  if (!you.air && outside(on, you, you.s) > 1) you.wrong += STEP;
  if (you.wrong > LOST) resetTruck(on, race, 0);
}

/** Nose against the barrier, steering still swings the truck round, so nobody has to know about reverse. */
function pivot(t: Truck, on: Track, input: Input) {
  if (t.air || input.brake || Math.abs(input.steer) < 0.25 || Math.hypot(t.vx, t.vy) > 9) return;
  if (outside(on, t) < -RADIUS - 0.2) return;
  t.heading = wrapAngle(t.heading + input.steer * 2.4 * STEP);
}

/** One sixtieth of a second. Returns the driver's own controls, for the picture. */
export function tick(s: Mudpie, pad: Pad): Input {
  const race = s.race;
  if (s.phase !== 'race' || !race) return idle;
  if (s.count > 0) {
    s.count = Math.max(0, s.count - STEP);
    race.events = [];
    return idle;
  }
  const on = track(s);
  const you = race.trucks[0];
  const mine = you.finish === null ? command(you, pad, s.autoGas) : { ...idle, brake: forward(you) > 8 };
  const evening = night(s);
  const inputs = race.trucks.map((t, i) => {
    if (!i) return mine;
    const input = rival(on, race, i, evening);
    return t.finish === null ? input : { ...input, nitro: false };
  });
  step(on, race, inputs);
  perils(on, race, s.spills, STEP, Math.max(0, 1 - evening.stage / 2));
  if (you.finish === null) {
    pivot(you, on, mine);
    marshal(race, on);
  }
  if (s.drifts < 99) s.drifts += race.events.filter((e) => e.kind === 'boost' && !e.truck && e.value > 0).length;
  if (settled(race)) finish(s);
  return mine;
}

// --- Backups are untrusted: nothing extra, nothing out of range, nothing that could not have happened.
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exactly = (v: unknown, keys: string): v is Record<string, unknown> => record(v) && Object.keys(v).sort().join() === keys;
const within = (v: unknown, low: number, high: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= low && v <= high;
const whole = (v: unknown, low: number, high: number): v is number => Number.isInteger(v) && within(v, low, high);
const flag = (v: unknown): v is boolean => typeof v === 'boolean';
const list = (v: unknown, length: number, each: (item: unknown) => boolean): v is unknown[] => Array.isArray(v) && v.length === length && v.every(each);
const kit = (v: unknown): v is Upgrades => exactly(v, 'engine,nitro,shocks,tyres') && Object.values(v).every((n) => whole(n, 0, 4));
const ranking = (v: unknown): v is number[] => Array.isArray(v) && v.length === 4 && new Set(v).size === 4 && v.every((i) => whole(i, 0, 3));

function validTruck(v: unknown, i: number, on: Track, laps: number, field: ReturnType<typeof rivals>, mine: Upgrades): boolean {
  if (!exactly(v, 'ai,air,boost,cash,charge,crash,drifting,finish,heading,nitro,pace,pitch,progress,s,spin,squash,squashV,upgrades,vx,vy,vz,wrong,x,y,z')) return false;
  const t = v as unknown as Truck;
  const far = on.length * (laps + 12); // the first home drives on while the flag waits
  const wanted = i ? field[i - 1].upgrades : mine;
  return (
    kit(t.upgrades) && parts.every((p) => t.upgrades[p] === wanted[p]) &&
    within(t.x, -5, 135) && within(t.y, -5, 90) && within(t.z, 0, 60) && [t.vx, t.vy, t.vz].every((n) => within(n, -90, 90)) &&
    within(t.heading, -7, 7) && within(t.pitch, -99, 99) && within(t.spin, -99, 99) && within(t.squash, -1, 1) && within(t.squashV, -99, 99) &&
    within(t.charge, 0, 2) && within(t.boost, 0, 3) && within(t.nitro, 0, nitroCapacity(t.upgrades)) && within(t.crash, 0, 3) &&
    whole(t.cash, 0, 999) && within(t.s, 0, on.length) && within(t.progress, -far, far) && within(t.wrong, 0, 3600) && within(t.pace, 0.5, 1.5) &&
    (t.finish === null || within(t.finish, 1, 3600)) && flag(t.air) && flag(t.drifting) &&
    (i
      ? exactly(t.ai, 'drift,mark,reverse,since,skill,slow,tries') && t.ai.skill === field[i - 1].skill && flag(t.ai.drift) &&
        within(t.ai.slow, 0, 99) && within(t.ai.reverse, -1, 9) && whole(t.ai.tries, 0, 99) && within(t.ai.mark, -far, far) && within(t.ai.since, 0, 99)
      : t.ai === null)
  );
}
const validSpill = (v: unknown) =>
  exactly(v, 'kind,left,safe,turn') && (v.kind === 'spin' || v.kind === 'flip') && within(v.left, 0, DOWN.flip) && within(v.safe, 0, 20) && (v.turn === 1 || v.turn === -1);
function validRace(v: unknown, s: Mudpie): boolean {
  if (!exactly(v, 'crushed,events,finished,laps,pickups,rules,time,trucks')) return false;
  const r = v as unknown as Race;
  const on = track(s),
    { laps } = plans[s.round];
  return (
    within(r.time, 0, 3600) && r.laps === laps && exactly(r.rules, 'gravity,tricks') && r.rules.gravity === 22 && r.rules.tricks === false &&
    list(r.pickups, on.pickups.length, (n) => within(n, 0, 10)) && list(r.crushed, on.obstacles.length, flag) && list(r.events, 0, () => false) &&
    list(r.trucks, 4, record) && r.trucks.every((t, i) => validTruck(t, i, on, laps, rivals(s.round, s.cups), s.upgrades)) &&
    Array.isArray(r.finished) && r.finished.length <= 4 && new Set(r.finished).size === r.finished.length && r.finished.every((i) => whole(i, 0, 3)) &&
    r.trucks.every((t, i) => (t.finish !== null) === r.finished.includes(i) && (t.finish === null || t.finish <= r.time))
  );
}
function validOutcome(v: unknown, s: Mudpie): boolean {
  if (!exactly(v, 'coins,order,prize,record,time')) return false;
  const o = v as unknown as Outcome;
  if (!ranking(o.order) || o.order.indexOf(0) + 1 !== s.places[s.places.length - 1]) return false;
  const unpaid = o.prize === 0 && o.coins === 0 && o.time === null && o.order[3] === 0;
  return (unpaid || o.prize === purse(s.round, o.order.indexOf(0) + 1)) && whole(o.coins, 0, 999) && (o.time === null || whole(o.time, 1, 360_000)) && flag(o.record);
}
export function valid(value: unknown): value is Mudpie {
  const keys = 'autoGas,best,cash,count,cups,drifts,kind,outcome,phase,places,points,race,round,season,steering,upgrades';
  const early = exactly(value, keys); // saved on the first circuits: see upgrade()
  if (!early && !exactly(value, [...keys.split(','), 'layout', 'spills'].sort().join())) return false;
  const s = value as unknown as Mudpie;
  if (!early && !(s.layout === 2 && list(s.spills, 4, validSpill))) return false;
  if (s.kind !== 'mudpie-1' || !whole(s.season, 1, 999) || !whole(s.cups, 0, 99) || s.cups >= s.season || !whole(s.round, 0, ROUNDS - 1)) return false;
  if (!whole(s.cash, 0, 99_999) || !kit(s.upgrades) || !whole(s.drifts, 0, 200) || !flag(s.autoGas) || !['point', 'wheel'].includes(s.steering)) return false;
  if (!list(s.best, ROUNDS, (t) => t === null || whole(t, 1, 360_000))) return false;
  if (!Array.isArray(s.places) || s.places.length > ROUNDS || !s.places.every((p) => whole(p, 1, 4))) return false;
  const run = s.places.length;
  // Every race hands out the same points, and yours follow from where you finished, less
  // anything forfeited by being last and too far behind when the flag fell.
  if (!list(s.points, 4, (p) => whole(p, 0, run * POINTS[0]))) return false;
  const forfeit = run * POINTS.reduce((a, b) => a + b) - s.points.reduce((a, b) => a + b);
  if (forfeit % POINTS[3] || !whole(forfeit / POINTS[3], 0, s.places.filter((p) => p === 4).length)) return false;
  if (s.points[0] !== s.places.reduce((sum, p) => sum + POINTS[p - 1], 0) - forfeit) return false;
  if (!within(s.count, 0, COUNT)) return false;
  // An early race is thrown away unread when the save is opened, so its shape is all that matters.
  if (s.phase === 'race') return run === s.round && s.outcome === null && (early ? exactly(s.race, 'crushed,events,finished,laps,pickups,rules,time,trucks') : validRace(s.race, s));
  if (s.race !== null || s.count !== 0) return false;
  if (s.phase === 'garage') return run === s.round && s.outcome === null;
  if (s.phase === 'result') return run === s.round + 1 && validOutcome(s.outcome, s);
  return s.phase === 'cup' && run === ROUNDS && s.round === ROUNDS - 1 && validOutcome(s.outcome, s);
}
/** What goes to disk. The last tick's events are not part of a race. */
export function snapshot(s: Mudpie): Mudpie {
  const copy = structuredClone(s);
  if (copy.race) copy.race.events = [];
  return copy;
}

const ordinals = ['1st', '2nd', '3rd', '4th'];
export const ordinal = (place: number) => ordinals[place - 1] ?? '';
export const clock = (hundredths: number) =>
  `${Math.floor(hundredths / 6000)}:${String(Math.floor(hundredths / 100) % 60).padStart(2, '0')}.${String(hundredths % 100).padStart(2, '0')}`;
export const lap = (s: Mudpie) => (s.race ? lapOf(s.race, track(s), 0) : 1);
export const place = (s: Mudpie) => (s.race ? standings(s.race).indexOf(0) + 1 : 0);
