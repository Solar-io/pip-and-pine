import { badlands } from './yonder';
import { gold, key, paper, press, type Press } from './enemy-prints';
import { carry, fade, quiet, sparks, splash, validPrints, type Prints } from './defense-ink';
import { battery, type Look } from './shots';
import { inks } from './printmaking';
import type { Cabinet } from './contract';
import type { FieldOrders, Site, SiteChoice } from './field-orders';
const W = 11,
  H = 8,
  N = W * H,
  gate = 33,
  keep = 54;
const blocks = [14, 26, 40, 47, 61, 73];
const xy = (i: number): [number, number] => [34 + (i % W) * 57, 80 + Math.floor(i / W) * 57];
const adj = (i: number) =>
  [i + 1, i - W, i + W, i - 1].filter((n) => n >= 0 && n < N && Math.abs((n % W) - (i % W)) < 2);
const idx = (i: number) => Number.isInteger(i) && i >= 0 && i < N;
// Search backwards from the exit (or the warden's goal). Every open cell points to its next step.
export function routes(grid: number[], goal = keep) {
  const q = [goal],
    next = grid.map(() => -1);
  next[goal] = goal;
  for (let k = 0; k < q.length; k++)
    for (const i of adj(q[k]))
      if (!grid[i] && next[i] < 0) {
        next[i] = q[k];
        q.push(i);
      }
  return next;
}
type Miner = {
  // A foreman plants his drill only on the frame he enters a marked tile.
  drill?: number;
  role?: number;
  stun?: number;
  chill?: number;
  from: number;
  to: number;
  f: number;
  health: number;
  max: number;
};
type Keep = Prints & {
  // One tripwire is free per wave. It can only be moved in the planning phase.
  trap?: number;
  pulse?: { rock: number; time: number };
  cave?: { cell: number; age: number };
  jam?: { cell: number; time: number };
  charges?: number;
  fuse?: { cell: number; time: number };
  crank?: { cell: number; time: number };

  // Grid still describes routing and tier. Missing loadouts are pre-arsenal cannons.
  weapons?: number[];
  grid: number[];
  cool: number[];
  aim: number[];
  mobs: Miner[];
  wave: number;
  lives: number;
  ore: number;
  selected: number;
  note: number;
  rest: number;
  queue: number;
  live: boolean;
  // Absent in saves from before the warden: he reports for duty at the keep.
  warden?: Warden;
};
// He walks one tile at a time (at -> to), so walls bind him as they bind raiders.
type Warden = {
  at: number;
  to: number;
  f: number;
  cool: number;
  face: number;
  xp: number;
  // A standing order for this wave. Without one he hunts the lead raider.
  post?: number;
};
export const wardenRanks = [
  { xp: 0, damage: 14, reload: 1.15, reach: 46, sweep: 1 },
  { xp: 10, damage: 22, reload: 1.05, reach: 48, sweep: 1 },
  { xp: 28, damage: 32, reload: 1, reach: 50, sweep: 2 },
  { xp: 55, damage: 44, reload: 0.9, reach: 54, sweep: 2 },
];
const wardenPace = 2.6,
  knockback = 0.3,
  daze = 0.4,
  dugIn = 1.5,
  wardenXp = 999;
const atKeep = (): Warden => ({ at: keep, to: keep, f: 0, cool: 0, face: Math.PI, xp: 0 });
export const wardenLevel = (xp = 0) => wardenRanks.filter((r) => xp >= r.xp).length;
function wardenPos(w: Warden): [number, number] {
  const [x, y] = xy(w.at),
    [a, b] = xy(w.to);
  return [x + (a - x) * w.f, y + (b - y) * w.f];
}
// Beyond the first detour, every additional pair of steps buys a stronger crossfire.
function entrench(length: number) {
  return 1 + 0.15 * Math.min(3, Math.max(0, Math.floor((length - 13) / 2)));
}
function pos(m: Miner): [number, number] {
  const [x, y] = xy(m.from),
    [a, b] = xy(m.to);
  return [x + (a - x) * m.f, y + (b - y) * m.f];
}
// grid: 0 ground, 1 wall, 2-5 a weapon at level 1-4. costs[n] takes grid n to n+1.
export const costs = [10, 25, 50, 75, 100];
// Selling returns 80% of everything spent on the tile.
export const refund = [0, 8, 28, 68, 128, 208];
const top = costs.length;
export const levels = top - 1;
export const arsenal = [
  { name: 'Cannon', role: 'Heavy hits', range: [122, 163, 172, 182], damage: [20, 46, 66, 90], reload: 0.44, color: '#22675e' },
  { name: 'Mortar', role: 'Hits packs', range: [152, 188, 197, 207], damage: [26, 58, 82, 112], reload: 0.98, color: '#ac4828' },
  { name: 'Frost', role: 'Slows foes', range: [108, 136, 146, 156], damage: [15, 38, 55, 75], reload: 0.52, color: '#166784' },
  { name: 'Bolts', role: 'Hunts runners', range: [92, 116, 124, 132], damage: [7, 16, 23, 31], reload: 0.14, color: '#654172' },
];
const blastRadius = [74, 88, 100, 112],
  chillTime = [1.15, 1.65, 1.65, 1.65],
  // Level 3 and 4 frost also chills the neighbours of its target.
  frostSpread = [0, 0, 64, 92];
// What buying the next level of a weapon changes, in words and numbers.
export function gain(kind: number, tier: number) {
  if (tier < 2 || tier >= top) return '';
  const gun = arsenal[kind],
    now = tier - 2,
    next = now + 1;
  const extra =
    kind === 1
      ? `, blast ${blastRadius[now]}\u2192${blastRadius[next]}`
      : kind === 2
        ? frostSpread[next]
          ? `, chill spreads ${frostSpread[next]}`
          : ', longer chill'
        : `, reach ${gun.range[now]}\u2192${gun.range[next]}`;
  return `Lv ${next + 1}: ${gun.damage[now]}\u2192${gun.damage[next]} dmg${extra}`;
}
const mortar = 1,
  frost = 2,
  bolts = 3,
  deadZone = 72,
  bounty = 2,
  dodge = 0.6,
  plate = 0.75;
