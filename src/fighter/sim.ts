// The fight itself: two fighters, their flying things and the rounds. Fixed 60 Hz,
// seeded, no DOM, so a whole match can be played out in a test.
import { LOOKS, STAGE_W, type FighterId, type Fx, type FxKind, type Pose } from './contract';
import { moveOf, STYLES, type Move, type MoveId } from './moves';

export type Seat = 0 | 1;
// Directions are on the screen, not toward or away. Buttons are true only on the step they go down.
export interface Pad {
  x: -1 | 0 | 1;
  up: boolean;
  down: boolean;
  block: boolean;
  punch: boolean;
  kick: boolean;
  special: boolean;
  special2: boolean;
  special3: boolean;
  super: boolean; // only does anything with a full meter
  grab: boolean;
  swiped?: boolean; // asked for by a swipe, after the button was already down
}
export const idlePad = (): Pad => ({ x: 0, up: false, down: false, block: false, punch: false, kick: false, special: false, special2: false, special3: false, super: false, grab: false });

export type Act = 'idle' | 'walk' | 'back' | 'crouch' | 'jump' | 'block' | 'lowblock' | 'attack' | 'hurt' | 'blockstun' | 'fall' | 'down' | 'getup' | 'throwing' | 'thrown' | 'dizzy' | 'win';

export interface Body {
  id: FighterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: 1 | -1;
  hp: number;
  act: Act;
  move: MoveId | null;
  f: number; // frames into the act
  stun: number; // frames left in hurt, blockstun or down
  connected: '' | 'hit' | 'block'; // what the current move has done
  hits: number; // blows landed by the current move
  chain: number; // same-rank repeats in this string
  buffer: { move: MoveId; age: number; toward: number } | null;
  combo: number; // blows taken without recovering
  juggle: number;
  airUsed: boolean;
  armour: number;
  safe: number; // frames that cannot be thrown or struck
  stood: number; // frames since last crouching, for crouch-then-punch
  flash: number;
  serial: number; // counts attacks begun, so a watcher can tell them apart
  lock: number; // forced guard frames after standing into an attack
  meter: number; // 0..METER, filled by hitting and being hit
  hold: number; // the damage of the grab being thrown
}

export interface Shot {
  kind: 'flare' | 'bees' | 'quake' | 'ice' | 'line' | 'chili' | 'toll' | 'stone' | 'honey' | 'cuckoo' | 'flapjack' | 'fish' | 'stamp' | 'super';
  owner: Seat;
  slot: MoveId; // which of the owner's moves threw it
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  face: 1 | -1;
  age: number;
  life: number;
  hits: number; // blows left
  wait: number; // frames before it may strike again
}

export interface Spark {
  kind: FxKind;
  x: number;
  y: number;
  age: number;
  life: number;
  face: 1 | -1;
}

export type Phase = 'intro' | 'fight' | 'over' | 'finish' | 'bell' | 'done';

export interface Match {
  bodies: [Body, Body];
  shots: Shot[];
  sparks: Spark[];
  phase: Phase;
  t: number; // frames into the phase
  clock: number; // frames left in the round
  round: number;
  wins: [number, number];
  taker: Seat | null; // who took the last round
  winner: Seat | null; // of the match
  humans: [boolean, boolean];
  seed: number;
  frame: number;
  stop: number; // hit stop
  cheer: number;
  rang: boolean;
  combo: { seat: Seat; count: number; age: number }; // the counter on screen
  cues: string[]; // this step's sounds
  easy: boolean; // one person against a gentle computer, with help
}

export const HP = 100;
export const ROUND = 60 * 60;
export const NEEDED = 2;
export const APART = 420; // farthest the two may get, so the screen can hold both
export const INTRO = 96;
export const OVER = 110;
export const RING = 180;
export const BELL = 120;
export const SHOW = 180; // the finishing move, once it has been asked for
export const METER = 100;
// On Easy: what a person takes and what they deal, as shares of Normal.
const EASY = { taken: 0.6, dealt: 1.55 };
// Shots that stand or burst where they are put: they neither cancel nor are cancelled.
const PLACED: readonly Shot['kind'][] = ['line', 'stone', 'honey', 'cuckoo', 'fish'];
const FLIES = ['projectile', 'quake', 'bees', 'ice', 'toll', 'stone', 'snare', 'trap', 'lob', 'geyser', 'stamp'];
const GRAVITY = 0.56;

