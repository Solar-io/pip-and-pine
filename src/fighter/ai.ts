// The computer's side of a fight. It presses the same buttons a person does, sees the
// other fighter late, and remembers what they keep doing: a habit gets answered.
import { moveOf, type Move, type MoveId } from './moves';
import { gap, idlePad, METER, rand, step, threatened, wide, type Body, type Match, type Pad, type Seat } from './sim';

export interface Skill {
  react: number; // frames before it notices a new move
  guard: number; // chance of blocking what it noticed
  punish: number; // chance of answering a whiff or a blocked blow
  combo: number; // chance of following up a hit
  rest: number; // frames it waits between its own attacks
  read: number; // chance of answering a habit it has spotted
  unleash: number; // how readily it spends a full meter
}
// One row a rung; the last is the Bellwarden.
export const SKILLS: readonly Skill[] = [
  { react: 22, guard: 0.18, punish: 0.22, combo: 0.12, rest: 40, read: 0.9, unleash: 0.3 },
  { react: 21, guard: 0.23, punish: 0.28, combo: 0.18, rest: 36, read: 0.91, unleash: 0.3 },
  { react: 20, guard: 0.28, punish: 0.34, combo: 0.25, rest: 32, read: 0.93, unleash: 0.5 },
  { react: 19, guard: 0.3, punish: 0.37, combo: 0.29, rest: 30, read: 0.94, unleash: 1 },
  { react: 18, guard: 0.32, punish: 0.41, combo: 0.34, rest: 28, read: 0.95, unleash: 1 },
  { react: 17, guard: 0.34, punish: 0.44, combo: 0.38, rest: 26, read: 0.96, unleash: 2 },
  { react: 16, guard: 0.39, punish: 0.49, combo: 0.42, rest: 24, read: 0.97, unleash: 9 },
];

// The same rungs on Easy: slow to see, rarely guards, and waits a long while between
// blows, less long the higher the climb. It never answers a habit or uses a super.
export const EASY_SKILLS: readonly Skill[] = SKILLS.map((_, i) => {
  const up = i / (SKILLS.length - 1);
  return { react: 40 - i * 2, guard: 0.02 + 0.1 * up, punish: 0.1 * up, combo: 0.1 * up, rest: Math.round(80 - 50 * up), read: 0, unleash: 0 };
});

interface Seen {
  serial: number;
  attacking: boolean;
  move: MoveId | null;
}
export interface Brain {
  seat: Seat;
  level: number;
  seed: number;
  seen: Seen[];
  log: string[]; // what they have chosen lately, oldest first
  serial: number; // their latest attack, noted
  noted: number; // their latest attack, decided about
  guarding: boolean; // whether that decision was to guard it
  punishing: boolean;
  trust: boolean; // answering the habit this time
  turtle: number; // rises while they hide behind a guard
  rest: number;
  mine: number; // own attack already followed up
  leap: 'kick' | 'punch' | null; // what to do on the way down
  anti: number; // their jump already decided about
  airSeen: number;
  airChoice: number;
  idleFor: number;
  plan: Pad | null; // the answer to a trick, held until it is thought through again
  think: number; // frames until then
  air?: MoveId; // which jump attack they favour
  wild?: boolean; // their last attack was begun out of reach
  easy: boolean;
}
export const createBrain = (seat: Seat, level: number, seed = 7, easy = false): Brain => ({
  easy, seat, level: Math.max(0, Math.min(SKILLS.length - 1, level)), seed: (seed ^ 0x9e3779b9) >>> 0, seen: [], log: [], serial: 0, noted: 0,
  guarding: false, punishing: false, trust: true, turtle: 0, rest: 30, mine: 0, leap: null, anti: 0, airSeen: 0, airChoice: 0, idleFor: 0, plan: null, think: 0,
});

// The move they lean on, if there is one.
export function habit(log: readonly string[]): string | null {
  if (log.length < 3) return null;
  const counts = new Map<string, number>();
  for (const x of log) counts.set(x, (counts.get(x) ?? 0) + 1);
  const [top, n] = [...counts].sort((a, b) => b[1] - a[1])[0];
  return n >= 3 && n / log.length >= 0.6 ? top : null;
}

