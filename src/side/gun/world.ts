// Rustwood's rules. Deterministic at 60 Hz, no DOM, cheap to clone for the route tests.
import { TILE } from '../art';
import { follow, frame, type Camera, type Frame } from '../camera';
import { move, overlap, blocked, STEP, type Body, type Box } from '../physics';
import { cellAt, cloneGrid, setCell, solid, tileOf, type Grid } from '../tiles';
import { createBoss, cloneBoss, hitBoss, stepBoss, targets, type Boss } from './boss';
import type { Weapon } from './contract';
import { still, type GunPad } from './input';
import { ARENA, feet, parseStage, type FoeKind, type Parsed, type StageDef } from './parse';

export const RUN = 150,
  JUMP = 480,
  GRAVITY = 1200,
  FALL = 620,
  HEARTS = 3;
/** What two players change: each may fall and be brought back this often between
 *  checkpoints, and a great machine facing two launchers is this much stouter. */
export const TWO = { spares: 1, boss: 2 };
const COMEBACK = 3, // seconds a fallen partner is away
  DOZE = 12, // no comebacks left: a longer wait, unless a checkpoint comes first
  CART = 45, // how much a rider can hurry or hold back the cart
  TALL = 46,
  LOW = 26,
  INVULNERABLE = 1.6;

export interface Hero extends Body {
  face: 1 | -1;
  aim: number;
  hp: number;
  inv: number;
  coyote: number;
  buffer: number;
  drop: number;
  duck: boolean;
  weapon: Weapon;
  cool: number;
  firing: number;
  down: number; // two players: seconds until this one is back; 0 while standing
  spare: number; // comebacks left before the next checkpoint
}
export interface Foe extends Body {
  id: number;
  kind: Exclude<FoeKind, 'wave'> | 'wave';
  face: 1 | -1;
  hp: number;
  t: number;
  state: 'idle' | 'move' | 'aim';
  aim: number;
  awake: boolean;
  base: number; // flight line
  home: number;
  flash: number;
  left: number; // shots in a burst, or waves to come
  weapon?: Weapon;
}
export interface Shot extends Box {
  vx: number;
  vy: number;
  kind: Weapon;
  life: number;
  power: number;
  hit: number[]; // what a lance has already passed through
}
export interface Orb extends Box {
  vx: number;
  vy: number;
  g: number;
  pose: 'orb' | 'bolt' | 'flame';
  life: number;
  wait: number; // a warning shown before it moves
}
export interface Pickup extends Body {
  weapon: Weapon;
}
export interface Blast extends Box {
  t: number;
  big: boolean;
}
export interface Girder extends Box {
  wait: number;
}
export interface World {
  stage: StageDef;
  map: Parsed;
  grid: Grid;
  hero: Hero;
  mate?: Hero; // the second player
  leader: 0 | 1; // whom the camera follows
  foes: Foe[];
  shots: Shot[];
  orbs: Orb[];
  pickups: Pickup[];
  blasts: Blast[];
  girders: Girder[];
  cracking: { at: number; t: number }[];
  boss?: Boss;
  locked: boolean; // inside the arena
  scroll: number; // left edge forced by the train, or -1
  ridden: number; // how far the scenery has rushed past the train; kept so it never jumps
  cam: Camera;
  screen: Frame;
  view: { x: number; y: number; w: number; h: number };
  t: number;
  clock: number; // counts down to the next girder or lightning strike
  seed: number;
  gust: number; // seconds of wind left, negative while it waits
  post: number; // checkpoint reached: 0 is the start
  nextId: number;
  cues: string[];
  live: boolean; // the music's drums
  status: 'play' | 'dead' | 'clear';
}

const body = (x: number, y: number, w: number, h: number): Body => ({ x, y, w, h, vx: 0, vy: 0, ground: false });
export const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
export const middle = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
export function random(w: World) {
  w.seed = (w.seed * 48271) % 2147483647;
  return w.seed / 2147483647;
}

const sizes: Record<Foe['kind'], [number, number, number]> = {
  scuttler: [26, 22, 1],
  trooper: [28, 44, 3],
  handcar: [34, 30, 2],
  turret: [32, 32, 5],
  hopper: [30, 30, 3],
  drone: [32, 24, 1],
  bomber: [48, 28, 5],
  mine: [18, 18, 1],
  crate: [30, 24, 1],
  wave: [32, 32, 99],
};

export function makeFoe(w: World, kind: Foe['kind'], x: number, bottom: number, weapon?: Weapon): Foe {
  const [wide, high, hp] = sizes[kind];
  return {
    ...body(x, bottom - high, wide, high),
    id: w.nextId++,
    kind,
    face: -1,
    hp,
    t: 0,
    state: 'idle',
    aim: Math.PI,
    awake: false,
    base: bottom - high,
    home: x,
    flash: 0,
    left: kind === 'wave' ? 5 : 0,
    ...(weapon && { weapon }),
  };
}

