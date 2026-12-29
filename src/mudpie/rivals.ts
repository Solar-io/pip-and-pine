// The other three. Each has a pace, a line and a temper of its own, and each makes mistakes.
// Everything is worked out from the race as it stands, so a saved race carries on the same.
import {
  type Input, type Race, type Vec,
  RADIUS, STEP, clamp, idle, onFork, pointAt, project, resetTruck, topSpeed, wrapAngle,
} from '../trucks';
import type { Circuit, Hazard } from './tracks';

interface Temper {
  pace: number; // engine, against the others
  line: number; // how hard it cuts to the inside
  lane: number; // where it likes to sit, -1 left to 1 right
  bold: number; // how often it takes a short cut
  slips: number; // how often it gets something wrong
  eyes: number; // how often it sees a rock in time
  greed: number; // how far it will go for a bottle
}
/** Marl is quick and wild, Juniper is tidy, Biscuit wanders after every shiny thing. */
export const tempers: Temper[] = [
  { pace: 1.055, line: 1, lane: 0, bold: 0.7, slips: 0.2, eyes: 0.7, greed: 0.1 },
  { pace: 0.99, line: 0.75, lane: -0.3, bold: 0.25, slips: 0.08, eyes: 0.93, greed: 0.2 },
  { pace: 0.915, line: 0.45, lane: 0.35, bold: 0.5, slips: 0.16, eyes: 0.82, greed: 0.8 },
];

