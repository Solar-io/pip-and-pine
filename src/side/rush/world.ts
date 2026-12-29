// Momentum physics on curved ground. A runner carries one speed along the surface; hills add
// to it and take it away. In the air it is an ordinary arc. Nothing here knows the screen.
import { STEP } from '../physics';
import { bossStep, newBoss, type Boss } from './boss';
import { surface, type FoeKind, type Level, type Point } from './level';

export const HERO_W = 20,
  TALL = 36,
  BALL = 24;
export const RUN_MAX = 420,
  TOP = 900,
  JUMP = 440,
  GRAVITY = 900,
  AIR = 14, // seconds of breath
  DASH = 540; // the weakest charged dash
const ACCEL = 380,
  BRAKE = 900,
  FRICTION = 420,
  ROLL_FRICTION = 110,
  SLOPE = 800,
  SLOPE_ROLL = 1000,
  AIR_ACCEL = 360,
  LOOP_G = 380;

export interface Hero {
  x: number; // centre
  y: number; // feet
  vx: number;
  vy: number;
  gsp: number; // speed along the ground
  angle: number;
  ground: boolean;
  track: number;
  face: 1 | -1;
  roll: boolean;
  ball: boolean; // curled from a jump
  jumping: boolean; // releasing now cuts the jump short
  charge: number; // -1 when not winding up, else 0..1
  lock: number; // seconds without steering
  hurt: boolean; // knocked back until landing
  inv: number;
  air: number;
  shield: boolean;
  swim: boolean;
  spin: number;
  loop: { i: number; phi: number; v: number; dir: 1 | -1; back: boolean } | null;
  skip: number; // a loop just left, not to be entered again at once
}
export interface Foe extends Point {
  kind: FoeKind;
  range: number;
  home: Point;
  face: 1 | -1;
  vy: number;
  t: number;
  alive: boolean;
}
export interface Loose extends Point {
  vx: number;
  vy: number;
  t: number;
}
// Help that has been earned by struggling. It outlives a fall, and is never offered to
// someone who only holds right.
export interface Aid {
  falls: number[]; // where each was
  bridges: number[]; // pits now planked over
  lifts: number[]; // sluices with springs set out
  slips: number[]; // loops fallen out of, one entry each time
}
export const noAid = (): Aid => ({ falls: [], bridges: [], lifts: [], slips: [] });
export const PATIENCE = 4, // seconds in a basin before the springs come out
  MERCY = 12; // and before they work by themselves, for someone who never pulls down

export interface World {
  aid: Aid;
  tried: boolean; // something other than pushing right, this life
  stuck: number; // seconds spent in the basin ahead
  lift: number; // cooldown of the rescue springs
  armed: boolean; // the thumb has been pulled down since the springs came out
  helped: boolean; // some help has been in play: the act card says so

  level: Level;
  hero: Hero;
  ticks: number; // the act's clock
  t: number;
  pearls: number;
  got: boolean[]; // level pearls taken
  big: number; // bit per big pearl
  shields: boolean[];
  bubbles: number[]; // seconds until each is back
  squash: number[]; // per spring
  foes: Foe[];
  loose: Loose[];
  used: number[]; // per gadget: a clam's snap, counting down
  sink: number[]; // per track: how long since a lily was first stood on; 0 while it floats
  jumpHeld: boolean;
  poofs: (Point & { age: number })[];
  boss?: Boss;
  post: number;
  status: 'play' | 'dead' | 'clear';
  cues: string[];
}
export interface Pad {
  x: number; // -1 to 1
  y: number; // 1 is down
  jump: boolean;
  jumped: boolean;
}
export const idle = (): Pad => ({ x: 0, y: 0, jump: false, jumped: false });

export const FOE_SIZE: Record<FoeKind, [number, number]> = { crab: [32, 24], gull: [36, 24], frog: [30, 28], puffer: [32, 32] };
export const spiky = (f: Foe) => f.kind === 'puffer' && f.t % 3.2 > 1.6;

