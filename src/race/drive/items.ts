// Mystery box items. Every one has an answer: a shield, a line change or a jump.
import { lap, reach, sample } from '../circuit';
import { drivers, type Driver, type Grid, type Item } from '../grid';
import type { Input } from '../../contract';

export const guard = 2.6; // shield life, from the moment it is collected
export const owlFall = 2.4; // seconds from launch to landing
export const owlLock = 1; // the owl stops following this long before it lands
export const bramble = 14; // seconds a patch stays on the road
export const patches = 12;
export const clap = 0.5; // how long the drum ring is drawn
const drumReach = 16; // metres either way

export const itemNames = { sting: 'Sting', shield: 'Shield', bramble: 'Bramble', drum: 'Drumclap', kite: 'Kite', owl: 'Owl' };
type Boxed = 'sting' | 'bramble' | 'drum' | 'kite' | 'owl';

// Weights by place. The leader gets things to defend with; the back gets ways forward.
const odds: [last: number, weights: Partial<Record<Boxed, number>>][] = [
  [1, { bramble: 55, drum: 25, sting: 20 }],
  [3, { sting: 40, drum: 25, bramble: 20, kite: 15 }],
  [6, { kite: 35, sting: 30, drum: 20, owl: 15 }],
  [8, { kite: 45, owl: 30, sting: 25 }],
];

// A repeatable draw from the race itself: a reload replays it, a different line changes it.
export function draw(s: Grid, id: number, index: number): Boxed {
  const d = drivers(s)[id];
  let place = 1,
    lead = d.distance;
  for (const r of drivers(s)) {
    if (r.distance > d.distance) place++;
    lead = Math.max(lead, r.distance);
  }
  if (lead - d.distance > 90) place = 8;
  const [, weights] = odds.find(([last]) => place <= last)!;
  let x = Math.imul(Math.round(s.time * 60) + 1, 0x9e3779b1) ^ Math.imul(index + 7, 40503) ^ Math.imul(id + 3, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 13), 0x297a2d39);
  const all = Object.entries(weights) as [Boxed, number][];
  let roll = (((x ^ (x >>> 16)) >>> 0) / 2 ** 32) * all.reduce((n, [, w]) => n + w, 0);
  return (all.find(([, w]) => (roll -= w) < 0) ?? all[0])[0];
}

export function signal(s: Grid, d: Driver, message: string) {
  if (s === d) s.action = { flash: 0.85, message };
}
export function burst(s: Grid, d: Driver, duration: number, message: string) {
  d.boost = Math.min(3, d.boost + duration);
  signal(s, d, message);
}
export function crash(s: Grid, d: Driver, message = 'Wipeout') {
  d.speed *= 0.44;
  d.stun = 0.53;
  d.drift = d.boost = 0;
  signal(s, d, message);
}
export function raise(s: Grid, d: Driver) {
  d.shield = guard;
  signal(s, d, 'Shield up');
}

function target(s: Grid, d: Driver, field: Driver[]) {
  let found: Driver | undefined,
    best = Infinity;
  for (const r of field) {
    const gap = r.distance - d.distance;
    if (r === d || r.threat || r.stun || r.shield || Math.abs(gap) > 110) continue;
    // Prefer passing; defend backwards only from the lead.
    if (gap < 0 && field.some((k) => k.distance > d.distance)) continue;
    if (Math.abs(gap) < best) {
      best = Math.abs(gap);
      found = r;
    }
  }
  return found;
}
const inDrum = (d: Driver, r: Driver) => r !== d && !r.flight && !r.stun && Math.abs(r.distance - d.distance) < drumReach;