/** A fixed scatter: the same question always gets the same answer. */
function chance(...keys: number[]): number {
  let h = 2166136261;
  for (const k of keys) h = Math.imul(h ^ (k + 0x9e3779b9), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export interface Night {
  seed: number; // season and race, so no two are driven alike
  stage: number; // how far through: 0 the first race there is
  trim: number; // the circuit's own allowance
}

/** Signed distance to the right of the lane at `s`. */
const across = (on: Circuit, at: Vec, s: number) => {
  const p = pointAt(on, s);
  return (at.y - p.y) * Math.cos(p.angle) - (at.x - p.x) * Math.sin(p.angle);
};

/** A point on a fork's lane, `u` of the way along. */
export function alongFork(points: Vec[], u: number): Vec {
  const lengths = points.slice(1).map((q, i) => Math.hypot(q.x - points[i].x, q.y - points[i].y));
  let left = clamp(u, 0, 1) * lengths.reduce((a, b) => a + b);
  let i = 0;
  while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
  const p = points[i],
    q = points[i + 1],
    f = lengths[i] ? left / lengths[i] : 0;
  return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f };
}

/** Where on a short cut it should be heading, when it has decided to take one. */
function shortCut(on: Circuit, race: Race, i: number, night: Night): { aim: Vec; turn: number } | null {
  const t = race.trucks[i],
    temper = tempers[i - 1];
  const lap = Math.floor(t.progress / on.length);
  for (const [n, fork] of on.forks.entries()) {
    const to = (fork.from - t.s + on.length * 1.5) % on.length - on.length / 2; // metres to the mouth
    const skip = (fork.to - fork.from + on.length) % on.length;
    if (to > 10 || -to > skip - 8) continue;
    if (chance(night.seed, i, n, lap) >= temper.bold) continue;
    const q = onFork(fork, t);
    if (to < -4 && q.dist > fork.width) continue; // missed the mouth
    const length = fork.points.slice(1).reduce((sum, p, k) => sum + Math.hypot(p.x - fork.points[k].x, p.y - fork.points[k].y), 0);
    const u = q.u + 7 / length;
    if (u > 1.05) continue;
    return { aim: alongFork(fork.points, u), turn: 1 };
  }
  return null;
}

/** Inputs for rival `i` this tick. */
export function rival(on: Circuit, race: Race, i: number, night: Night, dt = STEP): Input {
  const t = race.trucks[i],
    ai = t.ai!,
    temper = tempers[i - 1],
    you = race.trucks[0];
  const speed = Math.hypot(t.vx, t.vy);

  // Form comes and goes by the stretch. A long way adrift or clear tells a little, no more.
  const form = (chance(night.seed, i, 7, Math.floor(race.time / 8)) - 0.5) * 0.08;
  const gap = you.progress - t.progress;
  const nudge = clamp((Math.abs(gap) - 60) / 120, 0, 1) * (gap > 0 ? 0.035 : -0.035);
  // The very first race there is keeps the three closer together.
  const own = night.stage ? temper.pace : 1 + (temper.pace - 1) * 0.4;
  t.pace = clamp(own * (0.83 + ai.skill * 0.17) - Math.max(0, 2 - night.stage) * 0.055 + Math.max(0, night.stage - 1) * 0.012 + form + nudge + night.trim, 0.5, 1.4);

  if (t.crash > 0) {
    ai.slow = ai.since = 0;
    return idle;
  }
  // stuck or lost: back out, then give up and be put back
  if (t.progress > ai.mark + 4) {
    ai.mark = t.progress;
    ai.since = ai.tries = 0;
  } else ai.since += dt;
  ai.slow = race.time > 2 && speed < 3 && !t.air ? ai.slow + dt : 0;
  if (ai.since > 5 || ai.tries > 2) {
    resetTruck(on, race, i);
    ai.since = ai.tries = ai.slow = ai.reverse = 0;
  } else if (ai.slow > 0.8) {
    ai.reverse = 0.8;
    ai.slow = 0;
    ai.tries++;
  }

  // A mistake lasts a few seconds: braking late, running wide, not looking, or lifting off.
  const beat = Math.floor(race.time / 3.5);
  const slip = race.time > 4 && chance(night.seed, i, 13, beat) < temper.slips * (1.35 - ai.skill * 0.6) ? Math.floor(chance(night.seed, i, 17, beat) * 3) : -1;

  const reach = 5 + speed * 0.3;
  let near = pointAt(on, t.s + reach);
  const bend = wrapAngle(pointAt(on, t.s + reach + 6 + speed * 0.4).angle - pointAt(on, t.s).angle);
  const half = on.width / 2 - RADIUS;
  let lane = temper.lane * half * 0.6 + clamp(bend, -1, 1) * half * temper.line * ai.skill;
  if (slip === 0) lane = -lane - clamp(bend, -1, 1) * half;
  // Something worth a swerve, then something worth avoiding.
  for (const p of on.pickups.keys()) {
    const at = on.pickups[p];
    if (race.pickups[p] > 0 || Math.hypot(at.x - t.x, at.y - t.y) > 20) continue;
    const s = project(on, at, t.s, 24);
    if (s.dist < on.width / 2 && s.s !== t.s && chance(night.seed, i, 19, p) < temper.greed) lane = across(on, at, s.s);
  }
  if (slip !== 1) {
    let nearest: Hazard | null = null,
      least = 22;
    for (const [n, h] of on.hazards.entries()) {
      const ahead = (h.x - t.x) * Math.cos(t.heading) + (h.y - t.y) * Math.sin(t.heading),
        d = Math.hypot(h.x - t.x, h.y - t.y);
      if (h.kind === 'pad' || ahead < 0 || d > least) continue;
      if (chance(night.seed, i, 23, n, Math.floor(t.progress / on.length)) >= temper.eyes) continue;
      [nearest, least] = [h, d];
    }
    if (nearest) {
      const s = project(on, nearest, t.s, 30).s;
      const its = across(on, nearest, s),
        clear = nearest.r + RADIUS + 0.5;
      // Round the open side; dead centre, whichever side it is already on.
      const way = Math.sign(Math.abs(its) > 0.8 ? -its : across(on, t, t.s) - its) || 1;
      if (Math.abs(lane - its) < clear) {
        lane = its + way * clear;
        const ahead = (s - t.s + on.length) % on.length;
        if (ahead < reach) near = pointAt(on, t.s + Math.max(5, ahead));
      }
    }
  }
  lane = clamp(lane, -half, half);
  let tx = near.x - Math.sin(near.angle) * lane,
    ty = near.y + Math.cos(near.angle) * lane;
  const cut = shortCut(on, race, i, night);
  if (cut) [tx, ty] = [cut.aim.x, cut.aim.y];
  const aim = Math.atan2(ty - t.y, tx - t.x);

  if (ai.reverse > 0) {
    ai.reverse -= dt;
    return { steer: -Math.sign(wrapAngle(aim - t.heading)), gas: false, brake: true, nitro: false };
  }
  if (t.air) return { steer: 0, gas: true, brake: false, nitro: false };

  const travel = speed > 5 ? Math.atan2(t.vy, t.vx) : t.heading;
  const skid = clamp(wrapAngle(travel - t.heading), -0.8, 0.8);
  let steer = clamp(wrapAngle(aim - t.heading - skid * (t.drifting ? 0.5 : 0.2)) * 2.8, -1, 1);
  const slide = !cut && ai.drift && speed > 15 && Math.abs(bend) > 0.6 && Math.abs(steer) > 0.4 && !t.drifting;
  if (t.drifting && Math.abs(bend) < 0.25 && Math.abs(wrapAngle(aim - travel)) < 0.15) steer = 0;
  // brake for bends too tight for the speed; weaker drivers brake earlier
  const limit = topSpeed(t.upgrades) * t.pace * (cut ? 0.6 : clamp(1.5 - Math.abs(bend) * (0.5 - ai.skill * 0.18), 0.5, 2));
  const brake = slide || (!t.drifting && speed > limit && slip !== 0);
  return {
    steer,
    gas: slide || (!brake && !(slip === 2 && race.time % 3.5 < 1.2)),
    brake,
    nitro: ai.skill > 0.2 && !cut && Math.abs(bend) < 0.2 && Math.abs(steer) < 0.25 && t.nitro > 0.2,
  };
}
