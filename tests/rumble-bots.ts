// Stand-in players for Rumble Bowl, from doing nothing to driving properly.
import { idle, wrapAngle, type Input } from '../src/trucks';
import { chance } from '../src/rumble/rivals';
import { ahead, cutPoint, fireAt, hazardAt, mouth, onCut } from '../src/rumble/tracks';
import { ME, type Event } from '../src/rumble/career';
import { done, hang, placeOf, startHeat, tick, trackOf, type Heat } from '../src/rumble/race';

export type Driver = (event: Event, heat: Heat, n: number) => Input;
export interface Skill {
  delay: number; // ticks between looking and doing
  wobble: number; // how badly the thumb aims
  late: number; // lifts off this late for a bend, 0 to 1
  slide?: boolean;
  nitro?: boolean;
  flip?: boolean;
  line?: number; // how much of the inside line is used
  eye?: number; // how many of the hazards are seen coming, 0 to 1
  cut?: boolean; // takes the side road
}

export const lazy: Record<string, Driver> = {
  nothing: () => ({ ...idle, gas: true }), // the game holds the gas for you
  mash: () => ({ ...idle, gas: true, nitro: true }),
  'nitro and slide': () => ({ ...idle, gas: true, nitro: true, brake: true }),
  'always left': () => ({ ...idle, gas: true, nitro: true, steer: -1 }),
  weave: (_e, _h, n) => ({ ...idle, gas: true, nitro: true, brake: n % 60 < 20, steer: Math.sin(n / 25) }),
  'tap left and right': (_e, _h, n) => ({ ...idle, gas: true, nitro: true, steer: n % 60 < 30 ? -1 : 1 }),
  'tap slide': (_e, _h, n) => ({ ...idle, gas: true, nitro: true, brake: n % 40 < 8 }),
  'tap nitro': (_e, _h, n) => ({ ...idle, gas: true, nitro: n % 30 < 15 }),
};

/** Steers for a point ahead, like a person with a thumb: late, and not quite straight. */
export function person(skill: Skill, seed = 1): Driver {
  let noise = seed;
  const random = () => (noise = (noise * 16807) % 2147483647) / 2147483647;
  const waiting: Input[] = [];
  let drift = 0;
  let err = 0;
  return (event, heat, n) => {
    const track = trackOf(event);
    const me = heat.race.trucks[ME];
    const speed = Math.hypot(me.vx, me.vy);
    const reach = 7 + speed * 0.42;
    const side_ = onCut(track, me);
    const taking = skill.cut && !side_ ? mouth(track, me) : undefined;
    const near = side_ ? cutPoint(track, side_.cut, side_.run + reach) : taking ? cutPoint(track, taking.cut, reach - taking.into) : ahead(track, me, reach);
    const far = side_ ? cutPoint(track, side_.cut, side_.run + 16 + speed) : taking ? cutPoint(track, taking.cut, 16 + speed - taking.into) : ahead(track, me, 16 + speed);
    const bend = wrapAngle(far.angle - (side_ ? side_.angle : taking ? cutPoint(track, taking.cut, -taking.into).angle : ahead(track, me, 0).angle));
    if (n % 24 === 0) err = (random() * 2 - 1) * skill.wobble;
    let side = Math.max(-1, Math.min(1, bend)) * track.width * 0.25 * (skill.line ?? 0);
    if (side_ || taking) side *= 0.2;
    // Swerve round whatever was noticed. Positive `side` is to the left of the way ahead.
    const cos = Math.cos(near.angle),
      sin = Math.sin(near.angle);
    track.hazards.forEach((h, i) => {
      if (chance(i, seed, Math.floor(me.progress / track.length)) >= (skill.eye ?? 0)) return;
      if (h.kind === 'fire' && fireAt(h, heat.race.time + 0.6) === 0) return;
      const there = hazardAt(h, heat.race.time + Math.hypot(h.x - me.x, h.y - me.y) / Math.max(8, speed));
      const fore = (there.x - me.x) * cos + (there.y - me.y) * sin;
      if (fore < 1 || fore > 9 + speed * 0.75) return;
      const at = -((there.y - near.y) * cos - (there.x - near.x) * sin);
      const clear = h.r + 2.4;
      if (Math.abs(side - at) < clear) side = at > 0 ? at - clear : at + clear;
    });
    const room = (side_ ? side_.cut.width : taking ? taking.cut.width : track.width) / 2 - 2;
    side = Math.max(-room, Math.min(room, side));
    const aim = Math.atan2(near.y + Math.cos(near.angle) * side - me.y, near.x - Math.sin(near.angle) * side - me.x);
    let steer = Math.max(-1, Math.min(1, wrapAngle(aim - me.heading) * 2.6 + err));
    let brake = false;
    let nitro = false;
    if (me.air) {
      steer = 0;
      const left = hang(me);
      if (skill.flip) brake = me.pitch < Math.PI * 1.8 && (me.pitch > 0.1 || left > 1.08);
    } else {
      if (skill.slide && !me.drifting && Math.abs(bend) > 0.65 && speed > 15 && Math.abs(steer) > 0.4) drift = 6;
      if (drift > 0) {
        drift--;
        brake = true;
      } else if (!me.drifting && Math.abs(bend) > 1.15 && speed > 20 + skill.late * 14) brake = true;
      if (me.drifting && Math.abs(bend) < 0.25) steer = 0;
      nitro = !!skill.nitro && Math.abs(bend) < 0.3 && me.nitro > 0.15;
    }
    waiting.push({ steer, gas: true, brake, nitro });
    return waiting.length > skill.delay ? waiting.shift()! : { ...idle, gas: true };
  };
}
export const people: Record<string, Skill> = {
  newcomer: { delay: 14, wobble: 0.5, late: 0.35, eye: 0.45 },
  steerer: { delay: 6, wobble: 0.12, late: 0.8, line: 0.5, eye: 0.7 }, // tidy, but never slides, boosts or flips
  regular: { delay: 8, wobble: 0.25, late: 0.6, slide: true, nitro: true, line: 0.4, eye: 0.75 },
  ace: { delay: 4, wobble: 0.06, late: 1, slide: true, nitro: true, flip: true, line: 0.8, eye: 0.95, cut: true },
};

export function play(event: Event, driver: Driver, upgrades = 0) {
  const heat = startHeat(event, { engine: upgrades, tyres: upgrades, shocks: upgrades, nitro: upgrades });
  let n = 0;
  while (!done(heat) && n < 60 * 240) tick(event, heat, driver(event, heat, n++));
  const me = heat.race.trucks[ME];
  return { place: me.finish === null ? 6 : placeOf(heat), finished: me.finish !== null, time: me.finish ?? heat.race.time, heat };
}
