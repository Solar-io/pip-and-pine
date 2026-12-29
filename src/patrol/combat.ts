import { advance, clamp, decay, fields, int, num, pop, type Point } from '../action/kit';
import {
  cost,
  flankVolley,
  duration,
  type Hazard,
  H,
  maxHull,
  W,
  type Beat,
  type Enemy,
  type FlightInput,
  type Formation,
  type Mission,
  type Outcome,
  type Patrol,
  type Shot,
  type Tell,
} from './model';

const near = (a: Point, b: Point, r: number) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= r * r;
const radius = (e: Enemy) => (e.kind === 'boss' ? 45 : e.kind === 'tank' || e.kind === 'guard' ? 23 : 18);
const round = (v: number) => Math.round(v * 100) / 100;
const speed = (s: Patrol) => 174 + 31 * s.level + 7 * s.mission;

function enemy(
  kind: Enemy['kind'],
  path: Enemy['path'],
  origin: number,
  slot: number,
  hp: number,
  fire: number,
): Enemy {
  return { kind, path, origin, slot, hp, max: hp, fire, age: 0, x: origin, y: -32 };
}

const sizes: Record<Formation, number> = { vee: 5, hook: 4, braid: 6, wall: 5, pincer: 6, escort: 5 };
function spawn(s: Patrol, { kind, x }: Beat) {
  switch (kind) {
    case 'gate':
      s.hazards.push({ kind, x, y: 0, age: -1, r: 94 - 9 * s.level - 2 * s.mission });
      return;
    case 'vent':
      s.hazards.push({ kind, x, y: 0, age: -1.25, r: 36 + 3 * s.level });
      return;
    case 'rock':
      s.hazards.push({ kind, x, y: -32, age: 0, r: 30, hp: 4 });
      return;
    case 'mine':
    case 'courier':
    case 'surge':
    case 'aegis':
    case 'repair':
      s.hazards.push({ kind, x, y: -32, age: 0, r: kind === 'courier' ? 18 : 24 });
      return;
  }
  for (let i = 0; i < sizes[kind]; ++i) {
    const tank = (kind === 'escort' && i === 2) || (kind === 'wall' && i % 2 === 1);
    const dart = kind === 'hook' || kind === 'pincer' || (kind === 'braid' && i % 2 === 1);
    const hp = (tank ? 4 : 1) + Number(s.mission >= 4) + Number(tank && s.mission >= 7);
    // Stagger the tips. Only some ships carry live weapons on the opening patrol.
    const armed = tank || i % 2 === 0 || s.level === 2 || s.mission >= 5;
    s.enemies.push(
      enemy(tank ? 'tank' : dart ? 'hornet' : 'beetle', kind, x, i, hp, armed ? 1.15 + i * 0.23 : 9),
    );
  }
}

function formation(e: Enemy, dt: number) {
  const t = (e.age += dt),
    i = e.slot,
    side = i % 2 ? 1 : -1;
  const row = Math.floor(i / 2),
    lead = i - 2;
  const from = e.origin,
    inward = from < 240 ? 1 : -1;
  switch (e.path) {
    case 'vee':
      e.x = from + lead * 52 + 42 * Math.sin(1.6 * t);
      e.y = 85 + 151 * t - Math.abs(lead) * 43;
      break;
    case 'hook': {
      // Lead the file across the bow, then fold back down the entry side.
      const u = Math.max(0, t - i * 0.37);
      e.x = from + inward * 182 * Math.sin(u * 1.2);
      e.y = 36 + 155 * (t - i * 0.37) + 40 * Math.sin(u * 2.4);
      break;
    }
    case 'braid':
      e.x = from + side * 86 * Math.cos(t * 2.3 - row * 0.85);
      e.y = 60 + 166 * t - row * 76 + side * 21;
      break;
    case 'wall':
      e.x = 240 + lead * 81 + (from - 240) * 0.24 * Math.cos(t * 1.6);
      e.y = 50 + 128 * t + Math.cos(t * 2 + lead) * 22;
      break;
    case 'pincer':
      e.x = 240 + (from - 240) * 0.54 + side * (144 + 56 * Math.cos(t * 2 - row * 0.6));
      e.y = 65 + 194 * t - row * 75;
      break;
    case 'escort':
      e.x = from + 45 * Math.sin(t * 1.1) + lead * 54 * Math.cos(t * 1.5);
      e.y = 50 + 136 * t + lead * 34 * Math.sin(t * 1.5);
      break;
  }
  e.x = clamp(e.x, 24, W - 24);
}

