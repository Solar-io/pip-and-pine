// Everything that knocks a truck about, and the getting up again. The shared core only knows
// driving; this runs straight after each of its ticks. Times are seconds, one slot per truck.
import { RADIUS, STEP, clamp, wrapAngle, type Race, type RaceEvent, type Truck } from '../trucks';
import { ahead, fireAt, hazardAt, onCut, type Course, type Hazard } from './tracks';

export interface Havoc {
  wreck: number[]; // seconds left of a wipeout
  safe: number[]; // seconds of grace after one
  slick: number[]; // seconds left of an oil spin, signed by which way
  wipes: number[]; // how many each truck has had
  down: number[]; // seconds until each barrel is stood up again, one per hazard
}
export const WRECK = 1.7; // out of control
export const GRACE = 3; // nothing can knock you over again this soon
/** What happened: the value of a 'wipe' event. */
export const causes = ['landing', 'sideswipe', 'wall', 'pit', 'barrel', 'fire', 'ball', 'roller'] as const;
export type Cause = (typeof causes)[number];

export const calm = (trucks: number, hazards: number): Havoc => ({
  wreck: Array(trucks).fill(0),
  safe: Array(trucks).fill(0),
  slick: Array(trucks).fill(0),
  wipes: Array(trucks).fill(0),
  down: Array(hazards).fill(0),
});

/** Over it goes: a hop, a tumble, and no control until it is back on its wheels. */
export function wipe(race: Race, havoc: Havoc, i: number, cause: Cause, hop = 6, push: [number, number] = [0, 0]) {
  const t = race.trucks[i];
  if (havoc.wreck[i] > 0 || havoc.safe[i] > 0 || t.finish !== null) return false;
  havoc.wreck[i] = t.crash = WRECK;
  havoc.wipes[i]++;
  havoc.slick[i] = 0;
  t.vx = t.vx * 0.42 + push[0];
  t.vy = t.vy * 0.42 + push[1];
  t.vz = hop;
  t.z = Math.max(t.z, 0.05);
  t.air = hop > 0;
  t.pitch = t.spin = t.charge = t.boost = 0;
  t.drifting = false;
  race.events.push({ kind: 'wipe', truck: i, value: causes.indexOf(cause) });
  return true;
}

/** Back on the wheels, pointing down the road and rolling. */
function recover(track: Course, t: Truck) {
  // Nobody is left in a hole: out the far side of it.
  for (const pit of track.pits) {
    const c = Math.cos(pit.angle),
      s = Math.sin(pit.angle);
    const u = (t.x - pit.x) * c + (t.y - pit.y) * s,
      w = (t.y - pit.y) * c - (t.x - pit.x) * s;
    if (u < -14 || u > pit.length + 2 || Math.abs(w) > pit.width / 2 + 1) continue;
    t.x = pit.x + c * (pit.length + 13) - s * clamp(w, -3, 3);
    t.y = pit.y + s * (pit.length + 13) + c * clamp(w, -3, 3);
    t.z = t.vz = 0;
    t.air = false;
  }
  const side = onCut(track, t);
  const way = side ? side.angle : ahead(track, t, 4).angle;
  const speed = Math.max(13, Math.hypot(t.vx, t.vy));
  t.heading = way;
  t.vx = Math.cos(way) * speed;
  t.vy = Math.sin(way) * speed;
  t.wrong = 0;
}

const hitBy = (race: Race, i: number, x: number, y: number, r: number, height: number) => {
  const t = race.trucks[i];
  return t.z < height && Math.hypot(t.x - x, t.y - y) < r + RADIUS * 0.75;
};

function meet(track: Course, race: Race, havoc: Havoc, i: number, h: Hazard, n: number) {
  const t = race.trucks[i];
  if (h.kind === 'barrel') {
    if (havoc.down[n] > 0 || !hitBy(race, i, h.x, h.y, h.r, 2)) return;
    havoc.down[n] = 20;
    wipe(race, havoc, i, 'barrel', 9);
  } else if (h.kind === 'oil') {
    if (havoc.slick[i] || havoc.safe[i] > 0 || t.air || !hitBy(race, i, h.x, h.y, h.r - 1, 0.6) || Math.hypot(t.vx, t.vy) < 10) return;
    const way = wrapAngle(t.heading - h.angle) || (i % 2 ? 1 : -1) * 0.1;
    havoc.slick[i] = Math.sign(way) * 0.9;
  } else if (h.kind === 'fire') {
    if (fireAt(h, race.time) >= 1 && hitBy(race, i, h.x, h.y, h.r - 0.6, 3)) wipe(race, havoc, i, 'fire', 7.5);
  } else {
    const at = hazardAt(h, race.time);
    if (!hitBy(race, i, at.x, at.y, h.r, h.kind === 'ball' ? 3.5 : 2.6)) return;
    // Swatted the way it was going, or away from it when it is at the end of its swing.
    const side = at.speed || (t.y - at.y) * Math.cos(h.angle) - (t.x - at.x) * Math.sin(h.angle);
    const fling = Math.sign(side) * clamp(Math.abs(side), 5, 9);
    wipe(race, havoc, i, h.kind, 6, [-Math.sin(h.angle) * fling, Math.cos(h.angle) * fling]);
  }
}

