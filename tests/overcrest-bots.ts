// Drivers for the balance tests: each sees only what is on the screen.
import type { CarId, Pad } from '../src/overcrest/contract';
import { at } from '../src/overcrest/geometry';
import { TRACKS } from '../src/overcrest/tracks';
import { createRace, position, stars, step, type Sim } from '../src/overcrest/sim';
import { stock, type EventDef, type Levels } from '../src/overcrest/events';

export type Bot = (sim: Sim) => Pad;
const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const pad = (steer = 0, drift = false, nitro = false): Pad => ({ steer, drift, nitro });

export const idle: Bot = () => pad();
export const holdLeft: Bot = () => pad(-1);
export const holdRight: Bot = () => pad(1);

export interface Style { drift: boolean; nitro: boolean; lag?: number }
// A driver who reads the road: clears traffic, takes ramps, drifts bends, boosts.
export function driver({ drift = true, nitro = true, lag = 0 }: Partial<Style> = {}): Bot {
  const queue: Pad[] = [];
  return (sim) => {
    const p = sim.racers[0], track = TRACKS[sim.track];
    const here = at(track, p.s), soon = at(track, p.s + p.speed * 0.25);
    const half = here.width / 2;
    let target = 0;
    const ramp = track.ramps.find((r) => r.s > p.s && r.s - p.s < 110);
    if (ramp) target = ramp.x;
    if (sim.event.kind === 'takedown' || sim.event.kind === 'race') {
      const prey = sim.racers.slice(1).find((r) => !r.wrecked && r.s - p.s > -14 && r.s - p.s < (sim.event.kind === 'takedown' ? 60 : 6));
      if (prey && sim.event.kind === 'takedown') target = prey.x;
    }
    // Choose the clearest line near the one wanted.
    const blocked = (x: number) => sim.traffic.some((v) => {
      const ahead = v.s - p.s;
      return ahead > -4 && ahead < 8 + (p.speed - v.speed) * 1.2 && Math.abs(v.x - x) < 2.4;
    });
    if (blocked(target)) {
      const open = [0, -3.6, 3.6, -6.5, 6.5].filter((x) => !blocked(x)).sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0];
      if (open !== undefined) target = open;
    }
    target = Math.max(-half + 2, Math.min(half - 2, target));
    const curve = Math.abs(soon.curve) > Math.abs(here.curve) ? soon.curve : here.curve;
    const sliding = drift && !p.air && Math.abs(curve) > 0.0035 && p.speed > 18;
    const side = Math.sign(curve);
    const want = (target - p.x) * 2.2;
    let steer: number;
    if (sliding) {
      const push = sim.car.push * p.speed * p.speed * here.curve * 0.2;
      steer = clamp(((want + push) / sim.car.steer - 0.3 * (p.drift || side)) / 0.8);
      if (p.drift !== side) steer = side * Math.max(0.2, Math.abs(steer));
      else if (steer * side < -0.6) steer = -side * 0.6;
    } else steer = clamp((want + sim.car.push * p.speed * p.speed * here.curve) / sim.car.steer);
    let out = pad(steer, sliding, nitro && p.nitro > (p.boost ? 0 : 0.25));
    const beside = sim.event.kind === 'takedown' && sim.racers.slice(1).find((r) => !r.wrecked && Math.abs(r.s - p.s) < 4.4 && Math.abs(r.x - p.x) < 5);
    if (beside) out = pad(Math.sign(beside.x - p.x), sliding, nitro && p.nitro > 0.02);
    // and saves the nitro for when someone is close enough to feel it.
    else if (sim.event.kind === 'takedown' && p.nitro < 0.9) out = { ...out, nitro: false };
    if (p.air) {
      const spin = p.roll === 0 && drift && Math.abs(p.yaw) < 2 * Math.PI - 0.15 && (p.vy > 0 || Math.abs(p.yaw) > 1.5);
      out = pad(spin ? 1 : 0, spin, out.nitro);
    }
    if (!lag) return out;
    queue.push(out);
    return queue.length > lag ? queue.shift()! : pad();
  };
}

export function run(event: EventDef, bot: Bot, car: CarId, levels: Levels = stock(), seed = 7) {
  const sim = createRace(event, car, levels, seed);
  const seen = { near: 0, wrecks: 0, scrapes: 0, shoves: 0, contact: 0 };
  for (let i = 0; i < 60 * 240 && !sim.racers[0].finished; i++) {
    step(sim, bot(sim));
    for (const c of sim.cues) {
      if (c === 'wreck') seen.wrecks++;
      if (c === 'scrape') seen.scrapes++;
      if (c === 'shove') seen.shoves++;
    }
    const p = sim.racers[0];
    if (sim.time > 8 && sim.racers.slice(1).some((r) => Math.abs(r.s - p.s) < 6)) seen.contact++;
  }
  return { sim, stars: stars(sim), time: sim.racers[0].finished, place: position(sim), takedowns: sim.takedowns, score: sim.score, ...seen };
}

// A first-timer on a phone: sees late, steers in coarse jerks with a wobble,
// remembers to drift for only some bends, and leans on the nitro button.
export function casual(seed: number): Bot {
  let state = seed * 2654435761 >>> 0;
  const chance = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const queue: Pad[] = [];
  let wobble = 0, held = 0, tick = 0, bend = 0, drifts = false, seen = 0;
  return (sim) => {
    const p = sim.racers[0], here = at(TRACKS[sim.track], p.s);
    if (tick++ % 24 === 0) wobble = (chance() - 0.5) * 1.1;
    const side = Math.abs(here.curve) > 0.0035 ? Math.sign(here.curve) : 0;
    if (side !== bend) {
      bend = side;
      seen = 0;
      drifts = chance() < 0.5;
    }
    seen++;
    // In a stunt show even a beginner heads for the kickers.
    const ramp = sim.event.kind === 'stunt' && TRACKS[sim.track].ramps.find((r) => r.s > p.s && r.s - p.s < 90);
    let target = ramp ? ramp.x : 0;
    const near = sim.traffic.find((v) => v.s - p.s > 0 && v.s - p.s < 45 && Math.abs(v.x - p.x) < 2.6);
    if (near) target = near.x > 0 ? near.x - 4 : near.x + 4;
    // A thumb that is only ever all the way over, or centred.
    if (tick % 12 === 0) held = Math.round(clamp((target - p.x) / 3 + side * 0.15 + wobble));
    // Late: the thumb finds Drift well after the bend has begun.
    const drift = !!side && drifts && seen > 25;
    queue.push(pad(drift && !held ? side * 0.5 : held, drift, p.nitro > 0.02));
    return queue.length > 18 ? queue.shift()! : pad();
  };
}
export const mash: Bot = () => pad(0, false, true);