// Keep compact saves even during a full spread. Quantize just the projectiles, not clocks.
function seed(s: Patrol, e: Enemy, angle: number, v: number) {
  if (s.seeds.length < 36)
    s.seeds.push({
      x: round(e.x),
      y: round(e.y),
      vx: round(v * Math.cos(angle)),
      vy: round(v * Math.sin(angle)),
    });
}
const aim = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);
function fire(s: Patrol, e: Enemy, dt: number) {
  e.fire = decay(e.fire, dt);
  if (e.fire || e.y < 24 || e.y > 530 || near(s, e, 95)) return;
  const angle = aim(e, s);
  seed(s, e, angle, speed(s));
  if (e.kind === 'tank') {
    for (const side of [-1, 1]) seed(s, e, angle + side * 0.34, speed(s));
  }
  e.fire = e.kind === 'guard' ? 2.35 - 0.24 * s.level - 0.05 * s.mission : 9;
}

function release(s: Patrol, boss: Enemy, t: Tell) {
  const a = aim(boss, t),
    v = speed(s);
  switch (t.kind) {
    case 'fan': {
      const wings = 2 + s.level + Number(s.mission >= 4);
      for (let i = -wings; i <= wings; i++) seed(s, boss, a + i * 0.23, v + 40);
      break;
    }
    case 'ring': {
      const n = 12 + 4 * s.level + 2 * Math.floor(s.mission / 3);
      for (let i = 0; i < n; i++) seed(s, boss, a + (i * Math.PI * 2) / n, v);
      break;
    }
    case 'guard':
      // Rebuild missing wings only: surviving guards never regain hit points.
      for (const slot of [0, 1]) {
        if (s.enemies.some((e) => e.kind === 'guard' && e.slot === slot)) continue;
        const g = enemy('guard', 'boss', boss.x, slot, 3 + Math.floor(s.mission / 4), 1 + slot * 0.45);
        g.x = boss.x;
        g.y = boss.y;
        s.enemies.push(g);
      }
      break;
  }
}

function duel(s: Patrol, m: Mission, boss: Enemy, dt: number) {
  // Freeze the launch point throughout each warning. A rush retraces that exact ray.
  if (!s.tell && !boss.fire) {
    const kind = m.tactics[s.attack % m.tactics.length];
    s.attack = (s.attack + 1) % m.tactics.length;
    s.tell = { kind, x: s.x, y: s.y, age: -(kind === 'rush' ? 1.2 : 0.95) + 0.08 * s.level };
  }
  const t = s.tell;
  if (!t) boss.age += dt;
  const homeX = 240 + (85 + 5 * s.mission) * Math.sin(boss.age * 1.12);
  const homeY = 113 + 30 * Math.sin(boss.age * 1.68);
  boss.x = homeX;
  boss.y = homeY;
  if (t) {
    const before = t.age;
    t.age += dt;
    if (before < 0 && t.age >= 0) release(s, boss, t);
    if (t.kind === 'rush' && t.age >= 0) {
      const fraction = clamp(Math.min(t.age / 0.58, (1.55 - t.age) / 0.83), 0, 1);
      boss.x += (t.x - homeX) * fraction;
      boss.y += (t.y - homeY) * fraction;
    }
    if (t.age >= (t.kind === 'rush' ? 1.55 : t.kind === 'lance' ? 0.65 : 0.32)) {
      s.tell = null;
      boss.fire = 1.7 - 0.25 * s.level - 0.045 * s.mission;
    }
  } else {
    // A single aimed parting shot breaks stationary firing lines between marked attacks.
    if (boss.fire > 0.55 && boss.fire - dt <= 0.55 && boss.age > 1 && !near(boss, s, 95)) {
      seed(s, boss, aim(boss, s), speed(s));
    }
    boss.fire = decay(boss.fire, dt);
  }
  for (const g of s.enemies)
    if (g.kind === 'guard') {
      g.age += dt;
      const side = g.slot ? 1 : -1;
      g.x = clamp(homeX + side * (84 + 15 * Math.sin(g.age * 3)), 24, W - 24);
      g.y = homeY + 61 + side * 26 * Math.sin(g.age * 2);
      fire(s, g, dt);
    }
}

