import type { Input } from '../../contract';
import {
  bloom,
  bloomRadius,
  distance,
  girth,
  hazard,
  levels,
  names,
  pack,
  point,
  radius,
  season,
  size,
  spacing,
  type Arena,
  type Level,
  type Point,
  type RecordBook,
  type Seed,
  type Swimmer,
} from './world';
import { broaden, capacity, contact, minimum, move, near, neck, random, swimmer, wrap, wreck } from './motion';
import { earnedSkins, fresh, noteTicks, type Carried } from './depth';
import { kingHazard, royals, waters } from './kings';

const pi = Math.PI;
const forage = 340;
const east = 0,
  south = pi / 2,
  west = pi,
  north = -south;
// Keep the first two patrols in view, crossing above and below the opening channel.
const launch = [
  [1800, 1800, east],
  [1580, 1660, west],
  [2000, 1960, east],
  [1100, 590, east],
  [1800, 500, south],
  [2600, 510, west],
  [2950, 1130, north],
  [970, 1080, south],
  [440, 1380, east],
  [3220, 1840, west],
  [740, 2310, east],
  [1690, 2730, north],
  [2530, 2470, east],
  [3020, 3090, north],
  [1290, 3310, west],
  [430, 2950, north],
  [2050, 2790, east],
];

function scatter(s: Arena, count: number, cove = false) {
  const center = bloom(s);
  for (let i = 0; i < count && s.food.length < capacity; i++) {
    let seed: Seed;
    do {
      const x = cove ? center.x + (random(s) * 2 - 1) * bloomRadius : random(s) * size;
      const y = cove ? center.y + (random(s) * 2 - 1) * bloomRadius : random(s) * size;
      seed = { x: Math.round(x), y: Math.round(y), value: random(s) < 0.14 ? 2 : 1 };
    } while (hazard(seed, 26) || (cove && distance(seed, center) > bloomRadius ** 2));
    s.food.push(seed);
  }
}

export function start(level: Level = 0, records?: RecordBook[], seed = 721, carried?: Carried): Arena {
  const s: Arena = {
    kind: 'creek-arena-v1',
    westOpening: level === 0,
    level,
    records: levels.map((_, i) => ({ length: 0, crowns: 0, ...records?.[i] })),
    tick: 0,
    rng: seed >>> 0,
    swimmers: [],
    food: [],
    score: 14,
    lead: 0,
    lives: 2,
    crash: '',
    depth: fresh(carried),
  };
  for (let i = 0; i < names.length; i++) {
    const [x, y, angle] = launch[i];
    s.swimmers.push(swimmer(x, y, angle, i ? 8 + ((7 * i) % 13) + level : s.score));
    for (const d of [55, 112, 174]) {
      const seed = {
        x: x + Math.round(Math.cos(angle) * d),
        y: y + Math.round(Math.sin(angle) * d),
        value: 1,
      };
      if (!hazard(seed, 26)) s.food.push(seed);
    }
  }
  scatter(s, 18, true);
  scatter(s, forage - s.food.length);
  s.records[level].length = Math.max(s.score, s.records[level].length);
  return s;
}

function steer(p: Swimmer, input: Input) {
  const down = (k: 'left' | 'right' | 'up' | 'down') => Number(!!(input.held[k] || input.pressed[k]));
  const x = down('right') - down('left'),
    y = down('down') - down('up');
  if (input.aim !== undefined && Number.isFinite(input.aim)) p.aim = wrap(input.aim);
  else if (x || y) p.aim = Math.atan2(y, x);
  return !!(input.held.a || input.pressed.a);
}

function yieldAt(s: Arena, f: Seed) {
  return f.value * (distance(f, bloom(s)) <= bloomRadius ** 2 ? 2 : 1);
}

