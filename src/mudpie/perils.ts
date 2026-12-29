// What goes wrong out there: rocks and logs that tip a truck over, oil that spins it, crooked
// landings, hard knocks. A wipeout costs a couple of seconds and then you drive on.
import { type Race, type Truck, RADIUS, pointAt, project, topSpeed, wrapAngle } from '../trucks';
import type { Circuit } from './tracks';

export interface Spill {
  left: number; // seconds still tumbling
  safe: number; // seconds nothing can tip it again
  kind: 'spin' | 'flip';
  turn: 1 | -1; // which way round it goes, for the picture
}
export const DOWN = { spin: 1.1, flip: 1.5 };
const SAFE = 7;
export const upright = (): Spill[] => [0, 1, 2, 3].map(() => ({ left: 0, safe: 0, kind: 'spin', turn: 1 }));

function wipe(race: Race, spills: Spill[], i: number, kind: Spill['kind'], side: number, grace: number) {
  const t = race.trucks[i],
    spill = spills[i];
  if (spill.left > 0 || spill.safe > 0 || t.finish !== null) return;
  Object.assign(spill, { left: DOWN[kind], safe: DOWN[kind] + SAFE * (1 + (i ? 0 : grace * 1.5)), kind, turn: side < 0 ? -1 : 1 });
  t.crash = DOWN[kind];
  const keep = kind === 'flip' ? 0.2 : 0.4;
  t.vx *= keep;
  t.vy *= keep;
  t.boost = t.charge = 0;
  t.drifting = false;
  race.events.push({ kind: 'botch', truck: i, value: kind === 'flip' ? 2 : 1 });
}
/** A quicker truck with better springs takes a harder knock before it goes over, so that parts
 *  are never a way to crash more. */
const hardy = (t: Truck, speed: number) => (speed * topSpeed(t.upgrades)) / 28 + t.upgrades.shocks * 1.5;
/** Which side of the truck a point is on: positive to its right. */
const sideOf = (t: Truck, x: number, y: number) => (y - t.y) * Math.cos(t.heading) - (x - t.x) * Math.sin(t.heading);

/** After the trucks have moved, one tick. `grace` is how much more you, not the rivals, can get
 *  away with: 1 in the very first race, gone by the third. */
export function perils(on: Circuit, race: Race, spills: Spill[], dt: number, grace = 0) {
  for (const spill of spills) {
    spill.left = Math.max(0, spill.left - dt);
    spill.safe = Math.max(0, spill.safe - dt);
  }
  // Knocks first, read from what the tick has just done.
  for (const e of [...race.events]) {
    const t = race.trucks[e.truck];
    const speed = Math.hypot(t.vx, t.vy);
    if (e.kind === 'land') {
      // Come down sideways and it rolls.
      const slip = speed > 8 ? Math.abs(wrapAngle(Math.atan2(t.vy, t.vx) - t.heading)) : 0;
      if (slip > 0.5 + t.upgrades.shocks * 0.06) wipe(race, spills, e.truck, 'flip', Math.sin(t.heading - Math.atan2(t.vy, t.vx)), grace);
    } else if (e.kind === 'wall' && e.value > hardy(t, 25)) wipe(race, spills, e.truck, 'spin', e.value % 2 < 1 ? 1 : -1, grace);
    else if (e.kind === 'bump' && e.value > 14) {
      // Two trucks met hard: the slower of them is the one sent round.
      const near = race.trucks.map((other, i) => [i, Math.hypot(other.x - t.x, other.y - t.y)]).filter(([i]) => i !== e.truck).sort((a, b) => a[1] - b[1])[0];
      const other = race.trucks[near[0]];
      const hit = Math.hypot(other.vx, other.vy) < speed ? near[0] : e.truck;
      wipe(race, spills, hit, 'spin', sideOf(race.trucks[hit], hit === e.truck ? other.x : t.x, hit === e.truck ? other.y : t.y), grace);
    }
  }
  race.trucks.forEach((t, i) => {
    if (t.z > 1) return;
    for (const h of on.hazards) {
      const dx = t.x - h.x,
        dy = t.y - h.y,
        d = Math.hypot(dx, dy);
      const reach = h.r + (h.kind === 'rock' || h.kind === 'log' ? RADIUS * 0.8 : RADIUS * 0.4);
      if (d >= reach) continue;
      const speed = Math.hypot(t.vx, t.vy),
        tips = hardy(t, 17) + (i ? 0 : grace * 5);
      if (h.kind === 'pad') {
        if (t.vx * Math.cos(h.angle) + t.vy * Math.sin(h.angle) > 4) {
          if (t.boost < 0.5) race.events.push({ kind: 'boost', truck: i, value: 0 }); // 0: not a slide you earned
          t.boost = Math.max(t.boost, 0.9);
        }
      } else if (h.kind === 'oil') {
        if (speed > tips) wipe(race, spills, i, 'spin', sideOf(t, h.x, h.y), grace);
      } else {
        if (speed > tips) wipe(race, spills, i, 'flip', -sideOf(t, h.x, h.y), grace);
        // Solid either way: it is pushed off the thing and loses what was carrying it in.
        const nx = d ? dx / d : 1,
          ny = d ? dy / d : 0;
        // It rolls off round the open side, so that nobody is ever left nosing into a rock.
        const middle = project(on, t, t.s),
          dir = pointAt(on, middle.s).angle;
        const open = (middle.y - h.y) * Math.cos(dir) - (middle.x - h.x) * Math.sin(dir);
        // Dead centre, it goes whichever way the nose is pointing.
        const way = Math.sign(Math.abs(open) > 0.8 ? open : Math.sin(t.heading - dir)) || 1;
        t.x = h.x + nx * reach - Math.sin(dir) * way * 7 * dt;
        t.y = h.y + ny * reach + Math.cos(dir) * way * 7 * dt;
        const into = t.vx * nx + t.vy * ny;
        if (into < 0) {
          t.vx -= into * 1.3 * nx;
          t.vy -= into * 1.3 * ny;
        }
      }
    }
  });
}