function weapons(s: Patrol, input: FlightInput, dt: number) {
  s.volley ??= 0;
  s.power ??= null;
  if (s.power) {
    s.power.left -= dt;
    if (s.power.left < 1e-8) s.power = null;
  }
  s.safe = decay(s.safe, dt);
  s.open = decay(s.open, dt);
  // Keep exact tick boundaries: residual fractions otherwise turn e.g. six frames into seven.
  s.cooldown = s.cooldown <= dt + 1e-8 ? 0 : s.cooldown - dt;
  s.boost = s.boost <= dt + 1e-8 ? 0 : s.boost - dt;
  if (input.pressed.a && !s.boost && s.power?.kind !== 'surge') s.boost = 12;
  if (input.pressed.b && s.charge === cost(s)) {
    s.charge = 0;
    s.seeds = [];
    // Pulse is an escape window, not a second Aegis. Faster weapons
    // used to refill it under the same shield nearly every wave.
    s.safe = Math.max(s.safe, s.phase === 'boss' ? 1.5 : .75);
    if (s.phase === 'boss') s.open = 3;
    pop(s, s.x, s.y);
  }
  if (s.cooldown || s.bolts.length + 3 > 154) return;
  // Lance trims one frame per rank per three volleys. Fork changes coverage,
  // not the entire gun count. Overdrive and Surge never multiply each other.
  const n = s.volley;
  const frames = 9 - Number(n % 3 < s.rig.lance);
  const surge = s.power?.kind === 'surge';
  s.cooldown = (surge ? 3 : s.boost > 9 ? Math.ceil(frames / 2) : frames) / 60;
  const bolt = (vx: number) => s.bolts.push({ x: round(s.x), y: round(s.y - 14), vx, vy: -690 });
  bolt(0);
  if (flankVolley(s.rig.fork, n)) {
    bolt(-104);
    bolt(104);
  }
  s.volley = (n + 1) % 30;
}

function move(b: Shot, dt: number) {
  b.x = round(b.x + b.vx * dt);
  b.y = round(b.y + b.vy * dt);
}
const numInField = (p: Point) => num(p.x, -8, W + 8) && num(p.y, -8, H + 8);
// Fraction of the tick at first contact, in the target's frame of reference.
// Projectiles can cross a grazing chord without either endpoint being inside.
function entry(a: Point, b: Point, center: Point, r: number, fall = 0) {
  const x = a.x - center.x, y = a.y - center.y;
  const dx = b.x - a.x, dy = b.y - a.y - fall;
  const c = x*x + y*y - r*r;
  if (c <= 0) return 0;
  const speed2 = dx*dx + dy*dy, dot = x*dx + y*dy;
  const disc = dot*dot - speed2*c;
  if (dot >= 0 || disc < 0) return Infinity;
  const t = (-dot - Math.sqrt(disc)) / speed2;
  return t <= 1 ? t : Infinity;
}

function cover(s: Patrol, from: Point, b: Shot, dt: number, limit: number, size: number) {
  let rock: Hazard | undefined;
  for (const h of s.hazards) {
    if (h.kind !== 'rock' || h.hp === 0) continue;
    const t = entry(from, b, h, h.r + size, dt * 156);
    // Starting inside two faces (wall or resumed save): prefer the face
    // nearest the firing side, not whichever happened to be appended last.
    if (t < limit || (t === limit && t !== Infinity && (!rock || (h.y - rock.y) * b.vy < 0))) {
      rock = h;
      limit = t;
    }
  }
  if (!rock) return false;
  // Missing hp is an intact review-save rock. Last hit consumes exactly one
  // shot; mark dead immediately, before the next bolt, seed or cockpit query.
  rock.hp = (rock.hp ?? 4) - 1;
  if (!rock.hp) pop(s, rock.x, rock.y, true);
  else pop(s, from.x, from.y);
  return true;
}