export const rand = (m: { seed: number }) => {
  m.seed = (m.seed + 0x6d2b79f5) >>> 0;
  let t = m.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const tall = (b: Body) => LOOKS[b.id].height * (crouched(b) ? 0.6 : 1);
export const wide = (b: Body) => LOOKS[b.id].width;
export const crouched = (b: Body) =>
  b.act === 'crouch' || b.act === 'lowblock' || (b.act === 'attack' && (b.move === 'lowpunch' || b.move === 'sweep'));
const within = (b: Body, data: Move) => b.f >= data.startup && b.f < data.startup + data.active;
export const gap = (a: Body, b: Body) => Math.abs(a.x - b.x) - (wide(a) + wide(b)) / 2;
const clampX = (b: Body, x: number) => Math.min(STAGE_W - wide(b) / 2, Math.max(wide(b) / 2, x));

function body(id: FighterId, x: number, face: 1 | -1): Body {
  return { id, x, y: 0, vx: 0, vy: 0, face, hp: HP, act: 'idle', move: null, f: 0, stun: 0, connected: '', hits: 0, chain: 0, buffer: null, combo: 0, juggle: 0, airUsed: false, armour: 0, safe: 0, stood: 99, flash: 0, serial: 0, lock: 0, meter: 0, hold: 0 };
}

export function createMatch(fighters: [FighterId, FighterId], options: { seed?: number; humans?: [boolean, boolean]; wins?: [number, number]; easy?: boolean } = {}): Match {
  const wins = options.wins ? ([...options.wins] as [number, number]) : ([0, 0] as [number, number]);
  const m: Match = {
    bodies: [body(fighters[0], STAGE_W / 2 - 100, 1), body(fighters[1], STAGE_W / 2 + 100, -1)],
    shots: [], sparks: [], phase: 'intro', t: 0, clock: ROUND, round: wins[0] + wins[1] + 1, wins,
    taker: null, winner: null, humans: options.humans ?? [true, false], seed: options.seed ?? 1,
    frame: 0, stop: 0, cheer: 0, rang: false, combo: { seat: 0, count: 0, age: 999 }, cues: [], easy: !!options.easy,
  };
  return m;
}

function nextRound(m: Match) {
  const [a, b] = m.bodies;
  m.bodies = [body(a.id, STAGE_W / 2 - 100, 1), body(b.id, STAGE_W / 2 + 100, -1)];
  // The meter is kept from round to round.
  m.bodies[0].meter = a.meter;
  m.bodies[1].meter = b.meter;
  m.shots = [];
  m.sparks = [];
  m.phase = 'intro';
  m.t = 0;
  m.clock = ROUND;
  m.round++;
  m.taker = null;
  m.stop = 0;
  m.combo.age = 999;
}

const free = (b: Body) => b.act === 'idle' || b.act === 'walk' || b.act === 'back' || b.act === 'crouch' || b.act === 'block' || b.act === 'lowblock';
// Rising, but not yet off the ground: a special may still take over.
const prejump = (b: Body) => b.act === 'jump' && b.f < 4 && b.y === 0;

function set(b: Body, act: Act) {
  if (b.act !== act) b.f = 0;
  b.act = act;
  if (act !== 'attack') {
    b.move = null;
    b.armour = 0;
  }
}

function start(m: Match, seat: Seat, move: MoveId, toward: number) {
  const b = m.bodies[seat],
    other = m.bodies[1 - seat];
  const data = moveOf(b.id, move);
  // One flying thing each: no walls of them.
  if (data.special && FLIES.includes(data.special) && m.shots.some((s) => s.owner === seat)) return false;
  if (move === 'super' && b.meter < METER) return false;
  if (b.y === 0) {
    b.face = other.x >= b.x ? 1 : -1;
    b.vx = 0;
  }
  b.act = 'attack';
  b.move = move;
  b.f = 0;
  b.connected = '';
  b.hits = 0;
  b.buffer = null;
  b.serial++;
  // Holding back as you grab sends them over your shoulder.
  if (move === 'throw') b.vx = toward < 0 ? -1 : 0;
  b.armour = data.special === 'charge' ? 1 : 0;
  if (data.air) b.airUsed = true;
  if (move === 'super') {
    // Nothing interrupts the wind-up, and the fight holds its breath for it.
    b.meter = 0;
    b.safe = Math.max(b.safe, data.startup);
    m.stop = 30;
    m.cheer = 1;
  }
  if (data.special) m.cues.push(data.special === 'teleport' ? 'vanish' : 'special');
  else if (move !== 'throw') m.cues.push('swing');
  return true;
}

// Which move a press asks for, given the stance.
function wanted(b: Body, pad: Pad, toward: number): MoveId | null {
  if (pad.super && b.meter >= METER) return 'super';
  if (pad.grab || (pad.punch && pad.kick)) return 'throw';
  if (pad.special3) return 'special3';
  if (pad.special2) return 'special2';
  if (pad.special) return pad.down ? 'special3' : pad.up ? 'special2' : 'special1';
  const air = b.y > 0 || (b.act === 'jump' && !prejump(b));
  if (pad.punch) {
    if (air) return 'airpunch';
    if (pad.down) return toward > 0 ? 'uppercut' : 'lowpunch';
    return b.stood <= 9 ? 'uppercut' : 'punch';
  }
  if (pad.kick) return air ? 'airkick' : pad.down ? 'sweep' : 'kick';
  return null;
}

// Keep a press until it can be used. SUPER! is a big red button that must never look
// broken, so it waits about a second and a half and nothing else pushes it out.
function remember(b: Body, move: MoveId, toward: number, age: number): void {
  if (move === 'super') b.buffer = { move, age: -80, toward };
  else if (b.buffer?.move !== 'super') b.buffer = { move, age, toward };
}

// May this move start now? Free, or cancelling a blow that has just landed.
function may(b: Body, move: MoveId): boolean {
  const data = moveOf(b.id, move);
  if (data.air) return b.act === 'jump' && !prejump(b) && !b.airUsed;
  if (free(b) || prejump(b)) return true;
  if (b.act !== 'attack' || !b.move || b.y > 0) return false;
  const current = moveOf(b.id, b.move);
  // A swipe or a second button a moment late still counts.
  if (b.f <= 8 && !b.connected && !current.special && (data.special || move === 'throw') && move !== b.move) return true;
  if (b.f < 5 && b.move === 'special1' && (move === 'special2' || move === 'special3')) return true;
  if (b.connected !== 'hit' || b.f < current.startup) return false;
  if (data.rank > current.rank && move !== 'throw') return true;
  return data.rank === current.rank && current.rank === 1 && b.chain < 2;
}

function attackInput(m: Match, seat: Seat, pad: Pad) {
  const b = m.bodies[seat],
    other = m.bodies[1 - seat];
  const toward = pad.x * (other.x >= b.x ? 1 : -1);
  let move = wanted(b, pad, toward);
  // Punch and kick pressed almost together are a throw.
  if (b.act === 'attack' && b.f < 5 && b.y === 0 && ((b.move === 'punch' && move === 'kick') || (b.move === 'kick' && move === 'punch'))) move = 'throw';
  // A swipe starts as a tap, so what it asks for waits out that punch or kick.
  if (move) remember(b, move, toward, pad.swiped ? -20 : 0);
  else if (b.buffer && ++b.buffer.age > 8) b.buffer = null;
  const ask = b.buffer?.move;
  if (!ask) return;
  // A press made on the ground turns into its air version once airborne, and back.
  const air = b.act === 'jump' && !prejump(b);
  const fitted: MoveId = air && (ask === 'punch' || ask === 'lowpunch' || ask === 'uppercut') ? 'airpunch' : air && (ask === 'kick' || ask === 'sweep') ? 'airkick' : ask;
  if (!may(b, fitted)) return;
  if (air && (fitted === 'special1' || fitted === 'special2' || fitted === 'special3' || fitted === 'super' || fitted === 'throw')) return;
  const repeat = b.act === 'attack' && !!b.move && b.connected === 'hit' && moveOf(b.id, fitted).rank === moveOf(b.id, b.move).rank;
  if (start(m, seat, fitted, b.buffer!.toward)) b.chain = repeat ? b.chain + 1 : 1;
}

// Is this body threatened now by the other's swing or by something flying?
export function threatened(m: Match, seat: Seat): Level | null {
  const b = m.bodies[seat],
    o = m.bodies[1 - seat];
  if (o.act === 'attack' && o.move && o.move !== 'throw') {
    const data = moveOf(o.id, o.move);
    // Nothing to guard against in a parry or a grab.
    const reach = data.special === 'parry' || data.special === 'grab' ? -999 : data.special === 'dash' || data.special === 'charge' || data.special === 'dive' || data.special === 'vault' ? 190 : data.reach;
    if (data.special !== 'teleport' && o.f < data.startup + data.active && gap(b, o) <= reach + 18) return data.level;
  }
  const shot = m.shots.find((s) => s.owner !== seat && s.kind !== 'honey' && s.kind !== 'cuckoo' && Math.abs(s.x - b.x) < 100 + s.w / 2 && (s.kind === 'stone' || Math.sign(b.x - s.x) !== -Math.sign(s.vx || s.face)));
  if (shot) return moveOf(m.bodies[shot.owner].id, shot.slot).level;
  return null;
}
type Level = 'mid' | 'low' | 'high';

function move(m: Match, seat: Seat, pad: Pad) {
  const b = m.bodies[seat],
    other = m.bodies[1 - seat],
    style = STYLES[b.id];
  if (free(b)) {
    b.face = other.x >= b.x ? 1 : -1;
    const toward = pad.x * b.face;
    // Holding away while something is coming guards, as it always has.
    const guard = pad.block || (toward < 0 && threatened(m, seat) !== null);
    if (pad.up && !guard) {
      set(b, 'jump');
      b.vx = pad.x * style.walk * 1.25;
      b.vy = 0;
      return;
    }
    if (guard) set(b, pad.down ? 'lowblock' : 'block');
    else if (pad.down) set(b, 'crouch');
    else if (toward) {
      set(b, toward > 0 ? 'walk' : 'back');
      b.x += pad.x * style.walk * (toward > 0 ? 1 : 0.8);
    } else set(b, 'idle');
  }
}

function advance(m: Match, seat: Seat) {
  const b = m.bodies[seat],
    other = m.bodies[1 - seat],
    style = STYLES[b.id];
  b.f++;
  if (b.flash > 0) b.flash--;
  if (b.safe > 0) b.safe--;
  b.stood = b.act === 'crouch' || b.act === 'lowblock' ? 0 : b.stood + 1;

  if (b.act === 'jump') {
    if (b.f === 4) {
      b.vy = style.jump;
      b.y = 0.1;
      m.cues.push('jump');
    }
    if (b.f > 4) {
      b.x += b.vx;
      b.y += b.vy;
      b.vy -= GRAVITY;
      if (b.y <= 0) land(m, b);
    }
  } else if (b.act === 'attack' && b.move) {
    attackMotion(m, seat);
  } else if (b.act === 'hurt' || b.act === 'blockstun') {
    b.x += b.vx;
    b.vx *= 0.82;
    if (--b.stun <= 0) {
      b.combo = 0;
      set(b, 'idle');
      b.safe = Math.max(b.safe, 4);
    }
  } else if (b.act === 'fall') {
    b.x += b.vx;
    b.y += b.vy;
    b.vy -= GRAVITY;
    if (b.y <= 0 && b.f > 1) {
      b.y = 0;
      b.vy = b.vx = 0;
      set(b, 'down');
      b.stun = 32;
      spark(m, 'dust', b.x, 6, b.face, 24);
      m.cues.push('thud');
    }
  } else if (b.act === 'down') {
    if (b.hp <= 0) return;
    if (--b.stun <= 0) {
      set(b, 'getup');
      b.stun = 20;
    }
  } else if (b.act === 'getup') {
    if (--b.stun <= 0) {
      set(b, 'idle');
      b.combo = b.juggle = 0;
      b.safe = 14;
    }
  } else if (b.act === 'throwing') {
    if (b.f === 22) {
      hurt(m, (1 - seat) as Seat, b.hold * style.power * STYLES[other.id].taken);
      other.act = 'fall';
      other.f = 0;
      const way = (b.vx < 0 ? -b.face : b.face) as 1 | -1;
      other.x = clampX(other, b.x + way * (wide(b) + wide(other)) * 0.55);
      other.y = 40;
      other.vx = way * 4.5;
      other.vy = 4;
      other.face = -way as 1 | -1;
      other.juggle = 9;
      other.combo = 1;
      other.flash = 8;
      spark(m, 'spark', other.x, 50, way, 16);
      m.cues.push('throw');
      m.cheer = 1;
    }
    if (b.f >= 36) {
      b.vx = 0;
      set(b, 'idle');
    }
  }
}

function land(m: Match, b: Body) {
  const data = b.act === 'attack' && b.move ? moveOf(b.id, b.move) : null;
  b.y = 0;
  b.vy = b.vx = 0;
  b.airUsed = false;
  spark(m, 'dust', b.x, 4, b.face, 18);
  m.cues.push('land');
  if (!data) set(b, 'idle');
  else b.f = data.startup + data.active; // a diving special now recovers
}

function attackMotion(m: Match, seat: Seat) {
  const b = m.bodies[seat],
    other = m.bodies[1 - seat];
  const data = moveOf(b.id, b.move!);
  const { startup, active, recovery } = data;
  const striking = b.f >= startup && b.f < startup + active;
  if (data.air && b.y > 0) {
    b.x += b.vx;
    b.y += b.vy;
    b.vy -= GRAVITY;
    if (b.y <= 0) land(m, b);
    return;
  }
  // On Easy a swing that would fall short steps in first.
  if (m.easy && m.humans[seat] && !data.special && b.move !== 'throw' && b.f <= startup && gap(b, other) > data.reach - 10 && gap(b, other) < 170) b.x += b.face * 6;
  switch (data.special) {
    case 'grab':
      if (b.f < startup && gap(b, other) > 8) b.x += b.face * 2.6;
      break;
    case 'flip':
      if (b.f === startup) {
        b.vy = 7.5;
        b.y = 0.1;
        b.vx = -b.face * 3.4;
        b.safe = Math.max(b.safe, 10);
      }
      if (b.y > 0) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy -= GRAVITY;
        if (b.y <= 0) land(m, b);
        return;
      }
      break;
    case 'rise':
      if (b.f === startup) {
        b.vy = 9;
        b.y = 0.1;
        b.vx = b.face * 1.6;
      }
      if (b.y > 0) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy -= GRAVITY;
        if (b.y <= 0) land(m, b);
        return;
      }
      break;
    case 'dive':
    case 'vault': {
      const rise = data.special === 'vault';
      if (b.f === startup) {
        b.vy = rise ? 13 : 9.5;
        b.y = 0.1;
        // A vault is aimed to come down on the other side of where they stand.
        b.vx = rise ? b.face * Math.min(6, Math.max(2, (Math.abs(other.x - b.x) + 20) / 46)) : b.face * 1.5;
      }
      if (b.y > 0) {
        if (!rise && b.f === startup + 18) {
          b.vx = b.face * 6.5;
          b.vy = -7;
        }
        b.x += b.vx;
        b.y += b.vy;
        b.vy -= GRAVITY * (!rise && b.f > startup + 18 ? 0.2 : 1);
        if (b.y <= 0) land(m, b);
        return;
      }
      break;
    }
    case 'dash':
      if (striking && !b.connected) b.x += b.face * 9;
      break;
    case 'charge':
      if (striking && !b.connected) b.x += b.face * 5.6;
      // The armour is for the rush only: once it has landed or run out, it is gone.
      if (b.connected || b.f >= startup + active) b.armour = 0;
      break;
    case 'spin':
      if (striking) b.x += b.face * 1.8;
      break;
    case 'teleport':
      if (b.f === startup) {
        const behind = other.x + b.face * ((wide(b) + wide(other)) / 2 + 26);
        const x = clampX(b, behind);
        // Cornered, the smoke leaves you where you are rather than inside them.
        if (Math.abs(x - behind) < 30) b.x = x;
        b.face = other.x >= b.x ? 1 : -1;
        spark(m, 'dust', b.x, 30, b.face, 20);
      }
      break;
    case 'projectile':
    case 'quake':
    case 'bees':
    case 'ice':
    case 'toll':
    case 'stone':
    case 'flame':
    case 'hook':
    case 'snare':
    case 'trap':
    case 'lob':
    case 'geyser':
    case 'stamp':
    case 'super':
      if (b.f === startup) launch(m, seat, data);
      break;
  }
  if (b.f >= startup + active + recovery) {
    b.chain = 0;
    set(b, 'idle');
  }
}

