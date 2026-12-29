// The five set pieces. Each is several actors: a body that shrugs shots off, parts
// that can be shot away, and one glowing spot that only sometimes opens. Every
// attack shows itself first.
import { TILE } from '../art';
import { overlap, STEP, type Box } from '../physics';
import type { GunKind } from './contract';
import { ARENA, type BossKind } from './parse';
import { aimAt, blast, hurtAll, lead, makeFoe, orb, TWO, standing, volley, type Shot, type World } from './world';

export type Role = 'body' | 'weak' | 'arm' | 'gun' | 'hook';
export interface Part extends Box {
  kind: GunKind;
  role: Role;
  hp: number;
  max: number;
  open: boolean;
  flash: number;
  aim: number;
  t: number;
  pose: string;
}
export interface Boss {
  kind: BossKind;
  left: number;
  floor: number;
  state: 'enter' | 'idle' | 'warn' | 'attack' | 'rest' | 'dead';
  t: number; // time left in this state
  age: number; // time spent in this state
  turn: number; // which attack is next
  attack: string;
  x: number; // body position
  home: number;
  mark: number; // where an attack is aimed
  parts: Part[];
}

const part = (kind: GunKind, role: Role, w: number, h: number, hp = 0): Part => ({ kind, role, x: 0, y: 0, w, h, hp, max: hp, open: false, flash: 0, aim: Math.PI, t: 0, pose: 'idle' });
export const cloneBoss = (b: Boss): Boss => ({ ...b, parts: b.parts.map((p) => ({ ...p })) });

export const WIDE = ARENA * TILE;
export const HEALTH: Record<BossKind, number> = { sawjaw: 90, crane: 75, engine: 100, slag: 90, core: 110, tipper: 65 };

export function createBoss(w: World, kind: BossKind, left: number, floor: number): Boss {
  // Two launchers: a stouter machine.
  const weak = () => part('weakpoint', 'weak', 32, 32, Math.round(HEALTH[kind] * (w.mate ? TWO.boss : 1)));
  const parts: Record<BossKind, () => Part[]> = {
    tipper: () => [part('tipper', 'body', 160, 120), part('tipjaw', 'arm', 48, 36, 24), weak()],
    sawjaw: () => [part('sawjaw', 'body', 160, 128), part('sawarm', 'arm', 64, 32, 26), weak()],
    crane: () => [part('crane', 'body', 128, 192), part('hook', 'hook', 40, 48), weak()],
    engine: () => [part('engine', 'body', 224, 112), part('cannon', 'gun', 40, 40, 22), part('cannon', 'gun', 40, 40, 22), weak()],
    slag: () => [part('crane', 'body', 128, 192), part('cannon', 'gun', 40, 40, 24), part('hook', 'hook', 40, 48), weak()],
    core: () => [part('core', 'body', 160, 160), part('cannon', 'gun', 40, 40, 30), part('cannon', 'gun', 40, 40, 30), weak()],
  };
  const home = left + WIDE - { sawjaw: 164, crane: 132, engine: 204, slag: 132, core: 150, tipper: 164 }[kind];
  const b: Boss = { kind, left, floor, state: 'enter', t: 1.6, age: 0, turn: 0, attack: '', x: home + 180, home, mark: 0, parts: parts[kind]() };
  const hook = b.parts.find((p) => p.role === 'hook');
  if (hook) {
    hook.x = home - 60;
    hook.y = floor - 250;
  }
  place(b);
  w.cues.push('roar');
  return b;
}

export const weakpoint = (b: Boss) => b.parts.find((p) => p.role === 'weak')!;
const gone = (p: Part) => p.max > 0 && p.hp <= 0;
const guns = (b: Boss) => b.parts.filter((p) => p.role === 'gun' && !gone(p));
// What a shot can hurt right now.
export const targets = (b: Boss) => b.parts.filter((p) => b.state !== 'dead' && b.state !== 'enter' && !gone(p) && (p.role === 'weak' ? p.open : p.role === 'arm' || p.role === 'gun'));