export interface Start {
  post?: number;
  weapon?: Weapon;
  friend?: Weapon; // present for two players, with the second one's gun
  screen?: Frame;
}

const ranger = (x: number, bottom: number, inv: number, weapon: Weapon): Hero => ({
  ...body(x, bottom - TALL, 24, TALL),
  face: 1,
  aim: 0,
  hp: HEARTS,
  inv,
  coyote: 0,
  buffer: 0,
  drop: 0,
  duck: false,
  weapon,
  cool: 0,
  firing: 0,
  down: 0,
  spare: TWO.spares,
});

export const crew = (w: World): Hero[] => (w.mate ? [w.hero, w.mate] : [w.hero]);
/** Whoever is on their feet. Never empty: when the last one falls the run is over. */
export function standing(w: World): Hero[] {
  if (!w.mate || w.mate.down > 0) return [w.hero];
  return w.hero.down > 0 ? [w.mate] : [w.hero, w.mate];
}
export const lead = (w: World): Hero => {
  const up = standing(w);
  return up.length > 1 ? up[w.leader] : up[0];
};
export function nearest(w: World, x: number, y: number): Hero {
  const up = standing(w);
  const far = (h: Hero) => Math.hypot(h.x + h.w / 2 - x, h.y + h.h / 2 - y);
  return up.length > 1 && far(up[1]) < far(up[0]) ? up[1] : up[0];
}
/** On the line, and not yet at the buffers. */
export const riding = (w: World) => !!w.stage.ride && !w.locked;
export function createWorld(stage: StageDef, start: Start = {}): World {
  const map = parseStage(stage);
  const post = clamp(start.post ?? 0, 0, map.posts.length);
  const at = post ? map.posts[post - 1] : map.start;
  const w: World = {
    stage,
    map,
    grid: cloneGrid(map.grid),
    hero: ranger(at.col * TILE + 4, feet(at.row), post ? INVULNERABLE : 0, start.weapon ?? 'pebble'),
    ...(start.friend && { mate: ranger(at.col * TILE + 42, feet(at.row), post ? INVULNERABLE : 0, start.friend) }),
    leader: start.friend ? 1 : 0,
    foes: [],
    shots: [],
    orbs: [],
    pickups: [],
    blasts: [],
    girders: [],
    cracking: [],
    locked: false,
    scroll: -1,
    ridden: 0,
    cam: { x: 0, y: 0, set: false },
    screen: start.screen ?? frame(393, 852),
    view: { x: 0, y: 0, w: 0, h: 0 },
    t: 0,
    clock: 3,
    seed: 77,
    gust: -4,
    post,
    nextId: 1,
    cues: [],
    live: false,
    status: 'play',
  };
  for (const s of map.spawns) {
    // Whatever stood behind the checkpoint stays behind.
    if (post && stage.rows <= 20 && s.col < at.col - 2) continue;
    if (post && stage.rows > 20 && s.row > at.row + 1) continue;
    const [wide] = sizes[s.kind];
    w.foes.push(makeFoe(w, s.kind, s.col * TILE + (TILE - wide) / 2, feet(s.row), s.weapon));
  }
  look(w, true);
  return w;
}

export function cloneWorld(w: World): World {
  return {
    ...w,
    grid: cloneGrid(w.grid),
    hero: { ...w.hero },
    ...(w.mate && { mate: { ...w.mate } }),
    foes: w.foes.map((f) => ({ ...f })),
    shots: w.shots.map((s) => ({ ...s, hit: s.hit.slice() })),
    orbs: w.orbs.map((o) => ({ ...o })),
    pickups: w.pickups.map((p) => ({ ...p })),
    blasts: [],
    girders: w.girders.map((g) => ({ ...g })),
    cracking: w.cracking.map((c) => ({ ...c })),
    boss: w.boss && cloneBoss(w.boss),
    cam: { ...w.cam },
    view: { ...w.view },
    cues: [],
  };
}

// The camera lives in the rules, so that what may shoot is what can be seen.
export function look(w: World, snap = false) {
  const h = lead(w);
  const screen = { ...w.screen };
  if (w.locked && screen.w < ARENA * TILE) {
    screen.h *= (ARENA * TILE) / screen.w;
    screen.w = ARENA * TILE;
  }
  const wide = w.grid.cols * TILE;
  const before = w.cam.x;
  // On the line the rider sits back from the middle, so that what is coming can be read.
  const ahead = riding(w) ? screen.w * 0.16 : 0;
  follow(w.cam, screen, { x: h.x + h.w / 2 + ahead, feet: h.y + h.h, face: riding(w) ? 1 : h.face, ground: h.ground }, wide, w.grid.rows * TILE, snap);
  if (w.locked) {
    const x = w.map.arena.col * TILE + (ARENA * TILE) / 2 - screen.w / 2;
    w.cam.x = snap ? x : before + (x - before) * 0.1;
  } else if (w.scroll >= 0) w.cam.x = clamp(w.scroll, 0, Math.max(0, wide - screen.w));
  w.view.x = w.cam.x;
  w.view.y = w.cam.y;
  w.view.w = screen.w;
  w.view.h = screen.h;
}