function launch(m: Match, seat: Seat, data: Move) {
  const b = m.bodies[seat],
    other = m.bodies[1 - seat];
  const h = LOOKS[b.id].height;
  const front = b.x + b.face * (wide(b) / 2 + 14);
  const add = (kind: Shot['kind'], more: Partial<Shot>) =>
    m.shots.push({ kind, owner: seat, slot: b.move!, x: front, y: h * 0.55, vx: 0, vy: 0, w: 30, h: 26, face: b.face, age: 0, life: 150, hits: 1, wait: 0, ...more });
  m.cues.push(data.special!);
  switch (data.special) {
    case 'projectile':
      add('flare', { vx: b.face * 5, y: h * 0.56 });
      break;
    case 'quake':
      add('quake', { vx: b.face * 4.6, y: 14, w: 44, h: 28, life: 90 });
      spark(m, 'dust', front, 4, b.face, 24);
      break;
    case 'bees':
      add('bees', { vx: b.face * 2.3, y: h * 0.55, w: 40, h: 36, life: 140 });
      break;
    case 'ice':
      add('ice', { vx: b.face * 3.8, y: 8, w: 44, h: 16, life: 130 });
      break;
    case 'toll':
      add('toll', { vx: b.face * 3.6, y: 36, w: 40, h: 72 });
      break;
    case 'stone':
      add('stone', { x: other.x, y: 330, vy: -7.5, w: 56, h: 56, life: 70 });
      break;
    case 'flame':
      add('chili', { x: front + b.face * 30, y: h * 0.62, w: 74, h: 42, life: data.active });
      break;
    case 'hook':
      add('line', { x: front, y: h * 0.55, w: 8, h: 14, life: 44 });
      break;
    case 'snare':
      add('honey', { x: clampX(b, front + b.face * 56), y: 7, w: 74, h: 14, life: 180 });
      break;
    case 'trap':
      add('cuckoo', { x: clampX(b, front + b.face * 84), y: 28, w: 52, h: 56, life: 140, wait: 36 });
      break;
    case 'lob':
      add('flapjack', { vx: b.face * 3.1, vy: 7.5, y: h * 0.8, w: 40, h: 22, life: 110 });
      break;
    case 'geyser':
      add('fish', { x: front + b.face * 48, y: 68, w: 54, h: 136, life: 18 });
      break;
    case 'stamp':
      for (const way of [1, -1] as const) add('stamp', { x: b.x + way * (wide(b) / 2 + 14), y: 13, vx: way * 4.4, w: 40, h: 26, face: way, life: 44 });
      break;
    case 'super':
      add('super', { vx: b.face * 4.2, y: 62, w: 92, h: 124, life: 130, hits: 3 });
      break;
  }
}

