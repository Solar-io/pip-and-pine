import type { Input } from '../contract';
import type { Point, Scene } from '../action/kit';

// Fixed 60 Hz. All distances in flight pixels; clocks and cooldowns in seconds.
export const W = 480, H = 760;
export const levels = ['Scout', 'Pilot', 'Ace'] as const;
export type Level = 0 | 1 | 2;
export const worlds = ['Spruce Sound', 'Lantern Docks', 'Glass Glacier', 'Copper Mesa', 'Orchid Ruins',
  'Ember Forge', 'Storm Spires', 'Pearl Lagoon', 'Moon Works', 'Crown Citadel'] as const;
export type Gear = 'fork' | 'lance' | 'shell' | 'coil';
export type Rig = Record<Gear, number>; // each 0–3, one point per completed mission
export const maxHull = (s: Patrol) => [6, 4, 3][s.level] + s.rig.shell;
export const cost = (s: Patrol) => 8 - s.rig.coil;
export type Formation = 'vee' | 'hook' | 'braid' | 'wall' | 'pincer' | 'escort';
export type Threat = 'rock' | 'vent' | 'gate' | 'mine';
// One clock covers all three Fork periods (5/3/2) and Lance's three-shot cycle.
const forkPeriod = [0, 5, 3, 2];
export const flankVolley = (rank: number, n: number) => rank > 0 && n % forkPeriod[rank] === 0;
export const duration = { surge: 6, aegis: 5 };
export type Power = keyof typeof duration;
export type Cargo = 'repair' | Power | 'courier';
export type Tactic = 'fan' | 'lance' | 'rush' | 'ring' | 'guard';
export type Beat = { at: number; kind: Formation | Threat | Cargo; x: number };
export type Mission = { boss: string; tip: string; beats: Beat[]; duration: number; tactics: Tactic[] };
export type Enemy = Point & {
  kind: 'beetle' | 'hornet' | 'tank' | 'guard' | 'boss';
  path: Formation | 'boss'; hp: number; max: number; age: number; origin: number;
  slot: number; fire: number; // age, formation anchor, ordinal and countdown
};
export type Shot = Point & { vx: number; vy: number };
// age < 0: warning only. Gate: safe gap centered on x, half-width r. Vent: dangerous lane x±r.
export type Hazard = Point & { kind: Threat | Cargo; age: number; r: number; hp?: number };
// Active boss telegraph: locked target x,y; negative age winds up, positive resolves.
export type Tell = Point & { kind: Tactic; age: number };
export type Flight = Scene & Point & {
  vx: number; hull: number; safe: number; charge: number; cooldown: number;
  boost: number; // seconds until Overdrive ready, active while > 9 (12s reset)
  // Absent only in pre-action saves; first tick initializes the volley clock.
  power?: { kind: Power; left: number } | null;
  volley?: number;
  open: number; // Pulse exposure of guarded boss
  kills: number; enemies: Enemy[]; bolts: Shot[]; seeds: Shot[];
  hazards: Hazard[]; tell: Tell | null; attack: number; // index of next boss tactic
};
export type Patrol = Flight & {
  patrol: 1; phase: 'flight' | 'boss' | 'down' | 'dock' | 'won';
  level: Level; mission: number; // zero-based; dock belongs to just-cleared mission
  rig: Rig; score: number; entry: number; // banked before mission; score includes current flight
  checkpoint: null | { score: number; kills: number };
  records: { cleared: number; best: number }[]; // one per level
};
export interface FlightInput extends Input { dragY?: readonly number[] }
export type Outcome = 'flying' | 'boss' | 'down' | 'clear';
// route.ts: missions: Mission[], begin(level?: Level, previous?: Patrol): Patrol,
// advanceRoute(s, outcome: Outcome): void, choose(s, gear: Gear | 'retry' | 'restart'): void,
// steer(s, input: FlightInput, dt: number): void, validRoute(s: Patrol): boolean.
// Combat owns spawn incl boss at time 0. Route resets time to 0 at boss checkpoint,
// resets entities, preserves hull and charge. Retry restores full hull, score and kills.
// combat.ts: battle(s, m: Mission, input: FlightInput, dt: number): Outcome,
// validFlight(s: Patrol): boolean. battle owns time and all weapons, adds kills/score.
// ink.ts: render(c: CanvasRenderingContext2D, s: Patrol, m: Mission): void.
// Host checks exact top-level fields, bounds by validators above, runs steer before battle,
// then advanceRoute. Menus are native host buttons; never advance the world beneath them.