// Fair play: only what is wholly on this screen may take aim.
export const seen = (w: World, b: Box, margin = 2) =>
  b.x >= w.view.x + margin && b.x + b.w <= w.view.x + w.view.w - margin && b.y >= w.view.y && b.y + b.h <= w.view.y + w.view.h;
const near = (w: World, b: Box, pad: number) =>
  b.x < w.view.x + w.view.w + pad && b.x + b.w > w.view.x - pad && b.y < w.view.y + w.view.h + pad && b.y + b.h > w.view.y - pad;

export function blast(w: World, at: Box, big = false) {
  const size = big ? 64 : 34;
  const c = middle(at);
  w.blasts.push({ x: c.x - size / 2, y: c.y - size / 2, w: size, h: size, t: 0, big });
}

export const hurtbox = (h: Hero): Box => ({ x: h.x + 4, y: h.y + 4, w: h.w - 8, h: h.h - 6 });

export function hurt(w: World, h: Hero) {
  if (h.inv > 0 || h.down > 0 || w.status !== 'play') return;
  h.hp--;
  h.inv = INVULNERABLE;
  if (h.hp <= 0) die(w, h);
  else w.cues.push('hurt');
}
/** Hurts everyone the box touches. */
export function hurtAll(w: World, box: Box) {
  for (const h of standing(w)) if (overlap(hurtbox(h), box)) hurt(w, h);
}
export function die(w: World, h: Hero) {
  if (w.status !== 'play' || h.down > 0) return;
  h.hp = 0;
  blast(w, h, true);
  // With a partner still up, this one is only away for a moment.
  if (standing(w).length > 1) {
    h.down = h.spare-- > 0 ? COMEBACK : DOZE;
    w.cues.push('hurt');
  } else {
    w.status = 'dead';
    w.cues.push('die');
  }
}

// A checkpoint, or the gate, brings a fallen partner straight back with their comebacks.
function rally(h: Hero) {
  h.spare = TWO.spares;
  if (h.down > 0) h.down = STEP;
}

// Whether a ranger may be set down a little to one side of another: in sight, clear of walls
// and with something underfoot.
function room(w: World, x: number, bottom: number, wide: number, high: number) {
  const left = w.map.arena.col * TILE;
  if (w.locked && (x < left || x + wide > left + ARENA * TILE)) return false;
  if (w.scroll >= 0 && x < w.view.x) return false;
  if (x < 0 || x + wide > w.grid.cols * TILE || blocked(w.grid, { x, y: bottom - high, w: wide, h: high })) return false;
  return [x, x + wide - 0.01].every((foot) => {
    const under = cellAt(w.grid, tileOf(foot), tileOf(bottom + 1));
    return solid(under) || under === 'ledge';
  });
}

// Sets one ranger down beside the other.
function bring(w: World, h: Hero, to: Hero, grace: number) {
  const bottom = to.y + to.h;
  const tall = { x: to.x, y: bottom - TALL, w: h.w, h: TALL };
  h.duck = to.duck || blocked(w.grid, tall);
  h.h = h.duck ? LOW : TALL;
  // A length apart, so that both can be seen: carts behind, rangers on foot ahead if there is room.
  h.x = (riding(w) ? [-36] : [40, -40]).map((off) => to.x + off).find((x) => room(w, x, bottom, h.w, h.h)) ?? to.x;
  h.y = bottom - h.h;
  h.vx = h.vy = 0;
  h.ground = to.ground;
  h.drop = h.buffer = 0;
  h.inv = Math.max(h.inv, grace);
}
function comeback(w: World) {
  for (const h of crew(w)) {
    if (h.down <= 0) continue;
    // A great machine leaves nobody standing safe, so in its arena the long wait does not run.
    if (w.locked && h.down > COMEBACK) continue;
    h.down -= STEP;
    if (h.down > 0) continue;
    const to = crew(w).find((other) => other !== h)!;
    // Never into thin air.
    if (!to.ground) h.down = STEP;
    else {
      h.down = 0;
      h.hp = HEARTS;
      bring(w, h, to, 2.5);
      w.cues.push('checkpoint');
    }
  }
}
// The camera goes with whoever is ahead, and brings along anyone it leaves behind.
function together(w: World) {
  if (!w.mate) return;
  const up = standing(w);
  if (up.length < 2) {
    w.leader = w.hero.down > 0 ? 1 : 0;
    return;
  }
  const climb = w.stage.rows > 20;
  const gain = (h: Hero) => (climb ? -(h.y + h.h) : h.x);
  if (gain(up[1 - w.leader]) > gain(up[w.leader]) + 24) w.leader = (1 - w.leader) as 0 | 1;
  const first = up[w.leader],
    other = up[1 - w.leader];
  const lost = other.x + other.w < w.view.x || other.x > w.view.x + w.view.w || other.y > w.view.y + w.view.h;
  if (lost && first.ground) bring(w, other, first, INVULNERABLE);
}