const fired: Look[] = ['ball', 'bomb', 'shard', 'bolt'];
/** The shells, ice and bolts on screen. Drawn only: the rules never read it. */
const shells = battery<Keep, Miner>({
  at: (_, m) => pos(m),
  health: 'health',
  signs: ['chill'],
  flat: true,
  walk(s, m, dt) {
    if (m.stun || m.drill) return;
    m.f = Math.min(0.999, m.f + (1.35 + 0.095 * s.wave) * dt * (m.role === 1 ? 1.45 : 1) * (m.chill ? 0.5 : 1));
  },
});
const weapon = (s: Keep, i: number) => s.weapons?.[i] ?? 0;
const fitting = (s: Keep) => !s.live && s.grid[s.selected] === 1;
function alter(s: Keep, sell = false, kind = 0) {
  const i = s.selected,
    l = s.grid[i];
  s.note = 0;
  if (!s.live && !sell && blocks.includes(i)) {
    if (s.trap === i) delete s.trap;
    else s.trap = i;
    return;
  }
  if (s.live || i === gate || i === keep || l < 0) return;
  if (sell) {
    s.ore += refund[l];
    s.grid[i] = 0;
    if (s.weapons) s.weapons[i] = 0;
    return;
  }
  if (l >= top) return;
  if (s.ore < costs[l]) {
    s.note = 1;
    return;
  }
  s.grid[i]++;
  if (routes(s.grid)[gate] < 0) {
    s.grid[i]--;
    s.note = 2;
    return;
  }
  if (l === 1 && kind) (s.weapons ??= Array(N).fill(0))[i] = kind;
  s.ore -= costs[l];
}
const supply = (wave: number) => (wave >= 6 ? 3 : 2);
const stock = (s: Keep) => s.charges ?? supply(s.wave);
const guard = 3;
const shieldWave = 7;
const shieldSteps = 12;
// With no detour, guards can run their armored carts straight down the haul road.
const express = (steps: number) => steps < shieldSteps;
const role = (wave: number, q: number) => {
  if (wave >= shieldWave && q > 0 && q % 3 === 0) return guard;
  if (wave >= 3 && q === 1 && wave % 3 === 0) return 2;
  return wave >= 2 && q % 4 === 0 ? 1 : 0;
};
const raiders = [
  { name: 'Scout', vitality: 1 },
  { name: 'Runner', vitality: 0.85 },
  { name: 'Foreman', vitality: 2.4 },
  { name: 'Guard', vitality: 0.5 },
];
// Derive shield wear from travel, not time or the layout. A stun exposes the guard immediately.
const shielded = (m: Miner, steps: number[]) => m.role === guard && !m.stun && steps[m.from] < shieldSteps;
const radius = (wave: number) => (wave >= 4 ? 94 : 73);
// Four fault lines follow the exposed seam. A solid tile cuts the ray, so
// a cannon wall can accidentally shelter the road it was built to cover.
function seam(grid: number[], cell: number, sinks?: Set<number>) {
  const line = new Set<number>();
  for (const step of [1, -1, W, -W]) {
    let p = cell;
    for (let j = 0; j < 4; j++) {
      const n = p + step;
      if (!idx(n) || Math.abs((n % W) - (p % W)) > 1 || n === gate || n === keep) break;
      if (grid[n]) {
        if (grid[n] >= 2) sinks?.add(n);
        break;
      }
      line.add(n);
      p = n;
    }
  }
  return line;
}
const under = (m: Miner) => (m.f < 0.5 ? m.from : m.to);
const tremors = [3, 9];
function drillSite(wave: number, step: number) {
  return step === tremors[0] || (wave === 9 && step === tremors[1]);
}
const inBlast = (m: Miner, i: number, wave: number) => {
  const [x, y] = xy(i),
    [a, b] = pos(m);
  return Math.hypot(a - x, b - y) <= radius(wave);
};
function fire(s: Keep, cell = s.selected) {
  if (!stock(s)) return;
  if (s.grid[cell] >= 2) {
    if (s.crank) return;
    s.crank = { cell, time: 3 };
    s.cool[cell] = 0;
  } else {
    if (s.fuse) return;
    s.fuse = { cell, time: 0.7 };
  }
  s.charges = stock(s) - 1;
}
// Later crews are built sturdier, never faster. Fuses and seams scale with them.
const tough = (wave: number) => 1 + 0.47 * Math.max(0, wave - 4);
function collapse(s: Keep, cell: number, tiles: Set<number>) {
  s.cave = { cell, age: 0 };
  s.pulse = { rock: cell, time: 1.6 };
  splash(s, ...xy(cell), 1);
  for (const m of s.mobs) {
    if (!tiles.has(under(m))) continue;
    m.health -= Math.round((44 + 18 * s.wave) * 1.6 * tough(s.wave));
    m.stun = 1.25;
    delete m.drill;
    splash(s, ...pos(m), 1);
  }
  if (s.trap === cell) delete s.trap;
}
const quakeRadius = 143;
const nearby = (a: number, b: number) => {
  const [x, y] = xy(a),
    [u, v] = xy(b);
  return Math.hypot(x - u, y - v) <= quakeRadius;
};
// The drill is a channel, not another health bar. Stun the caster, keep the guns
// on the far side of the turn, or run a crank through the resulting blackout.
function bore(s: Keep, m: Miner, dt: number) {
  if (!m.drill || (m.drill -= dt) > 0) return;
  delete m.drill;
  s.jam = { cell: m.from, time: 2 };
  splash(s, ...xy(m.from), 2);
}
function linked(s: Keep) {
  const guns = new Set<number>();
  if (s.pulse) seam(s.grid, s.pulse.rock, guns);
  return guns;
}
function detonate(s: Keep, dt: number) {
  if (s.pulse && (s.pulse.time -= dt) <= 0) delete s.pulse;
  if (s.cave && (s.cave.age += dt) > 0.65) delete s.cave;
  if (s.jam && (s.jam.time -= dt) <= 0) delete s.jam;
  if (s.crank && (s.crank.time -= dt) <= 0) delete s.crank;
  if (!s.fuse || (s.fuse.time -= dt) > 0) return;
  const i = s.fuse.cell;
  delete s.fuse;
  if (blocks.includes(i)) return collapse(s, i, seam(s.grid, i));
  for (const m of s.mobs) {
    if (!inBlast(m, i, s.wave)) continue;
    m.health -= Math.round((36 + s.wave * 16) * 1.6 * tough(s.wave));
    m.stun = 1.25;
    delete m.drill;
    splash(s, ...pos(m), 2);
  }
  const [x, y] = xy(i);
  splash(s, x, y, 4);
}
// Fast miners can pass others, so use route progress rather than spawn order.
function progress(next: number[]) {
  const steps = Array(N).fill(-1);
  for (let i = gate, n = 0; i >= 0 && n < N; i = next[i], n++) {
    steps[i] = n;
    if (i === keep) break;
  }
  return steps;
}
function lead(s: Keep, steps = progress(routes(s.grid))) {
  return s.mobs.reduce<Miner | undefined>(
    (best, m) => (!best || steps[m.from] + m.f > steps[best.from] + best.f ? m : best),
    undefined,
  );
}
function track(s: Keep) {
  const m = lead(s);
  s.selected = m ? m.to : gate;
}
function validWarden(w: Warden, grid: number[]) {
  const open = (i: number) => idx(i) && grid[i] === 0;
  return (
    !!w &&
    open(w.at) &&
    open(w.to) &&
    (w.to === w.at || adj(w.at).includes(w.to)) &&
    Number.isFinite(w.f) &&
    w.f >= 0 &&
    w.f < 1 &&
    Number.isFinite(w.cool) &&
    w.cool >= 0 &&
    w.cool <= wardenRanks[0].reload &&
    Number.isFinite(w.face) &&
    small(w.xp, wardenXp) &&
    (w.post === undefined || open(w.post))
  );
}
function start(s: Keep) {
  if (s.live || s.wave >= 9) return;
  s.note = 0;
  s.wave++;
  s.charges = supply(s.wave);
  s.live = true;
  s.queue = 3 + s.wave * 2;
  s.rest = 0;
}
const done = (s: Keep) =>
  !s.lives ? 'Keep overrun · Wave ' + s.wave : !s.live && s.wave === 9 ? 'The keep stands!' : null;