function spark(m: Match, kind: FxKind, x: number, y: number, face: 1 | -1, life: number) {
  m.sparks.push({ kind, x, y, face, age: 0, life });
}

const scale = (combo: number) => Math.max(0.4, 0.86 ** (combo - 1));

// Every loss of health passes here: Easy's help, and both meters. `floor` keeps a sliver.
function hurt(m: Match, to: Seat, amount: number, floor = 0, pays = true) {
  const b = m.bodies[to],
    other = m.bodies[1 - to];
  const solo = m.easy && m.humans[0] !== m.humans[1];
  const damage = Math.max(1, Math.round(amount * (solo ? (m.humans[to] ? EASY.taken : EASY.dealt) : 1)));
  const taken = Math.min(damage, Math.max(0, b.hp - floor));
  b.hp -= taken;
  const fill = (x: Body, seat: Seat, rate: number) => (x.meter = Math.min(METER, x.meter + Math.round(taken * rate * (solo && m.humans[seat] ? 3 : 1))));
  fill(b, to, 0.8);
  // A super does not pay for the next one.
  if (pays) fill(other, (1 - to) as Seat, 0.6);
}

// One blow arriving. Answers what became of it.
function strike(m: Match, to: Seat, data: Move, from: 1 | -1, at: { x: number; y: number }, byShot: boolean): 'hit' | 'block' | 'armour' | 'parry' {
  const b = m.bodies[to],
    other = m.bodies[1 - to];
  const attacker = STYLES[other.id];
  const pays = data.special !== 'super';
  const shutter = b.act === 'attack' && b.move ? moveOf(b.id, b.move) : null;
  if (shutter?.special === 'parry' && within(b, shutter) && b.face === -from) {
    spark(m, 'parry', b.x + b.face * 24, at.y, b.face, 20);
    m.cues.push('parry');
    m.stop = 10;
    b.safe = Math.max(b.safe, 12);
    b.connected = 'hit';
    // A blow is paid back to whoever threw it; a shot is only swallowed.
    if (!byShot) {
      hurt(m, (1 - to) as Seat, shutter.damage * STYLES[b.id].power * attacker.taken);
      set(other, 'fall');
      other.f = 0;
      other.vy = 6;
      other.vx = -from * 4;
      other.y = Math.max(other.y, 0.1);
      other.juggle = 9;
      other.flash = 8;
    }
    return 'parry';
  }
  const guardable = b.y === 0 && (b.act === 'block' || b.act === 'lowblock' || b.act === 'blockstun') && b.face === -from;
  const low = b.act === 'lowblock' || (b.act === 'blockstun' && b.lock === 1);
  if (guardable && (data.level === 'mid' || (data.level === 'low') === low)) {
    if (data.chip) hurt(m, to, data.damage * attacker.power * 0.15, 1, pays);
    b.lock = low ? 1 : 0;
    set(b, 'blockstun');
    b.f = 0;
    b.stun = data.blockstun;
    b.vx = from * data.push * 0.45;
    pushBack(m, to, byShot, data.push * 0.55);
    spark(m, 'guard', at.x, at.y, from, 12);
    m.cues.push('guard');
    m.stop = 4;
    return 'block';
  }
  if (b.armour > 0 && b.act === 'attack') {
    b.armour--;
    hurt(m, to, data.damage * attacker.power * STYLES[b.id].taken * 0.5, 1, pays);
    b.flash = 6;
    spark(m, 'guard', at.x, at.y, from, 12);
    m.cues.push('guard');
    return 'armour';
  }
  const struck = b.act === 'hurt' || b.act === 'fall';
  b.combo = struck ? b.combo + 1 : 1;
  hurt(m, to, data.damage * attacker.power * STYLES[b.id].taken * scale(b.combo), 0, pays);
  b.flash = 8;
  b.lock = 0;
  // No string goes on for ever.
  if (b.y > 0 || data.launch || data.knockdown || b.hp === 0 || b.act === 'fall' || b.combo >= 7) {
    b.juggle = b.act === 'fall' || b.y > 0 ? b.juggle + 1 : 0;
    set(b, 'fall');
    b.f = 0;
    b.vy = data.launch ?? (b.y > 0 ? 5 : 4.5);
    b.vx = from * (data.launch ? 1.6 : data.push * 0.4);
    b.y = Math.max(b.y, 0.1);
  } else {
    set(b, 'hurt');
    b.f = 0;
    b.stun = data.hitstun;
    // Short enough that the next blow of a string can still reach.
    b.vx = from * data.push * 0.55;
  }
  b.airUsed = false;
  // A tap on SUPER! outlives the blow that lands on it.
  if (b.buffer?.move !== 'super') b.buffer = null;
  pushBack(m, to, byShot, data.push * 0.4);
  spark(m, 'spark', at.x, at.y, from, 16);
  m.cues.push(data.damage >= 10 ? 'bighit' : 'hit');
  m.stop = data.damage >= 10 ? 8 : 5;
  m.combo = { seat: (1 - to) as Seat, count: b.combo, age: 0 };
  if (b.combo >= 3 || data.damage >= 12) m.cheer = 1;
  return 'hit';
}