// The same attack twice running, or three times in four: it is a trick, not a mix.
export function fixed(log: readonly string[]): string | null {
  const counts = new Map<string, number>();
  for (const x of log) counts.set(x, (counts.get(x) ?? 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1])[0];
  return top && top[1] >= 2 && top[1] / log.length >= 0.75 ? top[0] : null;
}

// ---- Answering a trick ----
// Once it knows what is coming, it tries each of its own replies a little way ahead
// in the real fight, with the other side doing the same thing again, and takes the best.
// Far enough to see a jump land and be met, or a stone come down.
const AHEAD = 76,
  EVERY = 4;
const own = (b: Body): Body => ({ ...b, buffer: b.buffer && { ...b.buffer } });
const fork = (m: Match): Match => ({
  ...m,
  bodies: [own(m.bodies[0]), own(m.bodies[1])],
  shots: m.shots.map((s) => ({ ...s })),
  sparks: [],
  wins: [m.wins[0], m.wins[1]],
  combo: { ...m.combo },
  cues: [],
});
const open = (b: Body) => b.act === 'idle' || b.act === 'walk' || b.act === 'back' || b.act === 'crouch' || b.act === 'block' || b.act === 'lowblock';

// Them, doing it again: close in if it needs to be close, then press.
function again(m: Match, seat: Seat, trick: MoveId, tick: number, wild: boolean): Pad {
  const pad = idlePad();
  const them = m.bodies[seat],
    me = m.bodies[1 - seat];
  const toward = me.x >= them.x ? 1 : -1;
  const d = gap(them, me);
  if (trick === 'airkick' || trick === 'airpunch') {
    if (them.y === 0 && open(them)) {
      pad.up = true;
      pad.x = d > 40 ? toward : 0;
    } else if (them.y > 0 && them.vy < 3 && d < 70) pad[trick === 'airkick' ? 'kick' : 'punch'] = true;
    return pad;
  }
  const data = moveOf(them.id, trick);
  // Someone who swings from anywhere keeps swinging; otherwise they walk in first.
  if (!data.special && d > data.reach - 6 && !wild) pad.x = toward;
  else if (tick % 2 === 0) {
    if (trick === 'punch') pad.punch = true;
    else if (trick === 'kick') pad.kick = true;
    else if (trick === 'lowpunch') (pad.down = true), (pad.punch = true);
    else if (trick === 'sweep') (pad.down = true), (pad.kick = true);
    else if (trick === 'uppercut') (pad.down = true), (pad.x = toward), (pad.punch = true);
    else if (trick === 'throw') pad.grab = true;
    else if (trick === 'special1') pad.special = true;
    else if (trick === 'special2') pad.special2 = true;
    else if (trick === 'special3') pad.special3 = true;
    else pad.super = true;
  }
  return pad;
}

// Its own replies. `held` ones carry on; presses happen once.
function replies(me: Body, them: Body): { pad: Pad; leap?: boolean }[] {
  const toward = them.x >= me.x ? 1 : -1;
  const d = gap(me, them);
  const make = (more: Partial<Pad>, leap?: boolean) => ({ pad: { ...idlePad(), ...more }, leap });
  const list = [
    make({}),
    make({ x: toward }),
    make({ x: -toward as -1 | 1 }),
    make({ block: true }),
    make({ block: true, down: true }),
    make({ up: true, x: toward }, true),
    make({ up: true }, true),
    make({ special: true }),
    make({ special2: true }),
    make({ special3: true }),
  ];
  if (me.meter >= METER) list.push(make({ super: true }));
  if (d < 120) list.push(make({ punch: true }), make({ kick: true }), make({ down: true, punch: true }), make({ down: true, kick: true }), make({ down: true, x: toward, punch: true }));
  if (d < 40) list.push(make({ grab: true }));
  return list;
}

