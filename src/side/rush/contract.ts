// Pearl Rush: contract between the momentum platformer's logic and its art.
// Pim, a young otter, races down the river country to win back the pearls from a greedy pike
// and its wind-up machines. +y is down; units are logical pixels, as in ../art (View).
import type { View } from '../art';

export type RushTheme = 'lagoon' | 'reeds' | 'cliffs' | 'millworks' | 'moonfalls';

// Terrain is drawn from curves, not tiles, so slopes and loops are smooth.
export interface Track {
  // Solid ground: its top surface as a polyline, left to right. Fill downward to `floor`.
  points: { x: number; y: number }[];
  floor: number;
  // ledge: thin one-way platform. lily: a one-way pad that sinks; it is drawn as a 'lily'
  // actor, never through track().
  kind: 'ground' | 'ledge' | 'lily';
}
// Each second act has one of its own. A box in the level: x, y is the top left.
export type GadgetKind = 'clam' | 'wind' | 'stamper' | 'moon';
export interface Gadget { kind: GadgetKind; x: number; y: number; w: number; h: number }
// A full loop-the-loop: circle centre and radius; the runner goes around the inside.
export interface Loop { x: number; y: number; r: number }

export type RushKind =
  | 'pim' // hero 28x36; poses: idle run sprint roll jump spring skid hurt swim. `spin` and `angle` set.
  | 'pearl' // the common pickup; shields you: hit with any, they scatter. 18x18
  | 'bigpearl' // one of five hidden per act 32x32
  | 'spring' // 'idle'|'squashed'; `angle` gives its launch direction. 32x24
  | 'booster' // water jet strip 48x16, `face` its direction
  | 'thorns' // hurts 32x24
  | 'crab' // wind-up machine enemies, rolled or jumped into: 32x24
  | 'gull' // flies 36x24
  | 'frog' // leaps 30x28
  | 'puffer' // floats and bristles 32x32, pose 'calm'|'spiky'
  | 'bubble' // air bubble 24x24
  | 'shield' // bubble-shield pickup 32x32
  | 'post' // checkpoint 20x56, pose 'idle'|'lit'
  | 'goal' // finish marker 48x80, pose 'idle'|'done'
  | 'pike' // boss in its machine 128x96, poses idle|warn|charge|hurt|dead
  | 'pikepart' // boss appendage 48x48, pose 'ball'|'jet'|'claw'
  | 'clam' // bounces whoever lands on it; 48x28, pose 'open'|'shut' (just used)
  | 'lily' // sinking pad, about 112x14; its top is the standing surface. pose 'float'|'sinking'|'gone'; `age` 0..1 toward sinking
  | 'wind' // updraft zone, any size, behind everything; never solid
  | 'moon' // low-gravity zone, any size, behind everything; never solid
  | 'stamper' // press 40x90; the box is where it hurts when down. pose 'up'|'warn'|'down'; `age` 0..1 through the pose
  | 'snapper' // boss: tin crab 96x64. Boss poses: idle (open, tired) warn charge hurt dead
  | 'croaker' // boss: tin frog 88x80; charge = leaping at its shadow
  | 'grinder' // boss: cogwheel 72x72; charge = dropping cogs, then rolling (`spin` turns with travel)
  | 'bosspart' // pose 'wave' 30x22 ripple | 'cog' 40x40 falling, `spin` | 'shadow' 60x10 where something will land
  | 'poof'; // burst; `age` 0..1

export interface RushActor {
  kind: RushKind;
  x: number; // left of hit box
  y: number; // top
  w: number;
  h: number;
  face: 1 | -1;
  pose: string;
  vx: number;
  vy: number;
  angle?: number; // radians: the slope the actor stands on (rotate the drawing), or launch direction
  spin?: number; // accumulated roll/run phase in radians, speed-proportional
  flash?: boolean;
  age?: number; // 0..1, or for a machine the seconds it has held its pose
}

export interface RushArt {
  // `act` 2 is the same place at another hour, in other weather. It holds until the next call.
  backdrop(ctx: CanvasRenderingContext2D, theme: RushTheme, view: View, levelHeight: number, act?: 1 | 2): void;
  track(ctx: CanvasRenderingContext2D, theme: RushTheme, track: Track, view: View): void;
  // Loops are drawn in two halves so the runner passes between them.
  loop(ctx: CanvasRenderingContext2D, theme: RushTheme, loop: Loop, half: 'back' | 'front'): void;
  water(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number): void; // translucent, drawn over actors
  actor(ctx: CanvasRenderingContext2D, actor: RushActor, t: number): void;
  weather(ctx: CanvasRenderingContext2D, theme: RushTheme, view: View, act: 1 | 2): void; // last of all, in front of everybody
  // A picture of an act for the list, `w` by `h`. 'shut' shows only the shape of whoever is there; 'next' has Pim in it.
  card(ctx: CanvasRenderingContext2D, theme: RushTheme, act: 1 | 2, w: number, h: number, state: 'shut' | 'open' | 'next'): void;
}
