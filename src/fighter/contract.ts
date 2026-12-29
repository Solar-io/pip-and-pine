// Thunderbell: contract between the fighter's logic and its art.
// An original one-on-one fighter at a mountain bell festival. Family friendly: no blood or gore.
// World units. x runs right along the floor; a fighter's y is height above the floor (up is positive).
// The stage floor is STAGE_W wide. A standing fighter is about 110 units tall (see `height`).

export const STAGE_W = 720;

export type FighterId =
  | 'marlow' // lighthouse keeper, long coat and lantern. Balanced.
  | 'tika' // kite dancer, small and quick, ribbons.
  | 'bo' // blacksmith, broad and heavy, apron and hammer.
  | 'yew' // beekeeper, veiled wide hat, smoker.
  | 'rook' // clockwork porter, brass, long telescoping arms.
  | 'pepper' // street chef, tall toque, iron pan.
  | 'nils' // ice fisher, parka hood, line and gaff.
  | 'warden'; // final boss only: the Bellwarden, a bronze-and-stone giant carrying a bell.

// The playable seven, in select-screen order.
export const ROSTER: readonly FighterId[] = ['marlow', 'tika', 'bo', 'yew', 'rook', 'pepper', 'nils'];

export interface Look {
  name: string;
  title: string; // one short line for the select screen
  height: number; // standing height in units
  width: number; // body width used by the hit box
  specials: [string, string, string]; // display names: neutral or forward, then up, then down
  super: string; // the full-meter move
  finisher: string; // the silly move after a won fight
  main: string; // signature colour (health bar trim, select card)
  accent: string;
}

export const LOOKS: Record<FighterId, Look> = {
  marlow: { name: 'Marlow', title: 'Keeper of the north light', height: 112, width: 38, specials: ['Lamp Flare', 'Gull Rise', 'Storm Shutter'], super: 'Great Beam', finisher: 'Spotlight Jig', main: '#1f4e79', accent: '#ffd05c' },
  tika: { name: 'Tika', title: 'Dances on the wind', height: 100, width: 32, specials: ['Gust Dash', 'Kite Dive', 'Ribbon Flip'], super: 'Thousand Ribbons', finisher: 'Wrapped Present', main: '#d9486e', accent: '#7fd6c2' },
  bo: { name: 'Bo Anvil', title: 'Forge and hammer', height: 120, width: 52, specials: ['Anvil Quake', 'Iron Charge', 'Bear Hoist'], super: 'Forge Storm', finisher: 'Party Hat', main: '#8a3b22', accent: '#f2a03d' },
  yew: { name: 'Sister Yew', title: 'Speaks to the bees', height: 108, width: 36, specials: ['Bee Cloud', 'Smoke Step', 'Honey Patch'], super: 'Queen\'s Swarm', finisher: 'Flower Crown', main: '#9a8a2c', accent: '#fff1b8' },
  rook: { name: 'Rook', title: 'Wound every morning', height: 118, width: 40, specials: ['Piston Reach', 'Spring Heel', 'Cuckoo Box'], super: 'Overwound', finisher: 'Jack-in-the-Box', main: '#7a5c2e', accent: '#7ec8e3' },
  pepper: { name: 'Pepper', title: 'Order up', height: 106, width: 38, specials: ['Pan Spin', 'Chili Puff', 'Flapjack Toss'], super: 'Dinner Rush', finisher: 'Pancake Stack', main: '#b3261e', accent: '#fdf3e3' },
  nils: { name: 'Nils', title: 'Patient as winter', height: 112, width: 42, specials: ['Long Line', 'Ice Slick', 'Big Catch'], super: 'Blizzard', finisher: 'Snowman', main: '#2f6f7e', accent: '#d8f3ff' },
  warden: { name: 'The Bellwarden', title: 'It rang before the mountain', height: 148, width: 66, specials: ['Toll Wave', 'Falling Stone', 'Earth Stamp'], super: 'The Great Toll', finisher: 'Sleepy Chime', main: '#5d6b4e', accent: '#d9a441' },
};