function answer(m: Match, seat: Seat, trick: MoveId, wild: boolean): { pad: Pad; leap?: boolean } {
  const them = (1 - seat) as Seat;
  // Crouching stops the low ones, and lets a standing punch go by overhead.
  const low = trick === 'punch' || moveOf(m.bodies[them].id, trick).level === 'low';
  let best: { pad: Pad; leap?: boolean } | undefined,
    score = -Infinity;
  for (const reply of replies(m.bodies[seat], m.bodies[them])) {
    const f = fork(m);
    let leapt = false;
    for (let i = 0; i < AHEAD && f.phase === 'fight'; i++) {
      const me = f.bodies[seat];
      const mine = i === 0 ? { ...reply.pad } : idlePad();
      if (i > 0 && i < 10) (mine.x = reply.pad.x), (mine.block = reply.pad.block), (mine.down = reply.pad.down);
      if (reply.leap && me.y > 0 && !leapt && me.vy < 3 && gap(me, f.bodies[them]) < 62) (mine.kick = true), (leapt = true);
      // Past the first beat it stands ready, guarding at the height the trick asks for.
      if (i >= 10 && me.y === 0 && open(me)) {
        // Someone on the way in keeps coming until there is something to stop.
        const touching = f.shots.length
          ? f.shots.some((s) => s.owner !== seat && Math.abs(s.x - me.x) < (s.w + wide(me)) / 2 + 16)
          : threatened(f, seat) !== null;
        const coming = reply.pad.x === (f.bodies[them].x >= me.x ? 1 : -1) && !reply.leap && !reply.pad.punch && !touching;
        if (coming) mine.x = reply.pad.x;
        else (mine.block = true), (mine.down = low);
      }
      const pads: [Pad, Pad] = seat === 0 ? [mine, again(f, them, trick, i, wild)] : [again(f, them, trick, i, wild), mine];
      step(f, pads);
    }
    // A grab under way has not taken its toll yet, but it will.
    const due = (s: Seat) => (f.bodies[s].act === 'thrown' && f.bodies[s].f < 22 ? moveOf(f.bodies[1 - s].id, 'throw').damage : 0);
    const dealt = m.bodies[them].hp - f.bodies[them].hp + due(them),
      taken = m.bodies[seat].hp - f.bodies[seat].hp + due(seat);
    // Harm done, less harm had; all else equal, stay close and stay on the ground.
    const value = dealt - taken * 1.3 - Math.abs(gap(f.bodies[0], f.bodies[1]) - 40) * 0.012 - (reply.leap ? 0.2 : 0);
    if (value > score) (score = value), (best = reply);
  }
  return best!;
}

const ranged = ['projectile', 'quake', 'bees', 'ice', 'toll', 'stone', 'hook', 'lob', 'super'];
// How far off the newer tricks reach.
const far: Partial<Record<string, number>> = { parry: 0, flip: 60, snare: 130, trap: 150, geyser: 110, stamp: 170, lob: 220, super: 320 };
const lunges = ['dash', 'charge'];

// How far off a move can touch.
function span(id: Body['id'], move: MoveId) {
  const d = moveOf(id, move);
  if (d.special === 'grab') return d.reach + 40;
  const set = far[d.special ?? ''];
  if (set !== undefined) return set;
  if (d.special === 'dash') return 140;
  if (d.special === 'charge') return 150;
  if (d.special && ranged.includes(d.special)) return 230;
  if (d.special === 'flame') return 85;
  if (d.special === 'spin') return d.reach + 60;
  if (d.special === 'vault' || d.special === 'dive') return 190;
  if (d.special === 'rise') return d.reach;
  if (d.special === 'teleport') return 0;
  return d.reach;
}