const small = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
// Order the warden to the selected tile; ordering the same tile again releases him.
function send(s: Keep) {
  const i = s.selected;
  if (!s.live || s.grid[i]) return;
  const w = (s.warden ??= atKeep());
  if (w.post === i) delete w.post;
  else w.post = i;
}
// He heads for his post, or for the lead raider, and plants his feet when someone is in reach.
function march(s: Keep, dt: number) {
  const w = (s.warden ??= atKeep()),
    rank = wardenRanks[wardenLevel(w.xp) - 1];
  w.cool = Math.max(0, w.cool - dt);
  const [x, y] = wardenPos(w);
  const near = s.mobs.filter((m) => {
    const [a, b] = pos(m);
    return m.health > 0 && Math.hypot(a - x, b - y) <= rank.reach;
  });
  const obeying = w.post !== undefined && (w.at !== w.post || w.to !== w.at);
  if (w.at !== w.to || !near.length || obeying) {
    if (w.at === w.to) {
      const goal = w.post ?? (s.mobs[0] ? under(s.mobs[0]) : keep);
      const step = routes(s.grid, goal)[w.at];
      if (step >= 0) w.to = step;
    }
    if (w.at !== w.to && (w.f += wardenPace * dt) >= 1) {
      w.at = w.to;
      w.f = 0;
    }
  }
  if (w.cool > 0 || !near.length) return;
  const [a, b] = pos(near[0]);
  w.face = Math.atan2(b - y, a - x);
  w.cool = rank.reload;
  // Standing on the flag he was sent to, he digs in.
  const dug = w.post === w.at;
  for (const m of near.slice(0, rank.sweep)) {
    m.health -= Math.round(rank.damage * (dug ? dugIn : 1));
    // Only an ordered blow breaks a drill. Otherwise the blow knocks a raider back,
    // and leaves him dazed with any guard shield down.
    if (!m.drill || dug) {
      m.f = Math.max(0, m.f - knockback);
      m.stun = Math.max(m.stun ?? 0, daze);
      delete m.drill;
    }
    splash(s, ...pos(m), 0);
    w.xp = Math.min(wardenXp, w.xp + 1);
  }
}
// The same hit test drives the firing solution and the damage footprint.
// No weapon answers everyone: runners duck shells, plate turns bolts.
function matchup(kind: number, m: Miner) {
  if (m.role === 1) return kind === bolts ? 1.5 : kind !== frost && !m.chill && !m.stun ? dodge : 1;
  return kind === bolts && (m.role === guard || m.role === 2) ? plate : 1;
}
function shoot(s: Keep, i: number, tier: number, bonus: number, rank: number[], powered: boolean) {
  const kind = weapon(s, i),
    gun = arsenal[kind],
    level = tier - 2;
  const [x, y] = xy(i);
  // Sorted by distance left. Specialists take the first unchilled target or runner in reach.
  let target: Miner | undefined;
  for (const m of s.mobs) {
    if (m.health <= 0) continue;
    const [a, b] = pos(m),
      d = Math.hypot(a - x, b - y);
    if (d >= gun.range[level] || (kind === mortar && d < deadZone)) continue;
    target ??= m;
    if (kind === bolts ? m.role !== 1 : kind === frost && m.chill) continue;
    target = m;
    break;
  }
  if (!target) return;
  const [a, b] = pos(target);
  s.aim[i] = Math.atan2(b - y, a - x);
  s.cool[i] = gun.reload;
  if (powered) splash(s, a, b, 1);
  const hit = (m: Miner) => {
    const armor = !shielded(m, rank) ? 1 : express(rank[keep]) ? 0.08 : 0.25;
    m.health -= Math.round(gun.damage[level] * bonus * matchup(kind, m) * armor);
  };
  const blast = kind === mortar ? blastRadius[level] : kind === frost ? frostSpread[level] : 0;
  const near = s.mobs.filter((m) => {
    const [u, v] = pos(m);
    return m !== target && m.health > 0 && Math.hypot(u - a, v - b) <= blast;
  });
  const land = shells.loose(s, { look: fired[kind], rank: tier - 1, from: [x, y], foe: target, foes: [target, ...near], blast });
  hit(target);
  if (kind === mortar) {
    carry(splash(s, a, b, 2));
    near.forEach(hit);
  } else if (kind === frost) {
    target.chill = chillTime[level];
    carry(splash(s, a, b, 1));
    for (const m of near) m.chill = chillTime[level];
  }
  land();
}
/** The wave on screen: the one being played, or the one Start begins. */
const coming = (s: Keep) => (s.live || done(s) ? s.wave : Math.min(9, s.wave + 1));
function strip(s: Keep) {
  const crystal = blocks.includes(s.selected);
  const previewCell = s.fuse?.cell ?? (crystal ? s.selected : undefined);
  const cut =
    previewCell !== undefined && blocks.includes(previewCell) ? seam(s.grid, previewCell) : undefined;
  const hit = (m: Miner) => !!s.fuse && (cut ? cut.has(under(m)) : inBlast(m, s.fuse.cell, s.wave));
  const tier = s.grid[s.selected];
  const locked = crystal || s.selected === gate || s.selected === keep;
  const waiting = tier >= 2 ? s.crank : s.fuse;
  const mode = tier >= 2 ? 'Rapid fire' : crystal ? 'Cut seam' : 'Blast here';
  const help = tier >= 2 ? '3× for 3 sec' : crystal ? '4 rays · 0.7 sec' : '0.7 sec fuse';
  const post = s.warden?.post;
  const recall = post === s.selected && s.live;
  const feedback = s.fuse ? `${s.mobs.filter(hit).length} in reach` : s.crank ? '3× active' : 'Charges';
  const actions = s.live
    ? [
        !stock(s) ? 'Spent' : waiting ? `${waiting.time.toFixed(1)} s` : mode,
        recall ? 'Recall warden' : 'Send warden',
        'Find leader',
      ]
    : [
        crystal
          ? s.trap === s.selected
            ? 'Remove trap'
            : 'Set trap'
          : locked
            ? 'Locked'
            : tier === top
              ? 'Max level'
              : `${['Wall', 'Cannon'][tier] ?? 'Upgrade'} · ${costs[tier]}`,
        `Sell ${refund[tier] || ''}`,
        'Start ▶',
      ];
  return { locked, waiting, actions, tier, crystal, mode, help, feedback, recall, cut, hit };
}
export function quarryOrders(s: Keep): FieldOrders {
  const { locked, waiting, actions, tier, crystal, mode, help, feedback, recall } = strip(s);
  const tile = `${String.fromCharCode(65 + (s.selected % W))}${1 + Math.floor(s.selected / W)}`;
  const rush = !s.live && s.wave >= shieldWave - 1 && express(progress(routes(s.grid))[keep]);
  const alert = rush ? 'Guard rush · add a detour!' : '';
  if (fitting(s))
    return {
      title: `${tile} · ${alert || 'Add a weapon'} · ${costs[1]} ore${s.ore < costs[1] ? ' · Need more ore' : ''}`,
      actions: [
        ...arsenal.map((gun, i) => ({
          label: `${gun.name} ${costs[1]} ore · ${gun.role}`,
          shortcut: `Digit${i + 1}`,
          x: 64 + 128 * i,
          y: 560,
          disabled: s.ore < costs[1],
        })),
        { label: `Sell +${refund[1]}`, shortcut: 'KeyV', x: 575, y: 532 },
        { label: `Start wave ${coming(s)}`, x: 575, y: 583 },
      ],
    };
  const gun = arsenal[weapon(s, s.selected)];
  const terrain = crystal
    ? 'Crystal'
    : locked
      ? 'Gate'
      : !tier
        ? 'Ground'
        : tier === 1
          ? 'Wall'
          : `${gun.name} Lv ${tier - 1}/${levels}`;
  let title = `${tile} · ${terrain}`;
  if (s.live) {
    return {
      title: `${title} · ${help}${s.fuse || s.crank ? ` · ${feedback}` : ''}`,
      actions: [
        {
          label: waiting && stock(s) ? `${mode} ${actions[0]}` : actions[0],
          x: 126,
          y: 560,
          disabled: !!waiting || !stock(s),
        },
        { label: actions[1], shortcut: 'KeyH', x: 322, y: 560, disabled: !recall && !!s.grid[s.selected] },
        { label: actions[2], x: 515, y: 560 },
      ],
    };
  }
  if (crystal) title += ' · One free trap per wave';
  else if (s.note === 2) title += ' · Leave a path';
  else if (s.note === 1) title += ' · Need more ore';
  else if (alert) title += ` · ${alert}`;
  else if (!locked && !tier) title += ' · Wall → choose 1 of 4 weapons';
  else if (tier === top) title += ` · MAX · ${gun.damage[levels - 1]} dmg / ${gun.reload}s`;
  else if (tier >= 2) title += ` · ${gain(weapon(s, s.selected), tier)}`;
  const sell = crystal
    ? s.trap === s.selected
      ? 'Ready · free'
      : 'Preview · free'
    : tier
      ? `Sell +${refund[tier]} ore`
      : 'Sell';
  return {
    title,
    actions: [
      {
        label: locked || tier === top ? actions[0] : `${actions[0]} ore`,
        x: 126,
        y: 560,
        disabled: !crystal && (locked || tier === top || s.ore < costs[tier]),
      },
      { label: sell, shortcut: 'KeyV', x: 322, y: 560, disabled: tier < 1 },
      { label: `Start wave ${coming(s)}`, x: 515, y: 560 },
    ],
  };
}
// Preview the actual pathfinder on a copy. A blocked road must never charge for a base.
export function quarrySite(s: Keep): Site {
  const i = s.selected, tier = s.grid[i];
  const center = xy(i);
  const choices: SiteChoice[] = [];
  const {title,actions} = quarryOrders(s);
  const action = (index: number,name: string,price = ''): SiteChoice => {
    const item = actions[index];
    return {name,price,disabled:item.disabled,taps:[[item.x,item.y]]};
  };
  if(s.live) {
    const live = [action(0,actions[0].label,`${stock(s)} left`)];
    if(!actions[1].disabled) live.push(action(1,'Warden',s.warden?.post===i?'Recall':'Send'));
    return {center,title,choices:live};
  }
  if(blocks.includes(i)) return {center,title,choices:[action(0,actions[0].label,'Free')]};
  if(i===gate || i===keep) return {center,title,choices};
  if(tier >= 2) {
    const buy: SiteChoice = tier < top
      ? {...action(0,'Upgrade',`${costs[tier]} ore`),detail:gain(weapon(s,i),tier)}
      : {...action(0,'Max',`Lv ${levels}`),detail:'Highest level'};
    return {center,title,choices:[buy,action(1,'Sell',`+${refund[tier]} ore`)]};
  }
  let preview: number[] | undefined;
  let caption = 'Add a weapon';
  if(!tier) {
    const grid=s.grid.slice();grid[i]=1;
    const next=routes(grid);
    const was=progress(routes(s.grid))[keep];
    const now=progress(next)[keep];
    caption=now<0?'Leave a path':was===now?`Road stays ${was} steps`:`Road ${was} → ${now} steps`;
    preview=[];
    if(now>=0) for(let at=gate;at!==keep;at=next[at])preview.push(at);
    if(now>=0)preview.push(keep);
  }
  const blocked=preview?.length===0;
  const price=costs[1]+(tier?0:costs[0]);
  arsenal.forEach((gun,k)=>{
    const taps: [number,number][]=[];
    if(!tier)taps.push([126,560]);
    taps.push([64+k*128,560]);
    choices.push({name:gun.name,price:`${price} ore`,detail:gun.role,disabled:blocked||s.ore<price,taps});
  });
  choices.push(tier?action(4,'Sell',`+${refund[1]} ore`):{...action(0,'Wall',`${costs[0]} ore`),disabled:blocked||s.ore<costs[0],detail:'Blocks a tile'});
  return {center,title:caption,choices,preview};
}