// Where the barrel ends.
export function muzzle(h: Hero) {
  const y = h.y + (h.duck ? 10 : 18);
  return { x: h.x + h.w / 2 + Math.cos(h.aim) * 18, y: y + Math.sin(h.aim) * 18 };
}

function aimFor(h: Hero, pad: GunPad, cart: boolean) {
  if (pad.aim !== null) return pad.aim;
  if (pad.ax || pad.ay) {
    if (pad.ay > 0 && !pad.ax) return h.ground && !pad.lock ? (h.face > 0 ? 0 : Math.PI) : Math.PI / 2;
    return Math.atan2(pad.ay, pad.ax);
  }
  // In the cart, holding back is not turning round.
  const face = cart ? 1 : pad.x ? Math.sign(pad.x) : h.face;
  return face > 0 ? 0 : Math.PI;
}

export const weapons: Record<Weapon, { wait: number; speed: number; power: number; life: number; size: number }> = {
  pebble: { wait: 8, speed: 520, power: 1, life: 1, size: 8 },
  fan: { wait: 18, speed: 440, power: 1, life: 0.9, size: 8 },
  beam: { wait: 20, speed: 760, power: 3, life: 1, size: 10 },
  seeker: { wait: 15, speed: 340, power: 1.5, life: 1.6, size: 10 },
  blaze: { wait: 3, speed: 330, power: 0.55, life: 0.4, size: 16 },
};

function fire(w: World, h: Hero) {
  const gun = weapons[h.weapon];
  h.cool = gun.wait * STEP;
  h.firing = 0.07;
  const from = muzzle(h);
  const spread = h.weapon === 'fan' ? [-0.4, -0.2, 0, 0.2, 0.4] : [0];
  for (const off of spread) {
    const a = h.aim + off + (h.weapon === 'blaze' ? (random(w) - 0.5) * 0.28 : 0);
    w.shots.push({
      x: from.x - gun.size / 2,
      y: from.y - gun.size / 2,
      w: gun.size,
      h: gun.size,
      vx: Math.cos(a) * gun.speed,
      vy: Math.sin(a) * gun.speed,
      kind: h.weapon,
      life: gun.life,
      power: gun.power,
      hit: [],
    });
  }
  w.cues.push('shot-' + h.weapon);
}

const onLedge = (w: World, h: Hero) => {
  const row = tileOf(h.y + h.h + 1);
  let ledge = false;
  for (let col = tileOf(h.x); col <= tileOf(h.x + h.w - 0.01); col++) {
    if (solid(cellAt(w.grid, col, row))) return false;
    if (cellAt(w.grid, col, row) === 'ledge') ledge = true;
  }
  return ledge;
};

function stepHero(w: World, h: Hero, pad: GunPad) {
  const cart = riding(w);
  h.inv = Math.max(0, h.inv - STEP);
  h.cool = Math.max(0, h.cool - STEP);
  h.firing = Math.max(0, h.firing - STEP);
  h.drop = Math.max(0, h.drop - STEP);
  h.coyote = h.ground ? 0.1 : h.coyote - STEP;
  h.buffer = pad.jumped ? 0.13 : h.buffer - STEP;

  // Ducking changes the box, standing again only where there is room.
  const low = pad.duck && h.ground;
  if (low !== h.duck) {
    const height = low ? LOW : TALL;
    const next = { x: h.x, y: h.y + h.h - height, w: h.w, h: height };
    if (low || !blocked(w.grid, next)) {
      h.y = next.y;
      h.h = height;
      h.duck = low;
    }
  }

  // A drop needs a ledge underfoot, and the arena floor holds.
  if (h.ground && !w.locked && (pad.drop || (pad.duck && pad.jumped)) && onLedge(w, h)) {
    h.drop = 0.22;
    h.buffer = 0;
    h.coyote = 0;
  } else if (h.buffer > 0 && h.coyote > 0 && !h.duck) {
    h.vy = -JUMP;
    h.buffer = 0;
    h.coyote = 0;
    h.ground = false;
    w.cues.push('jump');
  }
  // A cart leaps the same however briefly it is asked.
  if (!cart && !pad.jump && h.vy < -200) h.vy = -200;

  let run = h.duck || pad.lock ? 0 : pad.x * RUN;
  if (w.gust > 0) run -= 55;
  if (cart) run = w.stage.ride! + pad.x * CART;
  h.vx = run;
  h.vy = Math.min(FALL, h.vy + GRAVITY * STEP);

  h.aim = aimFor(h, pad, cart);
  // On the ground there is nothing to shoot underfoot.
  if (h.ground && !pad.lock && Math.abs(Math.cos(h.aim)) < 0.1 && Math.sin(h.aim) > 0) h.aim = h.face > 0 ? 0 : Math.PI;
  const lean = Math.cos(h.aim);
  if (Math.abs(lean) > 0.1) h.face = lean > 0 ? 1 : -1;
  else if (pad.x) h.face = pad.x > 0 ? 1 : -1;

  const fell = h.vy;
  move(w.grid, h, STEP, h.drop > 0);
  if (h.ground && fell > 300) w.cues.push('land');

  if (w.locked) {
    const left = w.map.arena.col * TILE;
    h.x = clamp(h.x, left, left + ARENA * TILE - h.w);
  }
  if (pad.fire && h.cool <= 0) fire(w, h);
}

