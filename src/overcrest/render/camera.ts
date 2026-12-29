// Where the picture is taken from: a chase camera with some give in it, and a slow flight for the menus.
import type { Race } from '../contract';
import type { Land } from './land';
import { clamp, ease, mix, smooth, type V3 } from './math';

export interface Pose { eye: V3; to: V3; up: V3; fov: number }
/** Taller screens see further up and down, never less than a road's width across. */
const lens = (aspect: number, wide: number) => 2 * Math.atan(Math.tan(0.5) * wide * Math.max(1, Math.sqrt(1.32 / aspect)));

export interface Player { s: number; x: number; y: number; speed: number; yaw: number }

export class Chase {
  private x = 0;
  private y = 0;
  private lookX = 0;
  private wide = 1;
  private back = 0;
  private lean = 0;
  private slide = 0;
  private orbit = 0;
  private fresh = true;

  reset() {
    this.fresh = true;
    this.orbit = 0;
  }
  follow(land: Land, race: Race, me: Player, dt: number, clock: number, aspect: number): Pose {
    const r = race.racers[0], here = land.spot(me.s), pace = clamp(me.speed / 62), boost = r.boost > 0 ? 1 : 0;
    const tall = clamp((1.15 - aspect) / 0.7);
    if (this.fresh) {
      this.x = this.lookX = me.x;
      this.y = me.y;
      this.wide = 1;
      this.back = this.lean = this.slide = 0;
      this.fresh = false;
    }
    this.x = ease(this.x, me.x, 7.5, dt);
    this.lookX = ease(this.lookX, me.x, 11, dt);
    // Rises with a jump more slowly than the car, so the car climbs the screen and comes back down it.
    this.y = ease(this.y, me.y * 0.62, me.y > this.y ? 3.4 : 6, dt);
    this.wide = ease(this.wide, 1 + 0.18 * pace * pace + 0.15 * boost, boost ? 5 : 2.6, dt);
    this.back = ease(this.back, 0.9 * pace + 1.0 * boost + (r.wrecked > 0 ? 2.6 : 0) + (r.air ? 0.9 : 0), 3.2, dt);
    // Lean into the bend, but only a little: the horizon should tilt, not swing.
    this.lean = ease(this.lean, clamp(here.curve * me.speed * 0.07, -0.035, 0.035) + r.drift * 0.022, 3.4, dt);
    this.slide = ease(this.slide, r.wrecked > 0 || r.air ? 0 : clamp(me.yaw, -0.6, 0.6), 4, dt);

    let turn = this.slide * 0.3, far = mix(7.3, 8.6, tall) + this.back, high = mix(2.7, 3.55, tall) + this.back * 0.12, drop = 0;
    if (race.time < 0) {
      // While the lamps count down, swing round from the nose to the tail.
      const t = smooth(-2.9, -0.5, race.time);
      turn += (1 - t) * 2.5;
      far = mix(6.6, far, t);
      high = mix(1.25, high, t);
      drop = (1 - t) * 0.35;
    } else if (r.finished) {
      this.orbit = Math.min(2.35, this.orbit + dt * 0.5);
      turn += this.orbit;
      high -= Math.sin(this.orbit) * 0.7;
      far += 0.8;
    }
    const chase = Math.cos(turn), tail = me.s - far * chase, side = -Math.sin(turn) * far;
    const p = land.spot(tail);
    // Ride above the road behind, so crests roll under the camera and not through it.
    const floor = Math.max(p.y, mix(p.y, here.y, 0.45));
    const c = Math.cos(p.heading), n = Math.sin(p.heading), off = this.x * 0.9 + side;
    const eye: V3 = [p.x + c * off, floor + high + this.y, p.z + n * off];
    const ahead = land.spot(me.s + mix(7, 9, tall) * Math.max(chase, 0)), bend = land.spot(me.s + 26);
    const lx = this.lookX * 0.96;
    const to: V3 = [
      ahead.x + Math.cos(ahead.heading) * lx + (bend.x - ahead.x) * 0.1 * Math.max(chase, 0),
      mix(here.y, ahead.y, 0.6) + mix(1.25, 0.95, tall) - drop + this.y * 1.05,
      ahead.z + Math.sin(ahead.heading) * lx + (bend.z - ahead.z) * 0.1 * Math.max(chase, 0),
    ];
    const jolt = race.shake * race.shake, hum = pace * pace * 0.012 + boost * 0.018;
    const wob = (f: number, k: number) => Math.sin(clock * f + k) + Math.sin(clock * f * 1.7 + k * 2.3) * 0.6;
    eye[0] += wob(41, 1) * (jolt * 0.2 + hum);
    eye[1] += wob(47, 4) * (jolt * 0.17 + hum);
    to[1] += wob(53, 2) * jolt * 0.12;
    const roll = this.lean + wob(33, 7) * jolt * 0.018, h = p.heading;
    return { eye, to, up: [Math.cos(h) * Math.sin(roll), Math.cos(roll), Math.sin(h) * Math.sin(roll)], fov: lens(aspect, this.wide) };
  }
}

/** Behind the menus: a lazy pass along the road, dipping to go through the tunnels. */
export function flyover(land: Land, from: number, clock: number, aspect: number): Pose {
  const span = land.track.length - 160, s = 40 + ((((from - 40 + clock * 13) % span) + span) % span);
  let low = 0;
  for (const t of land.tunnels) low = Math.max(low, smooth(t.from - 90, t.from - 24, s) * (1 - smooth(t.to + 8, t.to + 90, s)));
  const sway = Math.sin(clock * 0.11), p = land.spot(s), q = land.spot(s + 46), up = mix(8.4 + Math.sin(clock * 0.07) * 2.6, 3.1, low);
  const x = mix(sway * 5.5, 0, low), y = -sway * 3 * (1 - low);
  return {
    eye: [p.x + Math.cos(p.heading) * x, p.y + up, p.z + Math.sin(p.heading) * x],
    to: [q.x + Math.cos(q.heading) * y, mix(q.y, p.y, 0.35) + mix(3.4, 2.4, low), q.z + Math.sin(q.heading) * y],
    up: [0, 1, 0],
    fov: lens(aspect, 1.02),
  };
}