export function think(m: Match, brain: Brain): Pad {
  const pad = idlePad();
  const skill = (brain.easy ? EASY_SKILLS : SKILLS)[brain.level];
  const me = m.bodies[brain.seat],
    them = m.bodies[1 - brain.seat];
  const roll = () => rand(brain);
  if (m.phase !== 'fight') {
    // The computer rings the bell by itself; between rounds it stands easy.
    brain.seen.length = 0;
    brain.leap = null;
    brain.rest = Math.round(skill.rest * 0.8);
    brain.serial = brain.noted = brain.mine = 0;
    brain.turtle = 0;
    brain.plan = null;
    brain.think = 0;
    return pad;
  }
  const side = them.x >= me.x ? 1 : -1;
  const ahead = side as -1 | 1,
    away = -side as -1 | 1;
  const d = gap(me, them);

  // ---- Watching ----
  brain.seen.push({ serial: them.serial, attacking: them.act === 'attack', move: them.move });
  while (brain.seen.length > skill.react) brain.seen.shift();
  const seen = brain.seen[0];
  if (them.serial !== brain.serial && them.act === 'attack' && them.move) {
    // Follow-ups in one string count too: mashing is a habit.
    brain.serial = them.serial;
    brain.log.push(them.move === 'airpunch' || them.move === 'airkick' ? 'air' : them.move);
    if (brain.log.length > 7) brain.log.shift();
    brain.trust = roll() < skill.read;
    brain.wild = d > moveOf(them.id, them.move).reach + 4;
    if (them.move === 'airpunch' || them.move === 'airkick') brain.air = them.move;
    brain.idleFor = 0;
  } else if (them.act === 'throwing' && brain.log.at(-1) !== 'throw') brain.log.push('throw');
  const guarding = them.act === 'block' || them.act === 'lowblock' || them.act === 'blockstun' || them.act === 'crouch';
  brain.turtle = Math.max(0, Math.min(90, brain.turtle + (guarding ? 1 : them.act === 'attack' ? -12 : -0.25)));

  const free = me.act === 'idle' || me.act === 'walk' || me.act === 'back' || me.act === 'crouch' || me.act === 'block' || me.act === 'lowblock';

  // ---- A trick it has seen through ----
  const trick = brain.easy ? null : fixed(brain.log);
  if (trick && me.y === 0 && me.act !== 'jump') {
    const move = (trick === 'air' ? (brain.air ?? 'airkick') : trick) as MoveId;
    if (!free) {
      // Keep the guard up through stun, and follow a landed blow with a kick.
      if (me.act === 'attack' && me.connected === 'hit' && me.move === 'punch') pad.kick = true;
      else if (me.act !== 'attack') (pad.block = true), (pad.down = move === 'punch' || move === 'sweep' || move === 'lowpunch' || (move.startsWith('special') && moveOf(them.id, move).level === 'low'));
      brain.think = 0;
      return pad;
    }
    if (brain.think-- > 0 && brain.plan) return { ...brain.plan, punch: false, kick: false, special: false, special2: false, special3: false, super: false, grab: false, up: false };
    brain.think = EVERY - 1;
    const reply = answer(m, brain.seat, move, !!brain.wild);
    brain.leap = reply.leap ? 'kick' : null;
    brain.plan = reply.pad;
    return { ...reply.pad };
  }

  // ---- Following up its own blow ----
  if (me.act === 'attack' && me.move && me.connected === 'hit' && brain.mine !== me.serial) {
    brain.mine = me.serial;
    if (roll() < skill.combo) {
      if (me.move === 'punch') roll() < 0.4 ? (pad.punch = true) : (pad.kick = true);
      else if (me.move === 'lowpunch') (pad.down = true), (pad.kick = true);
      else if (me.move === 'kick' || me.move === 'sweep') me.move === 'sweep' ? undefined : (pad.special = true);
      return pad;
    }
  }
  if (me.act === 'jump' || me.y > 0) {
    pad.x = 0;
    if (brain.leap && !me.airUsed && me.vy < 3 && me.y > 0 && d < 62) {
      pad[brain.leap] = true;
      brain.leap = null;
    }
    return pad;
  }
  brain.leap = null;

  const reachOf = (move: MoveId) => moveOf(me.id, move).reach;
  const press = (move: MoveId) => {
    if (move === 'punch') pad.punch = true;
    else if (move === 'kick') pad.kick = true;
    else if (move === 'lowpunch') (pad.down = true), (pad.punch = true);
    else if (move === 'sweep') (pad.down = true), (pad.kick = true);
    else if (move === 'uppercut') (pad.down = true), (pad.x = ahead), (pad.punch = true);
    else if (move === 'throw') pad.grab = true;
    else if (move === 'special1') pad.special = true;
    else if (move === 'special2') pad.special2 = true;
    else if (move === 'special3') pad.special3 = true;
    else pad.super = true;
    brain.rest = Math.round(skill.rest * (0.5 + roll()));
  };
  const jump = (toward: -1 | 0 | 1, then: Brain['leap']) => {
    pad.up = true;
    pad.x = toward;
    brain.leap = then;
  };
  const guard = (low: boolean) => {
    pad.block = true;
    pad.down = low;
  };

  if (!free) {
    // Keep the guard up through stun so the next one of a habit meets it.
    const lean = brain.easy ? null : habit(brain.log);
    if (lean && brain.trust && (me.act === 'hurt' || me.act === 'blockstun' || me.act === 'getup')) guard(lean === 'sweep' || lean === 'lowpunch' || lean === 'punch');
    return pad;
  }
  if (brain.rest > 0) brain.rest--;
  brain.idleFor++;

  // ---- What is flying at us ----
  const shot = m.shots.find((s) => s.owner !== brain.seat && s.kind !== 'line' && s.kind !== 'chili' && s.kind !== 'honey' && s.kind !== 'cuckoo' && s.kind !== 'fish' && (s.kind === 'stone' || (me.x - s.x) * s.face > -10));
  const known = brain.easy ? null : habit(brain.log);
  const lean = brain.trust ? known : null;

  // ---- Their blow, this moment ----
  const theirs: Move | null = them.act === 'attack' && them.move ? moveOf(them.id, them.move) : null;
  if (them.serial !== brain.noted && seen.serial === them.serial && seen.attacking) {
    brain.noted = them.serial;
    brain.guarding = roll() < skill.guard;
    brain.punishing = roll() < skill.punish;
  }
  // Punish: they are recovering, or swinging short, and something of ours lands first.
  if (theirs && them.move && them.connected !== 'hit') {
    const spent = them.f >= theirs.startup + theirs.active || them.connected === 'block';
    const left = theirs.startup + theirs.active + theirs.recovery - them.f;
    const sure = (lean && spent) || (spent && brain.punishing && brain.noted === them.serial);
    if (sure && them.y === 0) {
      const armed: MoveId[] = d <= reachOf('throw') ? ['throw', 'uppercut', 'punch'] : ['lowpunch', 'punch', 'kick', 'sweep'];
      const pick = armed.filter((x) => d <= reachOf(x) - 3 && moveOf(me.id, x).startup < left && (x !== 'punch' || them.id !== 'tika'));
      // The heavier answer when there is time for it.
      const best = pick.sort((a, b) => moveOf(me.id, b).damage - moveOf(me.id, a).damage)[0];
      if (best) {
        press(best);
        return pad;
      }
      if (d < 130 && left > 14) {
        pad.x = ahead;
        return pad;
      }
    }
  }

  // ---- Lying in wait ----
  // A patch or a box just ahead: hop it, on the rungs that notice.
  const waiting = m.shots.find((s) => s.owner !== brain.seat && (s.kind === 'honey' || s.kind === 'cuckoo') && (s.x - me.x) * side > 0 && Math.abs(s.x - me.x) < (s.w + wide(me)) / 2 + 26);
  if (waiting && brain.guarding && d > 40) {
    jump(ahead, 'kick');
    return pad;
  }

  // ---- Anti-air ----
  const airborne = them.y > 6;
  if (airborne && them.act !== 'fall') {
    if (brain.airSeen++ === 0) brain.airChoice = roll();
    const reader = lean === 'air' || lean === 'special2';
    const eager = reader ? 0.94 : skill.guard * 0.8;
    if (brain.airChoice < eager && brain.airSeen > (reader ? 6 : skill.react) && d < 130) {
      if (them.vy < 1 && d < 56 && them.y < 110 && brain.airChoice < eager * 0.85) press('uppercut');
      else guard(false);
      return pad;
    }
  } else brain.airSeen = 0;

  if (shot) {
    const near = Math.abs(shot.x - me.x) - (shot.w + wide(me)) / 2;
    const low = shot.kind === 'quake' || shot.kind === 'ice';
    const alert = !!lean || (brain.guarding && brain.noted === them.serial);
    if (alert) {
      // Over it and in, when there is room for the leap; otherwise meet it.
      if (shot.kind !== 'toll' && shot.kind !== 'stone' && shot.kind !== 'bees' && near > 40 && near < 120 && d > 60 && roll() < (lean ? 0.3 : 0.08)) jump(ahead, 'kick');
      else if (near < 30) guard(low);
      else pad.x = ahead;
      return pad;
    }
  }

  // ---- Their habit ----
  if (lean) {
    const move = (lean === 'air' ? 'airkick' : lean) as MoveId;
    const data = moveOf(them.id, move);
    if (move === 'throw') {
      // Never stand waiting to be grabbed: meet the hand with a longer one.
      if (d < reachOf('kick') - 4) press(d < reachOf('punch') && roll() < 0.5 ? 'punch' : 'kick');
      else pad.x = ahead;
      return pad;
    }
    // No guard stops a hoist: be elsewhere, or get the first hand on them.
    if (data.special === 'grab') {
      if (d < reachOf('kick') - 4) press('kick');
      else pad.x = ahead;
      return pad;
    }
    const threat = span(them.id, move) + 16;
    const projectile = !!data.special && ranged.includes(data.special);
    if (move === 'airkick') {
      // Step back out of it, or stand guard until they land, then take them.
      if (!airborne && d <= reachOf('sweep') - 4 && them.act !== 'attack' && them.act !== 'jump') press(roll() < 0.6 ? 'sweep' : 'kick');
      else if (airborne) guard(false);
      else pad.x = ahead;
      return pad;
    }
    if (projectile) {
      // Get inside, and hit them as they wind up; too late for that, guard.
      const soon = theirs && them.f < theirs.startup ? theirs.startup - them.f : 99;
      if (d <= reachOf('kick') - 6 && soon <= 6) guard(data.level === 'low');
      else if (d <= reachOf('kick') - 6) press(roll() < 0.5 ? 'kick' : 'punch');
      else if (d <= reachOf('throw')) press('throw');
      else if (them.act === 'attack' && theirs?.special && d < 130 && d > 40) jump(ahead, 'kick');
      else pad.x = ahead;
      return pad;
    }
    if (move === 'punch') {
      // A high swing passes over a crouch.
      if (d <= reachOf('sweep') - 6 && (them.act !== 'attack' || them.f >= data.startup)) press(roll() < 0.7 ? 'sweep' : 'uppercut');
      else if (d <= threat + 30) {
        pad.down = true;
        pad.block = them.act === 'attack';
      } else pad.x = ahead;
      return pad;
    }
    const live = !!theirs && them.move === move && them.f < theirs.startup + theirs.active && them.connected !== 'block';
    if (d <= threat) {
      if (live) guard(data.level === 'low');
      else if (them.act === 'attack') {
        // Spent: step in behind it.
        if (d <= reachOf('throw')) press('throw');
        else if (d <= reachOf('punch') - 3) press('punch');
        else pad.x = ahead;
      }
      else if (lunges.includes(data.special ?? '') || data.special) {
        if (d <= reachOf('kick') - 4 && roll() < 0.5) press('kick');
        else guard(data.level === 'low');
      } else if ((move === 'lowpunch' || move === 'sweep') && d > 24 && d < 70 && roll() < 0.08) jump(ahead, 'kick');
      // Walking in: stop them at the end of a longer limb.
      else if (d <= reachOf('kick') - 4 && roll() < (them.act === 'walk' ? 0.5 : 0.12)) press(roll() < 0.5 ? 'punch' : 'kick');
      else guard(data.level === 'low');
      return pad;
    }
    if (d < threat + 24 && them.act === 'attack') return pad;
    pad.x = ahead;
    return pad;
  }

  // ---- Reading the moment ----
  if (theirs && them.move && brain.noted === them.serial && brain.guarding && theirs.special === 'parry' && them.f < theirs.startup + theirs.active) {
    // Do not swing into an open shutter.
    if (d < reachOf('throw') - 2) press('throw');
    return pad;
  }
  if (theirs && them.move && brain.noted === them.serial && brain.guarding && them.move !== 'throw' && theirs.special !== 'grab') {
    if (d <= span(them.id, them.move) + 16 && them.f < theirs.startup + theirs.active) {
      // A good guard also gets the height right.
      guard(theirs.level === 'low' && roll() < skill.guard + 0.3);
      return pad;
    }
  }

  // ---- A turtle ----
  if (!brain.easy && brain.turtle > 34 && them.y === 0) {
    if (d <= reachOf('throw') - 2 && them.act !== 'blockstun') press('throw');
    else if (d > 36 && d < 100 && roll() < 0.025) jump(ahead, 'kick');
    else if (d <= reachOf('sweep') - 8 && them.act === 'block' && roll() < 0.06) press('sweep');
    else pad.x = ahead;
    return pad;
  }

  // ---- Its own game ----
  // Someone who does nothing gets no courtesy.
  if (brain.idleFor > 150) brain.rest = Math.min(brain.rest, 8);
  if (brain.rest > 0) {
    if (d < 20 && brain.rest % 40 < 12) pad.x = away;
    else if (d > 90) pad.x = ahead;
    return pad;
  }
  if (them.act === 'down' || them.act === 'getup') {
    if (d > 34) pad.x = ahead;
    return pad;
  }
  const first = moveOf(me.id, 'special1'),
    second = moveOf(me.id, 'special2');
  const choices: [number, () => void][] = [];
  const add = (weight: number, run: () => void) => choices.push([weight, run]);
  if (d <= reachOf('punch') - 4) {
    add(3, () => press('punch'));
    add(2, () => press('lowpunch'));
  }
  if (d <= reachOf('kick') - 4) add(3, () => press('kick'));
  if (d <= reachOf('sweep') - 4) add(1.6, () => press('sweep'));
  if (d <= reachOf('throw') - 2 && them.act !== 'hurt') add(2, () => press('throw'));
  if (d <= reachOf('uppercut') - 4) add(0.6, () => press('uppercut'));
  if (d > 30 && d < 110) add(1.1, () => jump(ahead, 'kick'));
  if (first.special && ranged.includes(first.special) && d > 80) add(1.4, () => press('special1'));
  if (first.special && lunges.includes(first.special) && d > 40 && d < 130) add(1, () => press('special1'));
  if (first.special === 'reach' && d > 50 && d < first.reach - 6) add(1.6, () => press('special1'));
  if (first.special === 'spin' && d < 50) add(0.8, () => press('special1'));
  if (second.special && ranged.includes(second.special) && d > 90) add(0.8, () => press('special2'));
  if (second.special === 'flame' && d < 70) add(1, () => press('special2'));
  if (second.special === 'charge' && d > 40 && d < 130) add(0.9, () => press('special2'));
  if ((second.special === 'dive' || second.special === 'vault') && d > 60 && d < 160) add(0.8, () => press('special2'));
  if (second.special === 'teleport' && d > 60) add(0.3, () => press('special2'));
  const third = moveOf(me.id, 'special3');
  const theyOpen = them.act !== 'hurt' && them.act !== 'fall' && them.y === 0;
  if (third.special === 'parry' && d < 70 && them.act === 'attack') add(1.5, () => press('special3'));
  if (third.special === 'flip' && d < 45) add(0.7, () => press('special3'));
  if (third.special === 'grab' && theyOpen && d < third.reach + 25) add(1.2, () => press('special3'));
  if (third.special === 'snare' && d > 60 && d < 140) add(0.8, () => press('special3'));
  if (third.special === 'trap' && d > 60 && d < 170) add(0.8, () => press('special3'));
  if (third.special === 'lob' && d > 90 && d < 220) add(0.9, () => press('special3'));
  if (third.special === 'geyser' && d > 30 && d < 100) add(0.9, () => press('special3'));
  if (third.special === 'stamp' && d > 40 && d < 160) add(0.8, () => press('special3'));
  if (skill.unleash && me.meter >= METER && theyOpen && d < 230) add(skill.unleash, () => press('super'));
  if (d > reachOf('punch') - 4) add(d > reachOf('sweep') ? 4 : 1.2, () => (pad.x = ahead));
  let pickAt = roll() * choices.reduce((sum, c) => sum + c[0], 0);
  for (const [weight, run] of choices) {
    pickAt -= weight;
    if (pickAt <= 0) {
      run();
      break;
    }
  }
  return pad;
}