function terrain(w: World) {
  // Bridges count down once touched.
  if (w.map.bridges.size)
    for (const h of standing(w)) {
      if (!h.ground) continue;
      const row = tileOf(h.y + h.h + 1);
      for (let col = tileOf(h.x); col <= tileOf(h.x + h.w - 0.01); col++) {
        const at = row * w.grid.cols + col;
        if (w.map.bridges.has(at) && w.grid.cells[at] === 'ledge' && !w.cracking.some((c) => c.at === at)) {
          w.cracking.push({ at, t: 0.55 });
          w.cues.push('crack');
        }
      }
    }
  for (const c of w.cracking) {
    c.t -= STEP;
    if (c.t <= 0) {
      const col = c.at % w.grid.cols,
        row = Math.floor(c.at / w.grid.cols);
      setCell(w.grid, col, row, '');
      blast(w, { x: col * TILE, y: row * TILE, w: TILE, h: 12 });
      w.cues.push('collapse');
    }
  }
  if (w.cracking.length) w.cracking = w.cracking.filter((c) => c.t > 0);

  for (const h of standing(w)) {
    const box = hurtbox(h);
    for (let col = tileOf(h.x); col <= tileOf(h.x + h.w - 0.01); col++) {
      if (cellAt(w.grid, col, tileOf(h.y + h.h + 1)) === 'spike') hurt(w, h);
      if (cellAt(w.grid, col, tileOf(box.y + box.h - 8)) === 'water') die(w, h);
    }
    if (h.y > w.grid.rows * TILE + 8) die(w, h);
  }
  // Rubble on the rails and beams over them.
  for (const thing of w.map.hazards) hurtAll(w, thing);
}

// Returns whether the shot is spent.
function strike(w: World, s: Shot): boolean {
  const through = s.kind === 'beam';
  for (const f of w.foes) {
    if (!f.awake || f.hp <= 0 || f.kind === 'wave' || !overlap(s, f) || s.hit.includes(f.id)) continue;
    f.hp -= s.power;
    f.flash = 0.1;
    if (f.hp <= 0) {
      blast(w, f, f.kind === 'bomber' || f.kind === 'turret');
      w.cues.push(f.kind === 'crate' ? 'crate' : 'boom');
      if (f.kind === 'crate') w.pickups.push({ ...body(f.x + 2, f.y, 26, 22), vy: -160, weapon: f.weapon! });
    } else w.cues.push('hit');
    if (!through) return true;
    s.hit.push(f.id);
  }
  if (w.boss) return hitBoss(w, w.boss, s);
  return false;
}

function stepShots(w: World) {
  for (const s of w.shots) {
    s.life -= STEP;
    if (s.kind === 'seeker') home(w, s);
    s.x += s.vx * STEP;
    s.y += s.vy * STEP;
    const c = middle(s);
    // Walls stop everything; a lance passes over spikes.
    const wall = cellAt(w.grid, tileOf(c.x), tileOf(c.y));
    if (solid(wall) && !(s.kind === 'beam' && wall === 'spike')) s.life = 0;
    // Nothing is shot from beyond the edge of the screen.
    if (!near(w, s, 8)) s.life = 0;
    if (s.life > 0 && strike(w, s)) s.life = 0;
  }
  if (w.shots.length) w.shots = w.shots.filter((s) => s.life > 0);
}