function hits(s: Patrol, dt: number) {
  s.bolts = s.bolts.filter((b) => {
    const from = { x: b.x, y: b.y };
    move(b, dt);
    let target: Enemy | undefined, first = Infinity;
    for (const e of s.enemies) {
      if (!e.hp) continue;
      const t = entry(from, b, e, radius(e) + 4);
      if (t < first || (t === 0 && target && e.y > target.y)) {
        target = e;
        first = t;
      }
    }
    if (cover(s, from, b, dt, first, 4)) return false;
    if (!target) return numInField(b);
    // Record the contact, not an endpoint outside the clipped field.
    b.x = clamp(from.x + (b.x - from.x) * first, -8, W + 8);
    b.y = clamp(from.y + (b.y - from.y) * first, -8, H + 8);
    // The crown's outer plates glance away angled fire. Fork is for guards
    // and swarms; line up the forward gun to finish the duel.
    if (target.kind === 'boss' && b.vx !== 0) {
      pop(s, b.x, b.y);
      return false;
    }
    // Shield deflections count, but the active exposure cannot pay for itself.
    if (!s.open && (!s.safe || s.phase === 'boss')) s.charge = Math.min(cost(s), s.charge + 1);
    if (target.kind === 'boss' && !s.open && s.enemies.some((e) => e.kind === 'guard' && e.hp)) {
      pop(s, b.x, b.y);
    } else if (!--target.hp) {
      ++s.kills;
      s.score += target.kind === 'boss' ? 1000 : 100;
      pop(s, target.x, Math.max(-35, target.y), true);
    } else pop(s, b.x, b.y, true);
    return false;
  });
  s.enemies = s.enemies.filter((e) => e.hp > 0);
}

function damage(s: Patrol) {
  if (!s.hull || s.safe || s.power?.kind === 'aegis') return;
  s.hull--;
  s.safe = 1.5;
  pop(s, s.x, s.y, true);
}

function environment(s: Patrol, dt: number) {
  s.hazards = s.hazards.filter((h) => {
    h.age += dt;
    if (h.age < 0) return true;
    const dx = Math.abs(h.x - s.x);
    switch (h.kind) {
      case 'vent':
        if (dx <= h.r + 10) damage(s);
        return h.age < 1;
      case 'gate':
        h.y += dt * 210;
        if (Math.abs(h.y - s.y) <= 22 && dx + 10 >= h.r) damage(s);
        break;
      case 'rock':
        if (h.hp === 0) return false;
        h.y += dt * 156;
        if (near(h, s, h.r + 10)) damage(s);
        break;
      case 'mine':
        if (h.age < 3 - 1e-8) {
          h.x = clamp(h.x + 82 * Math.cos(h.age * 2) * dt, 28, W - 28);
          h.y += dt * 160;
        } else if (h.age >= 4 - 1e-8) {
          if (near(h, s, 100)) damage(s);
          pop(s, h.x, h.y, true);
          return false;
        }
        break;
      case 'courier':
      case 'surge':
      case 'aegis':
      case 'repair': {
        const courier = h.kind === 'courier';
        if (h.kind !== 'repair') {
          const drift = courier ? 136 : 64;
          h.x = clamp(h.x + drift * Math.cos(h.age * 1.6) * dt, 26, W - 26);
        }
        h.y += dt * (courier ? 166 : 138);
        if (s.hull && near(h, s, h.r + 10)) {
          if (h.kind === 'repair') s.hull = Math.min(maxHull(s), s.hull + 1);
          else if (h.kind === 'courier') s.charge = Math.min(cost(s), s.charge + 2);
          else s.power = { kind: h.kind, left: duration[h.kind] };
          pop(s, h.x, h.y);
          return false;
        }
        break;
      }
    }
    return h.y <= H + 32;
  });
}