export const SINKS = 1, // seconds from first footfall to gone
  SURFACES = 4; // and until it is back
export const gone = (w: Pick<World, 'sink'>, i: number) => w.sink[i] >= SINKS;
// Up and safe, rattling, down and hurting; each a little out of step with the one before.
export function stamp(t: number, i: number): { pose: 'up' | 'warn' | 'down'; age: number } {
  const at = (t + i * 0.9) % 2.8;
  return at < 1.8 ? { pose: 'up', age: at / 1.8 } : at < 2.3 ? { pose: 'warn', age: (at - 1.8) / 0.5 } : { pose: 'down', age: (at - 2.3) / 0.5 };
}
const within = (level: Level, kind: 'wind' | 'moon', x: number, y: number) => level.gadgets.some((g) => g.kind === kind && x > g.x && x < g.x + g.w && y > g.y && y < g.y + g.h);

const planks = (p: Level['pits'][number]) => {
  const n = Math.ceil((p.to - p.from) / 16);
  return { points: Array.from({ length: n + 1 }, (_, i) => ({ x: p.from + ((p.to - p.from) * i) / n, y: p.y + ((p.end - p.y) * i) / n })), floor: p.y, kind: 'ledge' as const };
};

export function createWorld(base: Level, from: { post?: number; ticks?: number; big?: number; aid?: Aid } = {}): World {
  const aid = structuredClone(from.aid ?? noAid());
  const level = aid.bridges.length ? { ...base, tracks: [...base.tracks, ...aid.bridges.map((i) => planks(base.pits[i]))] } : base;
  const post = Math.min(from.post ?? 0, level.posts.length - 1);
  const at = level.posts[post];
  const hero: Hero = {
    x: at.x, y: at.y, vx: 0, vy: 0, gsp: 0, angle: 0, ground: false, track: 0, face: 1,
    roll: false, ball: false, jumping: false, charge: -1, lock: 0, hurt: false, inv: 0, air: AIR,
    shield: false, swim: false, spin: 0, loop: null, skip: -1,
  };
  // Three falls short of the next post: a bubble to see him through.
  const bubble = aid.falls.filter((x) => x > at.x && x < (level.posts[post + 1]?.x ?? Infinity)).length >= 3;
  hero.shield = bubble;
  level.tracks.forEach((track, i) => {
    const s = surface(track, at.x);
    if (s && Math.abs(s.y - at.y) < 1) {
      hero.ground = true;
      hero.track = i;
    }
  });
  const boss = level.boss && newBoss(level.boss, aid.falls.filter((x) => x > level.boss!.left).length);
  return {
    level, hero, post, aid,
    tried: false,
    stuck: 0,
    lift: 0,
    armed: false,
    helped: bubble || aid.bridges.length > 0 || !!boss?.ease,
    ticks: from.ticks ?? 0,
    t: 0,
    pearls: 0,
    got: level.pearls.map(() => false),
    big: from.big ?? 0,
    shields: level.shields.map(() => false),
    bubbles: level.bubbles.map(() => 0),
    squash: level.springs.map(() => 0),
    foes: level.foes.map((f) => ({ ...f, home: { x: f.x, y: f.y }, face: -1, vy: 0, t: 0, alive: true })),
    loose: [],
    used: level.gadgets.map(() => 0),
    sink: level.tracks.map(() => 0),
    jumpHeld: false,
    poofs: [],
    boss,
    status: 'play',
    cues: [],
  };
}

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
export const height = (h: Hero) => (h.roll || h.ball || h.charge >= 0 || h.loop ? BALL : TALL);
export const hits = (h: Hero, x: number, y: number, w: number, tall: number) =>
  h.x + HERO_W / 2 > x && h.x - HERO_W / 2 < x + w && h.y > y && h.y - height(h) < y + tall;

