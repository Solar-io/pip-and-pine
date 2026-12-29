// Where each truck's body, wheels and axles are this instant. The race core knows a point,
// a height and a flip angle; the springs, lean, wheelspin and tumbles are all made up here.
import { clamp, wrapAngle, type Track, type Truck } from '../../trucks';
import { ease, identity, move, turn, type Mat } from './math';
import { TRUCK_BONES, WHEEL } from './truck';

export interface At {
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
}
export const poseOf = (t: Truck): At => ({ x: t.x, y: t.y, z: t.z, heading: t.heading, pitch: t.pitch });
export function between(a: At, b: At, k: number): At {
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    z: a.z + (b.z - a.z) * k,
    heading: a.heading + wrapAngle(b.heading - a.heading) * k,
    // A landing resets the flip; don't spin back through it.
    pitch: Math.abs(b.pitch - a.pitch) > 1 ? b.pitch : a.pitch + (b.pitch - a.pitch) * k,
  };
}

/** Which way each crushable car is parked: across the lane, never quite the same. */
export const parked = (track: Track, i: number) => {
  const o = track.obstacles[i];
  return ((o.x * 7.3 + o.y * 3.1) % 3) + i * 0.7;
};
/** Height of whatever is under a wheel: a jump from either side, or a car on its way down. */
export function footing(track: Track, x: number, y: number, flat: ArrayLike<number>): number {
  let h = 0;
  for (const r of track.ramps) {
    const c = Math.cos(r.angle),
      s = Math.sin(r.angle);
    const u = (x - r.x) * c + (y - r.y) * s,
      w = (y - r.y) * c - (x - r.x) * s;
    const back = r.back ?? 0,
      top = r.top ?? 0;
    if (u < 0 || u > r.length + top + back || Math.abs(w) > r.width / 2) continue;
    h = Math.max(h, r.height * (u <= r.length ? u / r.length : u <= r.length + top ? 1 : 1 - (u - r.length - top) / back));
  }
  for (let i = 0; i < track.obstacles.length; i++) {
    const o = track.obstacles[i];
    const dx = x - o.x,
      dy = y - o.y;
    if (dx * dx + dy * dy > 9) continue;
    const a = parked(track, i);
    const u = Math.abs(dx * Math.cos(a) + dy * Math.sin(a)),
      w = Math.abs(dy * Math.cos(a) - dx * Math.sin(a));
    const edge = Math.min(1, Math.max(0, (2.5 - u) / 0.7), Math.max(0, (1.45 - w) / 0.6));
    if (edge > 0) h = Math.max(h, edge * (0.86 - 0.34 * flat[i]));
  }
  return h;
}

export interface Rig {
  bones: Float32Array;
  flash: number;
  spin: number; // wheels
  reach: number[]; // each wheel below or above its rest
  pitch: number; // the slope the chassis sits on
  carry: number; // flip left over from a crooked landing
  roll: number;
  squat: number;
  steer: number;
  tumble: number; // 1 down to 0 through a barrel roll
  way: number; // which way it tumbles
  rolls: number; // how many times over
  lift: number; // extra height from what is under the wheels
  speed: number;
  heading: number;
  last: number; // flip angle last frame
}
export const createRig = (): Rig => ({
  bones: new Float32Array(16 * TRUCK_BONES),
  flash: 0,
  spin: 0,
  reach: [0, 0, 0, 0],
  pitch: 0,
  carry: 0,
  roll: 0,
  squat: 0,
  steer: 0,
  tumble: 0,
  way: 1,
  rolls: 1,
  lift: 0,
  speed: 0,
  heading: 0,
  last: 0,
});

const base = identity(),
  body = identity(),
  piece = identity();
const wheels = [
  [WHEEL.x, -WHEEL.z],
  [WHEEL.x, WHEEL.z],
  [-WHEEL.x, -WHEEL.z],
  [-WHEEL.x, WHEEL.z],
] as const;
const put = (rig: Rig, bone: number, m: Mat) => rig.bones.set(m, bone * 16);
const ground = [0, 0, 0, 0];