// Personalities evaluate the same field differently: take the easy line, cut across a
// smaller swimmer's route, follow a rich wreck, or travel toward the double harvest.
function target(s: Arena, i: number) {
  const r = s.swimmers[i];
  let best = Infinity,
    angle = r.angle;
  function consider(p: Point, attraction: number) {
    const a = Math.atan2(p.y - r.y, p.x - r.x);
    const cost = (Math.sqrt(distance(p, r)) + 70 * Math.abs(wrap(a - r.angle))) / attraction;
    if (cost < best) {
      best = cost;
      angle = a;
    }
  }
  for (const f of s.food) {
    const value = yieldAt(s, f);
    consider(f, i % 4 === 2 ? value ** 2 : Math.sqrt(value));
  }
  if (i % 4 === 1) {
    for (const other of s.swimmers) {
      if (other === r || other.grace || distance(other, r) > 480 ** 2) continue;
      const intercept = {
        x: other.x + 135 * Math.cos(other.angle),
        y: other.y + 135 * Math.sin(other.angle),
      };
      if (!hazard(intercept, 60)) consider(intercept, 2.6 + s.level);
    }
  }
  if (i % 4 === 3 && r.length < s.score) consider(bloom(s), 4 + s.level);
  return angle;
}

// Test escape lanes before committing. Allow extra clearance for moving heads; a
// good lane matters more than a short route to the next meal.
function pilot(s: Arena, i: number) {
  const r = s.swimmers[i];
  const desired = target(s, i);
  let best = Infinity;
  for (const offset of [0, 0.65, -0.65, 1.3, -1.3, 2, -2]) {
    const a = wrap(r.angle + offset);
    let cost = Math.abs(wrap(desired - a)) + Math.abs(offset) * 0.22;
    for (const d of [48, 88, 130]) {
      const probe = { x: r.x + d * Math.cos(a), y: r.y + d * Math.sin(a) };
      if (
        hazard(probe, 32) ||
        kingHazard(s, probe, 32) ||
        s.swimmers.some(
          (other) =>
            !other.grace &&
            ((r !== other && distance(probe, other) < (55 + broaden(other)) ** 2) ||
              near(probe, other.trail, r === other ? neck : 0, 32 + broaden(other))),
        )
      ) {
        cost += 500 / d;
        break;
      }
    }
    if (cost < best) {
      best = cost;
      r.aim = a;
    }
  }
}

function harvest(s: Arena) {
  // Allocate contested food to the nearest head, splitting exact ties symmetrically.
  for (let j = s.food.length - 1; j >= 0; j--) {
    const f = s.food[j];
    // A wider head takes in more water. Of those that reach the seed, the nearest gets it.
    const reaching = s.swimmers.filter((r) => distance(r, f) < (21 + broaden(r)) ** 2);
    if (!reaching.length) continue;
    const closest = Math.min(...reaching.map((r) => distance(r, f)));
    for (const r of reaching) if (distance(r, f) === closest) r.length += yieldAt(s, f);
    s.food.splice(j, 1);
  }
}

function crash(s: Arena, r: Swimmer): Arena['crash'] {
  const shore = hazard(r);
  // A bubble keeps swimmers off you. The land is still the land.
  if (shore || r.grace || (r === s.swimmers[0] && s.depth?.buffs[0])) return shore;
  // You may swim over yourself; rivals may not.
  if (r !== s.swimmers[0] && near(r, r.trail, neck)) return 'tail';
  for (const other of s.swimmers) {
    if (r === other || other.grace) continue;
    // A body is hit at its full width. The head doing the hitting keeps the slim reach.
    const range = contact + broaden(other);
    if (distance(r, other) < range ** 2 || near(r, other.trail, 0, range)) return 'rival';
  }
  // Rivals break on a king's flank. The player's meeting with one is judged in kings.ts.
  return r !== s.swimmers[0] && kingHazard(s, r, contact / 2) ? 'rival' : '';
}

