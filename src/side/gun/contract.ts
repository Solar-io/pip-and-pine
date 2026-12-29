// Rustwood: contract between the run-and-gun's logic and its art.
// A forest ranger against a swarm of rogue salvage machines. Same units as ../art (TILE, View).
import type { Edges, View } from '../art';

export type GunTheme = 'sawmill' | 'gorge' | 'railyard' | 'foundry' | 'storm';
export type GunTile = 'ground' | 'block' | 'ledge' | 'spike' | 'water';

export type Weapon =
  | 'pebble' // default rapid shot
  | 'fan' // five-way spread
  | 'beam' // piercing lance
  | 'seeker' // homing
  | 'blaze'; // short-range flame stream

export type GunKind =
  | 'juniper' // hero, standing 24x46; poses: idle run jump flip duck swim hurt. `aim` carries the gun angle.
  | 'rowan' // the second player's ranger: Juniper's build and poses in his own colours
  | 'cart' // the ore cart a rider stands in, drawn over her feet; 34x22
  | 'handcar' // a pump car that comes up the line from behind 34x30
  | 'rubble' // a heap on the rails 24x20
  | 'beam' // a low timber on chains: the box is the chains and timber, 16x220
  | 'scuttler' // small runner machine 26x22
  | 'trooper' // walking gunner 28x44, poses walk|aim
  | 'turret' // fixed, swivels to `aim` 32x32
  | 'hopper' // leaping machine 30x30
  | 'drone' // flying 32x24
  | 'bomber' // flying, drops mines 48x28
  | 'mine' // 18x18
  | 'crate' // drone-carried weapon pickup box 30x24
  | 'pickup' // weapon badge; pose is the Weapon name. 26x22
  | 'shot' // hero bullet; pose is the Weapon name; vx,vy give direction
  | 'enemyshot' // must read clearly on every theme; pose 'orb'|'bolt'|'flame'
  | 'blast' // explosion; pose 'small'|'big'; `age` 0..1
  // Boss pieces. Each boss is several actors so parts can be shot off.
  | 'sign' // a board before a hazard on the line; pose 'jump'|'duck' 24x58
  | 'sawjaw' // boss 1: giant saw-mouthed hauler 160x128, poses idle|warn|attack|hurt|dead
  | 'sawarm' // its arm 64x32
  | 'crane' // boss 2: walking crane 128x192
  | 'hook' // crane hook 40x48
  | 'engine' // boss 3: armoured locomotive 224x112
  | 'cannon' // detachable gun on engine or core 40x40, uses `aim`
  | 'core' // final boss: furnace heart 160x160
  | 'tipper' // the ride's boss: a great ore tipper at the end of the line 160x120
  | 'tipjaw' // its scoop, which can be shot off 48x36
  | 'weakpoint'; // glowing hit spot 32x32, pose 'open'|'shut'

export interface GunActor {
  kind: GunKind;
  x: number; // left of hit box
  y: number; // top
  w: number;
  h: number;
  face: 1 | -1;
  pose: string;
  vx: number;
  vy: number;
  aim?: number; // radians, 0 = right, +PI/2 = down
  firing?: boolean; // muzzle flash
  flash?: boolean; // just hit, or invulnerable blink
  age?: number; // 0..1 for blasts
}

export interface GunArt {
  // Parallax layers filling the view. view.x is how far the stage has advanced.
  backdrop(ctx: CanvasRenderingContext2D, theme: GunTheme, view: View, levelHeight: number): void;
  tile(ctx: CanvasRenderingContext2D, theme: GunTheme, kind: GunTile, x: number, y: number, edges: Edges, t: number): void;
  actor(ctx: CanvasRenderingContext2D, actor: GunActor, t: number): void;
}
