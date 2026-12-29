// The save: money, truck, results and, if one was running, the race itself.
import type { Upgrades } from '../trucks';
import { bodies, events, eventOf, paints, towns, type Body, type Event } from './career';
import { FIELD_PLACES, type Result } from './result';
import { keep, oldHeat, purse, validHeat, validUpgrades, type Heat } from './race';

export interface RumbleState {
  kind: 'rumble-1';
  cash: number;
  upgrades: Upgrades;
  body: Body;
  paint: number;
  best: Record<string, number>; // event id to best place, 1 to 6
  raced: number; // races finished; the tips stop after the first few
  heat: Heat | null;
}
export const MAX_CASH = 99_999;
export const parts: { id: keyof Upgrades; name: string; does: string }[] = [
  { id: 'engine', name: 'Engine', does: 'Higher top speed' },
  { id: 'tyres', name: 'Tyres', does: 'More grip, even in mud' },
  { id: 'shocks', name: 'Shocks', does: 'Hard landings cost less' },
  { id: 'nitro', name: 'Nitro', does: 'Bigger tank, harder shove' },
];
export const prices = [300, 600, 1000, 1500];

export const initial = (): RumbleState => ({
  kind: 'rumble-1',
  cash: 0,
  upgrades: { engine: 0, tyres: 0, shocks: 0, nitro: 0 },
  body: 'pickup',
  paint: 0,
  best: {},
  raced: 0,
  heat: null,
});

type Results = Pick<RumbleState, 'best'>;
const ofTown = (town: number) => events.filter((e) => e.town === town);
const bossOf = (town: number) => ofTown(town).find((e) => e.boss)!;
export const beaten = (s: Results, town: number) => s.best[bossOf(town).id] === 1;
export const townOpen = (s: Results, town: number): boolean => town === 0 || beaten(s, town - 1);
/** Heats are open with the town. The final needs a top-three finish in both. */
export function open(s: Results, event: Event): boolean {
  if (!townOpen(s, event.town)) return false;
  return !event.boss || ofTown(event.town).every((e) => e.boss || (s.best[e.id] ?? 9) <= 3);
}
export const bodyOpen = (s: Results, body: Body) => body === 'pickup' || beaten(s, bodies.indexOf(body) - 1);
export const wins = (s: Results) => Object.values(s.best).filter((n) => n === 1).length;
export const champion = (s: Results) => beaten(s, towns.length - 1);
/** Where the tour has got to. In the newest town: a heat still holding up the final, the final, then heats to win. */
export function nextUp(s: Results): Event {
  const rank = (e: Event) => -e.town * 3 + (e.boss ? 1 : (s.best[e.id] ?? 9) <= 3 ? 2 : 0);
  const left = events.filter((e) => open(s, e) && s.best[e.id] !== 1);
  return left.sort((a, b) => rank(a) - rank(b))[0] ?? events[events.length - 1];
}

export function buy(s: RumbleState, part: keyof Upgrades): boolean {
  const price = prices[s.upgrades[part]];
  if (price === undefined || price > s.cash) return false;
  s.cash -= price;
  s.upgrades[part]++;
  return true;
}

/** Pay out, remember the best place and clear the race. Unpaid: out of time short of half the laps. */
export function settle(s: RumbleState, event: Event, place: number, crowd: number, paid = true): Result {
  const before = s.best[event.id];
  const closed = events.filter((e) => !open(s, e));
  const prize = paid ? purse(event, towns[event.town].purse, place) : 0;
  const thrown = paid ? crowd : 0;
  const record = paid && (!before || place < before);
  s.cash = Math.min(MAX_CASH, s.cash + prize + thrown);
  if (record) s.best[event.id] = place;
  s.raced = Math.min(9999, s.raced + 1);
  s.heat = null;
  return {
    place,
    prize,
    crowd: thrown,
    record,
    opened: closed.filter((e) => open(s, e)),
    unlocked: event.boss && place === 1 && before !== 1 ? bodies[event.town + 1] : null,
    crowned: event.boss && place === 1 && before !== 1 && event.town === towns.length - 1,
  };
}

const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, low: number, high: number) => Number.isInteger(v) && (v as number) >= low && (v as number) <= high;

// Backups are untrusted: nothing extra, nothing out of range, nothing out of reach.
export function valid(value: unknown): value is RumbleState {
  if (!plain(value) || Object.keys(value).sort().join() !== 'best,body,cash,heat,kind,paint,raced,upgrades') return false;
  const s = value as unknown as RumbleState;
  if (s.kind !== 'rumble-1' || !whole(s.cash, 0, MAX_CASH) || !whole(s.raced, 0, 9999) || !validUpgrades(s.upgrades)) return false;
  if (!whole(s.paint, 0, paints.length - 1) || !bodies.includes(s.body)) return false;
  if (!plain(s.best) || !Object.entries(s.best).every(([id, place]) => eventOf(id) && whole(place, 1, FIELD_PLACES))) return false;
  if (!Object.keys(s.best).every((id) => open(s, eventOf(id)!)) || !bodyOpen(s, s.body)) return false;
  if (s.heat === null) return true;
  const id = plain(s.heat) && typeof s.heat.event === 'string' ? s.heat.event : '';
  const event = eventOf(id);
  return !!event && open(s, event) && (oldHeat(s.heat, event) || validHeat(s.heat, event, s.upgrades));
}

/** What goes to the shelf: a snapshot that never shares objects with the live race. */
export const snapshot = (s: RumbleState): RumbleState => ({ ...structuredClone({ ...s, heat: null }), heat: s.heat && keep(s.heat) });