export function die(w: World) {
  if (w.status !== 'play') return;
  w.status = 'dead';
  w.cues.push('die');
  if (!w.tried) return;
  const x = w.hero.x;
  w.aid.falls.push(x);
  const pit = w.level.pits.findIndex((p) => x > p.from - 20 && x < p.to + 20);
  if (pit < 0 || w.aid.bridges.includes(pit)) return;
  const { from, to } = w.level.pits[pit];
  if (w.aid.falls.filter((f) => f > from - 20 && f < to + 20).length >= 2) w.aid.bridges.push(pit);
}

export function hurt(w: World, from: number) {
  const h = w.hero;
  if (h.inv > 0 || w.status !== 'play') return;
  if (h.shield) h.shield = false;
  else if (w.pearls) {
    // They scatter; what you can catch again is yours.
    const n = Math.min(w.pearls, 20);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.12 + (0.76 * i) / Math.max(1, n - 1));
      const power = i % 2 ? 240 : 340;
      w.loose.push({ x: h.x, y: h.y - 18, vx: Math.cos(a) * power, vy: Math.sin(a) * power, t: 0 });
    }
    w.pearls = 0;
    w.cues.push('scatter');
  } else return die(w);
  w.cues.push('hurt');
  h.inv = 2;
  h.hurt = true;
  h.ground = h.roll = h.ball = h.jumping = false;
  h.loop = null;
  h.charge = -1;
  h.vx = (h.x < from ? -1 : 1) * 160;
  h.vy = -300;
}

function launch(h: Hero, vx: number, vy: number) {
  h.ground = false;
  h.charge = -1;
  h.vx = vx;
  h.vy = vy;
}

function jump(w: World, push: number) {
  const h = w.hero;
  const power = h.swim ? 300 : JUMP;
  const s = Math.sin(h.angle),
    c = Math.cos(h.angle);
  // A slope's kick never throws him backwards against his own push.
  let vx = h.gsp * c + power * s;
  if (push && vx * push < 0) vx = Math.max(0, h.gsp * c * push) * push;
  launch(h, vx, h.gsp * s - power * c);
  h.ball = h.jumping = true;
  h.roll = false;
  w.cues.push(h.swim ? 'swim' : 'jump');
}

// A wall is the face of higher ground: it stops a runner whose feet are well below its top.
function wall(level: Level, x: number, feet: number, own: number) {
  return level.tracks.some((track, i) => {
    if (i === own || track.kind !== 'ground') return false;
    const s = surface(track, x);
    return !!s && s.y < feet - 14 && track.floor > feet - TALL;
  });
}

function enterLoop(w: World, to: number) {
  const h = w.hero;
  const i = w.level.loops.findIndex((l) => (h.x - l.x) * (to - l.x) <= 0 && to !== h.x && Math.abs(h.y - l.y - l.r) < 10);
  if (i < 0 || i === h.skip) return false;
  const dir = to > h.x ? 1 : -1;
  // Twice thrown back is lesson enough: the third go carries him round.
  const eased = w.tried && w.aid.slips.filter((s) => s === i).length >= 2;
  w.helped ||= eased && Math.abs(h.gsp) < 460;
  h.loop = { i, phi: 0, v: Math.max(Math.abs(h.gsp), eased ? 460 : 0), dir, back: false };
  h.x = w.level.loops[i].x;
  h.charge = -1;
  w.cues.push('loop');
  return true;
}

