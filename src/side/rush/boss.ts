// The pike's machines, one at the end of each place. All warn, attack, then open for a while.
//   Snapper (crab):  scuttles across the deck; jump over it, then hit it curled while it rests.
//   Croaker (frog):  leaps at its shadow and sends ripples; get clear, hop them, jump on it.
//   Winch and pike:  hang out of reach, then open one of two ways: a jump into the belly when
//                    high, a charged dash into the flank when squatting behind thorns.
//   Grinder (wheel): drops cogs on marked spots and rolls across; jump it, then roll into it.
// Whoever keeps falling at a deck gets slower machines, longer openings and then one hit fewer.
import { STEP } from '../physics';
import type { BossKind, Level } from './level';
import { hits, hurt, type World } from './world';

type Arena = NonNullable<Level['boss']>;
export type Attack = 'roll' | 'claw' | 'jet';
export interface Part {
  pose: 'ball' | 'claw' | 'jet' | 'wave' | 'cog' | 'shadow';
  x: number; // centre
  y: number; // bottom
  vx: number;
  t: number;
}
export interface Boss {
  kind: Arena['kind'];
  arena: Arena;
  hp: number;
  max: number;
  state: 'wait' | 'warn' | 'attack' | 'open' | 'hurt' | 'dead';
  t: number;
  turn: number;
  attack: Attack;
  x: number; // centre
  y: number; // bottom
  face: 1 | -1;
  aim: number;
  thrown: number;
  parts: Part[];
  ease: 0 | 1 | 2; // how much it has slowed for someone who keeps falling
  from: number; // where the frog took off
  missed: number; // openings in a row nobody answered
}
export const BOSS_W = 128,
  BOSS_H = 96,
  HIGH = 62, // how far a high belly hangs above the deck: a runner passes under
  RAM = 460; // faster than any legs: only a charged dash rams
const attacks: Record<'winch' | 'pike', Attack[]> = { winch: ['roll', 'claw'], pike: ['roll', 'jet', 'claw'] };
export const HITS: Record<BossKind, number> = { crab: 3, frog: 3, winch: 4, grinder: 4, pike: 6 };
export const SIZE: Record<BossKind, [number, number]> = { crab: [96, 64], frog: [88, 80], winch: [BOSS_W, BOSS_H], grinder: [72, 72], pike: [BOSS_W, BOSS_H] };
export const hovers = (kind: BossKind): kind is 'winch' | 'pike' => kind === 'winch' || kind === 'pike';

export const newBoss = (arena: Arena, falls = 0): Boss => {
  const ease = Math.min(2, Math.floor(falls / 2)) as Boss['ease'];
  const max = HITS[arena.kind] - (ease === 2 ? 1 : 0);
  const y = hovers(arena.kind) ? arena.floor - 210 : arena.floor;
  return { kind: arena.kind, arena, hp: max, max, state: 'wait', t: 0, turn: 0, attack: 'roll', x: arena.right - 100, y, face: -1, aim: 0, thrown: 0, parts: [], ease, from: 0, missed: 0 };
};
export const opening = (b: Boss): 'high' | 'low' => ((b.max - b.hp) % 2 === 0 ? 'high' : 'low');
export const angry = (b: Boss) => b.kind === 'pike' && b.hp <= 3;

function enter(b: Boss, state: Boss['state']) {
  b.state = state;
  b.t = 0;
}
const glide = (from: number, to: number, speed: number) => from + Math.sign(to - from) * Math.min(Math.abs(to - from), speed * STEP);

