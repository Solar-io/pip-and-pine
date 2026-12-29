// The platformer's rules. Deterministic at 60 Hz, no DOM, cheap to clone for the route tests.
import { TILE } from '../art';
import { idle, type Pad } from '../input';
import { move, overlap, blocked, STEP, type Body, type Box } from '../physics';
import { cellAt, cloneGrid, setCell, solid, tileOf, type Grid } from '../tiles';
import { heron } from './heron';
import { feet, parseRoom, type LevelDef, type Room, type Spawn } from './parse';

export type Power = 'small' | 'big' | 'ember' | 'glide';
export const powers: Power[] = ['small', 'big', 'ember', 'glide'];
export const WALK = 140,
  RUN = 230,
  SPAN = 12 * TILE; // what the narrowest screen shows ahead of the storm
export const FLIGHT = 3.5;
export const BOSS_HP = 6;

export interface Hero extends Body {
  face: 1 | -1;
  power: Power;
  inv: number;
  coyote: number;
  buffer: number;
  meter: number; // samara run-up, 0 to 1
  flight: number; // seconds of flying left
  glide: number;
  taps: number; // flutters left before landing
  swim: boolean;
  ride: number; // lift index, or -1
  shield: boolean; // a soap bubble takes the next hit
  thrown: boolean; // riding a spout up
}
export interface Foe extends Body {
  kind: 'snail' | 'burr' | 'puffball' | 'crow' | 'snapper' | 'clam' | 'gannet' | 'jelly';
  face: 1 | -1;
  state: 'walk' | 'shell' | 'slide' | 'bite' | 'dive' | 'stuck' | 'rise';
  t: number;
  awake: boolean;
  base: number; // crow flight line, snapper log top, gannet and jelly resting height
  home: number; // where it hangs about, across
  grace: number;
}
export interface Item extends Body {
  kind: 'honeycake' | 'emberberry' | 'samara' | 'acorn' | 'seal' | 'parcel';
  n: number;
}
export interface Shot extends Body {
  life: number;
}
export interface Lift extends Box {
  x0: number;
  y0: number;
  up: boolean;
  range: number;
  period: number;
  dx: number;
  dy: number;
}
export interface Fx extends Box {
  kind: 'poof' | 'wave' | 'feather';
  vx: number;
  t: number;
}
export interface Spring extends Box {
  squash: number;
}
export interface Post extends Box {
  lit: boolean;
}
export interface Goal extends Box {
  secret: boolean;
}
// A blowhole: still, then bubbling, then a column of water that throws whatever stands in it.
export interface Spout extends Box {
  phase: number; // seconds into its cycle at the start
}
export const SPOUT = { cycle: 3.2, warn: 1.8, on: 2.3 };
export const spouting = (s: Spout, t: number) => {
  const at = (t + s.phase) % SPOUT.cycle;
  return at >= SPOUT.on ? 'on' : at >= SPOUT.warn ? 'warn' : 'off';
};
// A rotten plank: it holds for a moment, gives way, and is mended a few seconds later.
export interface Plank extends Box {
  t: number; // seconds stood on
  gone: number; // seconds until it is back
}
export const PLANK = { holds: 0.45, away: 2.5 };
export interface Boss extends Body {
  kind: 'boar' | 'heron';
  face: 1 | -1;
  hp: number;
  state: 'sleep' | 'walk' | 'paw' | 'run' | 'jump' | 'rest' | 'stunned' | 'hurt' | 'dead' | 'perch';
  t: number;
  turns: number;
  aim: number; // where the heron means to come down, or the side he perches on
  patience: number; // extra seconds he stays down, granted after repeated falls
}
export interface Scene {
  room: Room;
  grid: Grid;
  foes: Foe[];
  items: Item[];
  lifts: Lift[];
  springs: Spring[];
  posts: Post[];
  goals: Goal[];
  spouts: Spout[];
  planks: Plank[];
}
export interface World {
  level: LevelDef;
  scenes: Scene[];
  at: number; // which scene the hero is in
  hero: Hero;
  boss?: Boss;
  shots: Shot[];
  fx: Fx[];
  bumps: { col: number; row: number; t: number }[];
  t: number;
  scroll: number;
  span: number; // how far ahead of the storm this screen can show
  acorns: number;
  seals: number; // bit per golden seal
  extra: number; // lives earned this step
  cues: string[];
  live: boolean; // the music's drums: the boss is up
  status: 'play' | 'dead' | 'clear';
  secret: boolean; // left by the hidden exit
  checkpoint: boolean;
  full: boolean;
  storm: number; // pixels a second the storm gains, in a level that has one
}

const size = (power: Power) => (power === 'small' ? { w: 22, h: 28 } : { w: 24, h: 46 });
const body = (x: number, y: number, w: number, h: number): Body => ({ x, y, w, h, vx: 0, vy: 0, ground: false });
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

