// Headless players for Thunderbell: lazy ones that lean on one thing, and a modest mixer.
import { ROSTER, type FighterId } from '../src/fighter/contract';
import { createBrain, think } from '../src/fighter/ai';
import { moveOf } from '../src/fighter/moves';
import { createMatch, gap, idlePad, METER, rand, step, threatened, type Match, type Pad, type Seat } from '../src/fighter/sim';

export type Bot = (m: Match, seat: Seat) => Pad;

const side = (m: Match, seat: Seat) => (m.bodies[1 - seat].x >= m.bodies[seat].x ? 1 : -1) as 1 | -1;
const free = (m: Match, seat: Seat) => ['idle', 'walk', 'back', 'crouch', 'block', 'lowblock'].includes(m.bodies[seat].act);

export const LAZY = ['nothing', 'stand block', 'crouch block', 'punch', 'kick', 'lowpunch', 'sweep', 'uppercut', 'throw', 'jumpkick', 'jumppunch', 'special1', 'special2', 'special3', 'super'] as const;
export type Lazy = (typeof LAZY)[number];

// One idea, repeated as fast as the game allows. `walks` also closes in between presses.
export function lazy(kind: Lazy, walks: boolean): Bot {
  let tick = 0;
  return (m, seat) => {
    const pad = idlePad();
    tick++;
    const me = m.bodies[seat],
      them = m.bodies[1 - seat];
    const ahead = side(m, seat);
    const d = gap(me, them);
    if (kind === 'nothing') return pad;
    if (kind === 'stand block' || kind === 'crouch block') {
      pad.block = true;
      pad.down = kind === 'crouch block';
      return pad;
    }
    if (kind === 'jumpkick' || kind === 'jumppunch') {
      if (me.y === 0 && free(m, seat)) {
        pad.up = true;
        pad.x = walks || d > 40 ? ahead : 0;
      } else if (me.y > 0 && me.vy < 3 && d < 70) pad[kind === 'jumpkick' ? 'kick' : 'punch'] = true;
      return pad;
    }
    const close = kind === 'throw' ? 18 : kind === 'special1' || kind === 'special2' || kind === 'special3' || kind === 'super' ? 0 : moveOf(me.id, kind).reach - 6;
    if (walks && close && d > close) {
      pad.x = ahead;
      return pad;
    }
    // A press every other frame: a real button cannot go down faster.
    if (tick % 2) return pad;
    if (kind === 'punch') pad.punch = true;
    else if (kind === 'kick') pad.kick = true;
    else if (kind === 'lowpunch') (pad.down = true), (pad.punch = true);
    else if (kind === 'sweep') (pad.down = true), (pad.kick = true);
    else if (kind === 'uppercut') (pad.down = true), (pad.x = ahead), (pad.punch = true);
    else if (kind === 'throw') pad.grab = true;
    else if (kind === 'special1') pad.special = true;
    else if (kind === 'special2') pad.special2 = true;
    else if (kind === 'special3') pad.special3 = true;
    else pad.super = true;
    return pad;
  };
}