// Returns whether the shot is spent.
export function hitBoss(w: World, b: Boss, s: Shot): boolean {
  if (b.state === 'dead') return false;
  for (const p of targets(b)) {
    if (!overlap(s, p)) continue;
    const id = -1 - b.parts.indexOf(p);
    if (s.hit.includes(id)) return false;
    s.hit.push(id);
    p.hp -= s.power;
    p.flash = 0.08;
    w.cues.push('bossHit');
    if (p.hp <= 0) {
      p.hp = 0;
      blast(w, p, true);
      w.cues.push('bigboom');
      if (p.role === 'weak') {
        b.state = 'dead';
        b.t = 2.4;
        w.orbs.length = 0;
        w.live = false;
      }
    }
    return true;
  }
  for (const p of b.parts) {
    if (gone(p) || (p.role !== 'body' && p.role !== 'weak') || !overlap(s, p)) continue;
    w.cues.push('clang');
    return true;
  }
  return false;
}

// Where the parts hang on the body.
function place(b: Boss) {
  const { x, floor } = b;
  const body = b.parts[0];
  body.x = x;
  body.y = floor - body.h - (b.kind === 'core' ? 56 : 0);
  const weak = weakpoint(b);
  const at = (p: Part, dx: number, above: number) => {
    p.x = x + dx;
    p.y = floor - above;
  };
  const [a, c] = b.parts.filter((p) => p.role === 'gun');
  switch (b.kind) {
    case 'sawjaw': {
      at(weak, -18, 100);
      const arm = b.parts[1];
      if (b.state !== 'attack' || b.attack !== 'sweep') at(arm, -36, b.state === 'warn' && b.attack === 'sweep' ? 92 : 40);
      break;
    }
    case 'tipper':
      at(weak, -18, 92);
      at(b.parts[1], -34, 40);
      break;
    case 'crane':
      at(weak, -20, 158);
      break;
    case 'engine':
      at(a, 2, 150);
      at(c, 62, 150);
      at(weak, -20, 74);
      break;
    case 'slag':
      at(a, -28, 112);
      at(weak, -20, 176);
      break;
    case 'core':
      at(a, -30, 200);
      at(c, -30, 90);
      at(weak, -20, 146);
      break;
  }
}

// Attacks by phase. A phase turns when the guns are gone or the glow is half spent.
function plan(b: Boss): string[] {
  const hurtBadly = weakpoint(b).hp < weakpoint(b).max / 2;
  const armed = guns(b).length > 0;
  switch (b.kind) {
    case 'sawjaw':
      return hurtBadly || gone(b.parts[1]) ? ['spit', 'charge', 'spit', gone(b.parts[1]) ? 'charge' : 'sweep'] : ['spit', 'sweep'];
    case 'tipper':
      return hurtBadly || gone(b.parts[1]) ? ['wave', 'storm', 'mortar', 'charge', 'brood'] : ['mortar', 'storm', 'wave', 'charge'];
    case 'crane':
      return hurtBadly ? ['drop', 'quake', 'drop', 'brood'] : ['drop', 'quake', 'drop'];
    case 'engine':
      return armed ? ['volley', 'steam', 'volley', 'mortar'] : ['steam', 'mortar', 'lunge', 'mortar'];
    case 'slag':
      return hurtBadly || !armed ? ['pour', 'drop', 'quake', 'brood'] : ['volley', 'drop', 'pour'];
    case 'core':
      return armed ? ['volley', 'wave', 'volley', 'storm'] : hurtBadly ? ['ring', 'storm', 'wave', 'brood', 'ring'] : ['ring', 'wave', 'storm'];
  }
}

