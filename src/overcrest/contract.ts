// Overcrest: the shared shapes between the race simulation and the picture.
// Units are metres, seconds and radians. The simulation steps at 60 Hz and is
// deterministic: all chance comes from Race.seed. The renderer only reads.

export type PlaceId = 'harbor' | 'mesa' | 'lantern' | 'glacier' | 'ember';

// One stretch of road, as authored. `turn` is the total heading change across it
// (positive bends right), `rise` the total height change.
export interface Section {
  length: number;
  turn?: number;
  rise?: number;
  width?: number; // full road width, default 16
  // Scenery hint for the renderer. 'bridge' and 'tunnel' must read as such.
  kind?: 'open' | 'bridge' | 'tunnel';
}
// jump: flat ramp, steer + drift in the air to flat-spin.
// roll: a tilted kicker on one side of the road that barrel-rolls the car.
export interface Ramp { s: number; x: number; width: number; kind: 'jump' | 'roll'; side: -1 | 1 }
// A side road leaving at `from` and rejoining at `to`, on the `side` shoulder.
// Driving it advances along the main road `gain` times faster.
export interface Shortcut { from: number; to: number; side: -1 | 1; gain: number; name: string }
export interface Bottle { s: number; x: number }

export interface Track {
  id: PlaceId;
  name: string;
  length: number; // start line 0 to finish line
  sections: Section[];
  ramps: Ramp[];
  shortcuts: Shortcut[];
  bottles: Bottle[];
  traffic: number; // vehicles on the road
}

export type CarId =
  | 'sparrow' | 'badger' | 'kestrel' | 'lynx' | 'comet'
  | 'redtail' | 'mastiff' | 'peregrine' | 'heron' | 'rooster' | 'armadillo' | 'dragonfly' | 'hammerhead'
  | 'nightjar' | 'starling' | 'cardinal' | 'hawkmoth' | 'bulwark';
export type Stat = 'speed' | 'accel' | 'grip' | 'nitro';
export interface CarDef {
  id: CarId;
  name: string;
  blurb: string;
  price: number;
  stats: Record<Stat, number>; // 1..10 before upgrades
  body: 'coupe' | 'muscle' | 'wedge' | 'rally' | 'hyper';
  paint: string; // #rrggbb
  trim: string;
  draft?: boolean; // drawn as a shape of its own, named by id, in place of `body`
  weight?: number; // in a shoving match; 1 unless said
}

export interface Racer {
  car: CarId;
  paint: string;
  name: string;
  s: number; // along the main road
  x: number; // right of the centre line
  speed: number; // m/s along the road
  vx: number; // sideways m/s
  y: number; // height above the road
  vy: number;
  yaw: number; // body angle against the road: drift slip and flat spin
  roll: number; // barrel roll angle
  pitch: number;
  drift: -1 | 0 | 1; // direction of the drift in progress
  boost: number; // seconds of visible nitro flame left (0 = off)
  nitro: number; // 0..1 meter
  air: boolean;
  wrecked: number; // seconds left tumbling; 0 = driving
  shortcut: number; // index into track.shortcuts, -1 on the main road
  finished: number; // race time at the line, 0 until then
}
export interface Vehicle {
  s: number;
  x: number;
  speed: number; // m/s, negative for oncoming
  type: 'sedan' | 'van' | 'truck';
  paint: string;
  wrecked: number;
}

export type Cue =
  | 'count' | 'go' | 'drift' | 'nitro' | 'ramp' | 'roll' | 'spin' | 'land' | 'bottle'
  | 'near' | 'shove' | 'takedown' | 'wreck' | 'scrape' | 'shortcut' | 'finish' | 'ram';

// A police car sent up from behind to ram one racer. It never survives the visit.
export interface Cop {
  s: number;
  x: number;
  speed: number;
  vx: number;
  target: number; // index into racers
  side: -1 | 1; // which side of its target it comes up on
  aim: number; // where the lunge is going
  hit?: boolean; // whether it landed, once it has tried
  phase: 'chase' | 'ram' | 'wrecked';
  t: number; // seconds left in this phase
}

export interface Race {
  track: PlaceId;
  seed: number;
  time: number; // negative during the countdown, 0 at "Go"
  racers: Racer[]; // [0] is the player
  traffic: Vehicle[];
  cop?: Cop;
  taken: number[]; // bottle indexes already collected by the player
  cues: Cue[]; // raised this step only
  shout: { text: string; age: number }; // "Barrel roll!", "Takedown!"…
  shake: number; // 0..1, decays
}

export interface Pad {
  steer: number; // -1..1, positive right
  drift: boolean;
  nitro: boolean;
}

// ---- The picture ----
export interface View {
  // Draw one frame. `race` may be undefined: show `place` as a slow flyover behind menus.
  draw(race: Race | undefined, place: PlaceId, clock: number, width: number, height: number, ratio: number): void;
  destroy(): void;
}
// Returns null when WebGL cannot be had; the host then shows a plain message.
export type MakeView = (canvas: HTMLCanvasElement) => View | null;
// A car drawn small for the garage, on a 2D canvas sized width × height CSS pixels.
export type CarPortrait = (ctx: CanvasRenderingContext2D, car: CarDef, width: number, height: number) => void;

// ---- The page (the session builds it; overcrest.css dresses it) ----
// Host: src/side/host (full-screen canvas .side-canvas, touch .side-touch, hud .side-hud, .side-layer).
// section.side[data-game="overcrest"][data-running="true|false"][data-view="race|menu"]
// In .side-hud: strong.oc-pos ("3rd /6"), span.oc-time, span.oc-progress (--p 0..1),
//   span.oc-speed (km/h), span.oc-nitro (--n 0..1, data-full),
//   div.oc-goal (the next goal; data-won while one is cheered, --share 0..1 of the way, data-share when that means
//     something) > small, span.oc-pips > i.oc-star[data-met] × 3, strong, span.oc-count > b, small,
//   span.oc-shout (data-on), span.oc-police (data-on, data-side=left|right), button.side-pause.
// In .side-touch (aria-hidden marks, hidden with a fine pointer): i.oc-wheel (--steer -1..1, data-on),
//   i.oc-drift (data-on), i.oc-boost (data-on, --n). Left 55% of the screen steers; on the right,
//   the lower button is Drift and the upper is Nitro. They must stay at these places:
//   drift centred 76px from the right and 80px from the bottom (100px across);
//   nitro centred 76px from the right and 200px from the bottom (100px across).
// Menus: div.side-cover[data-kind] > h2.side-title, p, div.side-menu > button(.side-primary).
//   Goals, on the grid, pause and result cards: div.oc-sign > small, ol > li[data-met] × 3 > i.oc-star, span, em (a tag).
//   Career: p.oc-credits, div.oc-places > button[aria-pressed], div.oc-events > button.oc-event
//     > strong, span.oc-aim > em, or a bare span while locked, b.oc-stars ("★★☆"), disabled when locked.
//   Garage: div.oc-cars > button.oc-car[aria-pressed] > canvas.oc-portrait, strong, span;
//     div.oc-stats > span.oc-stat (--v 0..1) with text; button.oc-upgrade.
//   Result: ol.oc-results > li[data-you] ; div.oc-earned.
//   No WebGL: div.side-cover[data-kind="nogl"].
