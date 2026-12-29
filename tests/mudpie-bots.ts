// Scripted drivers for Mudpie Derby. They hold the same pad a person does and see no more of the track.
import { STEP, clamp, idle, onFork, pointAt, project, wrapAngle } from '../src/trucks';
import { type Pad, hands } from '../src/mudpie/drive';
import { alongFork } from '../src/mudpie/rivals';
import type { Circuit } from '../src/mudpie/tracks';
import { PRICES, buy, carryOn, initial, lineUp, parts, tick, track, type Mudpie } from '../src/mudpie/model';

export type Bot = (s: Mudpie) => Pad;
interface Style {
  look: number; // metres ahead of the nose
  lag: number; // reaction, in ticks
  wander: number; // how badly the thumb is aimed, in radians
  drift: number; // slides into bends sharper than this; Infinity never
  nitro: boolean;
  line: number; // 0 drives down the middle, 1 cuts to the inside
  dodge?: number; // how far ahead a rock or a slick is seen and steered round; 0 never
  wheel?: boolean;
  seed?: number; // another evening, another wobble
}
const bend = (on: Circuit, s: number, reach: number) => wrapAngle(pointAt(on, s + reach).angle - pointAt(on, s).angle);

export function driver({ look, lag, wander, drift, nitro, line, wheel, dodge = 0, seed = 0 }: Style): Bot {
  const late: Pad[] = [];
  let sliding = 0;
  return (s) => {
    const race = s.race!,
      on = track(s),
      t = race.trucks[0];
    const speed = Math.hypot(t.vx, t.vy);
    const ahead = t.s + look + speed * 0.3;
    const p = pointAt(on, ahead);
    const lean = clamp(bend(on, t.s, look + 14), -1, 1) * on.width * 0.3 * line;
    let side = lean,
      nearest = dodge;
    for (const h of on.hazards) {
      const ahead = (h.x - t.x) * Math.cos(t.heading) + (h.y - t.y) * Math.sin(t.heading),
        d = Math.hypot(h.x - t.x, h.y - t.y);
      if (h.kind === 'pad' || ahead < 0 || d > nearest) continue;
      const at = project(on, h, t.s, 30),
        dir = pointAt(on, at.s).angle;
      const its = (h.y - at.y) * Math.cos(dir) - (h.x - at.x) * Math.sin(dir),
        clear = h.r + 2.1;
      nearest = d;
      side = Math.abs(lean - its) < clear ? clamp(its + (its > 0 ? -clear : clear), -on.width / 2 + 1.6, on.width / 2 - 1.6) : lean;
    }
    let x = p.x - Math.sin(p.angle) * side,
      y = p.y + Math.cos(p.angle) * side;
    // Gone down a short cut, on purpose or not: anyone can see to follow it out.
    if (project(on, t, t.s).dist > on.width / 2 - 1.4)
      for (const fork of on.forks) {
        const q = onFork(fork, t);
        if (q.dist <= fork.width / 2) ({ x, y } = alongFork(fork.points, q.u + 0.25));
      }
    const aim = Math.atan2(y - t.y, x - t.x) + Math.sin(race.time * (1.7 + (seed % 5) * 0.11) + seed) * wander + Math.sin(race.time * 4.1 + 1 + seed * 2.3) * wander * 0.6;
    const corner = Math.abs(bend(on, t.s + 4, 16));
    if (corner > drift) sliding = 1;
    else if (corner < 0.25) sliding = 0;
    const pad: Pad = { ...hands(), drift: !!sliding, nitro: nitro && Math.abs(bend(on, t.s, 26)) < 0.25 && Math.abs(wrapAngle(aim - t.heading)) < 0.25 };
    if (wheel) pad.turn = clamp(wrapAngle(aim - t.heading) * 2.6, -1, 1);
    else pad.aim = aim;
    late.push(pad);
    return late.length > lag ? late.shift()! : hands();
  };
}
/** First evening: aims roughly down the middle, late, and forgets the other buttons. */
export const novice = (seed = 0) => driver({ seed, look: 7, lag: 14, wander: 0.24, drift: Infinity, nitro: false, line: 0, dodge: 9 });
export const learner = (seed = 0) => driver({ seed, look: 7, lag: 11, wander: 0.16, drift: 0.8, nitro: true, line: 0.4, dodge: 16 });
export const steady = (seed = 0) => driver({ seed, look: 6, lag: 7, wander: 0.08, drift: 0.62, nitro: true, line: 0.8, dodge: 20 });
export const expert = (seed = 0) => driver({ seed, look: 6, lag: 3, wander: 0.03, drift: 0.5, nitro: true, line: 1, dodge: 22 });
/** One trick: a quick, sure thumb that only ever points down the middle of the road, flat out with
 *  the bottle open. It never looks out for anything and never slides. */
export const railway = (seed = 0) => driver({ seed, look: 6, lag: 3, wander: 0.02, drift: Infinity, nitro: true, line: 0 });
export const asleep: Bot = () => hands();
export const heavyFoot: Bot = () => ({ ...hands(), gas: true, nitro: true });
export const leaner = (turn: number): Bot => () => ({ ...hands(), turn });
export const slider = (turn: number): Bot => () => ({ ...hands(), turn, drift: true, nitro: true });
export const pointer = (aim: number): Bot => () => ({ ...hands(), aim, nitro: true });

/** One race to its result. Returns your place; the outcome stays on the state. */
export function race(s: Mudpie, bot: Bot, seen?: (s: Mudpie) => void): number {
  lineUp(s);
  for (let i = 0; i < 60 * 240 && s.phase === 'race'; i++) {
    tick(s, s.count > 0 ? hands() : bot(s));
    seen?.(s);
  }
  if (s.phase === 'race') throw Error('The race never ended');
  return s.outcome!.order.indexOf(0) + 1;
}
export function shop(s: Mudpie, order: readonly (typeof parts)[number][] = ['tyres', 'engine', 'nitro', 'shocks']) {
  for (let more = true; more; ) {
    more = false;
    const next = [...order].sort((a, b) => s.upgrades[a] - s.upgrades[b])[0];
    if (s.upgrades[next] < PRICES.length && buy(s, next)) more = true;
  }
}
export function season(s: Mudpie, bot: (seed?: number) => Bot, spend = true, seed = 0) {
  for (let i = 0; i < 6; i++) {
    if (spend) shop(s);
    race(s, bot(seed * 6 + i));
    carryOn(s);
  }
  return s;
}
export { idle, initial, STEP };