// How long each attack telegraphs, runs and leaves the machine open afterwards.
const timing: Record<string, [number, number, number]> = {
  spit: [0.7, 1.0, 1.1],
  sweep: [0.75, 1.1, 1.2],
  charge: [0.85, 1.0, 1.6],
  drop: [0.6, 0.5, 1.4],
  quake: [0.8, 0.5, 1.2],
  brood: [0.7, 0.8, 1.0],
  volley: [0.65, 1.0, 0.9],
  steam: [0.7, 0.6, 1.1],
  mortar: [0.6, 0.9, 1.3],
  lunge: [0.8, 1.0, 1.4],
  pour: [0.9, 0.7, 1.3],
  wave: [0.7, 0.8, 1.1],
  storm: [0.7, 0.9, 1.2],
  ring: [0.8, 0.5, 1.6],
};

// With two rangers in the yard it takes them in turn.
const prey = (w: World, b: Boss) => {
  const up = standing(w);
  return up[b.turn % up.length];
};

export function stepBoss(w: World, b: Boss) {
  const h = prey(w, b);
  const weak = weakpoint(b);
  for (const p of b.parts) p.flash = Math.max(0, p.flash - STEP);
  b.t -= STEP;
  b.age += STEP;
  const go = (state: Boss['state'], t: number) => {
    b.state = state;
    b.t = t;
    b.age = 0;
  };
  const hx = h.x + h.w / 2;

  if (b.state === 'dead') {
    weak.open = false;
    if (Math.floor((b.t + STEP) * 7) !== Math.floor(b.t * 7)) {
      const body = b.parts[0];
      const n = Math.floor(b.t * 7);
      blast(w, { x: body.x + ((n * 53) % body.w), y: body.y + ((n * 31) % body.h), w: 1, h: 1 }, true);
      w.cues.push('boom');
    }
    if (b.t <= 0) w.status = 'clear';
    return;
  }

  if (b.state === 'enter') {
    b.x += (b.home - b.x) * 0.06;
    if (b.t <= 0) {
      b.x = b.home;
      go('idle', 0.6);
    }
  } else if (b.state === 'idle' && b.t <= 0) {
    const list = plan(b);
    b.attack = list[b.turn++ % list.length];
    b.mark = hx;
    // The ride's machine takes longer over showing its hand: it comes after a long run.
    go('warn', timing[b.attack][0] + (b.kind === 'tipper' ? 0.5 : 0));
    w.cues.push('warn');
  } else if (b.state === 'warn' && b.t <= 0) {
    go('attack', timing[b.attack][1]);
    begin(w, b);
  } else if (b.state === 'attack') {
    during(w, b);
    if (b.t <= 0) go('rest', timing[b.attack][2]);
  } else if (b.state === 'rest' && b.t <= 0) {
    go('idle', weak.hp < weak.max / 2 ? 0.35 : 0.6);
  }
  if (b.state === 'rest' || b.state === 'idle') b.x += (b.home - b.x) * 0.05;

  // The glow opens while it recovers, and for some attacks as they run.
  const shielded = (b.kind === 'engine' || b.kind === 'core') && guns(b).length > 0;
  weak.open = !shielded && (b.state === 'rest' || (b.state === 'attack' && ['spit', 'mortar', 'ring', 'brood'].includes(b.attack)));
  if (b.kind === 'slag') weak.open = b.state === 'rest' || (b.state === 'attack' && b.attack !== 'quake');
  place(b);
  hooks(w, b);

  if (b.state === 'enter') return;
  for (const p of b.parts) if (!gone(p) && p.role !== 'weak') hurtAll(w, p);
}