/** A side-on blow hard enough to roll the truck it lands on. */
function slam(race: Race, havoc: Havoc, e: RaceEvent) {
  const a = race.trucks[e.truck];
  let j = -1,
    near = Infinity;
  race.trucks.forEach((b, k) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (k !== e.truck && d < near) (near = d), (j = k);
  });
  if (j < 0 || e.value < 11) return;
  const b = race.trucks[j];
  const to = Math.atan2(b.y - a.y, b.x - a.x);
  // How square on each of them took it: 1 is straight in the door.
  const aSide = Math.abs(Math.sin(to - a.heading)),
    bSide = Math.abs(Math.sin(to - b.heading));
  const [victim, other] = bSide >= aSide ? [j, e.truck] : [e.truck, j];
  if (Math.max(aSide, bSide) < 0.8) return;
  const v = race.trucks[victim],
    o = race.trucks[other];
  const dx = v.x - o.x,
    dy = v.y - o.y,
    d = Math.hypot(dx, dy) || 1;
  wipe(race, havoc, victim, 'sideswipe', 6, [(dx / d) * 7, (dy / d) * 7]);
}

/** One tick of trouble. `flying` says who was in the air before the core moved them. */
export function havocTick(track: Course, race: Race, havoc: Havoc) {
  for (let n = 0; n < havoc.down.length; n++) havoc.down[n] = Math.max(0, havoc.down[n] - STEP);
  race.trucks.forEach((t, i) => {
    havoc.safe[i] = Math.max(0, havoc.safe[i] - STEP);
    if (havoc.wreck[i] > 0) {
      havoc.wreck[i] = Math.max(0, havoc.wreck[i] - STEP);
      if (!havoc.wreck[i]) {
        t.crash = 0;
        havoc.safe[i] = GRACE;
        recover(track, t);
      }
    }
    const slick = havoc.slick[i];
    if (slick) {
      // The back end comes round; the tyres scrub most of the speed off finding grip again.
      if (!t.air) t.heading = wrapAngle(t.heading + Math.sign(slick) * 2.9 * Math.min(1, Math.abs(slick) * 2) * STEP);
      havoc.slick[i] = Math.sign(slick) * Math.max(0, Math.abs(slick) - STEP);
    }
  });
  for (const e of [...race.events]) {
    const t = race.trucks[e.truck];
    const speed = Math.hypot(t.vx, t.vy);
    if (e.kind === 'botch') wipe(race, havoc, e.truck, 'landing', 5);
    else if (e.kind === 'land') {
      const crooked = speed > 17 && e.value > 7 && Math.abs(wrapAngle(Math.atan2(t.vy, t.vx) - t.heading)) > 0.85;
      if (crooked || e.value > 19 + t.upgrades.shocks) wipe(race, havoc, e.truck, 'landing', 4);
    } else if (e.kind === 'wall' && e.value > 22) wipe(race, havoc, e.truck, 'wall', 5);
    else if (e.kind === 'bump') slam(race, havoc, e);
  }
  race.trucks.forEach((t, i) => {
    if (havoc.wreck[i] > 0 || t.finish !== null) return;
    if (!t.air && t.z < 0.4)
      for (const pit of track.pits) {
        const c = Math.cos(pit.angle),
          s = Math.sin(pit.angle);
        const u = (t.x - pit.x) * c + (t.y - pit.y) * s,
          w = (t.y - pit.y) * c - (t.x - pit.x) * s;
        // Grace keeps nobody out of a hole.
        if (u > 0.5 && u < pit.length && Math.abs(w) < pit.width / 2 - 0.5 && Math.cos(t.heading - pit.angle) > 0) {
          havoc.safe[i] = 0;
          wipe(race, havoc, i, 'pit', 4);
        }
      }
    if (havoc.safe[i] > 0) return;
    track.hazards.forEach((h, n) => meet(track, race, havoc, i, h, n));
  });
}