// A newcomer who has read How to play: walks in, varies the blows, guards some of
// what they see, a quarter of a second late, and sometimes follows a hit with a kick.
export function mixer(seed: number): Bot {
  const own = { seed: seed * 977 + 13 };
  let wait = 0,
    hold = 0,
    holdLow = false,
    noticed = -1,
    seenAt = 0,
    leap = false;
  return (m, seat) => {
    const pad = idlePad();
    const me = m.bodies[seat],
      them = m.bodies[1 - seat];
    const ahead = side(m, seat);
    const d = gap(me, them);
    const roll = () => rand(own);
    if (m.phase === 'finish') {
      pad.special = m.t % 10 === 0;
      return pad;
    }
    if (m.phase !== 'fight') return pad;
    if (me.act === 'attack' && me.connected === 'hit' && me.f % 6 === 0) {
      if (me.move === 'punch' || me.move === 'lowpunch') pad.kick = roll() < 0.6;
      else if (me.move === 'kick') pad.special = roll() < 0.3;
      return pad;
    }
    if (me.y > 0) {
      if (leap && me.vy < 3 && d < 62) (pad.kick = true), (leap = false);
      return pad;
    }
    if (them.serial !== noticed && them.act === 'attack') (noticed = them.serial), (seenAt = m.frame);
    const threat = threatened(m, seat);
    if (threat && m.frame - seenAt === 15 && roll() < 0.6) (hold = 22), (holdLow = threat === 'low');
    if (hold > 0) {
      hold--;
      pad.block = true;
      pad.down = holdLow;
      return pad;
    }
    if (!free(m, seat)) return pad;
    if (me.meter >= METER && d < 200 && them.y === 0) return (pad.super = true), pad;
    if (wait > 0) {
      wait--;
      if (d > 45) pad.x = ahead;
      return pad;
    }
    if (d > 110) {
      pad.x = ahead;
      return pad;
    }
    const r = roll();
    wait = 8 + Math.floor(roll() * 20);
    if (d > 58) {
      if (r < 0.2) (pad.up = true), (pad.x = ahead), (leap = true);
      else if (r < 0.32) pad.special = true;
      else (pad.x = ahead), (wait = 0);
    } else if (r < 0.22) pad.punch = true;
    else if (r < 0.44) pad.kick = true;
    else if (r < 0.58) (pad.down = true), (pad.kick = true);
    else if (r < 0.66) (pad.down = true), (pad.punch = true);
    else if (r < 0.78) {
      if (d <= 20) pad.grab = true;
      else (pad.x = ahead), (wait = 0);
    } else if (r < 0.86) (pad.up = true), (pad.x = ahead), (leap = true);
    else if (r < 0.9) pad.special2 = true;
    else if (r < 0.95) pad.special3 = true;
    else pad.special = true;
    return pad;
  };
}

export function play(fighters: [FighterId, FighterId], level: number, seed: number, bot: Bot, easy = false) {
  const m = createMatch(fighters, { seed, humans: [true, false], easy });
  const brain = createBrain(1, level, seed * 31 + 5, easy);
  for (let i = 0; i < 60 * 60 * 7 && m.phase !== 'done'; i++) step(m, [bot(m, 0), think(m, brain)]);
  return m;
}
export const foe = (me: FighterId, seed: number): FighterId => {
  const others = ROSTER.filter((id) => id !== me);
  return others[seed % others.length];
};

// A small child: decides something only about once a second, often the wrong thing,
// never guards, presses one button at a time, and takes a while to find SUPER!.
export function clumsy(seed: number): Bot {
  const own = { seed: seed * 353 + 11 };
  let left = 0,
    pressAt = -1,
    way: -1 | 0 | 1 = 0,
    button: 'punch' | 'kick' | 'special' | 'up' | 'super' | null = null;
  return (m, seat) => {
    const pad = idlePad();
    const roll = () => rand(own);
    if (m.phase === 'finish') {
      pad.punch = m.t === 120; // two seconds to find the big button
      return pad;
    }
    if (m.phase !== 'fight') return pad;
    if (left-- <= 0) {
      left = 45 + Math.floor(roll() * 45);
      pressAt = left - 20 - Math.floor(roll() * 20);
      const toward = side(m, seat);
      const r = roll();
      way = r < 0.55 ? toward : r < 0.67 ? (-toward as -1 | 1) : 0;
      const b = roll();
      button = b < 0.3 ? 'punch' : b < 0.55 ? 'kick' : b < 0.7 ? 'special' : b < 0.76 ? 'up' : null;
      if (m.bodies[seat].meter >= METER && roll() < 0.4) button = 'super';
    }
    pad.x = way;
    if (left === pressAt && button) pad[button] = true;
    return pad;
  };
}

// Up the whole ladder, meeting each rival again until beaten: the tries each fight took.
export function climb(me: FighterId, seed: number, bot: (seed: number) => Bot, easy: boolean, most = 12) {
  const order = ROSTER.filter((id) => id !== me);
  const tries: number[] = [];
  for (let rung = 0; rung < 7; rung++) {
    let n = 1;
    for (; n <= most; n++) {
      const s = seed * 1000 + rung * 50 + n;
      if (play([me, order[rung] ?? 'warden'], rung, s, bot(s), easy).winner === 0) break;
    }
    tries.push(n);
  }
  return tries;
}