export const quarry: Cabinet<Keep> = {
  id: 'quarry',
  name: 'Quarry Keep',
  width: 640,
  height: 610,
  modes: ['solo'],
  minutes: '5–10 min',
  blurb: 'Turn a sandstone quarry into a winding maze of defenses.',
  pitch:
    'Build a maze and fit each wall with a cannon, mortar, frost crystal or bolt launcher. Slow a crowd into mortar range or catch runners at the bends.',
  controls: { left: 'Left', right: 'Right', up: 'Up', down: 'Down', a: 'Build / fire', b: 'Start / find leader' },
  hint: 'Arrows pick a tile · Space build / fire · 1–4 add a weapon · H send warden · X start / find leader · V sell',
  rules: [
    'Keep the raiders out of the castle at the right edge for nine waves. The bright footprints show the shortest route from the left gate. You start with five lives.',
    'Your warden fights raiders for you. During a wave he walks out from the keep to meet the leader, strikes with his hammer, knocks him back and knocks a guard’s shield aside. He cannot hold a wave alone.',
    'Send him: during a wave, tap an open tile and choose Warden, or select it and press H. On his flag he digs in, hits half as hard again and breaks a foreman’s drill. Choose Recall (or H again) to let him hunt. He returns to the keep after each wave.',
    'The warden ranks up as he lands blows: level 2 after 10, level 3 after 28, level 4 after 55. He hits harder and faster, grows, and from level 3 strikes two raiders at once. The badge shows his level and the ring around it fills as the next swing readies.',
    'Tap a tile to see the route and prices. The dashed line previews a detour. A mounted weapon on bare ground includes the wall in its price. Tap away to cancel.',
    'Before a wave, tap a tile or use the arrows. Build a wall for 10 ore to change the route. You must leave a path. Crystal boulders are permanent.',
    'Tap a turquoise rock between waves and choose Set trap (or press Space). One free trap per wave: move it by choosing another rock, or choose it again to remove it. The first raider on a lit tile trips every lit tile. Send the road across a long seam, or save it for the guarded stretch.',
    'Seams run four tiles in each straight direction. Walls, cannons, rocks and gates stop the cracks. In combat you can spend a charge to fire any crystal after the usual fuse. The center of each raider decides the hit. Ordinary ground still blasts in a circle.',
    'End a seam with a weapon instead of a wall to catch its energy. The lightning badge shows a link. When the rock fires, linked guns fire twice as fast and ignore drilling for 1.6 seconds. Only the latest seam powers guns; rapid fire still wins at triple speed.',
    'On waves 3, 6 and 9 a foreman stops at the striped third step to drill, then again at step nine in the final wave. A completed drill jams nearby guns for two seconds. Stun him during the windup, run rapid fire through the jam or build outside the rings.',
    'Long routes earn crossfire. Every two steps beyond 13 adds 15% damage to all weapons, up to 45%. The route sign shows the bonus. From wave six, raiders wear thicker armor.',
    'From wave seven, guards charge 3½ times as fast on the original 11-step road. Put a wall on the footprints to force a detour before they arrive.',
    `From wave ${shieldWave}, guards carry purple shields. They take only 8% damage on the short road and 25% on detours until they reach the purple marker at step ${shieldSteps}. Bend the road past cannons beyond that point, or blast the guards to expose them while stunned.`,
    'Select a wall to see all four weapons. Tap one or press 1–4 to mount it for 25 ore. Space picks the cannon. Every weapon has four levels: upgrades cost 50, 75 and 100 ore and add damage and reach. The collar turns bronze, silver, then crowned gold, and the pips count the level. Sell (V) between waves for 80% of everything spent on the tile.',
    'No weapon answers everyone. Runners duck part of every cannon and mortar shell unless chilled or stunned. The plate on guards and foremen blunts bolts.',
    '1 Cannon: heavy single shots. 2 Mortar: slow blasts hit a whole pack, but the red inner ring is too close to aim. Put it one row back. Each level widens the blast.',
    '3 Frost: slow, steady shards that halve speed and spreads the chill across targets. It buys time for nearby guns but cannot interrupt a drill. Level 2 lengthens the chill; levels 3 and 4 also chill raiders beside the target.',
    '4 Bolts: rapid, short-range fire. Picks runners first and deals 50% extra to them. Best tight against a bend. The ring on a selected gun shows its reach.',
    'During a wave, tap a tile or move with the arrows. Space or the left button lights a fuse there. Aim ahead: after 0.7 seconds the blast hurts and stuns everyone in the ring. On a weapon, the same action triples its firing speed for three seconds instead. X jumps to the leading raider.',
    'From wave five each crew is sturdier than the last. Mix at least two weapons, build a detour and spend your charges, or the keep will fall.',
    'Two charges per wave, three from wave six. The blast widens on wave four. Fast runners wear turquoise scarves; every third wave ends with a heavy foreman. The top sign shows who is next. A red frame means a raider is close to the castle.',
    'Tap Start or press X to begin a wave. Your weapons fire automatically. The map locks while raiders are moving. Each defeat earns 2 ore plus a bonus after each wave.',
  ],
  initial: () => ({
    grid: Array.from({ length: N }, (_, i) => (blocks.includes(i) ? -1 : 0)),
    cool: Array(N).fill(0),
    aim: Array(N).fill(0),
    mobs: [],
    wave: 0,
    lives: 5,
    ore: 120,
    selected: 36,
    note: 0,
    rest: 0,
    queue: 0,
    live: false,
  }),
  result: done,
  status: (s) => `Wave ${coming(s)}/9 · ${s.ore} ore · ${s.lives} ♥`,
  valid(x) {
    const s = x as Keep;
    return (
      !!s &&
      validPrints(s) &&
      small(s.wave, 9) &&
      (s.trap === undefined || blocks.includes(s.trap)) &&
      (s.pulse === undefined ||
        (!!s.pulse &&
          s.live &&
          blocks.includes(s.pulse.rock) &&
          Number.isFinite(s.pulse.time) &&
          s.pulse.time > 0 &&
          s.pulse.time <= 1.6)) &&
      (s.cave === undefined ||
        (!!s.cave &&
          s.live &&
          blocks.includes(s.cave.cell) &&
          Number.isFinite(s.cave.age) &&
          s.cave.age >= 0 &&
          s.cave.age <= 0.65)) &&
      (s.jam === undefined ||
        (!!s.jam &&
          s.live &&
          idx(s.jam.cell) &&
          s.wave > 0 &&
          s.wave % 3 === 0 &&
          Number.isFinite(s.jam.time) &&
          s.jam.time > 0 &&
          s.jam.time <= 2)) &&
      (s.charges === undefined || small(s.charges, supply(s.wave))) &&
      (s.fuse === undefined ||
        (!!s.fuse &&
          s.live &&
          idx(s.fuse.cell) &&
          Number.isFinite(s.fuse.time) &&
          s.fuse.time > 0 &&
          s.fuse.time <= 0.7 &&
          s.grid?.[s.fuse.cell] < 2)) &&
      (s.crank === undefined ||
        (!!s.crank &&
          s.live &&
          idx(s.crank.cell) &&
          Number.isFinite(s.crank.time) &&
          s.crank.time > 0 &&
          s.crank.time <= 3 &&
          s.grid?.[s.crank.cell] >= 2)) &&
      small(s.lives, 5) &&
      small(s.ore, 5000) &&
      idx(s.selected) &&
      small(s.note, 2) &&
      small(s.queue, 21) &&
      Number.isFinite(s.rest) &&
      [s.grid, s.cool, s.aim].every((a) => Array.isArray(a) && a.length === N && a.every(Number.isFinite)) &&
      s.grid.every((v, i) => (blocks.includes(i) ? v === -1 : small(v, top))) &&
      (s.warden === undefined || validWarden(s.warden, s.grid)) &&
      (s.weapons === undefined ||
        (Array.isArray(s.weapons) &&
          s.weapons.length === N &&
          s.weapons.every((v, i) => small(v, arsenal.length - 1) && (!v || s.grid[i] >= 2)))) &&
      !s.grid[gate] &&
      !s.grid[keep] &&
      routes(s.grid)[gate] >= 0 &&
      (s.jam === undefined || drillSite(s.wave, progress(routes(s.grid))[s.jam.cell])) &&
      Array.isArray(s.mobs) &&
      s.mobs.length + s.queue <= 21 &&
      s.live === !!(s.mobs.length || s.queue) &&
      s.mobs.every(
        (m) =>
          m &&
          (m.drill === undefined ||
            (m.role === 2 &&
              s.wave > 0 &&
              s.wave % 3 === 0 &&
              !m.stun &&
              Number.isFinite(m.drill) &&
              m.drill > 0 &&
              m.drill <= 1.8)) &&
          (m.role === undefined || small(m.role, raiders.length - 1)) &&
          (m.stun === undefined || (Number.isFinite(m.stun) && m.stun >= 0 && m.stun <= 1.25)) &&
          (m.chill === undefined || (Number.isFinite(m.chill) && m.chill > 0 && m.chill <= 1.65)) &&
          idx(m.from) &&
          idx(m.to) &&
          routes(s.grid)[m.from] === m.to &&
          (m.drill === undefined || drillSite(s.wave, progress(routes(s.grid))[m.from])) &&
          Number.isFinite(m.f) &&
          m.f >= 0 &&
          m.f < 1 &&
          small(m.health, 5000) &&
          m.health > 0 &&
          small(m.max, 5000) &&
          m.max >= m.health,
      )
    );
  },
  tap(s, x, y) {
    if (done(s) || x < 0 || x >= 640) return;
    if (y > 510) {
      if (fitting(s)) {
        if (x < 512) alter(s, false, Math.floor(x / 128));
        else if (y < 558) alter(s, true);
        else start(s);
      } else if (x < 250) {
        if (s.live) fire(s);
        else alter(s);
      } else if (x < 395) {
        if (s.live) send(s);
        else alter(s, true);
      } else if (s.live) track(s);
      else start(s);
      return;
    }
    if (x < 6 || x >= 6 + W * 57 || y < 52 || y >= 52 + H * 57) return;
    const i = Math.floor((y - 52) / 57) * W + Math.floor((x - 6) / 57);
    if (idx(i)) {
      s.selected = i;
      s.note = 0;
    }
  },
  tick(s, { pressed: k }, dt) {
    if (done(s)) return;
    const i = s.selected + (k.left ? -1 : k.right ? 1 : k.up ? -W : k.down ? W : 0);
    if (idx(i) && i !== s.selected && (!(k.left || k.right) || Math.abs((i % W) - (s.selected % W)) === 1)) {
      s.selected = i;
      s.note = 0;
    }
    fade(s, dt);
    shells.drift(s, dt);
    if (s.live) {
      if (k.b) track(s);
      if (k.a) fire(s);
    } else {
      if (k.a) alter(s);
      if (k.b) start(s);
    }
    if (!s.live) return;
    const next = routes(s.grid);
    const rank = progress(next);
    const bonus = entrench(rank[keep]);
    if (s.queue && (s.rest -= dt) <= 0) {
      const type = role(s.wave, s.queue);
      const armor = 5 * Math.max(0, s.wave - 5) ** 2;
      const max = Math.round((20 + 2 * s.wave * s.wave + armor) * raiders[type].vitality * tough(s.wave));
      s.mobs.push({ from: gate, to: next[gate], f: 0, health: max, max, role: type });
      s.queue--;
      s.rest = 0.83 - s.wave * 0.037;
    }
    detonate(s, dt);
    if (s.trap !== undefined) {
      const tiles = seam(s.grid, s.trap);
      if (s.mobs.some((m) => m.health > 0 && tiles.has(under(m)))) collapse(s, s.trap, tiles);
    }
    for (const m of s.mobs) {
      if (m.health <= 0) continue;
      if (m.chill && (m.chill -= dt) <= 0) delete m.chill;
      if (m.stun) {
        m.stun = Math.max(0, m.stun - dt);
        continue;
      }
      if (m.drill) {
        bore(s, m, dt);
        continue;
      }
      const rush = m.role === guard && express(rank[keep]);
      const pace = rush ? 3.5 : m.role === 1 ? 1.45 : m.role === 2 ? 0.8 : 1;
      m.f += (1.35 + 0.095 * s.wave) * dt * pace * (m.chill ? 0.5 : 1);
      if (m.f >= 1) {
        m.from = m.to;
        m.f -= 1;
        m.to = next[m.from];
        if (m.role === 2 && drillSite(s.wave, rank[m.from])) {
          m.drill = 1.8;
        }
        if (m.from === keep) splash(s, ...xy(keep), 2);
        if (m.from === keep) s.lives = Math.max(0, s.lives - 1);
      }
    }
    s.mobs = s.mobs.filter((m) => m.from !== keep);
    // Stuns and runners allow overtakes. Prioritize the closest threat, not the oldest spawn.
    s.mobs.sort((a, b) => rank[b.from] + b.f - rank[a.from] - a.f);
    march(s, dt);
    const surge = s.pulse ? linked(s) : undefined;
    s.grid.forEach((l, i) => {
      if (l < 2) return;
      if (s.jam && !surge?.has(i) && s.crank?.cell !== i && nearby(i, s.jam.cell)) return;
      if ((s.cool[i] -= s.crank?.cell === i ? dt * 3 : surge?.has(i) ? dt * 2 : dt) > 0) return;
      shoot(s, i, l, bonus, rank, s.crank?.cell === i || !!surge?.has(i));
    });
    s.mobs = s.mobs.filter((m) => {
      if (m.health > 0) return true;
      const mark = splash(s, ...pos(m), 0);
      if (shells.due(s, m)) carry(mark);
      s.ore += bounty;
      return false;
    });
    if (!s.mobs.length && !s.queue) {
      s.live = false;
      s.ore += 24;
      delete s.crank;
      delete s.fuse;
      delete s.cave;
      delete s.pulse;
      delete s.jam;
      delete s.trap;
      s.cool.fill(0);
      // Back to the keep for the next wave; his experience stays with him.
      s.warden = { ...atKeep(), xp: s.warden?.xp ?? 0 };
    }
  },
  surround: { key: () => 0, paint: (c, _, v) => badlands(c, v) },
  paint(c, s) {
    const ratio = c.canvas?.width / (2 * 640) || 1;
    const box = (x: number, y: number, w: number, h: number, col: string | CanvasGradient, r = 0) => {
      c.fillStyle = col;
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    };
    const dot = (x: number, y: number, r: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    };
    const word = (x: number, y: number, t: string, size = 22, col = '#fff2c6') => {
      c.fillStyle = col;
      c.textAlign = 'center';
      c.font = `bold ${size}px system-ui`;
      c.save();
      c.translate(y<=40 && ratio>1?311:x,y);
      c.scale(y<=40?1/ratio:1,1);
      c.fillText(t, 0, 0, y <= 40 ? (ratio>1?280*ratio:392) : 227);
      c.restore();
    };
    const { wash, beam, stroke, star, path } = inks(c);
    box(0, 0, 640, 610, wash(0, 610, '#702e2e', '#ac4936', '#733528'));
    box(0, 0, 640, 85, wash(0, 89, '#653347', '#f48353', '#ffbf69'));
    dot(560, 39, 27, '#ffeb99');
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < 11; j++) {
        const x = j * 67 - 16,
          y = 10 + Math.sin(j * 13.8 + k * 4) * 14 + k * 24;
        path(k ? '#622e2d' : '#a34338', [
          x - 66,
          70,
          x - 20,
          y + 22,
          x - 8,
          y,
          x + 18,
          y,
          x + 21,
          y + 13,
          x + 32,
          y + 17,
          x + 39,
          y + 37,
          x + 64,
          70,
        ]);
        path(k ? '#934231' : '#e16a41', [
          x - 20,
          y + 22,
          x - 8,
          y,
          x + 6,
          y,
          x - 1,
          y + 8,
          x - 7,
          y + 27,
          x - 27,
          y + 46,
        ]);
      }
    box(ratio>1 ? 164 : 107, 4, ratio>1 ? 294 : 426, 41, '#54252be8', 19);
    box(0, 48, 640, 463, wash(48, 463, '#eb9d59', '#ffcf82', '#d4773c'), 9);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const next = routes(s.grid);
    const steps = progress(next);
    const road = new Set<number>();
    for (let i = gate; i !== keep && i >= 0 && !road.has(i); i = next[i]) road.add(i);
    const { tier, crystal, cut, hit, locked, waiting, actions, help, feedback, recall } = strip(s);
    const power = Math.round((entrench(road.size) - 1) * 100);
    const ahead = s.live ? lead(s, steps) : undefined;
    const danger = ahead && (ahead.to === keep || next[ahead.to] === keep);
    const incoming = role(s.wave, s.queue);
    const drilling = s.mobs.find((m) => m.drill);
    const n = s.live ? s.wave : s.wave + 1;
    const foreman = n % 3 === 0 && n <= 9 && !done(s);

    const preview = s.live
      ? danger
        ? 'Keep in danger!'
        : s.queue
          ? 'Next: ' + raiders[incoming].name
          : 'Last group'
      : '';
    if (danger) box(111, 5, 418, 39, '#ab2d26', 19);
    const guards = (s.live ? s.wave : s.wave + 1) >= shieldWave && !done(s);
    // The first board says what to do. Later signs report on the road.
    const opening = !s.live && s.wave === 0 && !s.grid.some((tier) => tier > 0);
    let tip = '';
    if (drilling) tip = `Blast the drill! ${drilling.drill!.toFixed(1)} s`;
    else if (s.jam) tip = `Jammed · use rapid fire · ${s.jam.time.toFixed(1)} s`;
    else if (s.pulse && linked(s).size) tip = `Crystal surge · linked guns 2× · ${s.pulse.time.toFixed(1)} s`;
    else if (!s.live && !s.note) {
      if (crystal && cut)
        tip = `A trap here hits ${[...cut].filter((i) => road.has(i)).length} road tiles`;
      else if (guards && express(road.size)) tip = 'Guard rush! Block the road to force a detour';
      else if (fitting(s)) tip = `Choose a weapon · ${costs[1]} ore each`;
      else if (tier >= 2) {
        const kind = weapon(s, s.selected),
          gun = arsenal[kind];
        tip =
          tier === top
            ? `${gun.name} Lv ${levels} · MAX · ${gun.damage[levels - 1]} dmg`
            : `${gun.name} Lv ${tier - 1} · ${gain(kind, tier)}`;
      } else if (foreman)
        tip = n === 9 ? 'Final drill at 3 + 9 · Stun or boost' : 'Drill at step 3 · Stun or boost';
      else if (guards)
        tip =
          road.size > shieldSteps
            ? `Guards: blast or build past marker ${shieldSteps}`
            : `Guards: blast or extend past ${shieldSteps} steps`;
    }
    // Say what the man on the road is for, before and during the first waves.
    if (!tip && !s.note && n <= 2 && !done(s))
      tip = opening
        ? 'Stop the raiders before they reach the castle'
        : s.live
          ? 'Tap a tile to send your warden there'
          : 'Your warden fights too. In a wave, tap a tile to send him'
    word(
      320,
      tip ? 22 : 33,
      s.live
        ? `${s.mobs.length + s.queue} left · ${preview} · Charges: ${stock(s)}`
        : opening && !s.note
          ? 'Tap a tile to build a weapon'
          : s.wave === 0 && !s.note
            ? 'Build more, or press Start'
            : [
            `Road · ${road.size} steps${power ? ` · +${power}% damage` : ''}`,
            'Earn more ore to build',
            'Leave a path through the quarry',
          ][s.note],
      tip ? 19 : 22,
    );
    if (tip) word(320, 40, tip, 16, '#ffe497');
    for (let i = 0; i < N; i++) {
      const [x, y] = xy(i);
      box(x - 28, y - 28, 56, 56, i % 2 ? '#aa5a2520' : '#ffedb72b', 4);
      for (let j = 0; j < 9; j++) {
        const a = x - 24 + ((j * 17 + i * 3) % 51),
          b = y - 24 + ((j * 11 + i * 17) % 47);
        stroke(j % 3 ? '#fff1ad55' : '#a84d313a', 1.5, a, b, a + 2 + (j % 4), b);
      }
      if (!road.has(i) && !s.grid[i] && i % 7 === 1) {
        const u = x - 9,
          v = y + 10;
        stroke('#a74c3466', 5, u - 5, v + 3, u + 13, v + 3);
        stroke('#38715b', 6, u, v, u, v - 22);
        stroke('#38715b', 4, u, v - 10, u + 8, v - 10, u + 8, v - 17);
        stroke('#598456', 4, u, v - 7, u - 7, v - 7, u - 7, v - 13);
        dot(u, v - 23, 3, '#e85032');
      }
    }
    for (const [ink, w] of [
      ['#b55a32', 39],
      ['#ed9950', 35],
      ['#ffdc91', 29],
    ] as const) {
      c.beginPath();
      c.moveTo(-2, xy(gate)[1]);
      for (const i of [...road, keep]) {
        const [x, y] = xy(i);
        c.lineTo(x, y);
      }
      c.strokeStyle = ink;
      c.lineWidth = w;
      c.stroke();
    }
    for (const i of road) {
      const [x, y] = xy(i),
        [a, b] = xy(next[i]);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(b - y, a - x));
      for (let j = 0; j < 4; j++) {
        const t = j * 14,
          u = j % 2 ? 4 : -4;
        stroke('#ac5c35', 3, t, u, t + 3, u);
        dot(t + 7, u, 1.8, '#bd7742');
      }
      c.restore();
    }
    if (foreman)
      for (const k of tremors.slice(0, n === 9 ? 2 : 1)) {
        const cell = steps.indexOf(k);
        if (cell < 0) continue;
        const [a, b] = xy(cell);
        for (const off of [-1, 1]) {
          stroke('#482231', 9, a - 22, b + off * 17, a + 22, b + off * 17);
          for (let j = -18; j < 22; j += 11)
            stroke('#ffca46', 5, a + j, b + off * 19, a + j + 3, b + off * 15);
        }
        dot(a, b, 13, '#562335');
        word(a, b + 6, String(k), 17);
      }
    if (guards && road.size > shieldSteps) {
      const [x, y] = xy(steps.indexOf(shieldSteps));
      dot(x, y, 17, '#ffedb7');
      dot(x, y, 14, '#542e68');
      word(x, y + 6, String(shieldSteps), 17);
    }
    for (const [i, v] of s.grid.entries()) {
      const [x, y] = xy(i);
      dot(x - 27, y - 27, 1.9, '#87463470');
      if (!v && i !== gate && i !== keep) continue;
      if (v > 0) {
        // A blocked tile spans the entire lane even when the gun stays round.
        box(x-27,y-20,54,44,'#743f32',5);
        box(x-27,y-24,54,39,'#c38b55',5);
        for (const dx of [-24,-8,8]) box(x+dx,y-22,14,10,'#ffdaa0',2);
      }
      c.save();
      c.translate(x, y);
      c.scale(1/ratio,1);
      path('#89352166', [-23, -13, 19, -19, 32, 2, 32, 24, 23, 29, -14, 24, -22, 18]);
      if (i === gate) {
        path('#7f302e', [-28, 25, -27, -13, -17, -22, 3, -28, 19, -21, 28, 21]);
        path('#402635', [-28, 21, -21, -6, -11, -13, 5, -10, 16, 21]);
        stroke('#fb8541', 4, -23, -10, -12, -18, 6, -16, 15, -10);
        word(-5, 13, '➜', 23, '#ffdf90');
      } else if (i === keep) {
        box(-21, -19, 42, 39, '#135655', 4);
        box(-9, -4, 18, 24, '#322b37', 7);
        for (const k of [-1, 1]) {
          box(k * 16 - 8, -24, 16, 43, '#fff2c8', 3);
          box(k * 16 - 3, -14, 6, 10, '#473443', 2);
          path('#176462', [k * 16 - 13, -21, k * 16, -38, k * 16 + 13, -21]);
        }
        stroke('#513040', 3, 0, -16, 0, -44);
        path('#df4b2b', [0, -44, 19, -39, 0, -33]);
      } else if (v < 0) {
        path('#81383a', [-24, 9, -16, -14, 6, -23, 20, -10, 26, 15, 8, 24, -15, 21]);
        path('#bd5731', [-24, 9, -15, -17, 4, -24, 19, -12, 7, 5, -12, 12]);
        path('#e4813f', [-16, -13, 4, -25, 15, -15, 4, -11, -5, 0]);
        path('#ffb462', [-16, -14, 4, -26, 12, -20, 2, -19]);
        stroke('#71303c', 3, 1, -9, 5, -4, -2, 7);
        dot(16, 17, 4, '#5f3932');
        dot(10, 19, 3, '#d97a45');
        crystalSpire(c, s.trap === i);
      } else {
        box(-24, -14, 48, 38, '#613d38', 6);
        box(-24, -17, 48, 36, '#99644d', 5);
        box(-24, -22, 48, 35, '#ffe0a0', 4);
        for (const z of [-1, 1]) {
          stroke('#ae7252', 2, z * 11, 14, z * 11, 20);
          box(z * 11 - 9, -20, 18, 12, '#fff1b4', 2);
          box(z * 11 - 9, -4, 18, 13, '#e6aa6b', 2);
        }
        if (v >= 2) {
          const kind = weapon(s, i),
            gun = arsenal[kind],
            level = v - 1;
          // Each level grows the mount and adds a collar: bronze, silver, then crowned gold.
          if (level === levels) beam(0, -3, 42, '#ffe45faa');
          dot(0, 0, 21, '#253c39');
          dot(0, -3, 20, gun.color);
          for (let j = 0; j < 8; j++)
            dot(16 * Math.sin((j * Math.PI) / 4), -3 + 16 * Math.cos((j * Math.PI) / 4), 2, '#ffe497');
          if (level > 1) {
            const collar = ['#d9843a', '#eef4f7', '#ffd93d'][level - 2];
            c.beginPath();
            c.arc(0, -3, 22, 0, 7);
            c.strokeStyle = '#3a2230';
            c.lineWidth = 7;
            c.stroke();
            c.strokeStyle = collar;
            c.lineWidth = 4;
            c.stroke();
            if (level > 2)
              for (const [u, w] of [[-19, -19], [19, -19], [-19, 13], [19, 13]]) {
                dot(u, w, 6, '#3a2230');
                dot(u, w, 4, collar);
              }
            if (level === levels) path(collar, [-13, -23, -15, -38, -6, -30, 0, -40, 6, -30, 15, -38, 13, -23]);
          }
          c.save();
          c.rotate(s.aim[i]);
          c.scale(0.91 + level * 0.09, 0.91 + level * 0.09);
          if (kind === frost) {
            star(0, -1, 22, '#0c394e');
            for (let n = 0; n < 6; n++) {
              c.rotate(Math.PI / 3);
              stroke('#a9f5ff', 3, 0, 0, 19, 0);
              stroke('#a9f5ff', 2, 15, -5, 11, 0, 15, 5);
            }
          } else if (kind === mortar) {
            dot(2, -2, 16, '#4f2425');
            dot(4, -5, 14, '#ffa34d');
            dot(4, -5, 10, '#35252b');
            dot(7, -8, 4, '#884341');
          } else if (kind === bolts) {
            for (const off of [-7, 7]) {
              stroke('#272136', 9, -8, off, 25, off);
              stroke('#f2baff', 4, -8, off, 25, off);
            }
            path('#ffe08b', [-5, -15, 8, -15, 0, -2, 10, -2, -7, 15, -2, 3, -11, 3]);
          } else {
            box(2, -8, 28, 16, '#172f33', 3);
            box(10, -6, 17, 4, '#568075', 2);
            box(25, -9, 6, 18, '#26393a', 2);
            dot(0, -2, 13, '#20383a');
            dot(-1, -4, 10, '#65b9a0');
            dot(-5, -8, 3, '#fff0ba');
          }
          if (s.cool[i] > gun.reload - 0.1) {
            const flash = ['#fff1a9', '#ffaa60', '#a3ffff', '#f3baff'][kind];
            // Powder flashes; ice glints; a crossbow only twitches.
            if (kind < 2) beam(32, 0, 25, flash + 'aa');
            star(31, 0, kind === bolts ? 7 : 12, flash);
          }
          c.restore();
          // Four pips: gold for every level bought.
          box(-23, 17, 46, 11, '#3a2230', 5);
          for (let j = 0; j < levels; j++) dot(-16.5 + j * 11, 22.5, 3.6, j < level ? '#ffe24f' : '#86707c');
        }
      }
      c.restore();
    }
    seamPrint(c, s, cut);
    const [x, y] = xy(s.selected);
    const circle = (x: number, y: number, r: number, color: string, w: number) => {
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    };
    const selectedKind = weapon(s, s.selected),
      chosen = arsenal[selectedKind];
    const range = chosen.range[tier - 2];
    function deadRing() {
      if (tier < 2 || selectedKind !== mortar) return;
      dot(x, y, deadZone, '#b51d2826');
      circle(x, y, deadZone, '#a92c27', 3);
    }
    if (s.live) {
      c.save();
      c.beginPath();
      c.rect(1, 49, 638, 461);
      c.clip();
      const r = tier >= 2 ? range : radius(s.wave);
      const color = tier >= 2 ? (selectedKind === mortar ? '#145451' : chosen.color) : '#a3332d';
      if (!crystal) {
        dot(x, y, r, color + '25');
        c.setLineDash([11, 7]);
        circle(x, y, r, color, 3);
        deadRing();
        c.setLineDash([]);
      }
      c.lineWidth = 7;
      c.strokeStyle = '#50313d';
      c.strokeRect(x - 24, y - 24, 48, 48);
      c.lineWidth = 4;
      c.strokeStyle = '#fffba9';
      c.strokeRect(x - 24, y - 24, 48, 48);
      if (tier < 2 && !crystal) {
        circle(x, y, 14, color, 3);
        stroke(color, 3, x - 19, y, x + 19, y);
        stroke(color, 3, x, y - 19, x, y + 19);
      }
      if (s.crank) {
        const [a, b] = xy(s.crank.cell);
        beam(a, b, 66, '#34ffe599');
        circle(a, b, 28, '#185459', 6);
        circle(a, b, 28, '#a1ffee', 3);
        for (let i = 0; i < 6; i++)
          star(a + 28 * Math.cos((i * Math.PI) / 3), b + 28 * Math.sin((i * Math.PI) / 3), 7, '#ffffe0');
        box(a - 23, b + 19, 46, 6, '#153336');
        box(a - 23, b + 19, (46 * s.crank.time) / 3, 6, '#a7ffff');
      }
      if (s.fuse) {
        const [a, b] = xy(s.fuse.cell),
          r = radius(s.wave);
        if (!cut) {
          dot(a, b, r, '#ff773d44');
          circle(a, b, r, '#96241b', 5);
          circle(a, b, r - 4, '#fff5a0', 3);
          circle(a, b, (r * s.fuse.time) / 0.7, '#d4472d', 3);
        }
        dot(a, b, 17, '#382439');
        dot(a - 4, b - 5, 8, '#623b53');
        stroke('#5b3425', 4, a, b - 13, a + 7, b - 25, a + 19, b - 21);
        star(a + 19, b - 21, 13, '#fff8a2');
      }
      if (danger) {
        const [a, b] = xy(keep);
        circle(a, b, 29, '#c3291f', 5);
      }
      c.restore();
    } else {
      if (tier >= 2) {
        c.save();
        c.beginPath();
        c.rect(1, 49, 638, 461);
        c.clip();
        dot(x, y, range, chosen.color + '21');
        c.setLineDash([10, 7]);
        circle(x, y, range, selectedKind === mortar ? '#145451' : chosen.color, 3);
        deadRing();
        c.restore();
      }
      c.strokeStyle = '#fff9c4';
      c.lineWidth = 5;
      c.strokeRect(x - 26, y - 26, 52, 52);
    }
    const pieces = press(c), still = quiet();
    for (const { foe, seen: m } of shells.cast(s, s.mobs)) {
      const [a, b] = pos(m);
      const boss = m.role === 2, r = boss ? 33 : 23;
      c.save();
      c.translate(a, b);
      c.scale(1 / ratio, 1);
      c.beginPath();
      c.ellipse(0, boss ? 21 : 16, r, 6, 0, 0, Math.PI * 2);
      c.fillStyle = '#79333577';
      c.fill();
      if (hit(m)) {
        circle(0, 0, r + 3, '#ac3620', 6);
        circle(0, 0, r + 3, '#fffa96', 3);
      }
      if (m.chill) {
        circle(0, 0, r, '#145684', 6);
        circle(0, 0, r, '#91ffff', 3);
      }
      // Profile stays upright on climbs; the painted point shows the exact next step.
      if (!m.drill && Math.abs(m.to - m.from) === W) {
        c.save();
        c.scale(1, Math.sign(m.to - m.from));
        pieces.cut('M16 13L23 20L30 13', '', 6);
        pieces.cut('M16 13L23 20L30 13', '', 3, paper);
        c.restore();
      }
      if (m.drill) {
        circle(0, 0, 35, key, 5);
        c.beginPath();
        c.arc(0, 0, 35, -Math.PI / 2, Math.PI * (1.5 - (2 * m.drill) / 1.8));
        c.strokeStyle = '#fff39d';
        c.lineWidth = 4;
        c.stroke();
      }
      raider(pieces, m, shielded(m, steps), still);
      if (m.chill) star(-r + 2, -10, 11, '#efffff');
      if (m.stun) pieces.dazed(r);
      const below = b < (boss ? 105 : 92);
      const top = boss ? (below ? 36 : -45) : -32;
      pieces.meter(top, boss ? 50 : 30, m.health / m.max, m.chill ? '#82ffff' : '#aaff75');
      if (foe === ahead) {
        c.translate(0, below ? (boss ? 44 : 24) : top);
        if (below) c.scale(1, -1);
        pieces.cut('M-8 -12H8L0 -2Z', '#c2261f', 2, paper);
      }
      c.restore();
    }
    warden(c, s, ratio);
    c.save();
    c.beginPath();
    c.rect(1, 49, 638, 461);
    c.clip();
    shells.paint(c, s, [1 / ratio, 1]);
    c.restore();
    sparks(c, s);
    if (c.canvas?.height === 1020) return;
    if (fitting(s)) {
      arsenal.forEach((gun, i) => {
        const x = 128 * i + 64;
        box(x - 60, 518, 120, 82, '#431f23', 11);
        box(x - 60, 515, 120, 81, s.ore < costs[1] ? '#574245' : gun.color, 11);
        word(x, 539, gun.name, 21, '#fffaf0');
        word(x, 561, gun.role, 16, '#fff3c6');
        word(x, 585, `${i + 1} · ${costs[1]} ore`, 16, '#fff3c6');
      });
      box(516, 515, 120, 39, '#e2ae7e', 9);
      box(516, 561, 120, 39, '#186252', 9);
      word(576, 541, actions[1], 19, '#452421');
      word(576, 587, actions[2], 19);
      return;
    }
    [8, 252, 398].forEach((x, i) => {
      box(x, 526, [237, 139, 234][i], 74, '#431f23', 13);
      box(x, 521, [237, 139, 234][i], 74, ['#ffdc85', '#e2ae7e', '#186252'][i], 13);
      if (!s.live && i === 0 && (crystal || (!locked && tier === 0))) {
        word(x + 118, 552, actions[0], 23, '#482321');
        word(x + 118, 580, crystal ? 'Free · one per wave' : 'Then pick a weapon', 18, '#793527');
        return;
      }
      if (!s.live && tier >= 2 && i === 0) {
        word(x + 118, 552, actions[0], 23, '#482321');
        word(x + 118, 580, `${chosen.name} · ${chosen.role}`, 17, '#793527');
        return;
      }
      if (!s.live && crystal && i === 1) {
        word(x + 70, 552, s.trap === s.selected ? 'Ready' : 'Preview', 20, '#452421');
        word(x + 70, 578, 'No cost', 17, '#63342e');
        return;
      }
      if (s.live && i === 1) {
        word(x + 70, 552, recall ? 'Recall' : 'Warden', 22, '#452421');
        word(x + 70, 578, s.grid[s.selected] ? 'Pick open tile' : recall ? 'H · hunt again' : 'H · send here', 15, '#63342e');
        return;
      }
      if (s.live && i === 0) {
        box(x, 521, 237, 74, waiting || !stock(s) ? '#54252b' : '#bb412c', 13);
        word(x + 118, 552, actions[i], 23, '#fff8ce');
        word(x + 118, 580, s.fuse || s.crank ? feedback : `${help} · ${stock(s)} left`, 16, '#ffe4a7');
        return;
      }
      word(x + [119, 70, 117][i], 567, actions[i], 23, i === 2 ? '#fff3c6' : '#462421');
    });
  },
};

