import {
  farewell,
  firstKing,
  kings,
  kingStays,
  dukeStays,
  maxDrops,
  nextKing,
  noteTicks,
  powers,
  returnKing,
  type Depth,
  type King,
} from './depth';
import { broaden, contact, move, near, neck, random, swimmer, wrap, wreck } from './motion';
import { bloom, distance, hazard, point, radius, size, spacing, type Arena, type Point, type Swimmer } from './world';

const ring = 130,
  sighted = 330,
  diving = 520,
  stare = 60,
  crowding = 250,
  lunge = 480,
  pointBlank = 220,
  overshoot = 130;
const dropEvery = 600;

/** How far a king's sides reach beyond an ordinary swimmer's. */
export function flank(k: King) {
  return radius * (kings[k.id].girth - 1);
}

export function kingHazard(s: Arena, p: Point, range: number) {
  const k = s.depth?.king;
  if (!k) return false;
  const reach = range + flank(k);
  return distance(p, k.body) < reach ** 2 || near(p, k.body.trail, 0, reach);
}

/** Whether the king has stopped looking out for your wake. */
export function committed(s: Arena) {
  const d = s.depth,
    k = d?.king;
  if (!d || !k) return false;
  if (k.id === 0) return distance(k.body, bloom(s)) < sighted ** 2;
  return k.id === 2 && k.mode > 0;
}

// A curled-up swimmer is easy to see. Only a body laid out straight slips past Bramble.
function stretched(p: Swimmer) {
  const j = Math.min(p.trail.length, 14) - 1;
  return j > 0 && distance(p, point(p.trail[j])) > (0.82 * spacing * (j + 1)) ** 2;
}

// Magpie only starts for a prize when you are nowhere near the way to it, so anything
// left lying around never fools her: you have to dart in after she stares.
function open(s: Arena, from: Point, to: Point) {
  const p = s.swimmers[0],
    steps = Math.ceil(Math.sqrt(distance(from, to)) / 30);
  for (let j = 1; j <= steps; j++) {
    const at = { x: from.x + ((to.x - from.x) * j) / steps, y: from.y + ((to.y - from.y) * j) / steps };
    if (hazard(at, 20) || distance(at, p) < crowding ** 2 || near(at, p.trail, 0, 70)) return false;
  }
  return true;
}

// A clear spot between lo and hi from a point.
function around(s: Arena, p: Point, lo: number, hi: number, pad: number, roll = () => random(s)): Point | null {
  for (let attempt = 0; attempt < 40; attempt++) {
    const a = roll() * 2 * Math.PI,
      d = lo + roll() * (hi - lo);
    const spot = { x: Math.round(p.x + d * Math.cos(a)), y: Math.round(p.y + d * Math.sin(a)) };
    if (!hazard(spot, pad)) return spot;
  }
  return null;
}

function drop(s: Arena, d: Depth, from: Point = s.swimmers[0]) {
  // A stream of its own: an untouched power-up must not reshuffle the rivals, so the
  // water plays exactly as before until you choose to take one.
  let n = (s.rng ^ Math.imul(s.tick, 2654435761)) >>> 0;
  const roll = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  const spot = around(s, from, 280, 520, 50, roll);
  if (!spot) return;
  d.drops.push({ ...spot, kind: Math.floor(roll() * powers.length) });
  if (d.drops.length > maxDrops) d.drops.shift();
}

function arrive(s: Arena, d: Depth) {
  const spot = around(s, s.swimmers[0], 650, 900, 90);
  if (!spot) return;
  const waiting = kings.findIndex((_, i) => !(d.beaten & (1 << i)));
  const id = waiting < 0 ? Math.floor(random(s) * kings.length) : waiting;
  const p = s.swimmers[0];
  const body = swimmer(spot.x, spot.y, Math.atan2(p.y - spot.y, p.x - spot.x), kings[id].length);
  d.king = { id, mode: 0, t: id === 1 ? 180 : 0, body, stay: (id === 1 ? dukeStays : kingStays) + farewell };
  d.note = { id: 5 + id, t: noteTicks };
}

