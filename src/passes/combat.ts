import {
  HEIGHT,
  WIDTH,
  blockCooldown,
  difficulties,
  kinds,
  powers,
  priorities,
  spells,
  tools,
  contactRadius,
  guardRadius,
  invested,
  maxLevel,
  ranger,
  refund,
  towerLevel,
  towerRank,
  type Battle,
  type Command,
  type Difficulty,
  type Effect,
  type Enemy,
  type Foe,
  type Point,
  type Tower,
} from './model';
import { gap, locate, maps, project, totals } from './maps';
import { waves } from './formations';
import { battery, type Look } from '../shots';

const settings = {
  Easy: { hearts: 18, gold: 195, strength: 0.78 },
  Normal: { hearts: 12, gold: 150, strength: 1 },
  Hard: { hearts: 8, gold: 140, strength: 1.15 },
};
// Base health, stride, flat physical defense, breach cost. Heavy foes also
// shrug off part of a shove, so a rear guard matters even with Squall up.
const stats = {
  Scout: { hp: 60, speed: 86, armor: 0, leak: 1 },
  Runner: { hp: 44, speed: 145, armor: 0, leak: 1 },
  Guard: { hp: 94, speed: 71, armor: 8, leak: 2 },
  Ram: { hp: 175, speed: 64, armor: 5, leak: 4 },
  Warden: { hp: 260, speed: 78, armor: 9, leak: 5 },
  Crown: { hp: 575, speed: 55, armor: 12, leak: null }, // All remaining hearts.
};
const flashLife = 0.28;
/** Defeats that the landing shot draws itself, when it gets there. */
export const carried = new WeakSet<Effect>();
const reward = 4,
  stipend = 42;
const level = (kills: number) => 1 + Math.floor(kills / 24);
const elite = (kind: Foe) => kind === 'Warden' || kind === 'Crown';
// What each branch of a tower fires: plain, then its two specializations.
const looks: Record<Tower['kind'], [Look, Look, Look]> = {
  Archer: ['arrow', 'needle', 'flock'],
  Frost: ['shard', 'glacier', 'rime'],
  Ember: ['fireball', 'slag', 'cinder'],
};
/** The arrows, ice and fire on screen. Drawn only: the rules below never read it. */
export const shots = battery<Battle, Enemy>({
  at: (b, e) => locate(b.map, e),
  health: 'hp',
  signs: ['slow', 'mark', 'armor'],
  walk(b, e, dt) {
    if (!e.root) e.distance = Math.min(totals[b.map][e.route], e.distance + roadSpeed(b.map, e, false) * dt);
  },
});
// Where the ranger starts: on the road, so it is in the fight from wave one.
export const posts: Point[] = [
  [218, 240],
  [320, 243],
  [583, 278],
  [154, 239],
  [442, 247],
];
// Saves from before the ranger acted on its own start it here, out of reach.
const oldPosts: Point[] = [
  [80, 295],
  [515, 370],
  [230, 100],
  [793, 240],
  [530, 390],
];
const inside = (p: unknown): p is Point =>
  Array.isArray(p) &&
  p.length === 2 &&
  Number.isFinite(p[0]) &&
  p[0] >= 0 &&
  p[0] <= WIDTH &&
  Number.isFinite(p[1]) &&
  p[1] >= 0 &&
  p[1] <= HEIGHT;