// Cornered fighters cannot slide, so the one hitting them steps back instead.
function pushBack(m: Match, to: Seat, byShot: boolean, push: number) {
  const b = m.bodies[to],
    other = m.bodies[1 - to];
  if (byShot || other.y > 0) return;
  if (b.x <= wide(b) / 2 + 1 || b.x >= STAGE_W - wide(b) / 2 - 1) other.x += (other.x >= b.x ? 1 : -1) * push * 2.4;
}

const exposed = (b: Body) => b.safe === 0 && b.act !== 'down' && b.act !== 'getup' && b.act !== 'thrown' && b.act !== 'throwing' && !(b.act === 'fall' && b.juggle >= 3);
// The first frames of an uppercut and a rise slip under anything from the air.
function ducksAir(b: Body) {
  if (b.act !== 'attack' || !b.move) return false;
  if (b.move === 'uppercut') return b.f < 12;
  return moveOf(b.id, b.move).special === 'rise' && b.f < 14;
}

const overlap = (ax: number, ay: number, aw: number, ah: number, b: Body) =>
  Math.abs(ax - b.x) < (aw + wide(b)) / 2 && ay < b.y + tall(b) && ay + ah > b.y;

function melee(m: Match, seat: Seat) {
  const b = m.bodies[seat],
    other = m.bodies[1 - seat];
  if (b.act !== 'attack' || !b.move) return;
  const data = moveOf(b.id, b.move);
  const { startup, active, special } = data;
  if (b.f < startup || b.f >= startup + active) return;
  if (b.move === 'throw' || special === 'grab') return grab(m, seat);
  if (special && (FLIES.includes(special) || ['flame', 'hook', 'teleport', 'parry', 'super'].includes(special))) return;
  // The dive and the vault only hurt on the way down.
  if ((special === 'dive' && b.f < startup + 18) || (special === 'vault' && b.vy > 0)) return;
  const spins = special === 'spin';
  if (spins) {
    if ((b.f - startup) % 13 !== 0) return;
  } else if (b.connected) return;
  if (!exposed(other) || (b.y > 0 && ducksAir(other))) return;
  const h = LOOKS[b.id].height;
  const w = data.reach + 8 + (spins ? wide(b) : 0);
  const x = spins ? b.x + (b.face * data.reach) / 2 : b.x + b.face * (wide(b) / 2 - 8 + w / 2);
  const y = b.y + data.lo * h;
  if (!overlap(x, y, w, (data.hi - data.lo) * h, other)) return;
  const last = spins && b.f - startup >= 26;
  const result = strike(m, (1 - seat) as Seat, last ? { ...data, knockdown: true } : data, other.x >= b.x ? 1 : -1, { x: (b.x + other.x) / 2, y: y + 8 }, false);
  if (result === 'parry') return;
  if (result !== 'armour') b.connected = result;
  else b.connected = 'block';
  b.hits++;
}

