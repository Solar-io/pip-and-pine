// Movement and contact shared by the rivals and the kings.
import { girth, hazard, pack, point, radius, spacing, type Arena, type Point, type Swimmer } from './world';

export const contact = 2 * radius,
  neck = 4,
  capacity = 440,
  minimum = 6;

export function random(s: Arena) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}
export function wrap(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
export function swimmer(x: number, y: number, angle: number, length: number, grace = 0): Swimmer {
  const trail = [];
  for (let d = spacing; d <= length * spacing; d += spacing) {
    const t = pack(x - Math.cos(angle) * d, y - Math.sin(angle) * d);
    if (hazard(point(t))) break;
    trail.push(t);
  }
  return { x, y, angle, aim: angle, length, trail, gap: 0, grace, boost: false, burn: 0 };
}

export function move(p: Swimmer, speed: number, turn: number, sprint: boolean, free = false) {
  p.boost = sprint && (free || p.length > minimum);
  if (p.boost) {
    speed *= 1.8;
    if (!free) p.burn += 1 / 16;
    if (p.burn >= 1) {
      p.length--;
      p.burn--;
    }
  }
  // Store a crossing once it is behind the head. Project back along the previous
  // heading, not the new turn. Rounding near a bank must not strand a link on land.
  if (p.gap + speed >= spacing) {
    const t = pack(p.x - p.gap * Math.cos(p.angle), p.y - p.gap * Math.sin(p.angle));
    // At a tight shoreline turn, rounding can place a sample just inside the
    // clearance margin. Keep the safe previous head instead of leaving a hole.
    p.trail.unshift(hazard(point(t)) ? pack(p.x, p.y) : t);
    p.gap -= spacing;
  }
  // Never below nothing: 10 - 7.7 falls a hair short of 2.3.
  p.gap = Math.max(0, p.gap + speed);
  p.angle = wrap(p.angle + Math.max(-turn, Math.min(turn, wrap(p.aim - p.angle))));
  p.x += speed * Math.cos(p.angle);
  p.y += speed * Math.sin(p.angle);
}

export function near(p: Point, trail: number[], skip = 0, range = contact) {
  for (let j = skip; j < trail.length; j++) {
    const t = trail[j];
    if ((p.x - (t % 4096)) ** 2 + (p.y - Math.floor(t / 4096)) ** 2 < range ** 2) return true;
  }
  return false;
}

/** How much further than usual a swimmer's sides reach. */
export function broaden(r: Swimmer) {
  return radius * (girth(r.length) - 1);
}

export function wreck(s: Arena, r: Swimmer) {
  for (
    let j = 0;
    j < r.trail.length && s.food.length < capacity;
    j += Math.max(3, Math.ceil(r.trail.length / 20))
  ) {
    const p = point(r.trail[j]);
    if (!hazard(p)) s.food.push({ ...p, value: 3 });
  }
}