export function pose(rig: Rig, t: Truck, at: At, track: Track, flat: ArrayLike<number>, dt: number) {
  const c = Math.cos(at.heading),
    s = Math.sin(at.heading);
  const forward = t.vx * c + t.vy * s,
    sideways = t.vy * c - t.vx * s;
  const yaw = dt > 0 ? clamp(wrapAngle(at.heading - rig.heading) / dt, -5, 5) : 0;
  const push = dt > 0 ? clamp((forward - rig.speed) / dt, -40, 40) : 0;
  rig.heading = at.heading;
  rig.speed = forward;

  // Feet on whatever is there; legs hang in the air.
  let high = 0,
    front = 0,
    rear = 0;
  wheels.forEach(([wx, wz], i) => {
    const h = footing(track, at.x + c * wx - s * wz, at.y + s * wx + c * wz, flat);
    ground[i] = h;
    high += h / 4;
    if (i < 2) front += h / 2;
    else rear += h / 2;
  });
  const flying = t.air;
  const rise = flying ? 0 : Math.max(0, high - at.z);
  rig.lift += (rise - rig.lift) * ease(flying ? 6 : 22, dt);
  const slope = flying ? Math.atan2(t.vz, Math.max(10, Math.abs(forward))) * 0.55 : Math.atan2(front - rear, WHEEL.x * 2);
  rig.pitch += (slope - rig.pitch) * ease(flying ? 5 : 20, dt);

  // A flip that ended on its nose is not forgotten the moment it lands.
  if (!flying && rig.last && !at.pitch) rig.carry = wrapAngle(rig.last);
  rig.last = at.pitch;
  rig.carry *= 1 - ease(5.5, dt);
  if (rig.tumble > 0) rig.tumble = Math.max(0, rig.tumble - dt / (0.75 + rig.rolls * 0.4));

  const grip = flying ? 0 : 1;
  const want = clamp((yaw * forward) / 70, -0.22, 0.22) * -grip - clamp(sideways * 0.012, -0.14, 0.14) * grip;
  rig.roll += (want - rig.roll) * ease(8, dt);
  const wheelie = flying ? 0 : clamp(push * 0.0075, -0.12, 0.2) + (t.boost > 0 && forward > 5 ? 0.05 : 0);
  rig.squat += (wheelie - rig.squat) * ease(9, dt);
  const slip = forward > 4 ? Math.atan2(sideways, forward) : 0;
  const lock = clamp(t.drifting ? slip * 1.2 : yaw * 0.24, -0.6, 0.6);
  rig.steer += (lock - rig.steer) * ease(14, dt);
  rig.spin = (rig.spin + (forward / WHEEL.r) * dt * (t.drifting ? 1.5 : 1)) % (Math.PI * 2);
  rig.flash = Math.max(0, rig.flash - dt * 5);

  const over = 1 - rig.tumble;
  const roll = rig.tumble > 0 ? rig.way * Math.PI * 2 * rig.rolls * (over * over * (3 - 2 * over)) : 0;
  const hop = rig.tumble > 0 ? Math.sin(over * Math.PI) * 2.1 : 0;

  const mid = 1.35;
  identity(base);
  move(base, at.x, at.z + rig.lift + hop + mid, at.y);
  turn(base, 'y', -at.heading);
  turn(base, 'z', rig.pitch + at.pitch + rig.carry);
  if (roll) turn(base, 'x', roll);
  move(base, 0, -mid, 0);

  // Wheels: up to the ground they stand on, eased like a spring with a stop at each end.
  const plane = (wx: number) => at.z + rig.lift + Math.sin(rig.pitch) * wx;
  wheels.forEach(([wx], i) => {
    const target = flying || rig.tumble > 0 ? -0.36 : clamp(ground[i] - plane(wx), -0.36, 0.5);
    rig.reach[i] += (target - rig.reach[i]) * ease(flying ? 9 : 26, dt);
  });
  const jounce = clamp(t.squash, -1, 1) * -0.44;
  body.set(base);
  move(body, 0, clamp(jounce + (rig.reach[0] + rig.reach[1] + rig.reach[2] + rig.reach[3]) * 0.16, -0.42, 0.4), 0);
  move(body, 0, 1.1, 0);
  turn(body, 'x', rig.roll);
  turn(body, 'z', rig.squat);
  move(body, 0, -1.1, 0);
  put(rig, 0, body);
  wheels.forEach(([wx, wz], i) => {
    piece.set(base);
    move(piece, wx, WHEEL.r + rig.reach[i], wz);
    turn(piece, 'y', i < 2 ? -rig.steer : rig.steer * 0.35);
    turn(piece, 'z', -rig.spin);
    put(rig, 1 + i, piece);
  });
  for (const [axle, a] of [
    [5, 0],
    [6, 2],
  ]) {
    piece.set(base);
    move(piece, wheels[a][0], WHEEL.r + (rig.reach[a] + rig.reach[a + 1]) / 2, 0);
    turn(piece, 'x', Math.atan2(rig.reach[a] - rig.reach[a + 1], WHEEL.z * 2));
    put(rig, axle, piece);
  }
}