function grab(m: Match, seat: Seat) {
  const b = m.bodies[seat],
    o = m.bodies[1 - seat];
  if (b.connected || !exposed(o) || o.y > 0 || o.act === 'jump' || o.act === 'hurt' || o.act === 'blockstun' || o.act === 'fall') return;
  const data = moveOf(b.id, b.move!);
  if (gap(b, o) > data.reach) return;
  // Two hands at once: both let go.
  if (b.move === 'throw' && o.act === 'attack' && o.move === 'throw' && o.f <= moveOf(o.id, 'throw').startup + 2) {
    for (const [s, x] of [[seat, b], [1 - seat, o]] as const) {
      set(x, 'blockstun');
      x.stun = 14;
      x.vx = (s === seat ? -b.face : b.face) * 6;
    }
    m.cues.push('guard');
    return;
  }
  b.connected = 'hit';
  b.hold = data.damage;
  // A hoist never tosses them backwards.
  if (b.move !== 'throw') b.vx = 0;
  set(b, 'throwing');
  b.f = 0;
  set(o, 'thrown');
  o.f = 0;
  o.face = -b.face as 1 | -1;
  o.x = clampX(o, b.x + b.face * (wide(b) + wide(o)) * 0.42);
  m.cues.push('grab');
}

function fly(m: Match) {
  for (const s of m.shots) {
    const owner = m.bodies[s.owner],
      other = m.bodies[1 - s.owner];
    const data = moveOf(owner.id, s.slot);
    s.age++;
    if (s.wait > 0) s.wait--;
    s.x += s.vx;
    s.y += s.vy;
    if (s.kind === 'flapjack') {
      s.vy -= 0.25;
      if (s.vy < 0 && s.y <= s.h / 2) {
        spark(m, 'dust', s.x, 4, s.face, 18);
        s.life = s.age;
      }
    }
    let left = s.x - s.w / 2,
      width = s.w;
    if (s.kind === 'line') {
      // The hook runs out and back from the hand; the line goes if its holder is struck.
      if (owner.act !== 'attack') s.age = s.life;
      s.w = Math.min(230, s.age < 20 ? s.age * 12 : Math.max(8, 230 - (s.age - 20) * 12));
      const hand = owner.x + owner.face * (wide(owner) / 2 + 8);
      s.x = hand + (owner.face * s.w) / 2;
      left = s.x - s.w / 2;
      width = s.w;
    }
    if (s.kind === 'stone' && s.y - s.h / 2 <= 0) {
      s.y = s.h / 2;
      s.vy = 0;
      if (s.hits > 0) {
        spark(m, 'dust', s.x, 6, s.face, 24);
        m.cues.push('thud');
        s.life = s.age + 8;
      }
    }
    if (s.hits > 0 && s.wait === 0 && exposed(other) && overlap(left + width / 2, s.y - s.h / 2, width, s.h, other)) {
      const from = (s.kind === 'stone' ? (other.x >= owner.x ? 1 : -1) : s.face) as 1 | -1;
      const result = strike(m, (1 - s.owner) as Seat, s.kind === 'super' && s.hits === 1 ? { ...data, knockdown: true } : data, from, { x: other.x - (from * wide(other)) / 2, y: Math.min(s.y, other.y + tall(other)) }, true);
      s.hits--;
      s.wait = 18;
      // Caught in the shutter: gone.
      if (result === 'parry') s.hits = 0;
      if (s.kind === 'line') {
        s.hits = 0;
        s.life = s.age + 6;
        if (result === 'hit' && other.y === 0) {
          // Reeled right up to the fisher's feet.
          other.x = clampX(other, owner.x + owner.face * ((wide(owner) + wide(other)) / 2 + 14));
          other.vx = 0;
          owner.connected = 'hit';
          // Time for a punch or a kick while they stagger, never for a second line.
          owner.f = Math.max(owner.f, data.startup + data.active + data.recovery - 16);
        }
      }
    }
    if (s.hits <= 0 && s.kind !== 'line' && s.kind !== 'stone' && s.kind !== 'chili') s.life = Math.min(s.life, s.age);
  }
  // Two flying things meeting cancel out.
  for (const a of m.shots)
    for (const b of m.shots)
      if (a.owner === 0 && b.owner === 1 && a.hits && b.hits && !PLACED.includes(a.kind) && !PLACED.includes(b.kind) && Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2) {
        // A super sweeps smaller things aside and carries on.
        if (a.kind !== 'super' || b.kind === 'super') a.life = a.age;
        if (b.kind !== 'super' || a.kind === 'super') b.life = b.age;
        spark(m, 'guard', (a.x + b.x) / 2, (a.y + b.y) / 2, 1, 16);
        m.cues.push('guard');
      }
  m.shots = m.shots.filter((s) => s.age < s.life && s.x > -80 && s.x < STAGE_W + 80);
}
// Bodies keep apart on the ground, stay on the stage and stay on one screen.
function settle(m: Match, before: [number, number]) {
  const [a, b] = m.bodies;
  for (const x of m.bodies) x.x = clampX(x, x.x);
  if (Math.abs(a.x - b.x) > APART) {
    const moved = [Math.abs(a.x - before[0]), Math.abs(b.x - before[1])];
    const total = moved[0] + moved[1] || 1;
    const over = Math.abs(a.x - b.x) - APART,
      dir = Math.sign(b.x - a.x);
    a.x += dir * over * (moved[0] / total);
    b.x -= dir * over * (moved[1] / total);
  }
  const held = (x: Body) => x.act === 'thrown' || x.act === 'throwing' || x.act === 'down';
  if (held(a) || held(b)) return;
  const need = (wide(a) + wide(b)) / 2 - 2;
  const apart = Math.abs(a.x - b.x);
  // Passing overhead is how you cross up, so only bodies at much the same height push.
  if (apart < need && Math.abs(a.y - b.y) < Math.min(tall(a), tall(b)) * 0.7) {
    const dir = a.x === b.x ? (a.face === 1 ? 1 : -1) : Math.sign(b.x - a.x);
    const give = (need - apart) / 2;
    a.x = clampX(a, a.x - dir * give);
    b.x = clampX(b, b.x + dir * give);
    const left = need - Math.abs(a.x - b.x);
    if (left > 0) {
      // One is against the wall: the other takes all of it.
      if (a.x === clampX(a, a.x - dir * left)) a.x -= dir * left;
      else b.x = clampX(b, b.x + dir * left);
    }
  }
}