export function bossStep(w: World, b: Boss) {
  const h = w.hero,
    { left, right, floor } = b.arena;
  b.t += STEP;
  const mid = (left + right) / 2;
  if (b.state === 'wait') {
    if (h.x > left + 90) {
      enter(b, 'warn');
      w.cues.push('roar');
    }
    return;
  }
  if (b.state === 'dead') {
    if (b.t < 1.6 && Math.floor(b.t * 8) !== Math.floor((b.t - STEP) * 8))
      w.poofs.push({ x: b.x - 40 + ((b.t * 317) % 80), y: b.y - 20 - ((b.t * 211) % 60), age: 0 });
    b.y = Math.min(floor, b.y + 60 * STEP);
    return;
  }
  if (!hovers(b.kind)) return floorStep(w, b);
  const far = h.x < mid ? right - 110 : left + 110;
  if (b.state === 'warn') {
    if (b.t <= STEP * 1.5) {
      const list = attacks[b.kind as 'winch' | 'pike'];
      b.attack = list[b.turn % list.length];
      b.thrown = 0;
      // Fresh pearls on the deck each round, so one mistake is not the end.
      w.level.pearls.forEach((p, i) => {
        if (p.x > left && p.x < right) w.got[i] = false;
      });
      w.cues.push('warn');
    }
    b.x = glide(b.x, far, 420);
    b.y = glide(b.y, floor - 210, 300);
    b.face = h.x < b.x ? -1 : 1;
    if (b.t < 0.7) b.aim = Math.min(right - 40, Math.max(left + 40, h.x));
    // Mercy due, it stops attacking: nothing may knock him down before it arrives.
    if (b.t > 1.2 + 0.3 * b.ease) enter(b, due(w, b) ? 'open' : 'attack');
  } else if (b.state === 'attack') {
    b.face = h.x < b.x ? -1 : 1;
    if (b.attack === 'roll') {
      const count = angry(b) ? 3 : 2;
      if (b.thrown < count && b.t >= b.thrown * 1.1) {
        b.thrown++;
        b.parts.push({ pose: 'ball', x: b.x + b.face * 60, y: floor, vx: b.face * (angry(b) ? 260 : 210) * (1 - 0.15 * b.ease), t: 0 });
        w.cues.push('throw');
      }
    } else if (!b.thrown) {
      b.thrown = 1;
      b.parts.push({ pose: b.attack, x: b.aim, y: b.attack === 'claw' ? floor - 280 : floor, vx: 0, t: 0 });
      if (b.attack === 'jet' && angry(b)) for (const off of [-190, 190]) b.parts.push({ pose: 'jet', x: b.aim + off, y: floor, vx: 0, t: 0 });
      w.cues.push(b.attack === 'jet' ? 'jet' : 'throw');
    }
    if (b.t > (b.attack === 'roll' ? 3.4 : 1.8)) enter(b, 'open');
  } else if (b.state === 'open') {
    if (b.t <= STEP * 1.5) {
      // With mercy due it comes down where he is, for a child who never turns back. That is help.
      b.aim = due(w, b) ? Math.min(right - 40, Math.max(left + 40, h.x)) : far;
      w.helped ||= due(w, b);
    }
    b.x = glide(b.x, b.aim, 500);
    b.y = glide(b.y, opening(b) === 'high' ? floor - HIGH : floor, 420);
    b.face = h.x < b.x ? -1 : 1;
    if (b.t > 4.2 + 1.2 * b.ease) {
      b.missed++;
      b.turn++;
      enter(b, 'warn');
    }
  } else if (b.state === 'hurt') {
    b.y = glide(b.y, floor - 210, 340);
    if (b.t > 1) {
      b.turn++;
      enter(b, 'warn');
    }
  }

  partsStep(w, b);

  // Touching the machine itself. It cannot bite while it is still on the way down.
  if (b.state !== 'open' || b.t < 0.5) return;
  if (!hits(h, b.x - BOSS_W / 2 + 8, b.y - BOSS_H + 8, BOSS_W - 16, BOSS_H - 12)) return;
  const high = opening(b) === 'high';
  const answer = high ? !h.ground : h.ground && h.roll && Math.abs(h.gsp) >= RAM;
  // The same mercy as on the boards: two openings gone begging, and a touch will do.
  const patient = due(w, b);
  if (!answer && !patient) return hurt(w, b.x);
  w.helped ||= !answer;
  // Once due, the mercy lasts the fight: the next opening must reach him too.
  if (!patient) b.missed = 0;
  strike(w, b);
  const away = h.x < b.x ? -1 : 1;
  if (!h.ground) {
    h.vy = 140;
    h.vx = away * 260;
    h.jumping = false;
  } else h.gsp = away * 280;
  h.inv = Math.max(h.inv, 0.6);
}

function strike(w: World, b: Boss) {
  b.hp--;
  b.parts = [];
  w.cues.push('bossHit');
  w.poofs.push({ x: w.hero.x, y: w.hero.y - 20, age: 0 });
  if (b.hp) enter(b, 'hurt');
  else {
    enter(b, 'dead');
    w.cues.push('bigboom');
  }
}

function partsStep(w: World, b: Boss) {
  const h = w.hero,
    { left, right, floor } = b.arena;
  for (const p of b.parts) {
    p.t += STEP;
    p.x += p.vx * STEP;
    if (p.pose === 'ball') {
      if (hits(h, p.x - 17, p.y - 36, 34, 36)) hurt(w, p.x);
    } else if (p.pose === 'claw') {
      p.y = Math.min(floor, p.y + 620 * STEP);
      if (hits(h, p.x - 20, p.y - 44, 40, 44)) hurt(w, p.x);
    } else if (p.pose === 'jet') {
      if (p.t > 0.25 && hits(h, p.x - 20, floor - 150, 40, 150)) hurt(w, p.x);
    } else if (p.pose === 'wave') {
      if (hits(h, p.x - 11, p.y - 20, 22, 20)) hurt(w, p.x);
    } else if (p.pose === 'cog' && p.t > 0) {
      // t below zero is still waiting its turn.
      p.y = Math.min(floor, p.y + (520 - 80 * b.ease) * STEP);
      if (hits(h, p.x - 18, p.y - 36, 36, 36)) hurt(w, p.x);
    }
  }
  b.parts = b.parts.filter((p) =>
    p.pose === 'ball' || p.pose === 'wave' ? p.x > left - 30 && p.x < right + 30 : p.pose === 'cog' ? p.y < floor : p.pose === 'shadow' ? p.t < 0 : p.t < 1.3,
  );
}