function loopStep(w: World) {
  const h = w.hero,
    run = h.loop!,
    loop = w.level.loops[run.i];
  if (run.back) {
    // Lost the top: drop back the way you came.
    run.v = Math.min(420, run.v + 700 * STEP);
    run.phi -= (run.v / loop.r) * STEP;
  } else {
    run.v -= LOOP_G * Math.sin(run.phi) * STEP;
    run.phi += (run.v / loop.r) * STEP;
    const up = -Math.cos(run.phi);
    if (up > 0 && run.phi < Math.PI * 1.5 && run.v * run.v < 0.6 * LOOP_G * loop.r * up) {
      run.back = true;
      run.v = 120;
      w.aid.slips.push(run.i);
      w.cues.push('slip');
    }
  }
  // Too slow even to reach the side: roll back down the way a hill would have it.
  if (!run.back && run.v <= 0) {
    w.aid.slips.push(run.i);
    run.back = true;
    run.v = -run.v;
  }
  const done = run.phi >= Math.PI * 2,
    out = run.back && run.phi <= 0;
  if (done || out) {
    const speed = Math.abs(run.v);
    h.gsp = run.dir * (done ? speed : -Math.min(speed, 300));
    h.x = loop.x + Math.sign(h.gsp) * 2;
    h.y = loop.y + loop.r;
    h.angle = 0;
    h.skip = run.i;
    if (out) h.lock = 0.25;
    h.loop = null;
    return;
  }
  h.x = loop.x + run.dir * loop.r * Math.sin(run.phi);
  h.y = loop.y + loop.r * Math.cos(run.phi);
  h.angle = -run.dir * run.phi;
  h.gsp = run.dir * (run.back ? -run.v : run.v);
  h.spin += (run.v / 12) * STEP;
}

// Past act 1 a sluice is silted and wet: borrowed speed drains away in it and the climb out
// gives no footing to jump from, so only a charged dash (or the springs) gets Pim up.
const silted = (w: World) => !freeLift(w.level) && w.level.sluices.some((s) => w.hero.x > s.from && w.hero.x < s.to);
const drain = (v: number) => (Math.abs(v) > RUN_MAX ? Math.sign(v) * Math.max(RUN_MAX, Math.abs(v) - BRAKE * STEP) : v);

function groundStep(w: World, pad: Pad) {
  const h = w.hero;
  const dir = h.lock > 0 ? 0 : Math.sign(pad.x);
  const down = pad.y > 0 && h.lock <= 0;
  const water = h.swim ? 0.45 : 1;
  const basin = w.level.sluices.some((s) => h.x > s.from && h.x < s.to);
  if (h.charge >= 0) {
    if (dir) h.face = dir as 1 | -1;
    if (down) {
      if (pad.jumped) w.cues.push('charge');
      h.charge = Math.min(1, h.charge + STEP / 0.6 + (pad.jumped ? 0.25 : 0));
      h.gsp = 0;
      return;
    }
    h.gsp = h.face * (DASH + 300 * h.charge) * (h.swim ? 0.6 : 1);
    h.charge = -1;
    h.roll = true;
    w.cues.push('dash');
  } else if (down && (basin || Math.abs(h.gsp) < 40 && Math.abs(h.angle) < 0.3)) {
    // In a basin he winds up wherever he stands, slope and all, and always toward the way out.
    if (basin) h.face = 1;
    h.charge = 0;
    h.gsp = 0;
    h.roll = false;
    w.cues.push('charge');
    return;
  } else if (down && !h.roll) {
    h.roll = true;
    w.cues.push('roll');
  }
  if (dir && (Math.abs(h.gsp) < 30 || Math.sign(h.gsp) === dir)) h.face = dir as 1 | -1;
  const slope = Math.sin(h.angle);
  if (h.roll) {
    const drag = (ROLL_FRICTION + (dir && h.gsp * dir < 0 ? 400 : 0)) * STEP;
    h.gsp -= Math.sign(h.gsp) * Math.min(Math.abs(h.gsp), drag);
    if (Math.abs(h.gsp) < 25 && Math.abs(h.angle) < 0.2) h.roll = false;
  } else if (dir) {
    const max = RUN_MAX * (h.swim ? 0.55 : 1);
    if (h.gsp * dir < 0) h.gsp += dir * BRAKE * STEP;
    else if (Math.abs(h.gsp) < max) {
      // Legs do nothing against a steep bank.
      const steep = slope * dir < -0.64 && !h.swim;
      if (!steep) h.gsp = dir * Math.min(max, Math.abs(h.gsp) + ACCEL * STEP);
    } else if (h.swim) h.gsp *= 0.96;
  } else {
    // Coasting downhill at speed keeps most of it.
    const grip = slope * h.gsp > 0 && Math.abs(h.gsp) > 60 ? 0.3 : 1;
    h.gsp -= Math.sign(h.gsp) * Math.min(Math.abs(h.gsp), FRICTION * grip * STEP);
  }
  const downhill = slope * h.gsp > 0;
  h.gsp += (h.roll && downhill ? SLOPE_ROLL : SLOPE) * water * slope * STEP;
  h.gsp = clamp(h.gsp, -TOP, TOP);
  if (gone(w, h.track)) return launch(h, h.gsp, 0);
  if (Math.abs(h.angle) > 0.75 && Math.abs(h.gsp) < 60) h.lock = 0.3;
  const bog = silted(w);
  if (bog && !h.roll) h.gsp = drain(h.gsp);
  if (pad.jumped && !(bog && Math.abs(h.angle) > 0.2)) return jump(w, dir);

  const distance = h.gsp * STEP;
  const parts = Math.max(1, Math.ceil(Math.abs(distance) / 4));
  for (let k = 0; k < parts; k++) {
    const dx = (distance / parts) * Math.cos(h.angle);
    if (!dx) break;
    const to = h.x + dx;
    if (enterLoop(w, to)) return;
    if (wall(w.level, to, h.y, h.track)) {
      h.gsp = 0;
      h.roll = false;
      break;
    }
    let s = surface(w.level.tracks[h.track], to);
    if (s) {
      // A lip that bends sharply away throws a fast runner clear.
      if ((s.angle - h.angle) * Math.sign(dx) > 0.35 && Math.abs(h.gsp) > 200) {
        launch(h, h.gsp * Math.cos(h.angle), h.gsp * Math.sin(h.angle));
        h.x = to;
        return;
      }
    } else {
      const next = w.level.tracks.findIndex((track, i) => {
        if (gone(w, i)) return false;
        const there = surface(track, to);
        return !!there && Math.abs(there.y - h.y) < 12;
      });
      if (next < 0) {
        launch(h, h.gsp * Math.cos(h.angle), h.gsp * Math.sin(h.angle));
        h.x = to;
        return;
      }
      h.track = next;
      s = surface(w.level.tracks[next], to)!;
    }
    h.x = to;
    h.y = s.y;
    h.angle = s.angle;
  }
  h.spin += (Math.abs(h.gsp) / 14) * STEP;
}