// Turn toward a point, keeping off the land and, while still looking, off your wake.
function seek(s: Arena, k: King, to: Point, careful: boolean) {
  const r = k.body,
    p = s.swimmers[0];
  const desired = Math.atan2(to.y - r.y, to.x - r.x);
  let best = Infinity;
  for (const offset of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, Math.PI]) {
    const a = wrap(desired + offset);
    let cost = Math.abs(offset);
    for (const d of [45, 90, 140]) {
      const probe = { x: r.x + d * Math.cos(a), y: r.y + d * Math.sin(a) };
      if (hazard(probe, 30) || (careful && (distance(probe, p) < 80 ** 2 || near(probe, p.trail, 0, 60)))) {
        cost += 600 / d;
        break;
      }
    }
    if (cost < best) {
      best = cost;
      r.aim = a;
    }
  }
}

function swimKing(s: Arena, d: Depth, k: King) {
  const r = k.body,
    p = s.swimmers[0],
    pace = d.buffs[3] ? 0.5 : 1;
  if (k.t) k.t--;
  k.stay = Math.max(0, (k.stay ?? kingStays + farewell) - 1);
  // The visit is over: he swims away from you, though never in the middle of an attack.
  if (parting(k)) {
    seek(s, k, { x: 2 * r.x - p.x, y: 2 * r.y - p.y }, true);
    return move(r, 2.6 * pace, 0.07, false);
  }
  if (k.id === 1) {
    if (k.mode === 0) {
      const far = distance(r, p);
      if (!k.t && far < lunge ** 2 && far > pointBlank ** 2) {
        // The line is fixed when he starts to flash, so there is time to leave it.
        r.angle = r.aim = wrap(Math.atan2(p.y - r.y, p.x - r.x));
        k.mode = 1;
        k.t = 75;
        return;
      }
      seek(s, k, p, true);
      return move(r, 2.4 * pace, 0.05, false);
    }
    if (k.mode === 1 && !k.t) {
      // He stops a little beyond you, near enough to reach while he sees stars.
      k.mode = 2;
      const along = (p.x - r.x) * Math.cos(r.angle) + (p.y - r.y) * Math.sin(r.angle);
      k.t = Math.max(30, Math.min(70, Math.ceil((along + overshoot) / 8)));
    } else if (k.mode === 2) {
      const ahead = { x: r.x + 45 * Math.cos(r.angle), y: r.y + 45 * Math.sin(r.angle) };
      if (k.t && !hazard(ahead, 20)) return move(r, 8 * pace, 0, false);
      k.mode = 3;
      k.t = 240;
    } else if (k.mode === 3 && !k.t) {
      k.mode = 0;
      k.t = 150;
    }
    return;
  }
  if (k.id === 0) {
    const blind = committed(s),
      c = bloom(s);
    const a = Math.atan2(r.y - c.y, r.x - c.x) + 0.6;
    const goal = blind ? { x: c.x + ring * Math.cos(a), y: c.y + ring * Math.sin(a) } : c;
    seek(s, k, goal, !blind || !stretched(p));
    return move(r, 2.5 * pace, 0.06, false);
  }
  const prize = [...d.drops].sort((a, b) => distance(r, a) - distance(r, b))[0];
  // Taking the prize first calls the dive off.
  if (k.mode && (!prize || distance(r, prize) > diving ** 2 || !k.t)) {
    k.mode = 0;
    k.t = 150;
  }
  if (k.mode === 1) {
    r.angle = r.aim = Math.atan2(prize.y - r.y, prize.x - r.x);
    if (k.t > 120) return;
    k.mode = 2;
  }
  if (k.mode === 2) {
    r.aim = Math.atan2(prize.y - r.y, prize.x - r.x);
    move(r, 3.6 * pace, 0.12, false);
    if (distance(r, prize) < 40 ** 2) {
      d.drops.splice(d.drops.indexOf(prize), 1);
      k.mode = 0;
      k.t = 150;
    }
    return;
  }
  if (!k.t && prize && distance(r, prize) < diving ** 2 && open(s, r, prize)) {
    k.mode = 1;
    k.t = 120 + stare;
    return;
  }
  seek(s, k, prize && distance(r, prize) > 300 ** 2 ? prize : p, true);
  move(r, 2.4 * pace, 0.07, false);
}