export type Pose =
  | 'idle'
  | 'walk' // p loops 0..1
  | 'back' // walking away, p loops
  | 'crouch'
  | 'jump' // p 0..1 over the whole arc
  | 'block'
  | 'lowblock'
  | 'punch'
  | 'kick'
  | 'lowpunch' // crouching jab
  | 'sweep' // crouching kick, hits low
  | 'airpunch'
  | 'airkick'
  | 'uppercut' // crouch then punch: the launcher
  | 'throw' // grabbing and tossing
  | 'thrown' // being tossed
  | 'special1'
  | 'special2'
  | 'special3'
  | 'super' // p as for attacks
  | 'finisher' // the winner performing Look.finisher, p 0..1 once over the whole show
  | 'finished' // the loser on the receiving end, p 0..1; FighterView.by says whose move
  | 'hurt'
  | 'fall' // knocked off the feet, in the air
  | 'down' // flat on the floor
  | 'getup'
  | 'dizzy' // stars circling, waiting for the finishing flourish
  | 'win'
  | 'intro';

export interface FighterView {
  id: FighterId;
  pose: Pose;
  // Progress through the pose, 0..1. For attacks: 0..1/3 wind-up, 1/3..2/3 striking (fully extended), 2/3..1 recovery.
  p: number;
  t: number; // seconds, for breathing, cloth and sparkle
  face: 1 | -1;
  y: number; // height above floor, for shadows
  flash: boolean; // just struck: draw a bright tint
  alt: boolean; // second palette, when both players picked the same fighter
  by?: FighterId; // only for 'finished': whose finisher this is
  full?: boolean; // the power meter is full, and it shows
}

// Projectiles and set pieces, positioned at their centre.
export type FxKind =
  | 'flare' // Marlow
  | 'bees' // Yew
  | 'quake' // Bo, runs along the floor
  | 'ice' // Nils, slides along the floor
  | 'line' // Nils, hook on a line: w is the length from the hand
  | 'chili' // Pepper, short puff
  | 'toll' // Warden ring wave
  | 'stone' // Warden falling stone
  | 'honey' // Yew's patch, lies on the floor
  | 'cuckoo' // Rook's box on the floor; `armed` false while it winds, true once it can spring
  | 'flapjack' // Pepper, lobbed in an arc
  | 'fish' // Nils, a fish leaping out of the floor
  | 'stamp' // Warden, a shock running each way along the floor
  | 'super' // the full-meter wave; `who` picks the look
  | 'flash' // the pause as a super starts, at the fighter's chest; `who`, p 0..1
  | 'parry' // Marlow's shutter caught something
  | 'finisher' // the silly finale around the loser; `who` picks it, p 0..1, `from` is the winner's x
  | 'spark' // a blow landed
  | 'guard' // a blow blocked
  | 'dust' // landing or hard fall
  | 'bell'; // the finishing flourish: a great festival bell and confetti, p 0..1

export interface Fx {
  kind: FxKind;
  x: number; // centre
  y: number; // height above floor
  w: number;
  h: number;
  face: 1 | -1;
  p: number; // life 0..1
  t: number;
  who?: FighterId; // super, flash, finisher
  armed?: boolean; // cuckoo
  from?: number; // finisher: the winner's x
}

export type StageId = 'terrace' | 'harbor' | 'forge' | 'orchard' | 'frozen' | 'belltower';
export const STAGE_NAMES: Record<StageId, string> = {
  terrace: 'Lantern Terrace',
  harbor: 'Night Harbor',
  forge: 'The Old Forge',
  orchard: 'Hive Orchard',
  frozen: 'Frozen Tarn',
  belltower: 'The High Bell',
};

// The screen in world units. Draw the floor line at screen y `floor`; world x `x` is the left edge.
export interface Scene {
  x: number; // world x at the left edge of the screen
  w: number; // screen width in units
  h: number; // screen height in units
  floor: number; // screen y of the floor, in units from the top
  t: number; // seconds
  cheer: number; // 0..1, the crowd reacting to a big hit
}

export interface FighterArt {
  // Fill the whole screen: sky to the foreground below the floor. Layers scroll with scene.x for parallax.
  // World x may show beyond 0..STAGE_W on wide screens; the scenery must carry on.
  stage(ctx: CanvasRenderingContext2D, id: StageId, scene: Scene): void;
  // Origin is between the feet; draw upwards (negative y). Already translated, not flipped: honour view.face.
  fighter(ctx: CanvasRenderingContext2D, view: FighterView): void;
  // Origin is the effect's centre.
  fx(ctx: CanvasRenderingContext2D, fx: Fx): void;
  // Head-and-shoulders for select cards and health bars, filling a size x size square from 0,0.
  portrait(ctx: CanvasRenderingContext2D, id: FighterId, size: number, alt?: boolean): void;
  // A little picture of this fighter's finisher, for its button. Same square.
  emblem(ctx: CanvasRenderingContext2D, id: FighterId, size: number): void;
}