/** Spend the held item. False keeps it: there was nothing to use it on. */
function spend(s: Grid, d: Driver, item: Item, field: Driver[], manual: boolean): boolean {
  switch (item) {
    case 'sting': {
      const r = target(s, d, field);
      if (!r) return false;
      r.threat = 0.85;
      signal(s, r, 'Incoming!');
      signal(s, d, 'Sting');
      return true;
    }
    case 'bramble': {
      // A rival waits for somebody to be behind it.
      if (!manual && !field.some((r) => r !== d && d.distance - r.distance > 3 && d.distance - r.distance < 60))
        return false;
      const drops = (s.drops ??= []);
      drops.push([d.distance - 4, d.lane, bramble]);
      if (drops.length > patches) drops.shift();
      signal(s, d, 'Bramble');
      return true;
    }
    case 'drum': {
      const hit = field.filter((r) => inDrum(d, r));
      if (!hit.length) return false;
      for (const r of hit) {
        if (r.shield) {
          signal(s, r, 'Blocked');
          continue;
        }
        r.speed *= 0.6;
        r.stun = 0.35;
        r.drift = r.boost = 0;
        r.lane = Math.max(-1.18, Math.min(1.18, r.lane + (r.lane >= d.lane ? 0.4 : -0.4)));
        signal(s, r, 'Shockwave');
      }
      s.ring = [d.distance, d.lane, clap];
      signal(s, d, 'Drumclap');
      return true;
    }
    case 'kite':
      d.shield = guard;
      burst(s, d, 2.6, 'Kite');
      return true;
    case 'owl': {
      const cars = drivers(s);
      let lead = d;
      for (const r of field) if (r.distance > lead.distance) lead = r;
      if (lead === d || s.owl) return false;
      s.owl = [cars.indexOf(lead), owlFall, lead.lane];
      signal(s, lead, 'Owl overhead');
      signal(s, d, 'Owl');
      return true;
    }
    default:
      return false;
  }
}

export function use(s: Grid, d: Driver, field: Driver[], input: Input) {
  // Older saves may still be holding a shield.
  if (d.item === 'shield') {
    d.item = null;
    raise(s, d);
  }
  if (d.stun) return;
  const manual = d === s;
  if (d.charge && !d.boost && (manual ? input.held.a || input.pressed.a : !d.flight)) {
    d.charge = false;
    burst(s, d, 1.65, 'Boost');
  }
  // A fresh press only: a key still held down must not fire the next pickup.
  if (!d.item || (manual && !input.pressed.b)) return;
  if (spend(s, d, d.item, field, manual)) d.item = null;
  else if (manual) signal(s, d, 'No target');
}

/** Owl, ring and bramble clocks. */
export function sky(s: Grid, field: Driver[], dt: number) {
  const tick = (x: number) => Math.max(0, x - dt);
  if (s.ring) {
    s.ring[2] = tick(s.ring[2]);
    if (!s.ring[2]) delete s.ring;
  }
  if (s.drops) s.drops = s.drops.map(([at, lane, t]): [number, number, number] => [at, lane, tick(t)]).filter(([, , t]) => t > 1e-9);
  if (!s.owl) return;
  const [id, left] = s.owl,
    d = drivers(s)[id];
  if (!field.includes(d)) {
    delete s.owl;
    return;
  }
  s.owl[1] = tick(left);
  if (s.owl[1] > owlLock) s.owl[2] = d.lane;
  if (s.owl[1] > 1e-9) return;
  const width = sample(s.course, d.distance).width;
  if (Math.abs(d.lane - s.owl[2]) * width >= 3.2) signal(s, d, 'Dodged');
  else if (d.shield) signal(s, d, 'Blocked');
  else crash(s, d, 'Owl strike');
  delete s.owl;
}

/** A kart that drives through a patch spins; a shield sweeps it away. */
export function thorns(s: Grid, d: Driver, from: number) {
  if (d.flight || d.stun || !s.drops) return;
  const travelled = d.distance - from;
  for (let i = 0; i < s.drops.length; i++) {
    const [at, lane] = s.drops[i];
    const ahead = (((at - from) % lap) + lap) % lap;
    if (!ahead || ahead > travelled || Math.abs(d.lane - lane) > reach + 0.04) continue;
    s.drops.splice(i, 1);
    if (d.shield) signal(s, d, 'Blocked');
    else crash(s, d, 'Bramble!');
    return;
  }
}