function home(w: World, s: Shot) {
  const c = middle(s);
  let best: Box | undefined,
    far = 260;
  const weigh = (b: Box) => {
    const to = middle(b);
    const d = Math.hypot(to.x - c.x, to.y - c.y);
    if (d < far && seen(w, b)) {
      far = d;
      best = b;
    }
  };
  for (const f of w.foes) if (f.awake && f.hp > 0 && f.kind !== 'wave') weigh(f);
  if (w.boss) for (const p of targets(w.boss)) weigh(p);
  if (!best) return;
  const to = middle(best);
  const now = Math.atan2(s.vy, s.vx);
  const want = Math.atan2(to.y - c.y, to.x - c.x);
  const turn = Math.atan2(Math.sin(want - now), Math.cos(want - now));
  const a = now + clamp(turn, -0.09, 0.09);
  s.vx = Math.cos(a) * weapons.seeker.speed;
  s.vy = Math.sin(a) * weapons.seeker.speed;
}

export function orb(w: World, x: number, y: number, vx: number, vy: number, pose: Orb['pose'] = 'orb', g = 0, wait = 0) {
  const size = pose === 'flame' ? 18 : 12;
  w.orbs.push({ x: x - size / 2, y: y - size / 2, w: size, h: size, vx, vy, g, pose, life: 5, wait });
}
export const aimAt = (w: World, x: number, y: number) => {
  const h = nearest(w, x, y);
  return Math.atan2(h.y + h.h / 2 - y, h.x + h.w / 2 - x);
};
export function volley(w: World, x: number, y: number, angle: number, speed: number, pose: Orb['pose'] = 'bolt') {
  orb(w, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, pose);
  w.cues.push('eshot');
}

function foeStep(w: World, f: Foe) {
  const h = nearest(w, f.x + f.w / 2, f.y + f.h / 2);
  if (f.kind === 'handcar' && !f.awake) {
    // It waits for someone to pass its mark, then comes up the line behind them.
    if (lead(w).x < f.home) return;
    f.awake = true;
    f.x = w.view.x - f.w;
    w.cues.push('warn');
  }
  if (!f.awake) {
    // Things wake as they come onto the screen.
    if (!near(w, f, f.kind === 'scuttler' ? 0 : -8)) return;
    f.awake = true;
    f.t = 0.5 + (f.id % 5) * 0.12;
  }
  f.flash = Math.max(0, f.flash - STEP);
  f.t -= STEP;
  const toward = h.x + h.w / 2 < f.x + f.w / 2 ? -1 : 1;
  const c = middle(f);
  const inSight = seen(w, f) && Math.hypot(h.x - f.x, h.y - f.y) < 380;
  const fall = () => {
    f.vy = Math.min(FALL, f.vy + GRAVITY * STEP);
    return move(w.grid, f);
  };
  switch (f.kind) {
    case 'scuttler': {
      if (f.ground) {
        if (f.state === 'idle') {
          f.face = toward;
          f.state = 'move';
        }
        f.vx = f.face * 92;
      }
      const hit = fall();
      if (hit.wall && f.ground) f.vy = -360;
      if (hit.wall) f.vx = 0;
      break;
    }
    case 'trooper': {
      f.face = toward;
      f.aim = (Math.round(aimAt(w, c.x, f.y + 14) / (Math.PI / 4)) * Math.PI) / 4;
      f.vx = 0;
      if (f.state === 'aim') {
        if (f.t <= 0) {
          if (inSight) volley(w, c.x + Math.cos(f.aim) * 18, f.y + 16 + Math.sin(f.aim) * 18, f.aim, 185);
          if (--f.left > 0 && inSight) f.t = 0.22;
          else {
            f.state = 'move';
            f.t = 1.6;
          }
        }
      } else {
        // It paces a short beat, never off an edge.
        const ahead = f.x + (toward > 0 ? f.w + 4 : -4);
        if (f.ground && f.state === 'move' && f.t < 1.1 && Math.abs(f.x - f.home) < 72 && Math.abs(h.x - f.x) > 90 && cellAt(w.grid, tileOf(ahead), tileOf(f.y + f.h + 2))) f.vx = toward * 38;
        if (f.t <= 0 && inSight) {
          f.state = 'aim';
          f.t = 0.6;
          f.left = 2;
        }
      }
      fall();
      break;
    }
    case 'turret': {
      const want = aimAt(w, c.x, c.y);
      const turn = Math.atan2(Math.sin(want - f.aim), Math.cos(want - f.aim));
      f.aim += clamp(turn, -0.03, 0.03);
      if (f.t <= 0 && inSight) {
        if (f.state === 'aim') {
          volley(w, c.x + Math.cos(f.aim) * 20, c.y + Math.sin(f.aim) * 20, f.aim, 170, 'orb');
          f.state = 'idle';
          f.t = 1.5;
        } else {
          f.state = 'aim';
          f.t = 0.55;
        }
      }
      break;
    }
    case 'hopper': {
      if (f.ground) {
        f.vx = 0;
        if (f.state !== 'aim') {
          f.state = 'aim';
          f.t = 0.7;
        } else if (f.t <= 0 && inSight) {
          f.face = toward;
          f.vx = toward * 120;
          f.vy = -430;
          f.ground = false;
          f.state = 'move';
        }
      }
      if (fall().wall) f.vx = 0;
      break;
    }
    case 'drone': {
      f.x += -46 * STEP;
      f.y = f.base + Math.sin((w.t + f.id) * 2.6) * 26;
      f.vx = -46;
      f.face = -1;
      if (f.t <= 0 && inSight && f.y + f.h < h.y - 30) {
        volley(w, c.x, f.y + f.h, aimAt(w, c.x, f.y + f.h), 140, 'orb');
        f.t = 2.4;
      }
      break;
    }
    case 'bomber': {
      f.x += f.face * 62 * STEP;
      f.vx = f.face * 62;
      // It circles back over whoever it is after.
      if (f.x < h.x - 120) f.face = 1;
      if (f.x > h.x + 120) f.face = -1;
      if (f.t <= 0 && inSight) {
        const mine = makeFoe(w, 'mine', c.x - 9, f.y + f.h + 18);
        mine.awake = true;
        mine.t = 6;
        w.foes.push(mine);
        f.t = 2.2;
      }
      break;
    }
    case 'mine': {
      f.vy = Math.min(240, f.vy + 500 * STEP);
      move(w.grid, f);
      // Dropped mines go off in the end; laid ones wait.
      if (f.t <= 0 && f.t > -STEP * 1.5 && f.id > w.map.spawns.length) {
        f.hp = 0;
        blast(w, f);
      }
      break;
    }
    case 'handcar':
      // Faster than the cart, and it keeps to the rails, gaps and all.
      f.vx = (w.stage.ride ?? 0) + 70;
      f.face = 1;
      f.x += f.vx * STEP;
      if (w.locked || f.x > w.view.x + w.view.w + 40) f.hp = 0;
      break;
    case 'crate':
      f.y = f.base + Math.sin((w.t + f.id) * 2) * 8;
      f.x = f.home + Math.sin((w.t + f.id) * 0.9) * 28;
      break;
    case 'wave': {
      const first = lead(w);
      if (f.t <= 0 && f.left > 0 && Math.abs(first.x - f.x) < 260) {
        const x = w.view.x + w.view.w - 4;
        if (x > first.x + 120 && x < w.grid.cols * TILE - 32) {
          const bug = makeFoe(w, 'scuttler', x, f.y + f.h);
          bug.awake = true;
          if (!blocked(w.grid, bug)) w.foes.push(bug);
          f.left--;
          f.t = 1.7;
        }
      }
      return;
    }
  }
  if (f.y > w.grid.rows * TILE) f.hp = 0;
  if (f.hp > 0 && f.kind !== 'crate')
    for (const one of standing(w)) {
      if (!overlap(hurtbox(one), f)) continue;
      const spent = f.kind === 'mine' || f.kind === 'scuttler' || f.kind === 'handcar';
      if (spent) {
        f.hp = 0;
        blast(w, f);
      }
      hurt(w, one);
      if (spent) break;
    }
}