function foe(s: Spawn): Foe {
  const sizes = { snail: [28, 24], burr: [26, 24], puffball: [26, 26], crow: [32, 22], snapper: [26, 40], clam: [32, 22], gannet: [30, 26], jelly: [24, 26] };
  const kind = s.kind as Foe['kind'];
  const [w, h] = sizes[kind];
  // A snapper sits centred on a two-wide log.
  const x = kind === 'snapper' ? s.col * TILE + 19 : s.col * TILE + (TILE - w) / 2;
  const hidden = kind === 'snapper';
  return {
    ...body(x, hidden ? feet(s.row) : feet(s.row) - h, w, hidden ? 0 : h),
    kind,
    face: -1,
    state: 'walk',
    t: 0,
    awake: false,
    base: hidden ? feet(s.row) : feet(s.row) - h,
    home: x,
    grace: 0,
  };
}

function scene(level: LevelDef, room: Room, seals: number, parcel: boolean): Scene {
  const out: Scene = { room, grid: cloneGrid(room.grid), foes: [], items: [], lifts: [], springs: [], posts: [], goals: [], spouts: [], planks: [] };
  for (const s of room.spawns) {
    const x = s.col * TILE,
      y = feet(s.row);
    switch (s.kind) {
      case 'snail':
      case 'burr':
      case 'puffball':
      case 'crow':
      case 'snapper':
      case 'clam':
      case 'gannet':
      case 'jelly':
        out.foes.push(foe(s));
        break;
      case 'parcel':
        if (parcel) out.items.push({ ...body(x + 4, y - 24, 24, 24), kind: 'parcel', n: 0 });
        break;
      case 'spout':
        out.spouts.push({ x, y, w: TILE, h: 0, phase: (s.col % 5) * 0.64 });
        break;
      case 'plank':
        out.planks.push({ x, y: s.row * TILE, w: TILE, h: 10, t: 0, gone: 0 });
        break;
      case 'acorn':
        out.items.push({ ...body(x + 6, y - 27, 20, 22), kind: 'acorn', n: 0 });
        break;
      case 'seal':
        if (!(seals & (1 << s.n!))) out.items.push({ ...body(x + 3, y - 29, 26, 26), kind: 'seal', n: s.n! });
        break;
      case 'honeycake':
      case 'emberberry':
      case 'samara':
        out.items.push({ ...body(x + 4, y - 24, 24, 24), kind: s.kind, n: 0 });
        break;
      case 'spring':
        out.springs.push({ x, y: y - 20, w: 32, h: 20, squash: 0 });
        break;
      case 'post':
        out.posts.push({ x: x + 4, y: y - 48, w: 24, h: 48, lit: false });
        break;
      case 'goal':
      case 'secret':
        out.goals.push({ x: x - 16, y: y - 96, w: 64, h: 96, secret: s.kind === 'secret' });
        break;
      case 'lift': {
        const up = s.n === 1;
        const [range, period] = (up ? level.lift?.up : level.lift?.across) ?? [4, 6];
        const x0 = x,
          y0 = s.row * TILE;
        out.lifts.push({ x: x0, y: y0, w: TILE * 3, h: 16, x0, y0, up, range: range * TILE, period, dx: 0, dy: 0 });
        break;
      }
    }
  }
  return out;
}

export interface Start {
  power?: Power;
  seals?: number;
  checkpoint?: boolean;
  shield?: boolean;
  bossHp?: number;
  patience?: number;
  storm?: number; // share of the storm's full speed: less after falls
  parcel?: boolean; // false once it is already in the bag
  full?: boolean; // no room in the bag: parcels are left lying
}
export function createWorld(level: LevelDef, start: Start = {}): World {
  const seals = start.seals ?? 0;
  const parcel = start.parcel !== false;
  const scenes = [scene(level, parseRoom(level.main), seals, parcel)];
  if (level.bonus) scenes.push(scene(level, parseRoom(level.bonus), seals, parcel));
  const main = scenes[0];
  const power = start.power ?? 'small';
  const post = start.checkpoint ? main.posts[0] : undefined;
  const { w, h } = size(power);
  const x = post ? post.x : main.room.start.col * TILE + (TILE - w) / 2;
  const y = (post ? post.y + post.h : feet(main.room.start.row)) - h;
  if (post) post.lit = true;
  const guardian = main.room.spawns.find((s) => s.kind === 'boar' || s.kind === 'heron');
  const [bw, bh] = guardian?.kind === 'heron' ? [56, 80] : [80, 64];
  const hp = start.bossHp ?? BOSS_HP;
  return {
    level,
    scenes,
    at: 0,
    hero: { ...body(x, y, w, h), face: 1, power, inv: 0, coyote: 0, buffer: 0, meter: 0, flight: 0, glide: 0, taps: 3, swim: false, ride: -1, shield: !!start.shield, thrown: false },
    full: !!start.full,
    storm: (level.scroll ?? 0) * (start.storm ?? 1),
    boss: guardian && {
      ...body(guardian.col * TILE, feet(guardian.row) - bh, bw, bh),
      kind: guardian.kind as Boss['kind'],
      face: -1,
      hp,
      state: 'sleep',
      t: 0,
      turns: 0,
      aim: 0,
      patience: start.patience ?? 0,
    },
    shots: [],
    fx: [],
    bumps: [],
    t: 0,
    scroll: level.scroll ? Math.max(0, x - 4 * TILE) : 0,
    span: SPAN,
    acorns: 0,
    seals,
    extra: 0,
    cues: [],
    live: false,
    status: 'play',
    secret: false,
    checkpoint: !!post,
  };
}