export function newBattle(map: number, difficulty: Difficulty): Battle {
  const { hearts, gold } = settings[difficulty];
  const start = posts[map];
  return {
    map,
    difficulty,
    wave: 0,
    live: false,
    result: null,
    elapsed: 0,
    gold,
    lives: hearts,
    maxLives: hearts,
    kills: 0,
    towers: maps[map].sites.map(() => null),
    enemies: [],
    blocks: [],
    effects: [],
    hero: { at: start, to: start, level: 1, xp: 0, hp: ranger(1).health, maxHp: ranger(1).health, cool: 0, revive: 0 },
    cooldown: { Block: 0, Flare: 0, Squall: 0, Briar: 0 },
    spawn: 0,
    next: 0,
    serial: 0,
  };
}
export function canLaunch(b: Battle) {
  return !b.live && !b.result && b.wave < waves[b.map].length && b.towers.some(Boolean);
}
export function forecast(b: Battle): string {
  const number = b.wave + Number(!b.live && !b.result);
  if (!number) return '';
  const wave = waves[b.map][number - 1];
  const lanes = [[''], ['North', 'South'], ['West', 'East'], ['Upper', 'Lower'], ['West', 'East']][b.map];
  const lines = lanes.map((name, route) => {
    const here = wave.filter((o) => o.route === route);
    if (!here.length) return '';
    const groups = [...new Set(here.map((o) => o.kind))].map((kind) => {
      const n = here.filter((o) => o.kind === kind).length;
      if (kind === 'Crown') return 'Defeat the Crown or lose';
      const cost = kind === 'Warden'
        ? ` (elite −${stats[kind].leak})`
        : kind === 'Ram' ? ` (−${stats[kind].leak})` : '';
      return `${n} ${kind}${n > 1 ? 's' : ''}${cost}`;
    });
    return (name ? `${name}: ` : '') + groups.join(' · ');
  });
  return `${number}/${waves[b.map].length} · ${lines.filter(Boolean).join(' / ')}`;
}
function flash(b: Battle, kind: Battle['effects'][number]['kind'], from: Point, to: Point) {
  b.effects.push({ kind, from, to, life: flashLife });
}
function hurt(b: Battle, e: Enemy, amount: number, pierce = true) {
  if (e.hp <= 0) return;
  const damage = Math.max(1, amount - (pierce ? 0 : e.armor));
  e.hp -= damage * (e.mark > 0 ? 1.55 : 1);
  if (e.hp > 0) return;
  b.kills++;
  b.gold += reward;
  const h = b.hero;
  h.xp = b.kills % 24;
  if (h.level < level(b.kills)) {
    h.maxHp = ranger(++h.level).health;
    if (!h.revive) h.hp = h.maxHp;
  }
  flash(b, 'Hit', locate(b.map, e), locate(b.map, e));
}
function hazardous(b: Battle, p: Point) {
  const zone = maps[b.map].hazard;
  return gap(zone.center, p) <= zone.radius;
}
function thaw(b: Battle, p: Point) {
  return b.map === 3 && hazardous(b, p);
}

export function apply(b: Battle, c: Command): boolean {
  if (b.result || !c || typeof c !== 'object') return false;
  if ('site' in c && (!Number.isInteger(c.site) || c.site < 0 || c.site >= b.towers.length)) return false;
  switch (c.type) {
    case 'launch':
      if (!canLaunch(b)) return false;
      b.wave++;
      b.live = true;
      b.elapsed = b.spawn = b.next = 0;
      return true;
    case 'build': {
      if (!kinds.includes(c.kind) || b.towers[c.site] !== null || b.gold < tools[c.kind].cost) return false;
      b.gold -= tools[c.kind].cost;
      b.towers[c.site] = { kind: c.kind, branch: null, priority: 'First', cool: 0 };
      return true;
    }
    case 'upgrade': {
      const t = b.towers[c.site];
      if (!t || (c.branch !== 0 && c.branch !== 1) || (t.branch !== null && t.branch !== c.branch))
        return false;
      const next = towerLevel(t) + 1;
      if (next > maxLevel) return false;
      const { price } = towerRank({ ...t, branch: c.branch }, next);
      if (b.gold < price) return false;
      b.gold -= price;
      t.branch = c.branch;
      if (next === 3 || next === 4) t.level = next;
      return true;
    }
    case 'target': {
      const t = b.towers[c.site];
      if (!t || !priorities.includes(c.priority) || t.priority === c.priority) return false;
      t.priority = c.priority;
      return true;
    }
    case 'sell': {
      const t = b.towers[c.site];
      if (!t) return false;
      const back = refund(t);
      if (b.gold + back < tools.Archer.cost && b.towers.filter(Boolean).length === 1) return false;
      b.gold += back;
      b.towers[c.site] = null;
      return true;
    }
    case 'move':
      if (b.hero.revive || !inside(c.at) || !gap(b.hero.to, c.at)) return false;
      b.hero.to = [...c.at];
      if (!b.live) b.hero.at = b.hero.to;
      return true;
    case 'block': {
      if (!b.live || b.cooldown.Block || !inside(c.at)) return false;
      const road = project(b.map, c.at);
      if (road.gap > 60) return false;
      b.blocks.push({ at: road.at, hp: 120, life: 5 });
      b.cooldown.Block = blockCooldown;
      flash(b, 'Block', road.at, road.at);
      return true;
    }
    case 'cast': {
      if (!b.live || !powers.includes(c.power) || b.cooldown[c.power] || !inside(c.at)) return false;
      const spell = spells[c.power];
      b.cooldown[c.power] = spell.cooldown;
      flash(b, c.power, [...c.at], [...c.at]);
      for (const e of b.enemies) {
        const p = locate(b.map, e);
        if (gap(p, c.at) > spell.radius) continue;
        if (c.power === 'Flare') {
          e.armor = 0;
          hurt(b, e, 82 + 14 * b.wave);
        } else if (!thaw(b, p)) {
          if (c.power === 'Squall') e.distance = Math.max(0, e.distance - (elite(e.kind) ? 65 : 160));
          else {
            e.root = 3;
            if (elite(e.kind)) e.mark = 3;
          }
        }
      }
      b.enemies = b.enemies.filter((e) => e.hp > 0);
      return true;
    }
    default:
      return false;
  }
}