export function battle(s: Patrol, m: Mission, input: FlightInput, dt: number): Outcome {
  if (!s.hull) return 'down';
  const start = s.time;
  advance(s, dt);
  if (s.phase === 'flight') {
    // Half-open tick interval, with a tolerance for accumulated 60 Hz clock drift.
    for (const beat of m.beats) if (beat.at >= start - 1e-8 && beat.at < s.time - 1e-8) spawn(s, beat);
    for (const e of s.enemies) {
      formation(e, dt);
      fire(s, e, dt);
    }
    s.enemies = s.enemies.filter((e) => e.y <= H + 32);
  } else {
    if (!start) s.enemies.push(enemy('boss', 'boss', 240, 0, 36 + 7 * s.mission + 9 * s.level, 1.1));
    const boss = s.enemies.find((e) => e.kind === 'boss');
    if (!boss) return 'clear';
    duel(s, m, boss, dt);
  }
  weapons(s, input, dt);
  hits(s, dt);
  if (s.phase === 'boss' && !s.enemies.some((e) => e.kind === 'boss')) return 'clear';
  // Resolve incoming cover before ramming; defer pilot hits until catches
  // so an Aegis caught on the same tick protects against the incoming seed.
  let struck = false;
  s.seeds = s.seeds.filter((b) => {
    const from = { x: b.x, y: b.y };
    move(b, dt);
    const first = entry(from, b, s, 16);
    if (cover(s, from, b, dt, first, 6)) return false;
    if (first === Infinity) return numInField(b);
    struck = true;
    return false;
  });
  environment(s, dt);
  if (struck || (s.tell?.kind === 'lance' && s.tell.age >= 0 && Math.abs(s.x - s.tell.x) <= 38)) damage(s);
  for (const e of s.enemies) if (near(s, e, radius(e) + 10)) damage(s);
  if (!s.hull) return 'down';
  return s.phase === 'flight' && s.time >= m.duration - 1e-8 ? 'boss' : 'flying';
}

// Validate dense JSON arrays, not just their present elements. Never let a save provide
// a resolver, an attack outside the vocabulary, or duplicate the boss to skip its duel.
function bounded<T>(a: T[], cap: number, check: (item: T) => boolean) {
  if (!Array.isArray(a) || a.length > cap) return false;
  for (const item of a) if (!check(item)) return false;
  return true;
}
const target = (p: Point) => num(p.x, 22, 458) && num(p.y, 110, 716);
const shot = (b: Shot) => fields(b, 'x y vx vy') && numInField(b);
function validEnemy(e: Enemy) {
  if (
    !fields(e, 'x y kind path hp max age origin slot fire') ||
    !num(e.x, 22, 458) ||
    !num(e.y, -160, H + 32) ||
    !int(e.hp, 1, e.max) ||
    !num(e.fire, 0, 9) ||
    !num(e.age, 0, 86400) ||
    !num(e.origin, 0, W)
  )
    return false;
  if (e.path === 'boss')
    return e.kind === 'boss'
      ? e.slot === 0 && int(e.max, 36, 117) && e.origin === 240 && num(e.fire, 0, 1.7)
      : e.kind === 'guard' && int(e.slot, 0, 1) && int(e.max, 3, 5);
  if (typeof e.path !== 'string' || !Object.hasOwn(sizes, e.path) || !int(e.slot, 0, sizes[e.path] - 1) || e.age > 7)
    return false;
  if (e.kind === 'tank') return int(e.max, 4, 6) && (e.path === 'escort' || e.path === 'wall');
  return (e.kind === 'beetle' || e.kind === 'hornet') && int(e.max, 1, 2);
}