// The warden: a broad little knight whose hammer, plume and size grow with his rank.
function warden(
  c: CanvasRenderingContext2D,
  s: Keep,
  ratio: number,
) {
  const w = s.warden ?? atKeep(),
    level = wardenLevel(w.xp),
    rank = wardenRanks[level - 1];
  const { path, stroke, star, beam } = inks(c);
  // Local lettering: these coordinates are relative to him, not to the top sign.
  const label = (x: number, y: number, t: string, size: number) => {
    c.fillStyle = '#fff8d8';
    c.textAlign = 'center';
    c.font = `bold ${size}px system-ui`;
    c.fillText(t, x, y);
  };
  const disc = (x: number, y: number, r: number, color: string) => {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = color;
    c.fill();
  };
  if (w.post !== undefined) {
    const [a, b] = xy(w.post);
    stroke('#33202f', 6, a + 17, b + 20, a + 17, b - 22);
    path('#35e0c2', [a + 17, b - 24, a + 34, b - 17, a + 17, b - 10]);
  }
  let [x, y] = wardenPos(w);
  // At rest he stands guard in front of the gatehouse rather than inside it.
  if (w.at === keep && w.to === keep) [x, y] = [x - 33, y + 9];
  c.save();
  c.translate(x, y);
  c.scale(1 / ratio, 1);
  const size = 0.94 + level * 0.07;
  c.scale(size, size);
  disc(0, 15, 17, '#35162577');
  if (level === wardenRanks.length) beam(0, 0, 34, '#8fffe0aa');
  // Cape, body, helm.
  path('#33202f', [-17, 17, -12, -8, 12, -8, 17, 17]);
  path(['#1c8f86', '#2a7fc0', '#7a55c4', '#d9a02b'][level - 1], [-13, 15, -9, -5, 9, -5, 13, 15]);
  disc(0, -10, 12, '#33202f');
  disc(0, -10, 9.5, '#d9e6ea');
  path('#33202f', [-8, -12, 8, -12, 7, -8, -7, -8]);
  path('#ff5a3c', [-3, -20, 2, -30, 11, -24, 3, -19]);
  // The hammer rests on his shoulder and sweeps through the raider he strikes.
  const swing = w.cool > rank.reload - 0.28 ? 1 - (rank.reload - w.cool) / 0.28 : 0;
  c.save();
  c.rotate(swing ? w.face + (0.5 - swing) * 2.4 : -1.15);
  stroke('#33202f', 7, 6, 0, 27, 0);
  stroke('#c98c4e', 3, 6, 0, 27, 0);
  path('#33202f', [21, -12, 36, -12, 36, 12, 21, 12]);
  path('#f4f8fa', [24, -9, 33, -9, 33, 9, 24, 9]);
  c.restore();
  if (swing) {
    c.beginPath();
    c.arc(0, 0, rank.reach * 0.8, w.face - 1.1, w.face + 1.1);
    c.strokeStyle = '#fffbd0';
    c.lineWidth = 3 + 5 * swing;
    c.stroke();
    star(Math.cos(w.face) * 30, Math.sin(w.face) * 30, 9 + 6 * swing, '#fff06a');
  }
  // Rank badge, ringed by the swing cooldown.
  disc(-15, 12, 11, '#33202f');
  c.beginPath();
  c.arc(-15, 12, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - w.cool / wardenRanks[0].reload));
  c.strokeStyle = '#7dffd9';
  c.lineWidth = 3;
  c.stroke();
  label(-15, 16.5, String(level), 13);
  c.restore();
  if (!s.live || s.wave <= 1) {
    c.save();
    c.translate(x, y + 30);
    c.scale(1 / ratio, 1);
    c.fillStyle = '#142c2be8';
    c.beginPath();
    c.roundRect(-38, -10, 76, 16, 7);
    c.fill();
    label(0, 2, `Warden Lv ${level}`, 12);
    c.restore();
  }
}