const copy = <T extends object>(list: T[]) => list.map((v) => ({ ...v }));
export function cloneWorld(w: World): World {
  return {
    ...w,
    scenes: w.scenes.map((s) => ({
      room: s.room,
      grid: cloneGrid(s.grid),
      foes: copy(s.foes),
      items: copy(s.items),
      lifts: copy(s.lifts),
      springs: copy(s.springs),
      posts: copy(s.posts),
      goals: s.goals,
      spouts: s.spouts,
      planks: copy(s.planks),
    })),
    hero: { ...w.hero },
    boss: w.boss && { ...w.boss },
    shots: copy(w.shots),
    fx: copy(w.fx),
    bumps: copy(w.bumps),
    cues: [],
  };
}

export const phase = (boss: Boss) => (boss.hp > 4 ? 1 : boss.hp > 2 ? 2 : 3);

export const poof = (w: World, x: number, y: number) => w.fx.push({ kind: 'poof', x: x - 12, y: y - 12, w: 24, h: 24, vx: 0, t: 0.35 });

function resize(w: World, power: Power) {
  const h = w.hero;
  const next = size(power);
  h.y += h.h - next.h;
  h.x += (h.w - next.w) / 2;
  Object.assign(h, next, { power });
  if (power !== 'glide') h.meter = h.flight = 0;
}

export function hurt(w: World) {
  const h = w.hero;
  if (h.inv > 0 || w.status !== 'play') return;
  if (h.shield) {
    h.shield = false;
    h.inv = 1.6;
    w.cues.push('hurt');
    return;
  }
  if (h.power === 'small') {
    die(w);
    return;
  }
  resize(w, h.power === 'big' ? 'small' : 'big');
  h.inv = 1.6;
  w.cues.push('hurt');
}
function die(w: World) {
  if (w.status !== 'play') return;
  w.status = 'dead';
  w.cues.push('die');
}

const inWater = (grid: Grid, x: number, y: number) => cellAt(grid, tileOf(x), tileOf(y)) === 'water';

function steer(w: World, s: Scene, pad: Pad) {
  const h = w.hero;
  const grid = s.grid;
  const wet = inWater(grid, h.x + h.w / 2, h.y + h.h * 0.6);
  if (wet && !h.swim) w.cues.push('splash');
  h.swim = wet;
  const top = wet ? 110 : pad.run ? RUN : WALK;
  const goal = pad.x * top;
  const icy = w.level.theme === 'frost' && h.ground;
  // (Ice also gives a maple cap no run-up.)
  const speeding = Math.abs(goal) > Math.abs(h.vx) && Math.sign(goal) === Math.sign(h.vx || goal);
  const rate = icy ? (speeding ? 340 : 190) : h.ground ? (speeding ? 800 : 1200) : 750;
  h.vx += clamp(goal - h.vx, -rate * STEP, rate * STEP);
  if (pad.x) h.face = pad.x > 0 ? 1 : -1;

  h.coyote = h.ground ? 0.1 : h.coyote - STEP;
  if (h.ground) h.taps = 3;
  h.buffer = pad.jumped ? 0.12 : h.buffer - STEP;
  if (h.power === 'glide') {
    if (h.flight > 0) {
      h.flight -= STEP;
      h.meter = Math.max(0, h.flight / FLIGHT);
    } else if (h.ground && !icy) h.meter = clamp(h.meter + (Math.abs(h.vx) > RUN - 30 ? STEP / 0.9 : -STEP / 1.2), 0, 1);
  }
  if (wet) {
    if (pad.jumped) {
      // At the surface a stroke becomes a leap out.
      h.vy = inWater(grid, h.x + h.w / 2, h.y - 6) ? -230 : -470;
      w.cues.push('swim');
    }
    h.vy = Math.min(105, h.vy + 520 * STEP);
    return;
  }
  if (h.buffer > 0 && h.coyote > 0) {
    h.vy = Math.abs(h.vx) > WALK + 40 ? -630 : -592;
    h.coyote = h.buffer = 0;
    h.ground = false;
    h.ride = -1;
    if (h.power === 'glide' && h.meter >= 1) h.flight = FLIGHT;
    w.cues.push('jump');
  } else if (pad.jumped && !h.ground && h.power === 'glide') {
    if (h.flight > 0) h.vy = -330;
    else if (h.taps > 0) {
      h.taps--;
      h.glide = 0.32;
    } else return fall(h, pad);
    w.cues.push('flap');
  }
  fall(h, pad);
}