function enemy(b: Battle, index: number): Enemy {
  const { kind, route } = waves[b.map][b.wave - 1][index];
  const { hp, armor, speed } = stats[kind];
  const maxHp = Math.round(hp * (1 + 0.22 * (b.wave - 1)) * settings[b.difficulty].strength);
  return {
    kind,
    route,
    id: b.serial + 1,
    distance: 0,
    hp: maxHp,
    maxHp,
    armor,
    speed,
    slow: 0,
    mark: 0,
    root: 0,
  };
}
const decay = (time: number, dt: number) => Math.max(0, time - dt);
// Use the same pace for actual movement and the Block preview. Root is
// temporary; a wall should still sit down the road when the root wears off.
export function roadSpeed(map: number, e: Enemy, inZone: boolean) {
  let stride = e.speed;
  if (inZone && map === 0) stride *= 1.8;
  if (inZone && map === 4 && elite(e.kind)) stride *= 2.2;
  return stride * (e.slow && !(inZone && map === 3) ? (elite(e.kind) ? 0.85 : 0.52) : 1);
}
function advance(b: Battle, e: Enemy, fought: boolean, dt: number) {
  const at = locate(b.map, e);
  const inZone = hazardous(b, at);
  if (inZone) {
    switch (b.map) {
      case 1:
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.12 * dt);
        break;
      case 2:
        e.armor = Math.max(e.armor, 8);
        break;
      case 3:
        e.slow = e.root = 0;
        break;
    }
  }
  const block = b.blocks.find((wall) => wall.hp > 0 && gap(wall.at, at) <= 28);
  const h = b.hero;
  const pressure = elite(e.kind) ? 42 : e.kind === 'Ram' ? 32 : 12;
  if (block) {
    // The Crown braces against the palisade. Its exposed flank takes marked
    // damage, but ordinary escorts can still tear the wall down quickly.
    if (e.kind === 'Crown') e.mark = Math.max(e.mark, 0.5);
    block.hp -= dt * (e.kind === 'Crown' ? 24 : pressure);
  } else if (fought && h.hp > 0) {
    h.hp = Math.max(0, h.hp - dt * pressure);
    if (!h.hp) h.revive = 7;
  } else if (!e.root) e.distance += roadSpeed(b.map, e, inZone) * dt;
  e.slow = decay(e.slow, dt);
  e.mark = decay(e.mark, dt);
  e.root = decay(e.root, dt);
}
const remaining = (b: Battle, e: Enemy) => totals[b.map][e.route] - e.distance;
type Target = { e: Enemy; at: Point };
function fire(b: Battle, tower: Tower, from: Point, targets: Target[]) {
  const { kind, branch, priority } = tower;
  const { damage, range, cool, targets: picks = 1, splash = 0 } = towerRank(tower);
  const list = targets.filter((t) => t.e.hp > 0 && gap(from, t.at) <= range);
  if (!list.length) return;
  list.sort((a, z) => {
    const lead = remaining(b, a.e) - remaining(b, z.e);
    return priority === 'Strong' ? z.e.hp - a.e.hp || lead : priority === 'Last' ? -lead : lead;
  });
  const { e, at } = list[0];
  tower.cool = cool;
  const loose = (foe: Enemy, foes = [foe]) =>
    shots.loose(b, {
      look: looks[kind][branch === null ? 0 : branch + 1],
      rank: towerLevel(tower),
      from,
      foe,
      foes,
      blast: splash,
    });
  if (kind === 'Archer') {
    for (const t of list.slice(0, picks)) {
      const land = loose(t.e);
      flash(b, kind, from, t.at);
      hurt(b, t.e, damage, branch === 0);
      land();
    }
  } else if (kind === 'Frost') {
    // Glacier chills everyone around the target; Rime marks its picks.
    const hit = splash ? targets.filter((t) => t.e === e || gap(t.at, at) <= splash) : list.slice(0, picks);
    // One boulder for the whole cluster; a separate shot for each of Rime's picks.
    const lands = splash ? [loose(e, hit.map((t) => t.e))] : hit.map((t) => loose(t.e));
    for (const t of hit) {
      flash(b, kind, from, t.at);
      if (!thaw(b, t.at)) t.e.slow = 1.6;
      if (branch === 1) t.e.mark = 3;
      hurt(b, t.e, damage);
    }
    for (const land of lands) land();
  } else {
    const hit = targets.filter((t) => gap(t.at, at) <= splash);
    const land = loose(e, hit.map((t) => t.e));
    flash(b, kind, from, at);
    for (const t of hit) {
      if (branch === 0) t.e.armor = 0;
      hurt(b, t.e, damage, false);
    }
    land();
  }
}
const onDuty = (b: Battle) => gap(b.hero.at, b.hero.to) <= guardRadius + contactRadius;
/** Raiders the ranger is holding in place this instant. */
export function held(b: Battle): Enemy[] {
  const h = b.hero;
  if (!b.live || !h.hp || !onDuty(b)) return [];
  return b.enemies
    .filter((e) => gap(locate(b.map, e), h.at) < contactRadius)
    .slice(0, ranger(h.level).holds);
}
// Run at the raider nearest the exit inside the guarded circle, else go back.
function patrol(b: Battle, dt: number) {
  const h = b.hero;
  let goal = h.to,
    stop = 0,
    speed = 260;
  if (onDuty(b)) {
    if (held(b).length) return;
    let least = Infinity;
    for (const e of b.enemies) {
      const at = locate(b.map, e);
      if (!inside(at) || gap(at, h.to) > guardRadius || remaining(b, e) >= least) continue;
      least = remaining(b, e);
      goal = at;
      stop = contactRadius - 8;
      speed = 210;
    }
  }
  const d = gap(h.at, goal),
    move = Math.min(speed * dt, d - stop);
  if (move <= 0) return;
  h.at =
    move >= d ? goal : [h.at[0] + (move * (goal[0] - h.at[0])) / d, h.at[1] + (move * (goal[1] - h.at[1])) / d];
}
function defend(b: Battle, dt: number) {
  const h = b.hero;
  if (!gap(h.to, oldPosts[b.map])) h.to = posts[b.map];
  h.cool = decay(h.cool, dt);
  h.revive = decay(h.revive, dt);
  if (!h.revive) {
    if (!h.hp) h.hp = h.maxHp;
    patrol(b, dt);
  }
  const holding = new Set(held(b));
  // A ranger with its hands free catches its breath.
  if (h.hp && !holding.size) h.hp = Math.min(h.maxHp, h.hp + 5 * dt);
  for (const e of b.enemies) advance(b, e, holding.has(e), dt);
  b.blocks = b.blocks.filter((wall) => (wall.life -= dt) > 0 && wall.hp > 0);
  const targets = b.enemies.map((e) => ({ e, at: locate(b.map, e) }));
  const earlier = b.effects.length;
  if (!h.cool && h.hp) {
    const { range, damage } = ranger(h.level);
    let foe: Target | undefined;
    for (const t of targets) {
      if (t.e.hp <= 0 || gap(t.at, h.at) > range) continue;
      const better = !foe || +holding.has(t.e) - +holding.has(foe.e) || remaining(b, foe.e) - remaining(b, t.e);
      if (!foe || (typeof better === 'number' && better > 0)) foe = t;
    }
    if (foe) {
      h.cool = 0.62;
      // It cuts a raider within arm's reach and throws its blade at any other.
      const look = gap(foe.at, h.at) > 45 ? 'blade' : 'slash';
      const land = shots.loose(b, { look, rank: h.level, from: h.at, foe: foe.e, foes: [foe.e] });
      flash(b, 'Hero', h.at, foe.at);
      hurt(b, foe.e, damage);
      land();
    }
  }
  b.towers.forEach((tower, i) => {
    if (!tower) return;
    tower.cool = decay(tower.cool, dt);
    if (!tower.cool) fire(b, tower, maps[b.map].sites[i], targets);
  });
  for (const f of b.effects.slice(earlier)) if (f.kind === 'Hit') carried.add(f);
  b.enemies = b.enemies.filter((e) => {
    if (e.hp <= 0) return false;
    if (remaining(b, e) > 0) return true;
    const loss = stats[e.kind].leak;
    if (loss === null) {
      b.crownEscaped = true;
      b.lives = 0;
    } else b.lives = Math.max(0, b.lives - loss);
    const at = locate(b.map, e);
    flash(b, 'Leak', at, at);
    return false;
  });
}
export function tick(b: Battle, dt: number): void {
  // Even after the last raider of a wave, so the shot that beat it still lands.
  if (dt > 0 && dt <= 1) shots.drift(b, dt);
  if (!b.live || b.result || !Number.isFinite(dt) || dt <= 0 || dt > 1) return;
  b.elapsed += dt;
  for (const key of [...powers, 'Block'] as const) b.cooldown[key] = decay(b.cooldown[key], dt);
  b.effects = b.effects.filter((f) => (f.life -= dt) > 0);
  const wave = waves[b.map][b.wave - 1];
  while (b.spawn < wave.length && wave[b.spawn].time <= b.elapsed) {
    b.enemies.push(enemy(b, b.spawn++));
    b.serial++;
  }
  b.next = b.spawn < wave.length ? wave[b.spawn].time - b.elapsed : 0;
  defend(b, dt);
  if (!b.lives) {
    b.live = false;
    b.result = 'lost';
  } else if (b.spawn === wave.length && !b.enemies.length) {
    b.live = false;
    b.gold += stipend;
    b.blocks = [];
    b.effects = [];
    const h = b.hero;
    h.hp = h.maxHp;
    h.at = h.to;
    h.cool = h.revive = 0;
    if (b.wave === waves[b.map].length) b.result = 'won';
  }
}