function airStep(w: World, pad: Pad) {
  const h = w.hero;
  const dir = h.hurt ? 0 : Math.sign(pad.x);
  if (h.jumping && !pad.jump && h.vy < -300) {
    h.vy = -300;
    h.jumping = false;
  }
  const cap = h.swim ? 220 : RUN_MAX;
  if (dir) {
    h.face = dir as 1 | -1;
    if (h.vx * dir < cap) h.vx = dir * Math.min(cap, h.vx * dir + AIR_ACCEL * STEP);
  }
  if (h.swim) {
    if (pad.jumped && !h.hurt) {
      h.vy = -260;
      h.ball = true;
      h.jumping = false;
      w.cues.push('swim');
    }
    h.vx = clamp(h.vx, -260, 260);
    h.vy = clamp(h.vy + 320 * STEP, -300, 180);
  } else h.vy = Math.min(TOP, h.vy + GRAVITY * (within(w.level, 'moon', h.x, h.y) ? 0.42 : 1) * STEP);
  // The wind takes the fall out of him and lifts.
  if (!h.hurt && within(w.level, 'wind', h.x, h.y)) h.vy = Math.max(Math.min(h.vy, -260), h.vy - 2400 * STEP);
  if (!h.roll && silted(w)) h.vx = drain(h.vx);
  h.spin += 9 * STEP;

  const parts = Math.max(1, Math.ceil((Math.max(Math.abs(h.vx), Math.abs(h.vy)) * STEP) / 4));
  for (let k = 0; k < parts; k++) {
    let x = h.x + (h.vx * STEP) / parts;
    const y = h.y + (h.vy * STEP) / parts;
    // A loop is a structure: you cannot hop through the middle of it.
    if (w.level.loops.some((l, i) => i !== h.skip && (h.x - l.x) * (x - l.x) < 0 && y > l.y - l.r && y < l.y + l.r - 2)) {
      h.vx *= -0.3;
      x = h.x;
    }
    for (let i = 0; i < w.level.tracks.length; i++) {
      const track = w.level.tracks[i];
      const s = surface(track, x);
      if (!s || y < s.y || gone(w, i)) continue;
      const before = surface(track, h.x)?.y ?? s.y;
      if (h.y <= before + 2) {
        // Only when closing on the surface: a jump up a bank is not caught by it at once.
        if (h.vy - h.vx * Math.tan(s.angle) < 0) continue;
        h.x = x;
        h.y = s.y;
        h.angle = s.angle;
        h.track = i;
        h.ground = true;
        h.gsp = clamp(h.vx * Math.cos(s.angle) + h.vy * Math.sin(s.angle), -TOP, TOP);
        h.ball = h.jumping = h.hurt = false;
        h.roll = pad.y > 0 && Math.abs(h.gsp) > 40;
        w.cues.push('land');
        return;
      }
      if (track.kind === 'ground' && y - TALL < track.floor) {
        h.vx = 0;
        x = h.x;
      }
    }
    h.x = x;
    h.y = y;
  }
  h.angle *= 0.85;
}