function fall(h: Hero, pad: Pad) {
  // Water (and nothing else) throws the same height whether or not jump is held.
  if (h.vy >= 0 || h.ground) h.thrown = false;
  h.vy += (h.vy < 0 ? (pad.jump || h.thrown ? 1500 : 3200) : 1700) * STEP;
  h.glide -= STEP;
  if (h.glide > 0 && h.vy > 70) h.vy = 70;
  h.vy = Math.min(620, h.vy);
}

function strike(w: World, s: Scene, col: number, row: number) {
  const at = row * s.grid.cols + col;
  const kind = cellAt(s.grid, col, row);
  if (kind !== 'prize' && kind !== 'brick') return;
  const x = col * TILE,
    y = row * TILE;
  w.bumps.push({ col, row, t: 0.18 });
  w.cues.push('bump');
  // Whatever stood on the tile is flipped off it.
  for (let i = s.foes.length - 1; i >= 0; i--) {
    const f = s.foes[i];
    if (Math.abs(f.y + f.h - y) < 3 && f.x < x + TILE && f.x + f.w > x) defeat(w, s, f);
  }
  for (const item of s.items.filter((v) => v.kind === 'acorn' && v.x < x + TILE && v.x + v.w > x && v.y + v.h <= y && v.y + v.h > y - 24))
    take(w, s, item);
  if (kind === 'brick') {
    if (w.hero.power === 'small') return;
    setCell(s.grid, col, row, '');
    poof(w, x + TILE / 2, y + TILE / 2);
    w.cues.push('break');
    return;
  }
  setCell(s.grid, col, row, 'used');
  const prize = s.room.prizes.get(at);
  if (prize === 'acorn' || !prize) {
    gain(w);
    poof(w, x + TILE / 2, y - 12);
    return;
  }
  const power = prize === 'power' ? (w.hero.power === 'small' ? 'honeycake' : 'emberberry') : prize === 'ember' ? 'emberberry' : 'samara';
  const item: Item = { ...body(x + 4, y - 24, 24, 24), kind: power, n: 0 };
  item.vx = power === 'honeycake' ? 65 : power === 'samara' ? 40 : 0;
  item.vy = -180;
  s.items.push(item);
  w.cues.push('sprout');
}

function gain(w: World) {
  w.cues.push('acorn');
  if (++w.acorns < 100) return;
  w.acorns = 0;
  w.extra++;
  w.cues.push('1up');
}

function take(w: World, s: Scene, item: Item) {
  s.items.splice(s.items.indexOf(item), 1);
  const h = w.hero;
  if (item.kind === 'acorn') return gain(w);
  if (item.kind === 'parcel') {
    w.cues.push('parcel');
    return;
  }
  if (item.kind === 'seal') {
    w.seals |= 1 << item.n;
    w.cues.push('seal');
    return;
  }
  // A honeycake never takes a better power away.
  if (item.kind === 'honeycake') {
    if (h.power === 'small') resize(w, 'big');
  } else resize(w, item.kind === 'emberberry' ? 'ember' : 'glide');
  w.cues.push('power');
}

function defeat(w: World, s: Scene, f: Foe) {
  const i = s.foes.indexOf(f);
  if (i < 0) return;
  s.foes.splice(i, 1);
  poof(w, f.x + f.w / 2, f.y + f.h / 2);
  w.cues.push('stomp');
}

function liftAt(l: Lift, t: number) {
  const travel = (l.range * (1 - Math.cos((t / l.period) * Math.PI * 2))) / 2;
  return { x: l.up ? l.x0 : l.x0 + travel, y: l.up ? l.y0 - travel : l.y0 };
}