function validHazard(h: Hazard) {
  if (!fields(h, 'kind age x y r') && !(fields(h, 'kind age x y r hp') && h.kind === 'rock' && int(h.hp, 1, 4)))
    return false;
  if (!num(h.x, 0, W) || !num(h.y, -32, H + 32)) return false;
  switch (h.kind) {
    case 'gate': return num(h.age, -1, 4) && num(h.r, 58, 94);
    case 'vent': return num(h.age, -1.25, 1) && num(h.r, 36, 42) && h.y === 0;
    case 'mine': return num(h.age, 0, 4) && h.age < 4 && h.r === 24;
    case 'rock': return num(h.age, 0, 6) && h.r === 30;
    case 'courier': return num(h.age, 0, 5) && h.r === 18;
    case 'surge': case 'aegis': case 'repair': return num(h.age, 0, 6) && h.r === 24;
    default: return false;
  }
}

export function validFlight(s: Patrol): boolean {
  if (
    !s ||
    !s.rig ||
    !target(s) ||
    !num(s.vx, -335, 335) ||
    !int(s.hull, 0, maxHull(s)) ||
    !num(s.safe, 0, 1.5) ||
    !num(s.boost, 0, 12) ||
    !num(s.open, 0, 3) ||
    !num(s.cooldown, 0, 0.15) ||
    !int(s.charge, 0, cost(s)) ||
    !int(s.kills, 0, 10_000_000) ||
    !int(s.attack, 0, 7) ||
    !num(s.time, 0, 86400)
  )
    return false;
  // A review save lacks both clock fields. It cannot contain a partial
  // action run, a buff, or already chipped cover.
  const current = 'power' in s || 'volley' in s;
  if (current) {
    if (!int(s.volley, 0, 29)) return false;
    const p = s.power;
    if (p !== null && (!p || s.phase !== 'flight' || !fields(p, 'kind left') ||
      (p.kind !== 'surge' && p.kind !== 'aegis') || !num(p.left, 0, duration[p.kind]) || !p.left)) return false;
  }
  const t = s.tell;
  if (
    t !== null &&
    !(
      fields(t, 'kind age x y') &&
      target(t) &&
      ['fan', 'lance', 'rush', 'ring', 'guard'].includes(t.kind) &&
      num(t.age, t.kind === 'rush' ? -1.2 : -0.95, t.kind === 'rush' ? 1.55 : t.kind === 'lance' ? 0.65 : 0.32)
    )
  )
    return false;
  if (
    !bounded(
      s.fx,
      48,
      (f) =>
        fields(f, 'x y life hot') &&
        num(f.x, -8, W + 8) &&
        // Incoming ships can be struck just before reaching the top edge.
        num(f.y, -8 - 27, H + 32) &&
        num(f.life, 0, 0.42) &&
        typeof f.hot === 'boolean',
    ) ||
    !bounded(
      s.bolts,
      154,
      (b) => shot(b) && b.vy === -690 && int(b.vx, -312, 312) && int(b.vx / 104, -s.rig.fork, s.rig.fork),
    ) ||
    !bounded(s.seeds, 36, (b) => shot(b) && num(b.vx, -350, 350) && num(b.vy, -350, 350)) ||
    !bounded(s.hazards, 6, validHazard) ||
    !bounded(s.enemies, 12, validEnemy)
  )
    return false;
  if (!current && s.hazards.some(h => h.hp !== undefined ||
    (h.kind !== 'gate' && h.kind !== 'rock' && h.kind !== 'repair' && h.kind !== 'vent'))) return false;
  const boss = s.phase === 'boss' || s.checkpoint !== null;
  if (!boss) return !t && !s.open && !s.attack && s.enemies.every((e) => e.path !== 'boss');
  const cores = s.enemies.filter((e) => e.kind === 'boss');
  const guards = s.enemies.filter((e) => e.kind === 'guard');
  if (
    s.hazards.length ||
    s.enemies.length !== cores.length + guards.length ||
    new Set(guards.map((e) => e.slot)).size !== guards.length
  )
    return false;
  if (!s.time) return !t && !s.attack && !s.enemies.length;
  return cores.length === (s.phase === 'dock' || s.phase === 'won' ? 0 : 1);
}