function age(m: Match) {
  for (const s of m.sparks) s.age++;
  m.sparks = m.sparks.filter((s) => s.age < s.life);
  m.combo.age++;
  m.cheer = Math.max(0, m.cheer - 0.012);
}

function endRound(m: Match, taker: Seat | null) {
  m.taker = taker;
  m.phase = 'over';
  m.t = 0;
  if (taker !== null) m.wins[taker]++;
  // Endless draws go to the far chair.
  else if (m.round >= 5) m.wins[(m.taker = 1)]++;
  m.cues.push(m.bodies.some((b) => b.hp <= 0) ? 'ko' : 'time');
  m.cheer = 1;
  if (m.taker !== null && m.wins[m.taker] >= NEEDED) m.winner = m.taker;
}

// Attacking still counts for the computer during the flourish: any attack button.
const pressed = (p: Pad) => p.punch || p.kick || p.special || p.special2 || p.special3 || p.super || p.grab;

export function step(m: Match, pads: [Pad, Pad]) {
  m.cues = [];
  m.frame++;
  if (m.phase === 'done') return;
  m.t++;
  if (m.phase === 'intro') {
    if (m.t === 1) m.cues.push('round');
    if (m.t === 60) m.cues.push('fight');
    if (m.t >= INTRO) {
      m.phase = 'fight';
      m.t = 0;
    }
    return age(m);
  }
  if (m.phase !== 'fight') return epilogue(m, pads);
  if (m.stop > 0) {
    m.stop--;
    // Presses made while the blow lands are not lost.
    for (const seat of [0, 1] as const) {
      const b = m.bodies[seat];
      const toward = pads[seat].x * b.face;
      const ask = wanted(b, pads[seat], toward);
      if (ask) remember(b, ask, toward, 0);
    }
    return;
  }
  const before: [number, number] = [m.bodies[0].x, m.bodies[1].x];
  for (const seat of [0, 1] as const) attackInput(m, seat, pads[seat]);
  for (const seat of [0, 1] as const) move(m, seat, pads[seat]);
  for (const seat of [0, 1] as const) advance(m, seat);
  settle(m, before);
  // Blows are judged from a random side first, so neither chair wins the ties.
  const first = (rand(m) < 0.5 ? 0 : 1) as Seat;
  melee(m, first);
  melee(m, (1 - first) as Seat);
  fly(m);
  age(m);
  m.clock--;
  const [a, b] = m.bodies;
  if (a.hp <= 0 || b.hp <= 0) endRound(m, a.hp <= 0 && b.hp <= 0 ? null : a.hp <= 0 ? 1 : 0);
  else if (m.clock <= 0) endRound(m, a.hp === b.hp ? null : a.hp > b.hp ? 0 : 1);
}