function walkHero(w: World, s: Scene, pad: Pad) {
  const h = w.hero;
  for (const l of s.lifts) {
    const next = liftAt(l, w.t);
    l.dx = next.x - l.x;
    l.dy = next.y - l.y;
    l.x = next.x;
    l.y = next.y;
  }
  const rode = h.ride >= 0 ? s.lifts[h.ride] : undefined;
  if (rode) {
    h.x += rode.dx;
    h.y += rode.dy;
  }
  steer(w, s, pad);
  const before = h.y + h.h;
  const rising = h.vy;
  const hit = move(s.grid, h);
  h.ride = -1;
  if (h.vy >= 0)
    s.lifts.some((l, i) => {
      if (h.x + h.w <= l.x || h.x >= l.x + l.w) return false;
      if (before > l.y - l.dy + 6 || h.y + h.h < l.y) return false;
      h.y = l.y - h.h;
      h.vy = 0;
      h.ground = true;
      h.ride = i;
      return true;
    });
  if (rising < 0 && hit.ceiling.length) {
    const [col, row] = hit.ceiling[0];
    strike(w, s, col, row);
  }
  // Planks hold from above only, and give way after a moment's weight.
  for (const p of s.planks) {
    if (p.gone > 0) {
      p.gone = Math.max(0, p.gone - STEP);
      continue;
    }
    const on = h.vy >= 0 && h.x + h.w > p.x && h.x < p.x + p.w && before <= p.y + 6 && h.y + h.h >= p.y;
    if (on) {
      h.y = p.y - h.h;
      h.vy = 0;
      h.ground = true;
    }
    p.t = on || p.t > 0.15 ? p.t + STEP : 0;
    if (p.t > PLANK.holds) {
      p.t = 0;
      p.gone = PLANK.away;
      w.cues.push('crumble');
    }
  }
  for (const spout of s.spouts) {
    const on = spouting(spout, w.t) === 'on';
    spout.h = on ? TILE * 4 : 0;
    const inside = h.x + h.w / 2 > spout.x && h.x + h.w / 2 < spout.x + spout.w && h.y + h.h <= spout.y + 2 && h.y + h.h > spout.y - TILE;
    if (!on || !inside || h.vy < -500) continue;
    h.vy = -820;
    h.ground = false;
    h.coyote = 0;
    h.thrown = true;
    w.cues.push('geyser');
  }
  for (const spring of s.springs) {
    if (h.vy < 0 || !overlap(h, spring) || before > spring.y + 10) continue;
    h.vy = pad.jump ? -880 : -720;
    h.y = spring.y - h.h;
    h.ground = false;
    h.coyote = 0;
    spring.squash = 0.2;
    w.cues.push('spring');
  }
}

function spikes(w: World, s: Scene) {
  const h = w.hero;
  const probe = { x: h.x + 3, y: h.y - 1, w: h.w - 6, h: h.h + 2 };
  const side = { x: h.x - 1, y: h.y + 4, w: h.w + 2, h: h.h - 8 };
  for (const box of [probe, side])
    for (let row = tileOf(box.y); row <= tileOf(box.y + box.h - 0.001); row++)
      for (let col = tileOf(box.x); col <= tileOf(box.x + box.w - 0.001); col++)
        if (cellAt(s.grid, col, row) === 'spike') return hurt(w);
}

export const stomping = (h: Hero, target: Box, fall: number) => fall > 0 && h.y + h.h - target.y < 10 + fall * STEP * 2;
export const bounce = (h: Hero, pad: Pad) => {
  h.vy = pad.jump ? -540 : -340;
  h.ground = false;
  h.coyote = 0;
};

