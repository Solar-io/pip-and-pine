// The race: 60 Hz, deterministic. All chance comes from `seed`.
import type { CarId, Cue, Pad, PlaceId, Race, Racer, Vehicle } from './contract';
import { CARS } from './cars';
import { at, LANE, shortcutX } from './geometry';
import { TRACKS } from './tracks';
import { stock, type EventDef, type Levels } from './events';

export const STEP = 1 / 60;
export const COUNTDOWN = 3;
const WALL = 1.1; // half a car inside the barrier
const CAR_LENGTH = 4.4;
const CAR_WIDTH = 2.2;
const GRAVITY = 22;
// The police: how often a race has any, how long the siren runs before the
// lunge (the last `draw` of it spent coming up alongside), how long the lunge
// lasts (the time there is to get out of the way), and where it starts from.
// The camera sees next to nothing behind your car, least of all on a phone, so
// it pulls `ahead` of its target and cuts in from there.
export const POLICE = { any: 0.45, twice: 0.25, long: 4000, after: 15, clear: 700, chase: 6, you: 0.35, draw: 1.3, ram: 1.2, wreck: 2.5, back: 140, near: 8, ahead: 3.5, beside: 3.2 };

// How kind each place is to clumsy thumbs: the share of a bend's push that the
// car steers out by itself, how square a hit must be to wreck (metres off
// centre), seconds lost tumbling, how long the leaders will wait, the speed
// kept after clipping traffic, and the closing speed at which catching one up
// from behind wrecks too (oncoming always can), how hard rivals shove, and
// how freely nitro comes (and how much gathers just from working the wheel), the
// share of oncoming traffic, and the spread of the five rivals' pace, as shares
// of the quickest one's.
const MERCY: Record<PlaceId, { assist: number; square: number; tumble: number; patience: number; graze: number; rear: number; shove: number; fill: number; trickle: number; oncoming: number; field: number[]; hits: number }> = {
  harbor: { assist: 0.3, square: 1.1, tumble: 1.1, patience: 0.12, graze: 0.93, rear: 36, shove: 0.4, fill: 1.7, trickle: 0.05, oncoming: 0.2, field: [1, 0.965, 0.93, 0.905, 0.885], hits: 2 },
  mesa: { assist: 0.3, square: 1.3, tumble: 1.4, patience: 0.08, graze: 0.89, rear: 30, shove: 0.6, fill: 1.4, trickle: 0.025, oncoming: 0.3, field: [1, 0.975, 0.945, 0.92, 0.9], hits: 3 },
  lantern: { assist: 0.2, square: 1.4, tumble: 1.5, patience: 0.06, graze: 0.87, rear: 24, shove: 0.75, fill: 1.2, trickle: 0.012, oncoming: 0.32, field: [1, 0.983, 0.966, 0.948, 0.93], hits: 3 },
  glacier: { assist: 0.12, square: 1.5, tumble: 1.7, patience: 0.05, graze: 0.85, rear: 20, shove: 0.9, fill: 1.05, trickle: 0, oncoming: 0.35, field: [1, 0.983, 0.966, 0.948, 0.93], hits: 4 },
  ember: { assist: 0.08, square: 1.6, tumble: 1.8, patience: 0.04, graze: 0.83, rear: 18, shove: 1, fill: 1, trickle: 0, oncoming: 0.35, field: [1, 0.983, 0.966, 0.948, 0.93], hits: 4 },
};

export interface Handling {
  top: number; // m/s
  accel: number;
  steer: number; // sideways m/s at full lock
  push: number; // how hard a bend throws the car outward
  fill: number; // nitro gathered
  burn: number; // extra top speed on nitro, as a fraction
  weight: number;
}
export function handling(car: CarId, levels: Levels = stock()): Handling {
  const s = CARS[car].stats;
  const speed = s.speed + levels.speed, accel = s.accel + levels.accel, grip = s.grip + levels.grip, nitro = s.nitro + levels.nitro;
  return {
    top: 37 + 2 * speed,
    accel: 7 + 1.4 * accel,
    steer: 9 + 0.45 * grip,
    push: 0.64 - 0.013 * grip,
    fill: 0.75 + 0.06 * nitro,
    burn: 0.2 + 0.01 * nitro,
    weight: CARS[car].weight ?? 1,
  };
}