// Faceted azurite over red sandstone. The setting stone turns gold when wired.
function crystalSpire(c: CanvasRenderingContext2D, armed: boolean) {
  const { path, star, stroke, beam } = inks(c);
  beam(0, -4, 35, armed ? '#fff293df' : '#6af8e399');
  for (const [x, y, h, angle] of [
    [-9, 9, 25, -0.56],
    [11, 9, 28, 0.6],
    [0, 12, 40, 0.06],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    path('#26333b', [-10, 0, -10, 9 - h, 0, -h - 2, 10, 10 - h, 9, 0, 0, 4]);
    path(armed ? '#ec7b24' : '#1e9c98', [-7, -2, -7, 11 - h, 0, 2 - h, 7, 11 - h, 6, -2, 0, 1]);
    path(armed ? '#ffd248' : '#7affdc', [-7, -3, -7, 11 - h, -1, 4 - h, 0, 14 - h, 0, -1]);
    path('#fff7ce', [-7, 11 - h, 0, 2 - h, 6, 11 - h, -1, 8 - h]);
    stroke('#fff7cb', 1.4, -5, 14 - h, -4, 6 - h / 2);
    c.restore();
  }
  if (armed) {
    stroke('#402638', 6, -18, 11, 0, 17, 18, 11);
    star(0, 16, 12, '#fff99b');
  }
}
function seamPrint(c: CanvasRenderingContext2D, s: Keep, focus?: Set<number>) {
  const { path, stroke, star, beam } = inks(c);
  c.save();
  c.beginPath();
  c.rect(1, 49, 638, 461);
  c.clip();
  function scar(cell: number, tiles: Set<number>, active: boolean, faded = false) {
    const [x, y] = xy(cell);
    for (const i of tiles) {
      const [a, b] = xy(i);
      c.save();
      c.translate(a, b);
      c.rotate(Math.atan2(b - y, a - x));
      const tint = active ? '#fff5bd' : faded ? '#ffd272' : '#81ffdf';
      path(active ? '#fffac16b' : '#15595543', [-28, -13, 28, -13, 28, 13, -28, 13]);
      stroke('#503446', 6, -28, 0, -12, -6, 0, 2, 13, -3, 28, 0);
      stroke(tint, 3, -28, 0, -12, -6, 0, 2, 13, -3, 28, 0);
      stroke('#573448', 4, -2, 1, 7, 10, 5, 14);
      stroke(tint, 2, -2, 1, 7, 10, 5, 14);
      if (active) {
        beam(0, 0, 33, '#ffff88d5');
        star(0, 0, 18, tint);
      }
      c.restore();
    }
  }
  if (s.trap !== undefined) scar(s.trap, seam(s.grid, s.trap), false, true);
  // Preview power sockets both before construction and through a live fuse.
  const sockets = new Set<number>();
  if (s.trap !== undefined) seam(s.grid, s.trap, sockets);
  const origin = s.fuse?.cell ?? s.selected;
  if (focus) seam(s.grid, origin, sockets);
  for (const cell of sockets) {
    const [x, y] = xy(cell);
    path('#182739', [x - 25, y - 24, x - 6, y - 24, x - 14, y - 2, x - 30, y - 2]);
    path('#7bfff3', [
      x - 18,
      y - 21,
      x - 11,
      y - 21,
      x - 18,
      y - 14,
      x - 13,
      y - 14,
      x - 25,
      y - 4,
      x - 20,
      y - 12,
      x - 25,
      y - 12,
    ]);
  }
  const powered = linked(s);
  for (const cell of powered) {
    const [x, y] = xy(cell);
    beam(x, y, 52, '#42fff799');
    c.beginPath();
    c.arc(x, y, 26, 0, 7);
    c.strokeStyle = '#103a49';
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = '#69fff1';
    c.lineWidth = 3;
    c.stroke();
    for (const sign of [-1, 1]) star(x + sign * 26, y, 10, '#fff8b5');
  }
  if (focus && (origin !== s.trap || s.fuse)) scar(origin, focus, !!s.fuse);
  if (s.cave) {
    c.globalAlpha = 1 - s.cave.age / 0.65;
    scar(s.cave.cell, seam(s.grid, s.cave.cell), true);
    c.globalAlpha = 1;
  }
  for (const m of s.mobs)
    if (m.drill) {
      const [a, b] = xy(m.from);
      beam(a, b, quakeRadius, '#e9222266');
      c.beginPath();
      c.arc(a, b, quakeRadius, 0, 7);
      c.strokeStyle = '#a42125';
      c.lineWidth = 4;
      c.stroke();
    }
  if (s.jam || s.mobs.some((m) => m.drill))
    s.grid.forEach((v, i) => {
      if (v < 2 || s.crank?.cell === i || powered.has(i)) return;
      const [x, y] = xy(i);
      if (s.jam && nearby(i, s.jam.cell)) {
        stroke('#402438', 10, x - 12, y - 12, x + 12, y + 12);
        stroke('#ff7650', 5, x - 12, y - 12, x + 12, y + 12);
        stroke('#402438', 10, x - 12, y + 12, x + 12, y - 12);
        stroke('#ff7650', 5, x - 12, y + 12, x + 12, y - 12);
      } else if (s.mobs.some((m) => m.drill && nearby(i, m.from))) star(x, y, 16, '#fff8b5');
    });
  c.restore();
}
// The crew ride the same tile centres as the weapons target. The boots, wheels
// and auger are geared to distance, so pausing or slowing a raid freezes the pose.
function raider(p: Press, m: Miner, shield: boolean, still: boolean) {
  const { c, cut, spot } = p;
  const phase = still ? 0 : m.f * 4 * Math.PI;
  const stride = Math.sin(phase);
  const rise = Math.abs(stride) * 2;
  const vertical = Math.abs(m.to - m.from) === W;
  c.save();
  if (m.to === m.from - 1) c.scale(-1, 1);
  if (vertical && !m.drill) c.rotate(Math.sign(m.to - m.from) * 0.29);
  if (m.role === guard || m.role === 2) {
    if (m.role === guard) {
      // A slotted sallet peeks out of a riveted, two-wheel ore tub.
      c.save();
      c.translate(0, -3);
      cut('M-15 -6L-13 -15Q-4 -24 9 -17L16 -9V1H-13Z', '#855194', 3);
      cut('M-11 -14Q-4 -19 7 -16L-5 -13L-12 -9Z', '#efbafb');
      cut('M-4 -12L17 -13L16 -4L-3 -3Z');
      cut('M-1 -11L6 -9L3 -6L0 -7ZM9 -9L15 -11L13 -6L10 -6Z', gold);
      c.restore();
      cut('M-22 -6H22L17 11H-16Z', '#57627d', 3);
      cut('M-22 -6H22M-14 1L-12 6M14 1L12 6', '', 3, '#cfdae4');
      for (const x of [-12, 12]) wheel(p, x, 12, phase);
      if (shield) {
        cut('M-12 -5L0 -7L12 -5L10 6L0 15L-10 6Z', '#862bb4', 3);
        cut('M0 -5L9 -3L7 5L0 11Z', '#df93ff');
        cut('M-6 -1L0 5L6 -1', '', 3, paper);
      }
    } else {
      foreman(p, phase, m.drill ?? 0, still);
    }
  } else {
    const fast = m.role === 1;
    // Stagger the far boot behind the near one; the toe always points forward.
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * ((fast ? 8 : 5) + stride * 5), -Math.max(0, side * stride * 5));
      c.rotate(side * (fast ? -0.45 : -0.18));
      cut('M-5 6H3L4 13Q10 13 8 19H-5Z');
      cut('M-3 14L4 13L6 16H-3Z', fast ? '#50f5c5' : '#bb6242');
      c.restore();
    }
    c.translate(0, -rise);
    if (fast) {
      // Swept hare hood, a single racing lens and a flyaway forked scarf.
      c.save();
      c.rotate(stride * 0.19);
      cut('M-2 -2L-33 -8L-24 0L-29 6L-5 5Z', '#e54123', 2.5);
      cut('M-9 1L-26 -4L-18 2Z', gold);
      c.restore();
      cut('M-14 11L-6 -2L5 -15L-10 -19Q-4 -22 9 -18L16 -15L21 -5L12 2L3 12Z', '#008d82', 3);
      cut('M-5 -8L-17 -16Q-4 -17 5 -10M-10 9L7 -1L2 7Z', '#57ffd3', 2);
      cut('M2 -12L21 -14L20 -5L12 1L2 -2Z');
      cut('M6 -9L18 -11L15 -6L9 -4Z', paper);
      cut('M6 1L-4 1L-8 6L2 5Z', '#ff6435');
      spot(18, -2, 3, '#ff9362', 1.8);
    } else {
      // Scout: rolled blanket, mattock, lamp and one oversized buck tooth.
      cut('M-13 10L-22 -16', '', 4);
      cut('M-27 -12Q-23 -25 -10 -17L-18 -16L-19 -11L-22 -13Z', '#bce3da', 2);
      cut('M-19 10L-20 -7Q-21 -13 -11 -11L-5 -7V12Z', '#227e89', 3);
      cut('M-18 -5H-9V-1H-18Z', '#89e4cb');
      cut('M-10 -5L-11 10L1 14L10 10L13 1L10 -9Z', '#c8372b', 3);
      cut('M-8 4L8 6L2 10Z', '#ff8350');
      cut('M-9 -9Q-4 -18 13 -11L16 -3Q16 6 4 6Q-9 5 -9 -9Z');
      cut('M9 1H14L13 7H9Z', paper, 1.3);
      spot(2, -3, 3.9, paper);
      spot(3.4, -3.3, 2, key);
      spot(14, 0, 5, '#fa875e', 2);
      spot(18, -2, 2.8, key);
      cut('M-11 -9Q-11 -21 2 -21Q11 -21 14 -12L18 -12L19 -8L-12 -6Z', gold, 2.6);
      cut('M-8 -12Q-8 -17 -2 -18L-4 -12Z', paper);
      spot(10, -16, 5.5, paper, 2.6);
      spot(11, -17, 2.5, '#ffee53');
    }
  }
  c.restore();
}