function foes(w: World, s: Scene, pad: Pad) {
  const h = w.hero;
  const fall = h.vy;
  for (const f of [...s.foes]) {
    if (!s.foes.includes(f)) continue;
    if (!f.awake && Math.abs(f.x - h.x) > 420) continue;
    f.awake = true;
    f.t += STEP;
    f.grace -= STEP;
    const near = Math.abs(f.x + f.w / 2 - (h.x + h.w / 2));
    if (f.kind === 'jelly') {
      f.y = f.base + Math.sin(f.t * 1.7 + f.home) * 42;
    } else if (f.kind === 'clam') {
      // Two seconds shut, a little over one open.
      f.state = f.t % 3.2 < 2 ? 'shell' : 'bite';
    } else if (f.kind === 'gannet') {
      gannet(s, f, h);
    } else if (f.kind === 'crow') {
      f.x -= 70 * STEP;
      f.y = f.base + Math.sin(f.t * 3.2) * 30;
    } else if (f.kind === 'snapper') {
      // It waits while you stand beside or on its log.
      if (f.state === 'walk' && f.t > 1.3) {
        if (near < 50) f.t = 1;
        else {
          f.state = 'bite';
          f.t = 0;
        }
      }
      if (f.state === 'bite') {
        f.h = 40 * clamp(Math.min(f.t / 0.35, (1.9 - f.t) / 0.35), 0, 1);
        f.y = f.base - f.h;
        if (f.t >= 1.9) {
          f.state = 'walk';
          f.t = 0;
          f.h = 0;
        }
      }
    } else {
      if (f.state === 'walk') {
        if (f.kind === 'puffball') {
          if (f.ground) {
            f.vx = 0;
            if (f.t > 1.1) {
              f.t = 0;
              f.face = h.x < f.x ? -1 : 1;
              f.vy = -460;
              f.vx = f.face * 70;
            }
          }
        } else {
          f.vx = f.face * (f.kind === 'snail' ? 40 : 30);
          const ahead = f.face > 0 ? f.x + f.w + 2 : f.x - 2;
          const under = cellAt(s.grid, tileOf(ahead), tileOf(f.y + f.h + 2));
          // Nobody patrols under thorns: there is no hopping over them there.
          const thorns = cellAt(s.grid, tileOf(ahead), tileOf(f.y + f.h - 1) - 2) === 'spike';
          if (f.ground && (thorns || (!solid(under) && under !== 'ledge'))) f.face = -f.face as 1 | -1;
        }
      }
      f.vy = Math.min(560, f.vy + 1500 * STEP);
      const speed = f.vx;
      const hit = move(s.grid, f);
      if (hit.wall) {
        f.face = -f.face as 1 | -1;
        if (f.state === 'slide') {
          f.vx = -speed;
          const col = tileOf(hit.wall > 0 ? f.x + f.w + 1 : f.x - 1);
          const row = tileOf(f.y + f.h / 2);
          if (cellAt(s.grid, col, row) === 'brick') {
            setCell(s.grid, col, row, '');
            poof(w, col * TILE + 16, row * TILE + 16);
            w.cues.push('break');
          } else w.cues.push('bump');
        }
      }
    }
    if (f.y > s.grid.rows * TILE + 40 || (f.kind === 'crow' && f.x < h.x - 600)) {
      s.foes.splice(s.foes.indexOf(f), 1);
      continue;
    }
    if (f.state === 'slide')
      for (const other of [...s.foes]) if (other !== f && other.h > 8 && overlap(f, other)) defeat(w, s, other);
    if (w.status !== 'play' || f.h <= 8 || !overlap(h, f)) continue;
    const top = stomping(h, f, fall);
    if (f.kind === 'clam') {
      if (f.state === 'bite') hurt(w);
      else if (top) {
        // A shut snapshell is a fine springboard.
        h.vy = pad.jump ? -820 : -560;
        h.thrown = pad.jump;
        h.ground = false;
        w.cues.push('spring');
      }
      continue;
    }
    if (f.kind === 'gannet') {
      if (top) {
        bounce(h, pad);
        defeat(w, s, f);
      } else if (f.state !== 'stuck') hurt(w);
      continue;
    }
    if (f.kind === 'burr' || f.kind === 'snapper' || f.kind === 'jelly') {
      hurt(w);
      continue;
    }
    if (f.state === 'shell') {
      if (f.grace > 0) continue;
      f.state = 'slide';
      f.face = h.x + h.w / 2 < f.x + f.w / 2 ? 1 : -1;
      f.vx = f.face * 300;
      f.grace = 0.3;
      if (top) bounce(h, pad);
      w.cues.push('kick');
    } else if (top) {
      bounce(h, pad);
      if (f.kind === 'snail') {
        f.state = 'shell';
        f.vx = 0;
        f.grace = 0.25;
        w.cues.push('stomp');
      } else defeat(w, s, f);
    } else if (f.state !== 'slide' || f.grace <= 0) hurt(w);
  }
}

// A gannet hangs overhead, folds its wings and drops on whoever walks beneath, then sticks fast.
function gannet(s: Scene, f: Foe, h: Hero) {
  const to = (state: Foe['state']) => {
    f.state = state;
    f.t = 0;
  };
  if (f.state === 'walk') {
    f.x = f.home + Math.sin(f.t * 1.5) * 40;
    f.face = h.x < f.x ? -1 : 1;
    const dx = h.x + h.w / 2 - f.x - f.w / 2;
    if (f.t > 1 && Math.abs(dx) < 120 && h.y > f.y + 60) {
      to('dive');
      f.vx = clamp(dx / 0.45, -200, 200);
      f.vy = 300;
    }
  } else if (f.state === 'dive') {
    const hit = move(s.grid, f);
    f.vy = 300;
    if (f.ground || hit.wall || f.y > s.grid.rows * TILE) to('stuck');
    if (s.planks.some((p) => !p.gone && overlap(f, p))) to('stuck');
  } else if (f.state === 'stuck') {
    if (f.t > 1.4) to('rise');
  } else {
    const dx = f.home - f.x,
      dy = f.base - f.y;
    const left = Math.hypot(dx, dy);
    if (left < 3) return to('walk');
    f.x += (dx / left) * 130 * STEP;
    f.y += (dy / left) * 130 * STEP;
  }
}

