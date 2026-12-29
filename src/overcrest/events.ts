// The career: what each event asks, what it pays, and what the garage sells.
// Rival `pace` is tuned against the bots in tests/overcrest-bots.ts.
import type { CarId, PlaceId, Stat } from './contract';
import { CARS } from './cars';
import { PLACES, TRACKS } from './tracks';

export type Kind = 'race' | 'takedown' | 'stunt';
export interface EventDef {
  id: string;
  place: PlaceId;
  name: string;
  kind: Kind;
  pace: number; // rivals' cruising speed, m/s
  goals: [number, number, number]; // for 1, 2, 3 stars: finishing place, takedowns or points
  rivals: CarId[];
}

const fields: Record<PlaceId, CarId[]> = {
  harbor: ['sparrow', 'sparrow', 'badger', 'sparrow', 'sparrow'],
  mesa: ['badger', 'sparrow', 'badger', 'kestrel', 'sparrow'],
  lantern: ['kestrel', 'badger', 'kestrel', 'badger', 'lynx'],
  glacier: ['lynx', 'kestrel', 'kestrel', 'lynx', 'badger'],
  ember: ['comet', 'lynx', 'comet', 'lynx', 'kestrel'],
};
const event = (place: PlaceId, n: number, name: string, kind: Kind, pace: number, goals: EventDef['goals']): EventDef =>
  ({ id: `${place}-${n}`, place, name, kind, pace, goals, rivals: fields[place] });
const podium: EventDef['goals'] = [3, 2, 1];

export const EVENTS: EventDef[] = [
  event('harbor', 1, 'Promenade Dash', 'race', 44, podium),
  event('harbor', 2, 'Quayside Bumpers', 'takedown', 41, [3, 4, 5]),
  event('harbor', 3, 'Gull Show', 'stunt', 40, [2500, 3500, 4500]),
  event('mesa', 1, 'Canyon Run', 'race', 47, podium),
  event('mesa', 2, 'Crest Circus', 'stunt', 44, [2500, 3500, 4500]),
  event('mesa', 3, 'Dust-Up', 'takedown', 45, [2, 3, 5]),
  event('lantern', 1, 'Night Market Sprint', 'race', 48, podium),
  event('lantern', 2, 'Neon Scuffle', 'takedown', 48, [3, 4, 5]),
  event('lantern', 3, 'Overpass Encore', 'stunt', 46, [3000, 4000, 5000]),
  event('glacier', 1, 'Hairpin Descent', 'race', 56, podium),
  event('glacier', 2, 'Snowdrift Spins', 'stunt', 50, [3000, 4000, 5000]),
  event('glacier', 3, 'Icebreaker', 'takedown', 52, [2, 3, 4]),
  event('ember', 1, 'Lava Bridges', 'race', 57, podium),
  event('ember', 2, 'Cinder Brawl', 'takedown', 55, [2, 3, 4]),
  event('ember', 3, 'Summit Final', 'race', 58, podium),
];
export const eventById = (id: unknown) => EVENTS.find((e) => e.id === id);
export const MAX_STARS = EVENTS.length * 3;

// Stars in hand before a place opens.
export const UNLOCK: Record<PlaceId, number> = { harbor: 0, mesa: 3, lantern: 8, glacier: 14, ember: 21 };
export const placeName = (place: PlaceId) => TRACKS[place].name;
export { PLACES, CARS };

export const STATS: Stat[] = ['speed', 'accel', 'grip', 'nitro'];
export type Levels = Record<Stat, number>;
export const stock = (): Levels => ({ speed: 0, accel: 0, grip: 0, nitro: 0 });
export const UPGRADE_PRICES = [400, 900, 1600];
export const MAX_LEVEL = UPGRADE_PRICES.length;

export const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n < 4 ? n : 0]}`;
export const figure = (n: number) => n.toLocaleString('en-US');
export function goalText(e: EventDef, stars = 1) {
  const goal = e.goals[stars - 1];
  if (e.kind === 'race') return goal === 1 ? 'Finish 1st' : `Finish in the top ${goal}`;
  return e.kind === 'takedown' ? `Wreck ${goal} rivals${stars === 3 ? ' without being wrecked' : ''}` : `Score ${figure(goal)} points from air tricks`;
}