const wet = (level: Level, x: number, y: number) => level.water.some((a) => x > a.x && x < a.x + a.w && y > a.y && y < a.y + a.h + 40);

// Long enough in a basin, having tried: springs come out at the foot of the climb. In the
// first act they carry whoever reaches them; after that lesson they want one pull down of the
// thumb, so tapping alone gets no further. No timing, no aim.
export const freeLift = (level: Level) => level.id === 'lagoon';
function rescue(w: World, pad: Pad) {
  const h = w.hero;
  w.lift = Math.max(0, w.lift - STEP);
  // Up and out: the wait, and the hint that goes with it, are over.
  const last = w.level.sluices.filter((s) => h.x > s.from).at(-1);
  if (last && h.x >= last.to) {
    w.stuck = 0;
    w.armed = false;
  }
  w.level.sluices.forEach((s, i) => {
    if (h.x <= s.from || h.x >= s.to || h.y < s.floor - 280) return;
    w.stuck += STEP;
    if (!w.aid.lifts.includes(i)) {
      if (w.stuck < PATIENCE || !w.tried) return;
      w.aid.lifts.push(i);
      w.cues.push('shield');
    }
    w.armed ||= pad.y > 0;
    if (!w.armed && !freeLift(w.level) && w.stuck < MERCY) return;
    // A whole stretch, in the air or out of it: no hop can miss them.
    if (w.lift > 0 || h.x < s.from + LIFT_AT || h.x > s.from + LIFT_AT + 180 || h.y < s.floor - 140) return;
    // Only a ride counts as help: a dash up with the springs out is his own.
    w.helped = true;
    launch(h, 350, -790);
    h.ball = h.roll = h.jumping = h.hurt = false;
    w.lift = 0.6;
    w.stuck = 0;
    w.armed = false;
    w.cues.push('spring');
  });
}
export const LIFT_AT = 440;