function items(w: World, s: Scene) {
  for (const item of [...s.items]) {
    if (item.kind === 'honeycake' || item.kind === 'samara' || item.vy) {
      const speed = item.vx;
      item.vy = Math.min(item.kind === 'samara' ? 55 : 480, item.vy + 1000 * STEP);
      const hit = move(s.grid, item);
      if (hit.wall) item.vx = -speed;
      if (item.y > s.grid.rows * TILE + 40) {
        s.items.splice(s.items.indexOf(item), 1);
        continue;
      }
    }
    if (overlap(w.hero, item) && !(item.kind === 'parcel' && w.full)) take(w, s, item);
  }
}

function shots(w: World, s: Scene, pad: Pad) {
  const h = w.hero;
  if (pad.acted && h.power === 'ember' && w.shots.length < 2) {
    w.shots.push({ ...body(h.x + h.w / 2 - 6 + h.face * 14, h.y + 12, 12, 12), vx: h.face * 340, vy: 80, life: 1.4 });
    w.cues.push('spark');
  }
  for (let i = w.shots.length - 1; i >= 0; i--) {
    const shot = w.shots[i];
    shot.vy = Math.min(420, shot.vy + 1400 * STEP);
    const hit = move(s.grid, shot);
    if (shot.ground) shot.vy = -270;
    shot.life -= STEP;
    const target = s.foes.find((f) => f.h > 8 && overlap(f, shot));
    if (target && !(target.kind === 'clam' && target.state === 'shell')) defeat(w, s, target);
    if (target || hit.wall || shot.life <= 0 || shot.y > s.grid.rows * TILE) {
      poof(w, shot.x + 6, shot.y + 6);
      w.shots.splice(i, 1);
    }
  }
}

export function harm(w: World, s: Scene) {
  const b = w.boss!;
  b.hp--;
  b.t = 0;
  b.vx = 0;
  b.state = b.hp ? 'hurt' : 'dead';
  w.cues.push('bossHit');
  poof(w, b.x + b.w / 2, b.y + 10);
  if (b.hp === 4 || b.hp === 2 || !b.hp) {
    s.foes.length = 0;
    w.cues.push('roar');
  }
}

function boar(w: World, s: Scene, pad: Pad) {
  const b = w.boss;
  if (!b || b.kind !== 'boar') return;
  const h = w.hero;
  const gate = s.room.gate;
  if (b.state === 'sleep') {
    if (gate === undefined || h.x < (gate + 1) * TILE + 4) return;
    for (let row = 0; row < s.grid.rows; row++) if (!cellAt(s.grid, gate, row)) setCell(s.grid, gate, row, 'block');
    b.state = 'walk';
    b.t = 0;
    w.cues.push('roar');
  }
  w.live = b.state !== 'dead';
  b.t += STEP;
  const stage = phase(b);
  const toward = h.x + h.w / 2 < b.x + b.w / 2 ? -1 : 1;
  const go = (state: Boss['state']) => {
    b.state = state;
    b.t = 0;
  };
  const airborne = b.state === 'jump';
  if (b.state === 'walk') {
    b.face = toward;
    b.vx = toward * 34;
    if (b.t > 0.9) go('paw');
  } else if (b.state === 'paw') {
    b.vx = 0;
    b.face = toward;
    if (b.t > (stage === 3 ? 0.55 : 0.75) + b.patience) {
      const leap = stage === 2 || (stage === 3 && b.turns++ % 2 === 1);
      if (leap) {
        b.vy = -640;
        b.vx = clamp((h.x + h.w / 2 - b.x - b.w / 2) / 0.8, -230, 230);
        go('jump');
      } else {
        b.vx = b.face * (stage === 3 ? 310 : 260) * (1 - b.patience * 0.18);
        go('run');
        w.cues.push('charge');
      }
    }
  } else if ((b.state === 'rest' && b.t > 0.9) || (b.state === 'stunned' && b.t > (stage === 3 ? 1.6 : 2) + b.patience) || (b.state === 'hurt' && b.t > 1.1)) go('walk');
  else if (b.state === 'rest' || b.state === 'stunned' || b.state === 'hurt') b.vx = 0;
  else if (b.state === 'dead') {
    b.vx = 0;
    if (b.t > 2) w.status = 'clear';
  }
  b.vy = Math.min(640, b.vy + 1600 * STEP);
  const hit = move(s.grid, b);
  if (b.state === 'run' && hit.wall) {
    go('stunned');
    w.cues.push('crash');
  }
  if (airborne && b.ground && b.t > 0.1) {
    go('rest');
    b.vx = 0;
    w.cues.push('crash');
    for (const way of [-1, 1])
      w.fx.push({ kind: 'wave', x: b.x + b.w / 2 + way * 36 - 9, y: b.y + b.h - 16, w: 18, h: 16, vx: way * 190, t: 3 });
    // Phase two brings its own answer: a snail to kick. Whatever still lives behind the gate is no help.
    if (stage === 2 && !s.foes.some((f) => f.x > (gate ?? 0) * TILE)) {
      const left = (gate ?? 0) + 2;
      const col = b.x > ((left + s.grid.cols - 1) / 2) * TILE ? left : s.grid.cols - 3;
      s.foes.push({ ...foe({ kind: 'snail', col, row: 2 }), awake: true, face: col === left ? 1 : -1 });
    }
  }
  if (b.state === 'dead' || b.state === 'hurt' || w.status !== 'play') return;
  if (stage === 2) {
    const shell = s.foes.find((f) => f.state === 'slide' && overlap(f, b));
    if (shell) {
      s.foes.splice(s.foes.indexOf(shell), 1);
      harm(w, s);
      return;
    }
  }
  if (!overlap(h, b)) return;
  if (stomping(h, b, h.vy)) {
    bounce(h, pad);
    h.y = b.y - h.h;
    if (b.state === 'stunned' && stage !== 2) harm(w, s);
    else {
      h.vx = toward * 200;
      hurt(w);
    }
  } else if (b.state !== 'stunned') hurt(w);
}