export const PATIENT = 2;
const due = (w: World, b: Boss) => w.tried && b.missed >= PATIENT;
export const LEAP = 0.9; // seconds the frog is in the air

// The three machines that stay on the boards.
function floorStep(w: World, b: Boss) {
  const h = w.hero,
    { left, right, floor } = b.arena,
    mid = (left + right) / 2,
    [wide, tall] = SIZE[b.kind],
    slow = 1 - 0.14 * b.ease,
    air = LEAP + 0.2 * b.ease;
  const inside = (x: number) => Math.min(right - 56, Math.max(left + 56, x));
  const fresh = b.t <= STEP * 1.5;
  if (b.state === 'warn') {
    if (fresh) {
      b.thrown = 0;
      b.parts = [];
      // Where it will stop: chosen once, at the end away from him.
      b.aim = h.x < mid ? right - 80 : left + 80;
      w.level.pearls.forEach((p, i) => {
        if (p.x > left && p.x < right) w.got[i] = false;
      });
      w.cues.push('warn');
      if (b.kind === 'grinder') {
        // Three marked spots, falling one after another, with room to stand between.
        const at = inside(h.x),
          way = at < mid ? 1 : -1;
        [0, 1, 2].forEach((i) => {
          const x = at + way * 170 * i,
            wait = -(1.1 + 0.3 * b.ease + i * 0.5);
          b.parts.push({ pose: 'shadow', x, y: floor, vx: 0, t: wait }, { pose: 'cog', x, y: floor - 300, vx: 0, t: wait });
        });
      }
    }
    if (b.kind !== 'frog') b.x = glide(b.x, b.aim, 600);
    else {
      if (b.t < 0.7) b.aim = inside(h.x);
      // The shadow lasts as long as the warning; the leap has its own.
      b.parts = [{ pose: 'shadow', x: b.aim, y: floor, vx: 0, t: -air }];
    }
    b.face = h.x < b.x ? -1 : 1;
    if (b.t > 1.1 + 0.3 * b.ease) {
      // The crab and the wheel cross to the other end.
      if (b.kind !== 'frog') b.aim = b.x > mid ? left + 56 : right - 56;
      b.from = b.x;
      enter(b, 'attack');
      w.cues.push(b.kind === 'frog' ? 'jet' : 'throw');
    }
  } else if (b.state === 'attack') {
    if (b.kind === 'crab') {
      b.x = glide(b.x, b.aim, 250 * slow);
      if (b.x === b.aim) enter(b, 'open');
    } else if (b.kind === 'frog') {
      const s = Math.min(1, b.t / air);
      b.x = b.from + (b.aim - b.from) * s;
      b.y = floor - 880 * s * (1 - s);
      if (s === 1 && !b.thrown) {
        b.thrown = 1;
        b.parts = [-1, 1].map((way) => ({ pose: 'wave' as const, x: b.x + way * 56, y: floor, vx: way * 190 * slow, t: 0 }));
        w.cues.push('splash');
      }
      if (b.t > air + 1.3) enter(b, 'open');
    } else if (!b.parts.some((p) => p.pose === 'cog')) {
      // Cogs down, the wheel sets off.
      b.x = glide(b.x, b.aim, 210 * slow);
      if (b.x === b.aim) enter(b, 'open');
    }
  } else if (b.state === 'open') {
    b.face = h.x < b.x ? -1 : 1;
    // Mercy due: it rolls the last step to him, even against the wall.
    if (b.kind === 'grinder' && due(w, b)) b.x = glide(b.x, Math.min(right - 20, Math.max(left + 20, h.x)), 120);
    if (b.t > 3.4 + 1.2 * b.ease) {
      b.missed++;
      b.turn++;
      enter(b, 'warn');
    }
  } else if (b.state === 'hurt' && b.t > 1) {
    b.turn++;
    enter(b, 'warn');
  }

  partsStep(w, b);

  if (!hits(h, b.x - wide / 2 + 8, b.y - tall + 14, wide - 16, tall - 14)) return;
  if (b.state === 'attack') {
    // Landed and catching its breath, the frog no longer bites.
    if (b.kind !== 'frog' || b.t < air + 0.1) hurt(w, b.x);
    return;
  }
  // Open: it is safe to touch, and only the right move counts.
  if (b.state !== 'open') return;
  const curled = h.roll || h.ball || h.charge >= 0;
  // Two openings gone begging: whoever is trying may now simply touch it.
  const patient = due(w, b);
  const answer = b.kind === 'crab' ? curled : b.kind === 'frog' ? !h.ground : h.ground ? h.roll : b.ease > 0;
  const good = answer || patient;
  w.helped ||= good && !answer;
  // The wheel's spokes throw a jumper off again, unharmed.
  const boing = b.kind === 'grinder' && !h.ground && h.vy > 0;
  if (!good && !boing) return;
  if (good) {
    b.missed = 0;
    strike(w, b);
    h.inv = Math.max(h.inv, 0.6);
  }
  const away = h.x < b.x ? -1 : 1;
  if (h.ground) h.gsp = away * 260;
  else {
    h.vy = -300;
    h.vx = away * 220;
    h.jumping = false;
  }
}