function stepOrbs(w: World) {
  for (const o of w.orbs) {
    if (o.wait > 0) {
      o.wait -= STEP;
      continue;
    }
    o.life -= STEP;
    o.vy += o.g * STEP;
    o.x += o.vx * STEP;
    o.y += o.vy * STEP;
    const c = middle(o);
    if (solid(cellAt(w.grid, tileOf(c.x), tileOf(c.y))) && (o.pose === 'orb' || o.pose === 'bolt')) o.life = 0;
    if (!near(w, o, 40)) o.life = 0;
    if (o.life <= 0) continue;
    const core = { x: o.x + 2, y: o.y + 2, w: o.w - 4, h: o.h - 4 };
    const struck = standing(w).find((h) => overlap(hurtbox(h), core));
    if (struck) {
      hurt(w, struck);
      o.life = 0;
    }
  }
  if (w.orbs.length) w.orbs = w.orbs.filter((o) => o.life > 0);
}

// Signal arms over the moving cars, and lightning out of the storm.
function weather(w: World) {
  const h = lead(w);
  const train = w.scroll >= 0 && w.scroll + w.view.w < (w.map.train!.to + 4) * TILE;
  if (train) {
    w.clock -= STEP;
    if (w.clock <= 0 && h.ground) {
      w.clock = 3.4;
      // Level with the car roof she stands on: duck it, or jump it.
      w.girders.push({ x: w.view.x + w.view.w, y: h.y + h.h - 62, w: TILE * 2, h: 30, wait: 0.8 });
      w.cues.push('warn');
    }
  }
  for (const g of w.girders) {
    if (g.wait > 0) {
      g.wait -= STEP;
      g.x = w.view.x + w.view.w;
      continue;
    }
    g.x -= 190 * STEP;
    hurtAll(w, g);
  }
  if (w.girders.length) w.girders = w.girders.filter((g) => g.x + g.w > w.view.x - 40);

  if (w.stage.theme !== 'storm') return;
  w.gust += w.gust > 0 ? -STEP : STEP;
  if (w.gust <= 0 && w.gust > -STEP) {
    // Just ran out, or just due.
    if (w.gust + STEP > 0) w.gust = -4.5;
    else {
      w.gust = 1.3;
      w.cues.push('gust');
    }
  }
  if (!w.locked) {
    w.clock -= STEP;
    if (w.clock <= 0) {
      w.clock = 2.8;
      const up = standing(w);
      const under = up[Math.floor(w.t / 2.8) % up.length];
      const x = clamp(under.x + 12 + (random(w) - 0.35) * 160, w.view.x + 12, w.view.x + w.view.w - 12);
      orb(w, x, Math.max(0, under.y - 260), 0, 520, 'bolt', 0, 0.9);
      w.cues.push('thunder');
    }
  }
}