function effects(w: World) {
  for (let i = w.fx.length - 1; i >= 0; i--) {
    const f = w.fx[i];
    f.t -= STEP;
    f.x += f.vx * STEP;
    if (f.kind === 'wave') {
      if (blocked(w.scenes[w.at].grid, f)) f.t = 0;
      else if (overlap(f, w.hero)) hurt(w);
    } else if (f.kind === 'feather') {
      f.y += 150 * STEP;
      if (blocked(w.scenes[w.at].grid, f)) f.t = 0;
      else if (overlap(f, w.hero)) {
        hurt(w);
        f.t = 0;
      }
    }
    if (f.t <= 0) w.fx.splice(i, 1);
  }
  for (let i = w.bumps.length - 1; i >= 0; i--) if ((w.bumps[i].t -= STEP) <= 0) w.bumps.splice(i, 1);
}

// Ducking on a log top moves between the level and its hidden room.
function logs(w: World, s: Scene, pad: Pad) {
  const h = w.hero;
  if (pad.y <= 0 || !h.ground || w.scenes.length < 2) return;
  const col = tileOf(h.x + h.w / 2),
    row = tileOf(h.y + h.h + 2);
  if (!s.room.doors.has(row * s.grid.cols + col)) return;
  w.at = 1 - w.at;
  const room = w.scenes[w.at].room;
  const to = w.at ? room.start : (room.back ?? room.start);
  h.x = to.col * TILE + (TILE - h.w) / 2;
  h.y = feet(to.row) - h.h;
  h.vx = h.vy = 0;
  h.ride = -1;
  w.shots.length = w.fx.length = w.bumps.length = 0;
  w.cues.push('pipe');
}

export function step(w: World, pad: Pad = idle()) {
  w.cues = [];
  if (w.status !== 'play') return;
  w.t += STEP;
  const s = w.scenes[w.at];
  const h = w.hero;
  h.inv = Math.max(0, h.inv - STEP);
  walkHero(w, s, pad);
  if (w.level.scroll && w.at === 0) {
    const end = s.grid.cols * TILE - SPAN; // the same stopping point on every screen
    if (w.t > 1.5) w.scroll = Math.min(end, w.scroll + w.storm * STEP);
    if (h.x < w.scroll) {
      h.x = w.scroll;
      h.vx = Math.max(h.vx, 0);
      if (blocked(s.grid, h)) die(w);
    }
    if (h.x + h.w > w.scroll + w.span) {
      h.x = w.scroll + w.span - h.w;
      h.vx = 0;
    }
  }
  items(w, s);
  foes(w, s, pad);
  shots(w, s, pad);
  boar(w, s, pad);
  heron(w, s, pad);
  effects(w);
  for (const spring of s.springs) spring.squash = Math.max(0, spring.squash - STEP);
  spikes(w, s);
  if (h.y > s.grid.rows * TILE + 40) die(w);
  for (const post of s.posts)
    if (!post.lit && overlap(h, post)) {
      post.lit = true;
      w.checkpoint = true;
      w.cues.push('checkpoint');
    }
  if (w.status === 'play')
    for (const goal of s.goals)
      if (overlap(h, { x: goal.x + 16, y: goal.y, w: 32, h: goal.h })) {
        w.status = 'clear';
        w.secret = goal.secret;
        w.cues.push('goal');
      }
  if (w.status === 'play') logs(w, s, pad);
}