function recover(s: Arena, i: number) {
  const length = i ? 8 + Math.floor(random(s) * 6) : Math.max(minimum, Math.floor(s.swimmers[i].length / 2));
  // A clear runway buys time even after immunity wears off. Prefer the familiar
  // channel for the player. In a crowded endgame choose the longest free lane.
  // The protected player travels 270 units before the shield drops. Check
  // beyond that point for oncoming traffic and leave room to turn.
  const runway = i ? 300 : 480;
  let best = -Infinity,
    next: Swimmer | undefined;
  for (let attempt = 0; attempt < 80; attempt++) {
    const center = !i && !attempt;
    const x = center ? size / 2 : Math.round(300 + random(s) * (size - 600));
    const y = center ? size / 2 : Math.round(300 + random(s) * (size - 600));
    const angle = center ? east : (random(s) * 2 - 1) * pi;
    const r = swimmer(x, y, angle, Math.min(length, 12), i ? 45 : 90);
    if (hazard(r, 60)) continue;
    r.length = length;
    let d = 0;
    for (; d <= runway; d += 30) {
      const p = { x: x + d * Math.cos(angle), y: y + d * Math.sin(angle) };
      if (
        hazard(p, 42) ||
        s.swimmers.some(
          (other, k) => k !== i && (distance(p, other) < (i ? 110 : 210) ** 2 || near(p, other.trail, 0, 60)),
        )
      )
        break;
    }
    const clearTail = r.trail.every((t) =>
      s.swimmers.every(
        (other, k) => k === i || (distance(point(t), other) > 60 ** 2 && !near(point(t), other.trail, 0, 30)),
      ),
    );
    if (!clearTail) r.trail = [];
    const score = d + (clearTail ? 60 : 0);
    if (score > best) {
      best = score;
      next = r;
      if (score > runway + 60) break;
    }
  }
  s.swimmers[i] = next ?? swimmer(size / 2, size / 2, east, length, i ? 45 : 90);
}

function standings(s: Arena, hit: Arena['crash']) {
  const p = s.swimmers[0],
    record = s.records[s.level];
  s.score = Math.max(s.score, p.length);
  record.length = Math.max(record.length, s.score);
  if (s.lead === 600) return;
  if (hit || s.swimmers.some((r) => r !== p && r.length >= p.length)) s.lead = 0;
  else if (++s.lead === 600) record.crowns++;
}

export function swim(s: Arena, input: Input): void {
  if (!s.lives) return;
  s.tick++;
  const [p] = s.swimmers;
  const boost = steer(p, input);
  const [, , dash, frost] = s.depth?.buffs ?? [0, 0, 0, 0];
  for (let i = 1; i < s.swimmers.length; i++) {
    if ((s.tick + i) % (10 - 2 * s.level) === 0) pilot(s, i);
  }
  for (const [i, r] of s.swimmers.entries()) {
    const sprint = i
      ? i % 4 === 1 &&
        r.length > 12 &&
        Math.abs(wrap(r.aim - r.angle)) < 0.15 &&
        s.swimmers.some((other) => r !== other && distance(r, other) < 190 ** 2)
      : boost;
    const speed = i ? (2.3 + s.level * 0.35 + (i % 3) * 0.09) * (frost ? 0.5 : 1) : 3;
    move(r, speed, i ? 0.075 + s.level * 0.015 : 0.1, sprint, !i && !!dash);
  }
  const had = s.depth ? earnedSkins(s.records, s.depth.beaten) : 0;
  waters(s);
  // Keep a tip on a growth tick. Snapshot all impacts before any wreck or respawn.
  harvest(s);
  for (const r of s.swimmers) if (r.trail.length > r.length) r.trail.length = r.length;
  const hits = s.swimmers.map((r) => crash(s, r));
  // Always asked: a crash of your own sends the king away too.
  hits[0] = royals(s, !!hits[0]) || hits[0];
  standings(s, hits[0]);
  if (s.depth) {
    const won = earnedSkins(s.records, s.depth.beaten) & ~had;
    // Say the finest of whatever has just been earned.
    if (won) s.depth.note = { id: 10 + Math.floor(Math.log2(won)), t: noteTicks };
  }
  if (hits[0]) {
    s.lives--;
    s.crash = hits[0];
  }
  for (const [i, r] of s.swimmers.entries()) {
    if (r.grace) r.grace--;
    if (hits[i]) wreck(s, r);
  }
  for (let i = 0; i < hits.length; i++) if (hits[i] && (i || s.lives)) recover(s, i);
  if (s.tick % season === 0) scatter(s, 18, true);
  scatter(s, Math.min(3, forage - s.food.length));
}