function things(w: World) {
  const h = w.hero,
    level = w.level;
  const attacking = h.roll || h.ball || h.charge >= 0 || !!h.loop;
  level.pearls.forEach((p, i) => {
    if (!w.got[i] && hits(h, p.x - 11, p.y - 11, 22, 22)) {
      w.got[i] = true;
      w.pearls++;
      w.cues.push('pearl');
    }
  });
  level.big.forEach((p, i) => {
    if (!(w.big & (1 << i)) && hits(h, p.x - 16, p.y - 16, 32, 32)) {
      w.big |= 1 << i;
      w.cues.push('big');
    }
  });
  level.shields.forEach((p, i) => {
    if (!w.shields[i] && hits(h, p.x - 16, p.y - 16, 32, 32)) {
      w.shields[i] = h.shield = true;
      w.cues.push('shield');
    }
  });
  level.bubbles.forEach((p, i) => {
    if (w.bubbles[i] > 0) w.bubbles[i] -= STEP;
    else if (h.swim && hits(h, p.x - 16, p.y - 16, 32, 32)) {
      w.bubbles[i] = 3;
      h.air = AIR;
      w.cues.push('bubble');
    }
  });
  level.springs.forEach((s, i) => {
    w.squash[i] = Math.max(0, w.squash[i] - STEP);
    if (w.squash[i] > 0 || h.loop || !hits(h, s.x - 16, s.y - 20, 32, 20)) return;
    const up = Math.abs(Math.cos(s.angle)) < 0.01;
    launch(h, up ? (h.ground ? h.gsp : h.vx) : Math.cos(s.angle) * s.power, Math.sin(s.angle) * s.power);
    h.ball = h.roll = h.jumping = h.hurt = false;
    w.squash[i] = 0.3;
    w.cues.push('spring');
  });
  for (const b of level.boosters)
    if (h.ground && !h.loop && hits(h, b.x - 24, b.y - 16, 48, 17) && h.gsp * b.face < 700) {
      h.gsp = b.face * 700;
      h.face = b.face;
      h.charge = -1;
      w.cues.push('boost');
    }
  level.gadgets.forEach((g, i) => {
    w.used[i] = Math.max(0, w.used[i] - STEP);
    if (g.kind === 'clam') {
      // Anything but the way up sends him up.
      if (w.used[i] > 0 || h.loop || h.hurt || (!h.ground && h.vy < 0) || !hits(h, g.x, g.y, g.w, g.h)) return;
      launch(h, h.ground ? h.gsp : h.vx, w.jumpHeld ? -720 : -560);
      h.ball = true;
      h.roll = h.jumping = false;
      w.used[i] = 0.3;
      w.cues.push('spring');
    } else if (g.kind === 'stamper') {
      const { pose, age } = stamp(w.t, i);
      if (pose === 'down' && age < STEP * 2 && Math.abs(g.x - h.x) < 500) w.cues.push('stamp');
      if (pose === 'down' && hits(h, g.x, g.y, g.w, g.h)) hurt(w, g.x + g.w / 2);
    }
  });
  level.tracks.forEach((track, i) => {
    if (track.kind !== 'lily') return;
    if (w.sink[i]) w.sink[i] = w.sink[i] + STEP < SURFACES ? w.sink[i] + STEP : 0;
    else if (h.ground && h.track === i) {
      w.sink[i] = STEP;
      w.cues.push('sink');
    }
  });
  for (const t of level.thorns) if (hits(h, t.x - t.w / 2 + 3, t.y - 18, t.w - 6, 18)) hurt(w, t.x);
  for (const f of w.foes) {
    if (!f.alive || Math.abs(f.home.x - h.x) > 900) continue;
    f.t += STEP;
    if (f.kind === 'crab' || f.kind === 'gull') {
      f.x += f.face * (f.kind === 'crab' ? 40 : 70) * STEP;
      if (Math.abs(f.x - f.home.x) > f.range) {
        f.face = f.x > f.home.x ? -1 : 1;
        f.x = f.home.x - f.face * f.range;
      }
      if (f.kind === 'gull') f.y = f.home.y + Math.sin(f.t * 2) * 18;
    } else if (f.kind === 'frog') {
      if (f.y >= f.home.y && f.t % 2 < STEP) f.vy = -380;
      f.vy += GRAVITY * STEP;
      f.y = Math.min(f.home.y, f.y + f.vy * STEP);
      if (f.y >= f.home.y) f.vy = 0;
      f.face = h.x < f.x ? -1 : 1;
    } else f.y = f.home.y + Math.sin(f.t * 1.5) * 6;
    const [wide, tall] = FOE_SIZE[f.kind];
    if (!hits(h, f.x - wide / 2 + 2, f.y - tall + 2, wide - 4, tall - 4)) continue;
    if (attacking && !spiky(f)) {
      f.alive = false;
      w.poofs.push({ x: f.x, y: f.y - tall / 2, age: 0 });
      if (!h.ground && !h.loop && h.vy > 0) h.vy = -Math.min(360, Math.max(240, h.vy));
      w.cues.push('pop');
    } else hurt(w, f.x);
  }
  for (const p of w.loose) {
    p.t += STEP;
    p.vy += 600 * STEP;
    const y = p.y + p.vy * STEP;
    p.x += p.vx * STEP;
    if (p.vy > 0)
      for (const track of level.tracks) {
        if (track.kind === 'lily') continue;
        const s = surface(track, p.x);
        if (s && p.y <= s.y - 6 && y >= s.y - 9) {
          p.vy *= -0.7;
          break;
        }
      }
    p.y += p.vy * STEP;
    if (p.t > 0.7 && p.t < 4 && hits(h, p.x - 11, p.y - 11, 22, 22)) {
      p.t = 9;
      w.pearls++;
      w.cues.push('pearl');
    }
  }
  w.loose = w.loose.filter((p) => p.t < 4);
  for (const p of w.poofs) p.age += STEP * 3;
  w.poofs = w.poofs.filter((p) => p.age < 1);
}