const bounded = (n: number, max: number) => Number.isFinite(n) && n >= 0 && n <= max;
const count = (n: number, max: number) => Number.isInteger(n) && bounded(n, max);
const onField = (p: Point) =>
  Array.isArray(p) &&
  p.length === 2 &&
  Number.isFinite(p[0]) &&
  Number.isFinite(p[1]) &&
  bounded(p[0] + 10, WIDTH + 20) &&
  bounded(p[1] + 10, HEIGHT + 20);
// Already-spawned enemies keep the profile they had in the first private
// playtest. A resumed wave may contain both generations as new foes arrive.
function spawnProfile(b: Battle, e: Enemy, spec: Enemy) {
  if (e.maxHp === spec.maxHp && e.speed === spec.speed) return true;
  const crown = spec.kind === 'Crown';
  if (!crown && b.difficulty !== 'Hard') return false;
  const base = crown ? 660 : stats[spec.kind].hp;
  const scale = b.difficulty === 'Hard' ? 1.22 : settings[b.difficulty].strength;
  return (
    e.speed === (crown ? 59 : spec.speed) && e.maxHp === Math.round(base * (1 + 0.22 * (b.wave - 1)) * scale)
  );
}

// A checkpoint can be taken immediately after launch or a cast (including
// the last kill). Do not demand an active target until the next frame.
export function validBattle(value: unknown): value is Battle {
  if (!value || typeof value !== 'object') return false;
  const b = value as Battle;
  if (!count(b.map, maps.length - 1) || !difficulties.includes(b.difficulty)) return false;
  const book = waves[b.map],
    { hearts, gold } = settings[b.difficulty];
  if (
    !count(b.wave, book.length) ||
    typeof b.live !== 'boolean' ||
    b.maxLives !== hearts ||
    !count(b.lives, hearts)
  )
    return false;
  if (b.live && (!b.wave || b.result !== null)) return false;
  if (b.result !== (!b.lives ? 'lost' : !b.live && b.wave === book.length ? 'won' : null)) return false;
  const wave = book[b.wave - 1] ?? [];
  const finished = b.wave - Number(b.live || b.result === 'lost');
  if (finished < 0 || !count(b.spawn, wave.length) || !bounded(b.elapsed, b.wave ? 240 : 0)) return false;
  const before = book.slice(0, Math.max(0, b.wave - 1)).reduce((n, w) => n + w.length, 0);
  if (b.serial !== before + b.spawn || !count(b.kills, b.serial)) return false;
  const due = b.elapsed ? wave.filter((o) => o.time <= b.elapsed).length : 0;
  if (b.spawn !== due || b.next !== (wave[b.spawn]?.time ?? b.elapsed) - b.elapsed) return false;
  if (!Array.isArray(b.towers) || b.towers.length !== maps[b.map].sites.length) return false;
  let budget = gold + finished * stipend + b.kills * reward;
  for (const t of b.towers) {
    if (t === null) continue;
    if (
      !t ||
      !kinds.includes(t.kind) ||
      !priorities.includes(t.priority) ||
      !bounded(t.cool, 1.3) ||
      !(t.branch === null || t.branch === 0 || t.branch === 1) ||
      !(t.level === undefined || (t.branch !== null && (t.level === 3 || t.level === 4)))
    )
      return false;
    budget -= invested(t);
  }
  if (!count(b.gold, budget) || (!b.towers.some(Boolean) && b.gold < tools.Archer.cost)) return false;
  const h = b.hero;
  if (
    !h ||
    !inside(h.at) ||
    !inside(h.to) ||
    h.level !== level(b.kills) ||
    h.xp !== b.kills % 24 ||
    h.maxHp !== ranger(h.level).health ||
    !bounded(h.hp, h.maxHp) ||
    !bounded(h.cool, 0.62) ||
    !bounded(h.revive, 7) ||
    (h.hp === 0) !== h.revive > 0
  )
    return false;
  if (
    !b.cooldown ||
    !bounded(b.cooldown.Block, blockCooldown) ||
    !powers.every((p) => bounded(b.cooldown[p], spells[p].cooldown))
  )
    return false;
  if (
    !Array.isArray(b.blocks) ||
    b.blocks.length > 1 ||
    !b.blocks.every(
      (w) =>
        w &&
        onField(w.at) &&
        project(b.map, w.at).gap < 1e-6 &&
        w.life > 0 &&
        bounded(w.life, 5) &&
        w.hp > 0 &&
        bounded(w.hp, 120),
    )
  )
    return false;
  if (
    !Array.isArray(b.effects) ||
    b.effects.length > 100 ||
    !b.effects.every(
      (f) =>
        f &&
        onField(f.from) &&
        onField(f.to) &&
        [...kinds, ...powers, 'Hero', 'Hit', 'Leak', 'Block'].includes(f.kind) &&
        f.life > 0 &&
        bounded(f.life, flashLife),
    )
  )
    return false;
  if (!Array.isArray(b.enemies) || b.enemies.length > b.spawn) return false;
  let last = before;
  for (const e of b.enemies) {
    if (!e || !count(e.id, b.serial) || e.id <= last) return false;
    last = e.id;
    const spec = enemy(b, e.id - before - 1);
    if (
      e.kind !== spec.kind ||
      e.route !== spec.route ||
      !spawnProfile(b, e, spec) ||
      !bounded(e.distance, totals[b.map][e.route]) ||
      !bounded(e.hp, e.maxHp) ||
      !e.hp ||
      !(e.armor === spec.armor || e.armor === 0 || (b.map === 2 && e.armor === 8)) ||
      !bounded(e.slow, 1.6) ||
      !bounded(e.root, 3) ||
      !bounded(e.mark, 3)
    )
      return false;
  }
  const leaks = b.serial - b.kills - b.enemies.length;
  // Older checkpoints have no marker. A breach must match the boss dispatch
  // and a leak at its exit on the frame that ended the battle.
  if (b.crownEscaped !== undefined) {
    const boss = wave.findIndex((o) => o.kind === 'Crown');
    if (
      b.crownEscaped !== true ||
      b.result !== 'lost' ||
      boss < 0 ||
      boss >= b.spawn ||
      leaks < 1 ||
      b.enemies.some((e) => e.kind === 'Crown')
    )
      return false;
    const exit = maps[b.map].routes[wave[boss].route].at(-1)!;
    const escaped = b.effects.some(
      (f) => f.kind === 'Leak' && f.life === flashLife && gap(f.from, exit) < 1e-6 && gap(f.to, exit) < 1e-6,
    );
    if (!escaped) return false;
  }
  const maxLoss = b.crownEscaped ? hearts : 12;
  if (!count(leaks, hearts - b.lives + (b.result === 'lost' ? 12 : 0)) || hearts - b.lives > leaks * maxLoss)
    return false;
  return (
    b.live ||
    b.result === 'lost' ||
    (b.spawn === wave.length && !b.enemies.length && !b.blocks.length && !b.effects.length)
  );
}