// `dents` counts the hits a rival has taken from you; `sore` stops one touch counting twice.
interface Rival { lane: number; think: number; shove: number; spread: number; dents: number; sore: number }
export interface Sim extends Race {
  event: EventDef;
  car: Handling;
  rng: number;
  rivals: Rival[];
  takedowns: number;
  crashes: number; // times the player was wrecked
  score: number; // air tricks
  kick: number; // sideways shove still dying away
  ghost: number; // seconds of grace after a wreck
  airtime: number;
  scraped: number; // seconds until the wall may sound again
  boosted: boolean; // took off from a flat ramp with nitro burning
  walled: number; // seconds since the barrier was last met
  beat: number; // the police have their own dice, so they leave everyone else's alone
  calls: number[]; // how far the player will have got when each police car is sent
}

function random(sim: Sim, dice: 'rng' | 'beat' = 'rng') {
  // mulberry32
  let t = (sim[dice] = (sim[dice] + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

const NAMES = ['Juniper', 'Bramble', 'Marigold', 'Thistle', 'Rowan'];
const GRID: [s: number, x: number][] = [[16, -3], [12, 3], [8, -1], [-6, 3.5], [-9, -3.5]];
const TRAFFIC_PAINT = ['#d9d2c3', '#8aa1b4', '#b5654a', '#6f8f76', '#c8a24a'];

const racer = (car: CarId, name: string, s: number, x: number): Racer => ({
  car, paint: CARS[car].paint, name, s, x, speed: 0, vx: 0, y: 0, vy: 0, yaw: 0, roll: 0, pitch: 0,
  drift: 0, boost: 0, nitro: 0, air: false, wrecked: 0, shortcut: -1, finished: 0,
});

// Somewhere on the road ahead, in the lane that suits its direction.
function deal(sim: Sim, v: Vehicle, s: number) {
  const track = TRACKS[sim.track];
  const oncoming = random(sim) < MERCY[sim.track].oncoming;
  const lane = random(sim) < 0.5 ? 2.2 : 5;
  v.s = s > track.length + 40 ? -1000 : s; // none past the line
  v.x = (oncoming ? -lane : lane) * (at(track, Math.max(0, v.s)).width / 16);
  v.speed = (oncoming ? -1 : 1) * (13 + random(sim) * 8);
  v.type = (['sedan', 'sedan', 'van', 'truck'] as const)[Math.floor(random(sim) * 4)];
  v.paint = TRAFFIC_PAINT[Math.floor(random(sim) * TRAFFIC_PAINT.length)];
  v.wrecked = 0;
}

// Most races have none; a long one may, rarely, have two. Never near either end.
function calls(sim: Sim, length: number) {
  const within = (from: number, to: number) => length * (from + random(sim, 'beat') * (to - from));
  if (random(sim, 'beat') >= POLICE.any) return [];
  if (length >= POLICE.long && random(sim, 'beat') < POLICE.twice) return [within(0.28, 0.4), within(0.65, 0.75)];
  return [within(0.3, 0.75)];
}

export function createRace(event: EventDef, car: CarId, levels: Levels, seed: number): Sim {
  const track = TRACKS[event.place];
  // Nobody else turns up in the car you brought.
  const rivals = event.rivals.filter((id) => id !== car).slice(0, GRID.length);
  const sim: Sim = {
    track: event.place, seed, time: -COUNTDOWN,
    racers: [racer(car, 'You', 0, 0), ...rivals.map((id, i) => racer(id, NAMES[i], GRID[i][0], GRID[i][1]))],
    traffic: [], taken: [], cues: ['count'], shout: { text: '', age: 0 }, shake: 0,
    event, car: handling(car, levels), rng: seed | 0, rivals: [], takedowns: 0, crashes: 0, score: 0, kick: 0, ghost: 0, airtime: 0, scraped: 0, walled: 9, boosted: false,
    beat: seed ^ 0x5eed, calls: [],
  };
  sim.calls = calls(sim, track.length);
  sim.rivals = rivals.map((_, i) => ({ lane: GRID[i][1], think: random(sim) * 3, shove: 0, spread: MERCY[event.place].field[i], dents: 0, sore: 0 }));
  const gap = (track.length - 200) / track.traffic;
  for (let i = 0; i < track.traffic; i++) {
    const v: Vehicle = { s: 0, x: 0, speed: 0, type: 'sedan', paint: '', wrecked: 0 };
    deal(sim, v, 200 + gap * (i + random(sim) * 0.6));
    sim.traffic.push(v);
  }
  return sim;
}

function shout(sim: Sim, text: string) {
  sim.shout = { text, age: 0 };
}
const cue = (sim: Sim, name: Cue) => sim.cues.push(name);
const gain = (sim: Sim, amount: number) => {
  const p = sim.racers[0];
  p.nitro = Math.min(1, p.nitro + amount * sim.car.fill * MERCY[sim.track].fill);
};

/** 1 for the leader. Finishers keep the order they crossed the line. */
export function position(sim: Race, index = 0) {
  const me = sim.racers[index];
  return 1 + sim.racers.filter((r) => r !== me && (r.finished
    ? !me.finished || r.finished < me.finished
    : !me.finished && r.s > me.s)).length;
}

/** How many of the three goals stand met right now. Nothing is won before the line. */
export function met(sim: Sim): 0 | 1 | 2 | 3 {
  const { kind, goals } = sim.event;
  const reached = goals.filter((goal) => (kind === 'race' ? position(sim) <= goal : (kind === 'takedown' ? sim.takedowns : sim.score) >= goal));
  // A brawl's third star also asks for a clean car: wrecking is only half of it.
  if (kind === 'takedown' && reached.length === 3 && sim.crashes) return 2;
  return reached.length as 0 | 1 | 2 | 3;
}
export const stars = (sim: Sim) => (sim.racers[0].finished ? met(sim) : 0);

// `blame`: whether it spoils a clean run.
function wreck(sim: Sim, blame = true) {
  const p = sim.racers[0];
  if (blame) sim.crashes++;
  p.wrecked = MERCY[sim.track].tumble;
  p.air = false;
  p.y = p.vy = p.yaw = p.pitch = 0;
  p.drift = 0;
  p.boost = 0;
  sim.kick = 0;
  sim.shake = 1;
  cue(sim, 'wreck');
  shout(sim, 'Wrecked!');
}

function takedown(sim: Sim, rival: Racer) {
  rival.wrecked = 3;
  sim.rivals[sim.racers.indexOf(rival) - 1].dents = 0;
  sim.takedowns++;
  gain(sim, 0.35);
  sim.shake = 0.7;
  cue(sim, 'takedown');
  shout(sim, 'Takedown!');
}

function land(sim: Sim) {
  const p = sim.racers[0];
  p.air = false;
  p.y = p.vy = p.pitch = 0;
  cue(sim, 'land');
  sim.shake = Math.max(sim.shake, 0.3);
  gain(sim, 0.1 * sim.airtime);
  if (p.roll) {
    sim.score += 1000;
    gain(sim, 0.25);
  }
  const spun = Math.abs(p.yaw), turns = Math.round(spun / (2 * Math.PI));
  if (spun <= 0.9 && sim.boosted) {
    sim.score += 500;
    shout(sim, 'Big air!');
  }
  if (spun > 0.9) {
    if (turns && Math.abs(spun - turns * 2 * Math.PI) < 0.8) {
      sim.score += 1500 * turns;
      gain(sim, 0.35 * turns);
      cue(sim, 'spin');
      shout(sim, turns > 1 ? 'Double spin!' : 'Flat spin!');
    } else {
      p.speed *= 0.55;
      shout(sim, 'Spun out');
    }
  }
  p.yaw = p.roll = 0;
}

function drive(sim: Sim, pad: Pad) {
  const p = sim.racers[0], car = sim.car, track = TRACKS[sim.track];
  if (p.wrecked > 0) {
    p.wrecked = Math.max(0, p.wrecked - STEP);
    p.speed *= 1 - 2.5 * STEP;
    p.roll += 9 * STEP;
    p.s += p.speed * STEP;
    p.vx = 0;
    if (!p.wrecked) {
      p.roll = 0;
      p.speed = car.top * 0.7;
      p.x = clamp(p.x, -2, 2);
      sim.ghost = 1.6;
    }
    return;
  }
  const steer = clamp(pad.steer, -1, 1);
  const point = at(track, p.s);
  const cut = p.shortcut >= 0 ? track.shortcuts[p.shortcut] : undefined;

  if (Math.abs(steer) > 0.2) p.nitro = Math.min(1, p.nitro + MERCY[sim.track].trickle * STEP);
  const burning = pad.nitro && p.nitro > 0;
  if (burning) {
    if (!p.boost) cue(sim, 'nitro');
    p.nitro = Math.max(0, p.nitro - 0.3 * STEP);
    p.boost = 0.15;
  } else p.boost = Math.max(0, p.boost - STEP);

  if (p.air) {
    sim.airtime += STEP;
    p.vy -= GRAVITY * STEP;
    p.y += p.vy * STEP;
    p.pitch = p.vy * 0.02;
    if (p.roll) p.roll += Math.sign(p.roll) * ((2 * Math.PI) / (2 * 9 / GRAVITY)) * STEP;
    else if (pad.drift) p.yaw += steer * 8 * STEP;
    p.vx = pad.drift ? 0 : steer * 3;
  } else {
    // Drift: taken up with a steer, held while the button is.
    if (!pad.drift || p.speed < 16) p.drift = 0;
    else if (Math.abs(steer) > (p.drift ? 0.6 : 0.15) && Math.sign(steer) !== p.drift) {
      p.drift = steer > 0 ? 1 : -1;
      cue(sim, 'drift');
    }
  }

  const bend = Math.abs(point.curve);
  const holding = !p.air && p.drift !== 0 && bend > 0.002 && Math.sign(point.curve) === p.drift;
  // Plain grip scrubs off speed in a tight bend; a drift does not.
  let cap = car.top * (burning ? 1 + car.burn : 1);
  if (!p.air && !cut) {
    if (holding) cap *= 1.07; // a held drift carries the car round faster
    else if (p.drift) cap *= 0.97;
    else cap *= 1 - clamp((p.speed * p.speed * bend - 12) * 0.009, 0, 0.18);
  }
  if (!p.air) {
    if (p.speed < cap) p.speed = Math.min(cap, p.speed + car.accel * (burning ? 2 : 1 - 0.6 * (p.speed / cap)) * STEP);
    else p.speed = Math.max(cap, p.speed - 11 * STEP);
  }

  if (!p.air) {
    const push = car.push * p.speed * p.speed * point.curve * (holding ? 0.2 : 1 - MERCY[sim.track].assist);
    const want = cut ? steer * car.steer * 0.6
      : p.drift ? car.steer * (0.3 * p.drift + 0.8 * steer) - push
      : car.steer * steer - push;
    p.vx += (want - p.vx) * Math.min(1, 12 * STEP);
    const slip = p.drift ? p.drift * (0.3 + 0.15 * Math.max(0, p.drift * steer)) : steer * 0.07;
    p.yaw += (slip - p.yaw) * Math.min(1, 9 * STEP);
    if (holding && p.speed > 20) gain(sim, (0.03 + 0.2 * Math.min(1, bend / 0.008)) * STEP);
  }
  sim.kick *= 1 - 4 * STEP;
  // Still grinding along the barrier: it goes on costing between the bounces.
  const floor = car.top * 0.68;
  if (!p.air && !cut && sim.walled < 0.25 && p.speed > floor) p.speed = Math.max(floor, p.speed - 14 * STEP);

  const before = p.s;
  p.s += p.speed * (cut ? cut.gain : 1) * STEP;
  if (cut) {
    const off = clamp(p.x - shortcutX(track, cut, before) + (p.vx + sim.kick) * STEP, -LANE / 2 + WALL, LANE / 2 - WALL);
    p.x = shortcutX(track, cut, p.s) + off;
    if (p.s >= cut.to) {
      p.shortcut = -1;
      p.x = clamp(p.x, -(point.width / 2 - WALL - 0.5), point.width / 2 - WALL - 0.5);
    }
  } else {
    p.x += (p.vx + sim.kick) * STEP;
    const limit = at(track, p.s).width / 2 - WALL;
    if (Math.abs(p.x) >= limit) {
      const wall = Math.sign(p.x);
      p.x = wall * limit;
      if (!p.air) {
        // The barrier throws the car back. A fresh hit costs a slice of speed;
        // staying against it goes on costing, but never to a crawl.
        if (sim.walled > 0.15 && p.speed > floor) p.speed = Math.max(floor, p.speed * 0.9);
        sim.walled = 0;
        sim.kick = -wall * 7;
        p.vx = 0;
        p.drift = 0;
        sim.shake = Math.max(sim.shake, 0.25);
        if (sim.scraped <= 0) {
          cue(sim, 'scrape');
          sim.scraped = 0.3;
        }
      }
    }
  }

  if (p.air) {
    if (p.y <= 0) land(sim);
    return;
  }
  // Ramps, side roads and bottles are passed, not touched.
  for (const ramp of track.ramps) {
    if (p.shortcut >= 0 || before >= ramp.s || p.s < ramp.s || Math.abs(p.x - ramp.x) > ramp.width / 2 + 0.5 || p.speed < 18) continue;
    p.air = true;
    p.drift = 0;
    sim.airtime = 0;
    sim.boosted = ramp.kind === 'jump' && p.boost > 0;
    if (ramp.kind === 'roll') {
      p.vy = 9;
      p.roll = ramp.side * 0.01;
      cue(sim, 'roll');
      shout(sim, 'Barrel roll!');
    } else {
      p.vy = 6 + p.speed * 0.1;
      p.yaw = 0;
      cue(sim, 'ramp');
    }
  }
  if (p.shortcut < 0)
    track.shortcuts.forEach((road, i) => {
      if (p.s < road.from || before >= road.from + 20 || p.x * road.side < at(track, p.s).width / 2 - 4.5) return;
      p.shortcut = i;
      p.x = shortcutX(track, road, p.s) + clamp(p.x - shortcutX(track, road, p.s), -LANE / 2 + WALL, LANE / 2 - WALL);
      cue(sim, 'shortcut');
      shout(sim, road.name);
    });
  track.bottles.forEach((b, i) => {
    if (p.shortcut >= 0 || sim.taken.includes(i) || Math.abs(p.s - b.s) > 3 || Math.abs(p.x - b.x) > 2) return;
    sim.taken.push(i);
    gain(sim, 0.22);
    cue(sim, 'bottle');
  });
}

// Rivals follow the road rather than fight it; what they fight is you.
function follow(sim: Sim, i: number) {
  const r = sim.racers[i + 1], mind = sim.rivals[i], p = sim.racers[0], track = TRACKS[sim.track];
  if (r.wrecked > 0) {
    r.wrecked = Math.max(0, r.wrecked - STEP);
    r.speed *= 1 - 2 * STEP;
    r.roll = r.wrecked ? r.roll + 8 * STEP : 0;
    r.s += r.speed * STEP;
    return;
  }
  const point = at(track, r.s), edge = point.width / 2 - WALL;
  // A rival's car is only its looks. Its pace is a share of what yours will do, so it can always be beaten.
  const top = sim.car.top;
  // Mild rubber band: the leaders ease off a touch, and one left behind hurries
  // up to your door, not past it. Only its own pace can take it ahead.
  // (In a takedown event the ones in front wait, since places do not matter there.)
  const gap = r.s - p.s;
  const patience = sim.event.kind === 'takedown' ? 0.14 : MERCY[sim.track].patience;
  const ease = gap > 40 && i ? 1 - Math.min(patience, (gap - 40) / 1200) : 1;
  const pace = top * sim.event.pace * mind.spread * ease * (1 - Math.min(0.08, Math.abs(point.curve) * 5));
  // Most sit a length or two back; one in a shoving mood comes right alongside.
  const behind = -gap - (mind.shove ? 1 : 9);
  // In the last stretch the chase is off and each car runs its own race.
  const chase = behind > 0 && p.s < track.length - 1400 ? Math.min(p.speed + behind * 0.25, top * 1.35) : 0;
  const want = Math.max(pace, chase);
  r.speed += clamp(want - r.speed, -14 * STEP, (8 + top * 0.2) * STEP);

  mind.think -= STEP;
  if (mind.think <= 0) {
    mind.think = 1.5 + random(sim) * 2.5;
    mind.lane = (random(sim) * 2 - 1) * (edge - 1);
    mind.shove = random(sim) < 0.35 ? 1.5 : 0;
  }
  mind.shove = Math.max(0, mind.shove - STEP);
  mind.sore = Math.max(0, mind.sore - STEP);
  let lane = mind.shove && Math.abs(gap) < 7 && p.shortcut < 0 ? p.x + Math.sign(p.x - r.x) * 1.5 : mind.lane;
  for (const v of sim.traffic) {
    const ahead = v.s - r.s;
    if (ahead > -3 && ahead < 14 + (r.speed - v.speed) * 0.6 && Math.abs(v.x - lane) < 2.6) lane = v.x > 0 ? v.x - 3.4 : v.x + 3.4;
  }
  r.vx = clamp((clamp(lane, -edge, edge) - r.x) * 2.5, -7, 7);
  r.x += r.vx * STEP;
  r.yaw = r.vx * 0.02;
  r.s += r.speed * STEP;
  r.boost = want > pace * 1.1 ? 0.15 : 0;
}

// `steering`: nitro only wrecks a rival you are turning into, never one you merely run over.
function collide(sim: Sim, steer: number) {
  const p = sim.racers[0];
  if (p.wrecked > 0 || p.air || p.shortcut >= 0 || p.finished) return;
  for (let i = 1; i < sim.racers.length; i++) {
    const r = sim.racers[i];
    const ds = r.s - p.s, dx = r.x - p.x;
    if (r.wrecked > 0 || Math.abs(ds) >= CAR_LENGTH || Math.abs(dx) >= CAR_WIDTH) continue;
    const side = dx >= 0 ? 1 : -1;
    // "At speed" is more than the car will do by holding straight: nitro, or a drift just ridden.
    const swipe = side * p.vx > 7 && p.speed > sim.car.top + 0.3;
    const ram = side * steer > 0.2 && p.boost > 0 && p.speed > r.speed + 1;
    if (swipe || ram) {
      takedown(sim, r);
      continue;
    }
    // Without nitro it takes a few: steering into one, or running into the back of one.
    const mind = sim.rivals[i - 1];
    const meant = side * steer > 0.2 || (Math.abs(steer) > 0.2 && ds > 2.4 && p.speed > r.speed + 3);
    if (meant && !mind.sore) {
      mind.sore = 0.7;
      const left = MERCY[sim.track].hits - ++mind.dents;
      if (left <= 0) {
        takedown(sim, r);
        continue;
      }
      shout(sim, `Hit! ${left} more`);
      cue(sim, 'shove');
      sim.shake = Math.max(sim.shake, 0.4);
    }
    const mine = sim.car.weight, theirs = handling(r.car).weight;
    const apart = CAR_WIDTH - Math.abs(dx);
    p.x -= side * apart * (theirs / (mine + theirs));
    r.x += side * apart * (mine / (mine + theirs));
    if (Math.abs(ds) > 2.4 && Math.abs(dx) < 1.5) {
      // Nose to tail: the one behind is checked.
      const hard = MERCY[sim.track].shove;
      if (ds > 0) {
        const met = r.speed * hard + p.speed * (1 - hard);
        p.speed = Math.min(p.speed, met * 0.99);
        r.speed = met;
      } else r.speed = Math.min(r.speed, p.speed * 0.97);
    } else if (Math.abs(sim.kick) < 2) {
      sim.kick = -side * 8 * (theirs / mine) * MERCY[sim.track].shove;
      cue(sim, 'shove');
      sim.shake = Math.max(sim.shake, 0.4);
    }
  }
}

function traffic(sim: Sim) {
  const p = sim.racers[0];
  for (const v of sim.traffic) {
    const before = v.s - p.s;
    v.s += v.speed * STEP;
    const ds = v.s - p.s, dx = v.x - p.x;
    const long = v.type === 'truck' ? 4 : v.type === 'van' ? 2.8 : 2.4;
    if (!p.wrecked && !p.air && !sim.ghost && p.shortcut < 0 && !p.finished && Math.abs(ds) < long + 1.8 && Math.abs(dx) < 2) {
      const charging = p.boost > 0 && v.speed >= 0;
      if (!charging && p.speed - v.speed > (v.speed < 0 ? 14 : MERCY[sim.track].rear) && Math.abs(dx) < MERCY[sim.track].square) {
        v.wrecked = 2;
        v.speed = 0;
        wreck(sim);
      } else {
        // A glancing blow.
        p.x = v.x - Math.sign(dx || 1) * 2;
        if (!charging) p.speed *= MERCY[sim.track].graze;
        sim.shake = 0.5;
        cue(sim, 'shove');
      }
    } else if (before > 0 && ds <= 0 && Math.abs(dx) < 3.7 && Math.abs(dx) >= 2 && p.speed > 25 && !p.wrecked && !p.air) {
      gain(sim, 0.08);
      cue(sim, 'near');
      shout(sim, 'Near miss!');
    }
    v.wrecked = Math.max(0, v.wrecked - STEP);
    if (ds < -40 || v.s < -100) deal(sim, v, p.s + 230 + random(sim) * 450);
  }
}

function dispatch(sim: Sim) {
  const p = sim.racers[0], length = TRACKS[sim.track].length;
  if (sim.cop || !sim.calls.length || p.s < sim.calls[0] || sim.time < POLICE.after || p.wrecked) return;
  sim.calls.shift();
  if (p.s > length - POLICE.clear) return;
  // Sometimes you; otherwise a rival near enough ahead for you to watch. With nobody ahead to
  // pick, the call is usually dropped, so leading the race does not make you the only target.
  const ahead = sim.racers.map((_, i) => i).filter((i) => {
    const r = sim.racers[i], by = r.s - p.s;
    return i > 0 && !r.finished && !r.wrecked && by > 5 && by < 120 && r.s < length - POLICE.clear;
  });
  const you = random(sim, 'beat') < POLICE.you;
  if (!you && !ahead.length) return;
  const target = you ? 0 : ahead[Math.floor(random(sim, 'beat') * ahead.length)];
  const mark = sim.racers[target], side = mark.x > 0 ? -1 : 1;
  sim.cop = { s: p.s - POLICE.back, x: mark.x + side * POLICE.beside, speed: mark.speed, vx: 0, target, side, aim: mark.x, phase: 'chase', t: POLICE.chase };
}

function police(sim: Sim) {
  const c = sim.cop;
  if (!c) return dispatch(sim);
  const p = sim.racers[0], mark = sim.racers[c.target], track = TRACKS[sim.track];
  const edge = at(track, c.s).width / 2 - WALL, s = c.s, x = c.x;
  c.t -= STEP;
  if (c.phase === 'wrecked') {
    if (c.t <= 0) return void (sim.cop = undefined);
    // One that missed carries on a while, so you see what became of it.
    c.speed *= 1 - (c.hit ? 2 : 0.6) * STEP;
    c.s += c.speed * STEP;
    c.x = clamp(c.x + c.vx * STEP, -edge, edge);
    return;
  }
  const spoil = () => {
    c.phase = 'wrecked';
    c.t = POLICE.wreck;
  };
  if (p.finished) return spoil();
  if (c.phase === 'chase') {
    const drawing = c.t <= POLICE.draw, gap = mark.s - mark.speed * STEP - c.s; // as it stood before the target moved on
    // First up to your tail, then out past you.
    const to = drawing ? -POLICE.ahead : POLICE.near, left = drawing ? c.t : c.t - POLICE.draw;
    c.s = mark.s - (gap - (gap - to) * Math.min(1, STEP / Math.max(STEP, left)));
    // No room on its side by the time it gets here: it takes the other.
    if (drawing && c.t + STEP > POLICE.draw && Math.abs(mark.x + c.side * POLICE.beside) > edge) c.side = mark.x > 0 ? -1 : 1;
    let lane = mark.x + c.side * POLICE.beside;
    if (!drawing)
      for (const v of sim.traffic) {
        const by = v.s - c.s;
        if (by > -3 && by < 20 && Math.abs(v.x - lane) < 2.6) lane = v.x > 0 ? v.x - 3.4 : v.x + 3.4;
      }
    // Going past you on the way to someone else, it gives you room.
    if (c.target && Math.abs(c.s - p.s) < 12 && Math.abs(lane - p.x) < 2.8) lane = p.x > 0 ? p.x - 3 : p.x + 3;
    c.x += clamp(lane - c.x, -12 * STEP, 12 * STEP);
    if (c.t <= 0) {
      c.phase = 'ram';
      c.t = POLICE.ram;
      c.aim = mark.x;
    }
  } else {
    // The lunge goes where you were when it began; rivals do not see it coming.
    if (c.target) c.aim = mark.x;
    const left = Math.max(0, c.t / POLICE.ram);
    c.s = mark.s + POLICE.ahead;
    // Holds wide where it can be seen, then darts in.
    c.x = c.aim + c.side * POLICE.beside * (1 - (1 - left) ** 2);
  }
  c.speed = (c.s - s) / STEP;
  c.x = clamp(c.x, -edge, edge);
  c.vx = (c.x - x) / STEP;
  if (c.phase !== 'ram' || c.t > 0) return;
  const clear = mark.wrecked > 0 || mark.finished || (!c.target && (p.air || p.shortcut >= 0 || sim.ghost > 0));
  spoil();
  c.hit = !clear && Math.abs(mark.x - c.x) < CAR_WIDTH;
  // Either way it goes on ahead of you to have its crash.
  c.speed = mark.speed * (c.hit ? 0.95 : 1.2);
  if (c.hit) {
    // Not a takedown, and no goal is lost for it.
    if (c.target) mark.wrecked = 3;
    else {
      wreck(sim, false);
      shout(sim, 'Rammed!');
    }
    c.vx = c.side * 2.5; // bounces off, back the way it came
    sim.shake = Math.max(sim.shake, c.target ? 0.5 : 1);
    cue(sim, 'ram');
  } else {
    // Missed: on into the barrier by itself.
    c.vx = -c.side * 5;
    if (!c.target) shout(sim, 'Dodged!');
  }
}

export function step(sim: Sim, pad: Pad) {
  sim.cues = [];
  sim.shout.age += STEP;
  sim.shake = Math.max(0, sim.shake - 2 * STEP);
  if (sim.time < 0) {
    const was = Math.ceil(-sim.time);
    sim.time = Math.min(0, sim.time + STEP);
    if (sim.time > -1e-6) {
      sim.time = 0;
      cue(sim, 'go');
    } else if (Math.ceil(-sim.time - 1e-6) < was) cue(sim, 'count');
    return;
  }
  sim.time += STEP;
  sim.ghost = Math.max(0, sim.ghost - STEP);
  sim.scraped -= STEP;
  sim.walled += STEP;
  const p = sim.racers[0];
  // Over the line the car rolls on by itself.
  drive(sim, p.finished ? { steer: clamp(-p.x * 0.2, -1, 1), drift: false, nitro: false } : pad);
  sim.rivals.forEach((_, i) => follow(sim, i));
  collide(sim, pad.steer);
  traffic(sim);
  police(sim);
  for (const r of sim.racers)
    if (!r.finished && r.s >= TRACKS[sim.track].length) {
      r.finished = sim.time;
      if (r === p) cue(sim, 'finish');
    }
}
