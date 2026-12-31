// What is saved: the garage, the stars and the event chosen. A race left half
// run starts again from the grid.
import type { CarId, Stat } from './contract';
import { CARS, CAR_IDS, STARTER } from './cars';
import { eventById, EVENTS, MAX_LEVEL, MAX_STARS, STATS, stock, UNLOCK, UPGRADE_PRICES, type EventDef, type Levels } from './events';

export const MAX_CREDITS = 999_999;
export interface OvercrestState {
  kind: 'overcrest-1';
  credits: number;
  car: CarId;
  owned: CarId[];
  upgrades: Partial<Record<CarId, Levels>>;
  stars: Record<string, number>; // event id -> 1..3
  event: string | null; // on the grid or under way
}

export const initial = (): OvercrestState => ({ kind: 'overcrest-1', credits: 0, car: STARTER, owned: [STARTER], upgrades: {}, stars: {}, event: null });

/** A career begun in the Sparrow is given the starter too; all else stays as it was. */
export function welcome(s: OvercrestState) {
  if (!s.owned.includes(STARTER)) s.owned.unshift(STARTER);
  return s;
}

export const total = (s: OvercrestState) => Object.values(s.stars).reduce((n, v) => n + v, 0);
export const open = (s: OvercrestState, event: EventDef) => total(s) >= UNLOCK[event.place];
export const levels = (s: OvercrestState, car: CarId = s.car): Levels => s.upgrades[car] ?? stock();

export function buy(s: OvercrestState, car: CarId) {
  const price = CARS[car].price;
  if (s.owned.includes(car) || s.credits < price) return false;
  s.credits -= price;
  s.owned.push(car);
  s.car = car;
  return true;
}
export function upgrade(s: OvercrestState, stat: Stat) {
  const now = levels(s)[stat];
  if (now >= MAX_LEVEL || s.credits < UPGRADE_PRICES[now]) return false;
  s.credits -= UPGRADE_PRICES[now];
  s.upgrades[s.car] = { ...levels(s), [stat]: now + 1 };
  return true;
}

/** Bank a finished race; returns the credits it paid. */
export function settle(s: OvercrestState, event: EventDef, stars: number, takedowns: number) {
  const before = s.stars[event.id] ?? 0;
  const paid = 200 + 500 * stars + 400 * Math.max(0, stars - before) + 50 * takedowns;
  s.credits = Math.min(MAX_CREDITS, s.credits + paid);
  if (stars > before) s.stars[event.id] = stars;
  s.event = null;
  return paid;
}

const whole = (v: unknown, low: number, high: number) => Number.isInteger(v) && (v as number) >= low && (v as number) <= high;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exactly = (v: Record<string, unknown>, keys: string) => Object.keys(v).sort().join() === keys;
const car = (v: unknown) => CAR_IDS.includes(v as CarId);

// Backups are untrusted: nothing extra, nothing out of range, nothing out of reach.
export function valid(value: unknown): value is OvercrestState {
  if (!record(value) || !exactly(value, 'car,credits,event,kind,owned,stars,upgrades')) return false;
  const s = value as unknown as OvercrestState;
  if (s.kind !== 'overcrest-1' || !whole(s.credits, 0, MAX_CREDITS)) return false;
  if (!Array.isArray(s.owned) || !s.owned.every(car) || new Set(s.owned).size !== s.owned.length) return false;
  // The first car is never lost: the starter, or the Sparrow in a career from before it.
  if (!(s.owned.includes(STARTER) || s.owned.includes('sparrow')) || !s.owned.includes(s.car)) return false;
  if (!record(s.upgrades) || !record(s.stars)) return false;
  for (const [id, up] of Object.entries(s.upgrades as Record<string, unknown>))
    if (!s.owned.includes(id as CarId) || !record(up) || !exactly(up, [...STATS].sort().join()) || !STATS.every((stat) => whole(up[stat], 0, MAX_LEVEL))) return false;
  if (!Object.entries(s.stars).every(([id, n]) => EVENTS.some((e) => e.id === id) && whole(n, 1, 3))) return false;
  if (total(s) > MAX_STARS || !Object.keys(s.stars).every((id) => open(s, eventById(id)!))) return false;
  if (s.event !== null) {
    const event = eventById(s.event);
    if (!event || !open(s, event)) return false;
  }
  return true;
}