function begin(w: World, b: Boss) {
  const h = prey(w, b);
  const { floor, left, x } = b;
  const hx = h.x + h.w / 2;
  switch (b.attack) {
    case 'spit':
    case 'mortar': {
      const from = { x: x - 4, y: floor - 110 };
      // Three lobs: one where she stands, one either side.
      for (const [i, off] of [0, -92, 92].entries()) {
        const air = 1 + i * 0.12;
        orb(w, from.x, from.y, (hx + off - from.x) / air, (floor - 8 - from.y - 0.5 * 500 * air * air) / air, 'orb', 500);
      }
      w.cues.push('eshot');
      break;
    }
    case 'quake':
    case 'steam':
    case 'wave': {
      const count = b.attack === 'wave' && weakpoint(b).hp < weakpoint(b).max / 2 ? 2 : 1;
      for (let i = 0; i < count; i++) orb(w, x - 12, floor - 10, -185, 0, 'flame', 0, i * 0.75);
      w.cues.push('quake');
      break;
    }
    case 'pour':
      for (const off of [0, -110, 110]) orb(w, Math.max(left + 16, Math.min(left + WIDE - 150, hx + off)), floor - 300, 0, 60, 'flame', 620, Math.abs(off) / 500);
      break;
    case 'storm':
      for (const [i, off] of [0, -100, 100, 0].entries()) {
        const at = i === 3 ? hx + 50 : hx + off;
        orb(w, Math.max(left + 12, Math.min(left + WIDE - 180, at)), floor - 290, 0, 480, 'bolt', 0, 0.55 + i * 0.3);
      }
      w.cues.push('thunder');
      break;
    case 'ring': {
      const body = b.parts[0];
      const from = { x: body.x - 6, y: body.y + body.h / 2 };
      const to = aimAt(w, from.x, from.y);
      for (const off of [-0.52, -0.26, 0, 0.26, 0.52]) volley(w, from.x, from.y, to + off, 160, 'orb');
      break;
    }
    case 'brood':
      for (let i = 0; i < 2; i++) {
        const bug = makeFoe(w, b.kind === 'core' ? 'drone' : 'scuttler', x - 40 - i * 40, b.kind === 'core' ? floor - 170 - i * 40 : floor);
        bug.awake = true;
        w.foes.push(bug);
      }
      break;
  }
}

function during(w: World, b: Boss) {
  const gunsLeft = guns(b);
  const beat = (every: number) => Math.floor(b.age / every) !== Math.floor((b.age - STEP) / every);
  if (b.attack === 'volley' && beat(0.33) && gunsLeft.length) {
    const gun = gunsLeft[Math.floor(b.age / 0.33) % gunsLeft.length];
    const from = { x: gun.x + 4, y: gun.y + 20 };
    gun.aim = aimAt(w, from.x, from.y);
    volley(w, from.x, from.y, gun.aim, 175);
  }
  const span = timing[b.attack][1];
  if (b.attack === 'sweep' && !gone(b.parts[1])) {
    // The arm reaches out along the floor and draws back.
    const arm = b.parts[1];
    const reach = Math.sin(Math.min(1, b.age / span) * Math.PI) * 200;
    arm.x = b.x - 36 - reach;
    arm.y = b.floor - 34;
  }
  if (b.attack === 'charge' || b.attack === 'lunge') {
    const deep = b.attack === 'charge' ? 150 : 108;
    b.x = b.age < span / 2 ? Math.max(b.home - deep, b.x - (deep / span) * 3 * STEP) : b.x + (deep / span) * 2 * STEP;
    b.x = Math.min(b.home, b.x);
  }
}

// Cannons track, and the crane's hook hunts from above.
function hooks(w: World, b: Boss) {
  for (const gun of guns(b)) gun.aim = aimAt(w, gun.x + 20, gun.y + 20);
  const hook = b.parts.find((p) => p.role === 'hook');
  if (!hook) return;
  const h = standing(w).length > 1 ? prey(w, b) : lead(w);
  const high = b.floor - 250;
  if (b.state === 'attack' && b.attack === 'drop') hook.y = Math.min(b.floor - hook.h, hook.y + 620 * STEP);
  else if (b.state === 'rest' && b.attack === 'drop' && b.t > 0.6) hook.y = b.floor - hook.h;
  else {
    hook.y = Math.max(high, hook.y - 220 * STEP);
    const want = Math.max(b.left + 8, Math.min(b.home - 56, h.x + h.w / 2 - hook.w / 2));
    // It stops dead before it falls, so the shadow is where it lands.
    if (b.state !== 'warn') hook.x += Math.max(-150 * STEP, Math.min(150 * STEP, want - hook.x));
  }
}