const parting = (k: King) => k.mode === 0 && k.stay !== undefined && k.stay <= farewell;
// Out of sight, or out of patience: the river is clear until the next visit.
const gone = 800;

/** Run the timers, move the king and hand out power-ups. Called after everyone has moved. */
export function waters(s: Arena) {
  const d = s.depth;
  if (!d) return;
  const p = s.swimmers[0];
  d.buffs = d.buffs.map((n) => Math.max(0, n - 1));
  if (d.note.t && !--d.note.t) d.note.id = 0;
  // Magpie needs something to dive for.
  if (s.tick % dropEvery === 0) drop(s, d);
  if (d.king?.id === 2 && !d.drops.length && s.tick % 180 === 0) drop(s, d, d.king.body);
  for (let i = d.drops.length - 1; i >= 0; i--) {
    const item = d.drops[i];
    if (distance(p, item) >= (34 + broaden(p)) ** 2) continue;
    d.drops.splice(i, 1);
    d.buffs[item.kind] = powers[item.kind].ticks;
    d.note = { id: 1 + item.kind, t: noteTicks };
  }
  if (d.buffs[1]) {
    for (const f of s.food) {
      const far = Math.sqrt(distance(p, f));
      if (far > 170 + broaden(p) || far < 8) continue;
      f.x = Math.round(f.x + ((p.x - f.x) / far) * 7);
      f.y = Math.round(f.y + ((p.y - f.y) / far) * 7);
    }
  }
  if (d.king) {
    swimKing(s, d, d.king);
    const { body } = d.king;
    // Kings cross land untroubled, but never leave the creek or outgrow themselves.
    body.x = Math.max(40, Math.min(size - 40, body.x));
    body.y = Math.max(40, Math.min(size - 40, body.y));
    if (body.trail.length > body.length) body.trail.length = body.length;
    if (parting(d.king) && (!d.king.stay || distance(body, p) > gone ** 2)) {
      d.king = null;
      d.due = s.tick + nextKing;
    }
  }
  else if (s.tick >= Math.max(firstKing, d.due)) arrive(s, d);
}

/**
 * Judge the meeting of player and king: beat it, crash on it, or neither.
 * Returns the player's crash. A king only falls to its own habit.
 */
export function royals(s: Arena, crashed: boolean): Arena['crash'] {
  const d = s.depth,
    k = d?.king;
  if (!d) return '';
  const leave = () => {
    d.king = null;
    d.due = s.tick + returnKing;
    d.note = { id: 0, t: 0 };
  };
  // Your own crash sends the king away for a while, so you recover in clear water.
  if (crashed) {
    if (k) leave();
    return '';
  }
  if (!k) return '';
  const p = s.swimmers[0],
    r = k.body,
    range = contact + flank(k);
  const heads = distance(p, r) < range ** 2;
  // Duke Pike falls to a bump on his dizzy head. The others swim into your body.
  const dizzy = k.id === 1 && k.mode === 3;
  const caught =
    k.id === 1
      ? dizzy && heads
      : committed(s) &&
        !heads &&
        (k.id === 2 || stretched(p)) &&
        near(r, p.trail, neck, contact + flank(k) + broaden(p));
  if (caught) {
    const reward = kings[k.id].reward;
    d.beaten |= 1 << k.id;
    p.length += reward;
    s.lives = 2;
    s.crash = '';
    wreck(s, r);
    d.note = { id: 8 + k.id, t: noteTicks };
    d.king = null;
    d.due = s.tick + nextKing;
    return '';
  }
  // Duke Pike only hurts in mid-charge, leaping your body so only his head catches you.
  if ((k.id === 1 && k.mode !== 2) || p.grace || d.buffs[0] || !(heads || near(p, r.trail, 0, range))) return '';
  leave();
  return 'rival';
}