export function step(w: World, pad: Pad) {
  w.cues = [];
  if (w.status !== 'play') return;
  const h = w.hero,
    level = w.level;
  w.t += STEP;
  w.ticks++;
  w.jumpHeld = pad.jump;
  w.tried ||= pad.jumped || pad.y > 0 || pad.x < 0;
  h.inv = Math.max(0, h.inv - STEP);
  h.lock = Math.max(0, h.lock - STEP);
  if (h.skip >= 0 && Math.abs(h.x - level.loops[h.skip].x) > 8) h.skip = -1;
  // Once in, he stays a swimmer until well clear, or the surface would catch him for ever.
  const swim = wet(level, h.x, h.y - 16 + (h.swim ? 18 : 0));
  if (swim !== h.swim) {
    w.cues.push('splash');
    h.swim = swim;
    if (swim) {
      h.vx *= 0.8;
      h.vy *= 0.35;
      h.gsp *= 0.8;
    } else if (!h.ground && h.vy < 0) h.vy = Math.min(h.vy, -340); // a leap out of the water
  }
  if (h.swim) {
    const breath = Math.ceil(h.air);
    h.air -= STEP;
    if (h.air < 5 && Math.ceil(h.air) !== breath) w.cues.push('breath');
    if (h.air <= 0) return die(w);
  } else h.air = AIR;

  if (h.loop) loopStep(w);
  else if (h.ground) groundStep(w, pad);
  else airStep(w, pad);

  const boss = w.boss;
  if (boss && boss.state !== 'wait' && boss.state !== 'dead') {
    // The deck is walled until the machine gives up.
    const x = clamp(h.x, boss.arena.left + 12, boss.arena.right - 12);
    if (x !== h.x) {
      h.x = x;
      h.gsp = h.vx = 0;
      h.roll = false;
    }
  }
  if (h.x < 12) {
    h.x = 12;
    h.gsp = h.vx = 0;
  }
  rescue(w, pad);
  things(w);
  if (boss) bossStep(w, boss);
  while (w.post + 1 < level.posts.length && h.x >= level.posts[w.post + 1].x) {
    w.post++;
    w.cues.push('checkpoint');
  }
  // A fall into a pit is over soon after the far lip is out of reach.
  const pit = !h.ground && level.pits.find((p) => h.x > p.from - 20 && h.x < p.to + 20);
  if (h.y - TALL > level.bottom || (pit && h.y > Math.max(pit.y, pit.end) + 190)) die(w);
  if (w.status === 'play' && h.x >= level.goal.x && (!boss || boss.state === 'dead')) {
    w.status = 'clear';
    w.cues.push('goal');
  }
}