function wheel({ c, cut, spot }: Press, x: number, y: number, angle: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  spot(0, 0, 6, '#738094', 3);
  cut('M-4 0H4M0 -4V4', '', 2.5, paper);
  spot(0, 0, 2.5, key);
  c.restore();
}

function foreman(p: Press, phase: number, drill: number, still: boolean) {
  const { c, cut, spot } = p;
  const turn = drill && !still ? 28 * drill : phase;
  cut('M-25 -15L-27 -25H-17V-13M-12 -13L-14 -28H-6V-12', '#68718a', 3);
  cut('M-26 -22H-18M-13 -25H-7', '', 3, gold);
  cut('M-28 9H18L20 18L14 23H-23L-30 17Z', key, 2);
  for (const x of [-20, -6, 8]) wheel(p, x, 15, phase);
  cut('M-29 8L-27 -13L-14 -15L-8 -23H11L17 -16V8Z', '#d93b23', 3);
  cut('M-24 -10H-15V3H-25Z', '#672338');
  cut('M-23 -7H-17M-24 -2H-18', '', 2, '#ff9b50');
  cut('M-11 -16L-6 -21H10L14 -15V-4L-11 -3Z');
  cut('M-8 -15L2 -12L0 -7L-6 -9ZM6 -12L12 -15L10 -8L6 -7Z', '#fff27a');
  cut('M-12 -16L-16 -27L-6 -23L0 -30L6 -23L15 -27L13 -17Z', gold, 2.3);
  spot(0, -22, 2.4, '#c5322c');
  cut('M-12 0H14V8H-12Z', gold, 2);
  cut('M-12 7L-6 0H-1L-7 7ZM-2 7L4 0H9L3 7Z');
  c.save();
  c.translate(16, 1);
  c.rotate(drill ? 1.21 : 0.08);
  c.scale(drill ? 1.37 : 1.12, 1);
  cut('M0 -12L24 0L0 12Z', '#bacbcd', 3);
  if (drill) cut('M21 0L28 -7L27 -2L32 1L26 3L28 8Z', '#fff79b', 1.5);
  c.translate(1.6 * Math.sin(turn), 0);
  cut('M10 -6L5 7M17 -3L13 3', '', 4.5);
  cut('M8 -6L3 7M15 -3L11 3', '', 2.5, paper);
  c.restore();
  spot(15, 2, 7, '#fc972c', 3);
  spot(15, 2, 3, key);
}