// After a round: bodies finish falling, then the next round or the great bell.
function epilogue(m: Match, pads: [Pad, Pad]) {
  m.stop = 0;
  const taker = m.taker;
  for (const seat of [0, 1] as const) {
    const b = m.bodies[seat];
    const lost = taker !== null && seat !== taker;
    if (b.act === 'thrown') {
      b.act = 'fall';
      b.vy = 3;
      b.y = 20;
    }
    if (b.act === 'fall' || (b.act === 'jump' && b.y > 0) || (b.act === 'attack' && b.y > 0) || b.act === 'hurt' || b.act === 'blockstun' || b.act === 'down' || b.act === 'getup') advance(m, seat);
    else if (b.act === 'attack' || b.act === 'throwing') set(b, 'idle');
    else b.f++;
    if (b.flash > 0) b.flash--;
    if (b.y === 0 && b.act !== 'down' && b.act !== 'fall' && b.act !== 'getup' && b.act !== 'dizzy' && b.act !== 'win') {
      if (!lost && m.t > 30) set(b, 'win');
      else if (lost && m.winner === null && b.act !== 'hurt') set(b, 'idle');
    }
    b.x = clampX(b, b.x);
  }
  m.shots = [];
  age(m);
  if (m.phase === 'over') {
    if (m.winner !== null && m.t > 50) {
      const loser = m.bodies[1 - m.winner];
      if (loser.y === 0 && loser.act !== 'fall') {
        set(loser, 'dizzy');
        m.phase = 'finish';
        m.t = 0;
      }
    } else if (m.winner === null && m.t >= OVER) nextRound(m);
    return;
  }
  const winner = m.winner!;
  if (m.phase === 'finish') {
    const human = m.humans[winner];
    // A short breath first, so the last blow of the round does not ring it by accident.
    const ring = human ? m.t > 20 && pressed(pads[winner]) : m.t >= 40;
    if (ring) {
      m.rang = true;
      m.phase = 'bell';
      m.t = 0;
      m.cheer = 1;
      m.cues.push('finisher');
    } else if (m.t >= RING) {
      set(m.bodies[1 - winner], 'down');
      m.phase = 'bell';
      m.t = BELL - 40;
    }
    return;
  }
  const loser = m.bodies[1 - winner];
  if (m.rang && m.t === SHOW / 2) m.cues.push('bell');
  if (m.rang && m.t === 40) {
    set(loser, 'down');
    m.cues.push('thud');
    spark(m, 'dust', loser.x, 6, loser.face, 24);
  }
  m.cheer = Math.max(m.cheer, 0.7);
  if (m.t >= (m.rang ? SHOW : BELL)) m.phase = 'done';
}

// ---- What the art needs to see ----

export function poseOf(m: Match, seat: Seat): { pose: Pose; p: number } {
  const b = m.bodies[seat];
  if (m.phase === 'intro') return { pose: 'intro', p: Math.min(1, m.t / INTRO) };
  if (m.rang && (m.phase === 'bell' || m.phase === 'done')) return { pose: seat === m.winner ? 'finisher' : 'finished', p: m.phase === 'done' ? 1 : Math.min(1, m.t / SHOW) };
  switch (b.act) {
    case 'walk':
    case 'back':
      return { pose: b.act, p: (b.f % 36) / 36 };
    case 'jump':
      return { pose: 'jump', p: Math.min(1, b.f / ((2 * STYLES[b.id].jump) / GRAVITY + 4)) };
    case 'attack': {
      const d = moveOf(b.id, b.move!);
      const at = b.f < d.startup ? b.f / d.startup / 3 : b.f < d.startup + d.active ? 1 / 3 + (b.f - d.startup) / Math.max(1, d.active) / 3 : 2 / 3 + Math.min(1, (b.f - d.startup - d.active) / Math.max(1, d.recovery)) / 3;
      return { pose: b.move!, p: Math.min(1, at) };
    }
    case 'throwing':
      return { pose: 'throw', p: Math.min(1, b.f / 36) };
    case 'thrown':
      return { pose: 'thrown', p: Math.min(1, b.f / 22) };
    case 'hurt':
      return { pose: 'hurt', p: Math.min(1, b.f / Math.max(1, b.f + b.stun)) };
    case 'blockstun':
      return { pose: b.lock === 1 ? 'lowblock' : 'block', p: 1 };
    case 'fall':
      return { pose: 'fall', p: Math.min(1, b.f / 30) };
    case 'getup':
      return { pose: 'getup', p: Math.min(1, b.f / 20) };
    default:
      return { pose: b.act, p: Math.min(1, b.f / 30) };
  }
}

export function effects(m: Match): Fx[] {
  const t = m.frame / 60;
  const out: Fx[] = m.shots.map((s) => ({ kind: s.kind, x: s.x, y: s.y, w: s.w, h: s.h, face: s.face, p: Math.min(1, s.age / s.life), t, ...(s.kind === 'super' && { who: m.bodies[s.owner].id }), ...(s.kind === 'cuckoo' && { armed: s.wait === 0 }) }));
  for (const b of m.bodies)
    if (m.phase === 'fight' && b.act === 'attack' && b.move === 'super' && b.f < 2 && m.stop > 0) out.push({ kind: 'flash', who: b.id, x: b.x, y: LOOKS[b.id].height * 0.6, w: 150, h: 150, face: b.face, p: Math.max(0, 1 - m.stop / 30), t });
  for (const s of m.sparks) out.push({ kind: s.kind, x: s.x, y: s.y, w: 50, h: 50, face: s.face, p: s.age / s.life, t });
  if (m.phase === 'bell' && m.rang) {
    const winner = m.bodies[m.winner!],
      loser = m.bodies[1 - m.winner!];
    out.push({ kind: 'finisher', who: winner.id, from: winner.x, x: loser.x, y: LOOKS[loser.id].height / 2, w: 120, h: 160, face: winner.face, p: Math.min(1, m.t / SHOW), t });
  }
  // The great bell comes down over the second half, once the move has been seen.
  if (m.phase === 'bell' && m.rang && m.t >= SHOW / 2) out.push({ kind: 'bell', x: (m.bodies[0].x + m.bodies[1].x) / 2, y: 180, w: 160, h: 180, face: 1, p: Math.min(1, (m.t - SHOW / 2) / (SHOW / 2)), t });
  return out;
}