function progress(w: World) {
  const next = w.map.posts[w.post];
  // A climb counts height gained; everything else counts ground covered.
  if (next && standing(w).some((h) => h.ground && (w.stage.rows > 20 ? h.y + h.h <= feet(next.row) + 4 : h.x + h.w > next.col * TILE))) {
    w.post++;
    for (const h of crew(w)) {
      h.hp = HEARTS;
      rally(h);
    }
    w.cues.push('checkpoint');
  }

  const train = w.map.train;
  if (train && !w.locked) {
    const h = lead(w);
    if (w.scroll < 0 && h.x > train.from * TILE && h.x < train.to * TILE) w.scroll = w.view.x;
    if (w.scroll >= 0) {
      w.ridden += 420 * STEP;
      if (w.scroll + w.view.w < (train.to + 4) * TILE) w.scroll += 42 * STEP;
      else w.scroll = Math.max(w.scroll, Math.min(train.to * TILE, h.x - w.view.w * 0.4));
      for (const one of standing(w)) {
        if (one.x < w.view.x) {
          one.x = w.view.x;
          if (blocked(w.grid, one)) die(w, one);
        }
        // Screen edge ahead, so nobody outruns the train.
        if (w.scroll + w.view.w < (train.to + 4) * TILE) one.x = Math.min(one.x, w.view.x + w.view.w - one.w);
      }
      if (h.x > train.to * TILE) w.scroll = -1;
    }
  }

  const { arena } = w.map;
  const left = arena.col * TILE,
    floor = feet(arena.row);
  const there = w.locked ? undefined : standing(w).find((h) => h.ground && h.x >= left + 40 && h.x < left + ARENA * TILE && h.y + h.h <= floor + 1 && h.y + h.h >= floor - 100);
  if (there) {
    w.locked = true;
    w.scroll = -1;
    // The way back shuts, with both rangers inside it.
    if (w.stage.rows <= 20) for (let row = arena.row - 6; row <= arena.row; row++) setCell(w.grid, arena.col - 1, row, 'block');
    for (const h of standing(w)) if (h !== there && h.x < left) bring(w, h, there, INVULNERABLE);
    for (const h of crew(w)) rally(h);
    w.boss = createBoss(w, w.stage.boss, left, floor);
    w.live = true;
    w.post = w.map.posts.length;
    w.cues.push('gate');
  }
}

export function step(w: World, pad: GunPad = still()) {
  w.cues.length = 0;
  for (const b of w.blasts) b.t += STEP / (b.big ? 0.55 : 0.32);
  if (w.blasts.length) w.blasts = w.blasts.filter((b) => b.t < 1);
  if (w.status !== 'play') return;
  w.t += STEP;
  if (w.hero.down <= 0) stepHero(w, w.hero, pad);
  if (w.mate && w.mate.down <= 0 && w.status === 'play') stepHero(w, w.mate, pad.mate ?? still());
  comeback(w);
  terrain(w);
  progress(w);
  stepShots(w);
  for (const f of w.foes) if (f.hp > 0) foeStep(w, f);
  if (w.boss) stepBoss(w, w.boss);
  stepOrbs(w);
  weather(w);
  for (const p of w.pickups) {
    p.vy = Math.min(300, p.vy + 700 * STEP);
    move(w.grid, p);
    const taker = standing(w).find((h) => overlap(h, p));
    if (taker) {
      taker.weapon = p.weapon;
      w.cues.push('pickup');
      p.y = Infinity;
    }
  }
  if (w.pickups.length) w.pickups = w.pickups.filter((p) => p.y < w.grid.rows * TILE);
  if (w.foes.some((f) => f.hp <= 0)) w.foes = w.foes.filter((f) => f.hp > 0);
  look(w);
  together(w);
}
