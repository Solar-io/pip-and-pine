// Contract between the side-scroller engine (logic) and each game's art.
// Units are logical pixels; one tile is TILE square. +y is down.
export const TILE = 32;

// What the camera shows. The canvas is already scaled and translated: draw in
// world units; (x, y) is the top-left world point on screen.
export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
  t: number; // seconds of game clock, for idle animation
}

export type TileKind =
  | 'ground' // solid terrain
  | 'block' // solid built block
  | 'brick' // breakable when big
  | 'prize' // hit from below for an item
  | 'used' // emptied prize
  | 'ledge' // one-way platform
  | 'spike' // hurts
  | 'water'
  | 'pipe'; // solid hollow log; some lead to secrets

// The last four belong to the Saltwind Isles, the second map.
export type FarTheme = 'shore' | 'reef' | 'wreck' | 'lamp';
export type Theme = 'meadow' | 'hollow' | 'canopy' | 'marsh' | 'frost' | 'keep' | FarTheme;

// Neighbouring solid tiles, so terrain can draw its grass lip and edges.
export interface Edges { up: boolean; down: boolean; left: boolean; right: boolean }

// Tansy's Trail cast. Sizes are hit boxes; art may overhang.
export type ActorKind =
  | 'tansy' // hero, a red squirrel courier. small 22x28
  | 'tansy-big' // after a honeycake. 24x46
  | 'tansy-ember' // throws sparks. 24x46
  | 'tansy-glide' // maple-seed cap: flutters and flies. 24x46
  | 'snail' // stompable; becomes 'shell' pose that can be kicked. 28x24
  | 'burr' // spiky, cannot be stomped. 26x24
  | 'puffball' // hopping mushroom. 26x26
  | 'crow' // flies in waves. 32x22
  | 'snapper' // bites up out of a log. 26x40
  | 'boar' // boss Old Grumblemoss. 80x64
  | 'honeycake' | 'emberberry' | 'samara' // power-ups. 24x24
  | 'acorn' // the common pickup (coin role). 20x22
  | 'seal' // one of three hidden golden seals per level. 26x26
  | 'spark' // hero's shot. 12x12
  | 'spring' // bouncy mushroom. 32x20 (pose 'idle'|'squashed')
  | 'lift' // moving platform, any width x 16
  | 'post' // checkpoint mailbox. 24x48 (pose 'idle'|'lit')
  | 'goal' // end-of-level mailbox arch. 64x96
  | 'poof' // short burst where something was defeated or broke
  // The Saltwind Isles.
  | 'clam' // snapshell, 32x22. pose 'shell' (shut: a springboard) | 'bite' (open: hurts)
  | 'gannet' // 30x26. pose 'walk' (hovering) | 'dive' | 'stuck' (nose in the boards) | 'rise'
  | 'jelly' // 24x26, bobbing in water
  | 'spout' // blowhole: 32x128 box whose foot is the floor. pose 'off' | 'warn' (bubbling) | 'on' (throwing)
  | 'plank' // rotten plank, 32x10. pose 'idle' | 'shaking' (about to give) | 'gone' (mending)
  | 'parcel' // a thing for the bag, 24x24
  | 'heron' // Old Longshanks. 56 wide; 80 tall standing, 44 stuck or folded. pose 'idle' | 'walk' | 'paw' (neck drawn back) | 'jump' (bill first) | 'stuck' | 'hurt' | 'fly' | 'perch'
  | 'feather' // falls from his perch and stings, 12x16
  | 'bubble'; // the soap bubble round Tansy: her box, drawn over her

export interface Actor {
  kind: ActorKind;
  x: number; // left of the hit box
  y: number; // top of the hit box
  w: number;
  h: number;
  face: 1 | -1;
  pose: string; // e.g. 'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'glide' | 'hurt' | 'squashed' | 'shell'
  vx: number;
  vy: number;
  flash?: boolean; // invulnerable blink frame
}

export interface SideArt {
  // Sky and parallax layers, filling the whole view. levelHeight anchors the horizon.
  backdrop(ctx: CanvasRenderingContext2D, theme: Theme, view: View, levelHeight: number): void;
  // One tile with its top-left at (x, y). `bump` is the upward offset of a tile just hit.
  tile(ctx: CanvasRenderingContext2D, theme: Theme, kind: TileKind, x: number, y: number, edges: Edges, t: number): void;
  actor(ctx: CanvasRenderingContext2D, actor: Actor, t: number): void; // hero, enemies, items, shots, boss
}

// The world map between levels. Coordinates are in a fixed MAP_W x MAP_H space.
export const MAP_W = 640, MAP_H = 480;
export interface MapNode {
  id: string;
  x: number;
  y: number;
  name: string;
  kind: 'level' | 'keep' | 'house' | 'secret' | 'quay'; // 'quay': the ferry between the two maps
  state: 'locked' | 'open' | 'done';
  seals: number; // 0-3 found
}
export interface MapScene {
  world: 1 | 2; // the wood, or the Saltwind Isles
  nodes: MapNode[];
  paths: { from: string; to: string; open: boolean }[];
  at: string; // node the hero stands on
  hero: { x: number; y: number; walking: boolean };
}
export interface SideMapArt {
  map(ctx: CanvasRenderingContext2D, scene: MapScene, t: number): void;
}

// Small pictures that sit inside buttons: the bag, the visitors and their games.
export type Token =
  | 'magpie' | 'mole' | 'hedgehog' // visitors
  | 'honeycake' | 'ember' | 'samara' | 'bubble' | 'whistle' // bag items
  | 'cup' // upturned cup
  | 'cup-lifted' // the cup raised with the acorn showing beneath
  | 'acorn' | 'burr' | 'basket' // Hedgehog's Orchard
  | 'stamp-back' | 'stamp-0' | 'stamp-1' | 'stamp-2' | 'stamp-3' | 'stamp-4' | 'stamp-5'; // six stamps that must be told apart at a glance
export interface SideTokenArt {
  // Centred in a size x size square at the origin. `t` in seconds, for idle motion.
  token(ctx: CanvasRenderingContext2D, token: Token, size: number, t: number): void;
}
