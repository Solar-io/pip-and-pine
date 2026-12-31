// The picture. Reads the race and never writes to it; smoke, skids and the camera are its own.
import { CARS, shapeOf, STARTER } from './cars';
import type { MakeView, PlaceId, Race, Racer, View } from './contract';
import { Chase, flyover, type Pose } from './render/camera';
import { Engine, GRADES, type Shot } from './render/engine';
import { carFrame, local, type Car } from './render/fleet';
import { Puffs, SHAPE, type Quads } from './render/fx';
import type { GL } from './render/gl';
import type { Land } from './render/land';
import { clamp, ease, hash, lin, smooth, type V3 } from './render/math';
import type { Look } from './render/places';
import { LOOKS } from './render/places';
import { drawPolice } from './render/police';
import { World } from './render/world';

export { carPortrait } from './render/portrait';

const NITRO = '#3fd2ff', NITRO_LIGHT = lin('#4fd8ff', 1), SPARK = '#ffc25a';
const JUMP = { long: 11, high: 1.55 }, KICK = { long: 12, high: 2.5, low: 0.22 };

/** The simulation runs flat over ramps; this is the climb, and what is left of it past the lip. */
function lift(land: Land, s: number, x: number, flying: boolean) {
  let y = 0, pitch = 0, roll = 0;
  for (const r of land.track.ramps) {
    const d = s - r.s;
    if (d < -12.5 || d > 32 || Math.abs(x - r.x) > r.width / 2 + 1) continue;
    const { long, high } = r.kind === 'jump' ? JUMP : KICK, t = clamp(1 + d / long);
    let top = high, tilt = 0;
    if (r.kind === 'roll') {
      const { x: mid, w } = land.kick(r), u = clamp(((x - mid) * r.side) / w + 0.5);
      top = KICK.low + (KICK.high - KICK.low) * u ** 1.4;
      tilt = (r.side * ((KICK.high - KICK.low) * 1.4 * u ** 0.4)) / w;
    }
    const bend = r.kind === 'jump' ? 0.62 + 0.38 * t : 0.45 + 0.55 * t;
    if (d <= 0) {
      const edge = smooth(0, 0.12, t);
      y = top * t * bend;
      pitch = Math.atan((top / long) * (r.kind === 'jump' ? 0.62 + 0.76 * t : 0.45 + 1.1 * t)) * edge;
      roll = Math.atan(tilt * t * bend) * edge;
    } else if (flying) y = top * (1 - smooth(0, 26, d));
    else {
      y = Math.max(0, top + 0.14 * d - 0.0125 * d * d);
      pitch = y > 0 ? 0.14 - 0.018 * d : 0;
    }
  }
  return { y, pitch, roll };
}

interface Seen { spin: number; steer: number; lean: number; squat: number; air: boolean; wrecked: number; owed: number; speed: number; bump: number; turn: number }
interface Mark { a: V3; b: V3; c: V3; d: V3; age: number }

export const makeView: MakeView = (canvas) => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as GL | null;
  if (!gl) return null;
  let engine: Engine | undefined;
  try {
    engine = new Engine(gl);
  } catch (error) {
    console.warn('Overcrest: no picture.', error);
    return null;
  }
  const worlds: World[] = [];
  const chase = new Chase(), puffs = new Puffs();
  let seen: Seen[] = [], marks: Mark[] = [], tails: V3[][] = [], lost = false, gone = false;
  let race0: Race | undefined, last = 0, time = 0, vt = 0, still = 0, taken = 0, boost = 0, drift: (V3 | undefined)[] = [], fade = 0, shown: World | undefined;
  // Picture quality steps down when frames run late, and back up if that did not help.
  const pace = { grade: 0, sum: 0, count: 0, last: 0, before: 0, hold: 0, floor: 0 };

  const forget = () => {
    worlds.length = 0;
    shown = undefined;
    fade = 0;
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
  };
  const onBack = () => {
    if (gone) return;
    forget();
    try {
      engine = new Engine(gl);
      lost = false;
    } catch {
      // Still not ready; the next restore event tries again.
    }
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);

  function world(place: PlaceId) {
    let w = worlds.find((q) => q.id === place);
    if (w) worlds.splice(worlds.indexOf(w), 1);
    else w = new World(gl!, place);
    worlds.unshift(w);
    while (worlds.length > 2) worlds.pop()!.drop();
    return w;
  }
  function measure(now: number) {
    const gap = now - pace.last;
    pace.last = now;
    if (gap > 120 || gap <= 0) return; // a pause, or a tab coming back
    pace.sum += gap;
    if (++pace.count < 45) return;
    const mean = pace.sum / pace.count;
    pace.sum = pace.count = 0;
    if (pace.hold > 0) {
      pace.hold--;
      if (pace.before && mean > pace.before * 0.92) {
        // Slower for some other reason (a saver mode, say): give the sharpness back and leave it.
        pace.grade = Math.max(pace.floor, pace.grade - 1);
        pace.hold = 30;
      }
      pace.before = 0;
      return;
    }
    if (mean > 19.5 && pace.grade < GRADES.length - 1) {
      pace.before = mean;
      pace.grade++;
      pace.hold = 1;
    }
  }

  /** Whoever drives between the camera and you turns see-through until they are past. */
  function veil(cars: Car[], from: V3, much: number) {
    const [me] = cars, x = from[0] - me.frame[3], z = from[2] - me.frame[11], far = Math.hypot(x, z) || 1;
    for (const c of cars) {
      if (c === me) continue;
      const dx = c.frame[3] - me.frame[3], dz = c.frame[11] - me.frame[11], long = c.shape === 'truck' ? 2 : 0;
      const back = (dx * x + dz * z) / far + long, off = Math.abs(dx * z - dz * x) / far;
      const k = smooth(2, 4, back) * (1 - smooth(far + 3 + long * 2, far + 6 + long * 2, back)) * (1 - smooth(1.9, 3.1, off)) * much;
      // The police car has to be seen arriving, so it stays nearly solid.
      if (k > 0.01) c.veil = k * (c.shape === 'police' ? 0.3 : 0.74);
    }
  }

  // ---- The race, drawn ----
  function stage(race: Race, land: Land, look: Look, dt: number, step: number, clock: number) {
    const cars: Car[] = [], { quads, under, fleet } = engine!;
    const day = (s: number) => {
      let k = 1;
      for (const t of land.tunnels) k = Math.min(k, Math.max(1 - smooth(t.from - 1, t.from + 14, s), smooth(t.to - 14, t.to + 1, s)));
      return k;
    };
    const dusty = look.style[1] > 0.7, eye = race.racers[0];
    let flare: Shot['flare'], head: Shot['head'];
    if (seen.length !== race.racers.length) seen = race.racers.map(() => ({ spin: 0, steer: 0, lean: 0, squat: 0, air: false, wrecked: 0, owed: 0, speed: 0, bump: 0, turn: 0 }));

    const shadow = (frame: number[], ground: number, w: number, l: number, dark: number) => {
      const lifted = Math.max(0, frame[7] - ground), k = dark * clamp(1 - lifted * 0.32, 0.12, 1), grow = 1 + lifted * 0.12;
      const at = (x: number, z: number): V3 => {
        const q = local(frame, [x * w * grow, 0, z * l * grow]);
        return [q[0], ground + 0.03, q[2]];
      };
      under.quad(at(-1, 1), at(1, 1), at(1, -1), at(-1, -1), '#000000', k, SHAPE.shadow);
    };

    fleet.need(race.racers.map((r) => shapeOf(CARS[r.car])));
    race.racers.forEach((r, i) => {
      const def = CARS[r.car], shape = shapeOf(def), body = fleet.bodies[shape], v = seen[i], me = i === 0;
      const s = r.s + r.speed * step, x = r.x + r.vx * step, flying = r.air && r.y > 0;
      if (!me && Math.abs(r.s - eye.s) > 420) {
        v.wrecked = r.wrecked;
        return;
      }
      const p = land.spot(s), ramp = lift(land, s, x, flying), up = Math.max(0, r.y + (flying ? r.vy * step : 0)) + ramp.y;
      const q = land.place(s, x), wrecked = r.wrecked > 0;
      v.spin = (v.spin + (r.speed * dt) / body.wheel) % (Math.PI * 2);
      v.steer = ease(v.steer, clamp(-r.yaw * 1.3 + r.vx * 0.035 + p.curve * 5, -0.55, 0.55), 12, dt);
      v.lean = ease(v.lean, clamp(r.vx * -0.004 + p.curve * r.speed * 0.045 + r.drift * 0.03, -0.075, 0.075), 8, dt);
      v.squat = ease(v.squat, clamp(((r.speed - v.speed) / Math.max(dt, 0.008)) * 0.0022, -0.045, 0.045) + (r.boost > 0 ? 0.022 : 0), 6, dt);
      v.speed = r.speed;
      v.bump = ease(v.bump, 0, 9, dt);
      const jig = up < 0.02 ? Math.sin(s * 1.7 + i) * 0.004 * clamp(r.speed / 40) : 0;
      let heading = p.heading + r.yaw, pitch = Math.atan(p.grade) + ramp.pitch + r.pitch * 0.8 + v.squat, roll = r.roll + ramp.roll + (wrecked ? 0 : v.lean), hop = 0;
      if (wrecked) {
        // Over and over, each bounce lower than the last.
        const t = r.wrecked;
        hop = Math.abs(Math.sin(t * 4.2)) * 1.25 * clamp(t * 0.7) + 0.12 * clamp(t);
        pitch += Math.sin(t * 5) * 0.28 * clamp(t);
        heading += Math.sin(t * 2.1) * 1.1 * clamp(t);
      }
      const frame = carFrame([q[0], q[1] + up + hop + jig - v.bump * 0.05, q[2]], heading, pitch, roll, flying || wrecked ? 0.62 : 0);
      const light = day(s), braking = !flying && r.speed > 5 && v.squat < -0.012;
      cars.push({ shape, frame, paint: r.paint || def.paint, trim: def.trim, lights: braking ? 2 : 1, day: light, spin: v.spin, steer: v.steer, dirt: dusty ? 0.7 : 0.2, bob: flying ? 0.1 : 0 });
      shadow(frame, q[1] + (flying ? 0 : ramp.y * clamp(1 - r.y)), 1.32, 2.6, 0.72);

      const far = Math.abs(r.s - eye.s) > 90, h: V3 = [Math.sin(p.heading), 0, -Math.cos(p.heading)], side: V3 = [Math.cos(p.heading), 0, Math.sin(p.heading)];
      const wheel = (k: number, z = body.axles[0]) => local(frame, [k * body.track, 0.06, z]);
      const flow = (k: number, w = 0): V3 => [h[0] * r.speed * k + side[0] * w, 0, h[2] * r.speed * k + side[2] * w];

      // Nitro: a flame in every pipe, and its light on the road.
      if (r.boost > 0 && !wrecked) {
        const flick = 0.85 + 0.3 * Math.sin(clock * 61 + i * 9) * Math.sin(clock * 37);
        for (const pipe of body.pipes) {
          const a = local(frame, pipe), w = quads.right;
          for (const [wide, long, color, alpha] of [[0.34, 1.7, NITRO, 0.85], [0.17, 1.05, '#e6fbff', 0.95]] as const) {
            const o = (m: V3, e: number): V3 => [m[0] + w[0] * wide * e, m[1] + w[1] * wide * e, m[2] + w[2] * wide * e], tip = local(frame, [pipe[0], pipe[1] + 0.05, pipe[2] + long * flick]);
            quads.quad(o(a, -1), o(a, 1), o(tip, 1), o(tip, -1), color, alpha, SHAPE.flame, i * 0.31 + pipe[0], [-1, 0, 1, 1]);
          }
          quads.board(a, 0.62, 0.62, NITRO, 0.5, SHAPE.halo);
        }
        if (me) {
          const a = local(frame, [0, 0.55, body.pipes[0][2] + 1.1]);
          flare = { p: a, color: NITRO_LIGHT, power: 0.45 + 0.2 * flick };
        }
      }
      // Tail lamps drawn out into ribbons.
      const trail = (tails[i] ??= []);
      if (dt > 0) {
        if (r.boost > 0 || (me && r.speed > 58)) trail.unshift(...body.tail.map((t) => local(frame, t)));
        else trail.length = Math.max(0, trail.length - 4);
        if (trail.length > 36) trail.length = 36;
      }
      for (let k = 0; k + 3 < trail.length; k += 2)
        for (const e of [0, 1]) {
          const a = trail[k + e], b = trail[k + 2 + e], t0 = 1 - k / trail.length, t1 = 1 - (k + 2) / trail.length, w = 0.055;
          quads.quad([a[0], a[1] - w, a[2]], [a[0], a[1] + w, a[2]], [b[0], b[1] + w, b[2]], [b[0], b[1] - w, b[2]], '#ff3a1c', [0.6 * t0 * t0, 0.6 * t1 * t1], SHAPE.trail, 0, [-1, 0, 1, 1]);
        }
      if (look.night && !far) for (const t of body.tail) quads.board(local(frame, t), 0.8, 0.8, '#ff4a26', 0.5, SHAPE.halo);
      if (dt <= 0) return;

      // Tyres: smoke in a slide, dust, snow or spray at speed.
      const sliding = !flying && !wrecked && r.drift !== 0 && r.speed > 14, down = !flying && !wrecked && r.speed > 16;
      v.owed += dt * (sliding ? 52 : down && !far && (dusty || look.style[0] > 0.5) ? 26 * clamp(r.speed / 50) : 0);
      while (v.owed >= 1) {
        v.owed--;
        const k = Math.random() < 0.5 ? -1 : 1, a = wheel(k);
        if (sliding) puffs.add(a, [...flow(0.32, -r.drift * (2 + Math.random() * 3))].map((n, c) => n + (c === 1 ? 0.9 + Math.random() : (Math.random() - 0.5) * 2)) as V3, { life: 0.75 + Math.random() * 0.5, size: 0.34, grow: 2.3, color: look.smoke, alpha: 0.62, drag: 2.4, floor: q[1] });
        else puffs.add(a, flow(0.42, k * (0.6 + Math.random())).map((n, c) => n + (c === 1 ? 0.7 + Math.random() * 1.2 : 0)) as V3, { life: 0.5 + Math.random() * 0.35, size: 0.18, grow: look.style[0] > 0.5 ? 1.2 : 1.9, color: look.smoke, alpha: look.style[0] > 0.5 ? 0.16 : 0.34, drag: 2.2, floor: q[1] });
      }
      if (sliding)
        for (const k of [0, 1]) {
          const a = land.place(s - 1.3, x + (k ? 1 : -1) * body.track * 0.95 - Math.sin(r.yaw) * 1.3), key = i * 2 + k, prior = drift[key], w = 0.15;
          if (prior && Math.hypot(prior[0] - a[0], prior[2] - a[2]) < 6) {
            const lay = (m: V3, e: number): V3 => [m[0] + side[0] * w * e, m[1] + 0.025, m[2] + side[2] * w * e];
            marks.push({ a: lay(prior, -1), b: lay(prior, 1), c: lay(a, 1), d: lay(a, -1), age: 0 });
          }
          if (!prior || Math.hypot(prior[0] - a[0], prior[2] - a[2]) > 0.7) drift[key] = a;
        }
      else drift[i * 2] = drift[i * 2 + 1] = undefined;

      // Leaning on the barrier.
      const wall = p.width / 2 - 1.18;
      if (me && !flying && !wrecked && r.shortcut < 0 && Math.abs(r.x) >= wall && r.speed > 12)
        for (let n = 0; n < 3; n++) {
          const k = Math.sign(r.x);
          puffs.add(local(frame, [k * 1.02, 0.35 + Math.random() * 0.3, (Math.random() - 0.5) * 3]), flow(0.55 + Math.random() * 0.3, -k * (1 + Math.random() * 5)).map((c, e) => c + (e === 1 ? 1.5 + Math.random() * 3.5 : 0)) as V3, { shape: SHAPE.spark, color: SPARK, alpha: 1, size: 0.035, grow: 0, long: 0.55, life: 0.25 + Math.random() * 0.3, fall: 14, drag: 0.6, floor: q[1] + 0.03 });
        }
      if (v.air && !flying && !wrecked) {
        // Down again: a ring of dust and a dip on the springs.
        v.bump = 1;
        for (let n = 0; n < 18; n++) {
          const a = (n / 18) * Math.PI * 2;
          puffs.add([q[0] + Math.cos(a) * 1.1, q[1] + 0.12, q[2] + Math.sin(a) * 1.6], [h[0] * r.speed * 0.5 + Math.cos(a) * 5, 0.8, h[2] * r.speed * 0.5 + Math.sin(a) * 5], { life: 0.55, size: 0.32, grow: 2.2, color: look.smoke, alpha: 0.42, drag: 3, floor: q[1] });
        }
        for (let n = 0; n < 8; n++) puffs.add(wheel(n % 2 ? 1 : -1), flow(0.7, (Math.random() - 0.5) * 6).map((c, e) => c + (e === 1 ? 2 + Math.random() * 2 : 0)) as V3, { shape: SHAPE.spark, color: SPARK, alpha: 1, size: 0.035, grow: 0, long: 0.5, life: 0.3, fall: 14, floor: q[1] + 0.03 });
      }
      if (wrecked && !v.wrecked) {
        const c = local(frame, [0, 0.7, 0]);
        for (let n = 0; n < 40; n++) {
          // Already flying outwards when first seen: all from one point they would add up to a white-out.
          const a = Math.random() * 6.28, k = 3 + Math.random() * 9, out = 0.08 + Math.random() * 0.14;
          puffs.add([c[0] + Math.cos(a) * k * out, c[1] + Math.random() * 1.3, c[2] + Math.sin(a) * k * out], [h[0] * r.speed * 0.7 + Math.cos(a) * k, 2 + Math.random() * 8, h[2] * r.speed * 0.7 + Math.sin(a) * k], { shape: SHAPE.spark, color: n % 3 ? SPARK : '#ff6a35', alpha: 0.9, size: 0.04, grow: 0, long: 0.6, life: 0.4 + Math.random() * 0.5, fall: 15, drag: 0.5, floor: q[1] + 0.04 });
        }
        for (let n = 0; n < 10; n++) puffs.add(c, [h[0] * r.speed * 0.6 + (Math.random() - 0.5) * 9, 1 + Math.random() * 3, h[2] * r.speed * 0.6 + (Math.random() - 0.5) * 9], { life: 0.9 + Math.random() * 0.7, size: 0.55, grow: 2.2, color: n % 2 ? '#6d655f' : look.smoke, alpha: 0.44, drag: 1.7, floor: q[1] });
        for (let n = 0; n < 18; n++) puffs.add(c, [h[0] * r.speed * 0.8 + (Math.random() - 0.5) * 10, 3 + Math.random() * 6, h[2] * r.speed * 0.8 + (Math.random() - 0.5) * 10], { shape: SHAPE.chip, color: n % 3 ? r.paint : '#2b3335', alpha: 1, size: 0.07 + Math.random() * 0.13, grow: 0, life: 1.2, fall: 15, drag: 0.4, floor: q[1] + 0.05 });
      }
      if (wrecked) {
        v.turn += dt * 30;
        while (v.turn > 1) {
          v.turn--;
          puffs.add(local(frame, [0, 0.7, 0]), flow(0.4).map((c) => c + (Math.random() - 0.5) * 2) as V3, { life: 0.9, size: 0.45, grow: 2, color: '#8a817a', alpha: 0.42, drag: 1.6, floor: q[1] });
        }
      }
      v.air = flying;
      v.wrecked = r.wrecked;
      if (me) {
        const nose = local(frame, [0, 0.75, -2]), dark = Math.max(look.head * 0.75, (1 - light) * 1.05);
        if (dark > 0.05) head = { p: nose, dir: [h[0] * 0.988, p.grade - 0.13, h[2] * 0.988], power: dark };
      }
    });

    race.traffic.forEach((t, i) => {
      const s = t.s + t.speed * step;
      if (s < -140 || Math.abs(t.s - eye.s) > 520) return;
      const p = land.spot(s), q = land.place(s, t.x), ramp = lift(land, s, t.x, false), body = fleet.bodies[t.type], back = t.speed < 0;
      let heading = p.heading + (back ? Math.PI : 0), roll = (back ? -1 : 1) * p.curve * 1.4, pitch = (back ? -1 : 1) * (Math.atan(p.grade) + ramp.pitch), hop = 0;
      if (t.wrecked > 0) {
        const k = 2 - t.wrecked;
        heading += k * 4.4;
        roll += Math.sin(k * 5) * 0.35 * clamp(t.wrecked);
        hop = Math.abs(Math.sin(k * 5)) * 0.6 * clamp(t.wrecked);
      }
      const frame = carFrame([q[0], q[1] + ramp.y + hop, q[2]], heading, pitch, roll), near = Math.abs(t.s - eye.s) < 260;
      cars.push({ shape: t.type, frame, paint: t.paint, trim: '#e8e2d2', lights: 1, day: day(s), spin: (s / body.wheel) * (back ? -1 : 1) + i, steer: 0, dirt: 0.3 });
      if (near) shadow(frame, q[1], t.type === 'truck' ? 1.55 : 1.3, t.type === 'truck' ? 4.1 : 2.7, 0.7);
      // Lamps bloom towards you after dark.
      if ((look.night || day(s) < 0.4) && Math.abs(t.s - eye.s) < 340) {
        const z = body.mesh.pos.length ? (t.type === 'truck' ? -3.8 : -2.2) : 0;
        if (back) for (const k of [-0.65, 0.65]) quads.board(local(frame, [k, 0.72, z]), 1.5, 1.5, '#ffe2a8', 0.8, SHAPE.halo);
        else for (const e of body.tail) quads.board(local(frame, e), 0.9, 0.9, '#ff4a26', 0.6, SHAPE.halo);
      }
    });
    if (race.cop) {
      const c = race.cop, s = c.s + c.speed * step, x = c.x + c.vx * step;
      const { car, ground } = drawPolice(land, c, s, x, lift(land, s, x, false), fleet.bodies.police.wheel, day(s), clock, quads, puffs, dt);
      cars.push(car);
      shadow(car.frame, ground, 1.3, 2.7, 0.7);
    }
    return { cars, head, flare };
  }

  /** Snow, embers, petals or dust, in a box of air that travels with the camera. */
  function weather(kind: Look['air'], quads: Quads, pose: Pose, clock: number, daylight: number) {
    if (kind === 'none' || daylight < 0.5) return;
    const n = kind === 'snow' ? 260 : kind === 'embers' ? 110 : kind === 'petals' ? 70 : 60, size: V3 = [46, 20, 46];
    const [vx, vy, vz] = { snow: [2.2, -3.6, 1], embers: [1.4, 1.5, 0.8], petals: [1.6, -0.9, 1.1], dust: [5, 0.2, 2] }[kind];
    for (let i = 0; i < n; i++) {
      const own = hash(i, 5), wob = Math.sin(clock * (0.7 + own) + i) * 0.9;
      const p = [0, 1, 2].map((c) => {
        const raw = hash(i, 11 + c) * size[c] + clock * [vx, vy, vz][c] * (0.7 + own * 0.6) + (c === 1 ? 0 : wob) - pose.eye[c];
        return pose.eye[c] + ((((raw % size[c]) + size[c]) % size[c]) - size[c] / 2);
      }) as V3;
      const d = Math.hypot(p[0] - pose.eye[0], p[1] - pose.eye[1], p[2] - pose.eye[2]), a = clamp((23 - d) / 8) * clamp((d - 1.2) / 2);
      if (a <= 0) continue;
      if (kind === 'embers') quads.board(p, 0.055 + own * 0.05, 0.055 + own * 0.05, own > 0.5 ? '#ff8a35' : '#ffc25a', a * (0.55 + 0.45 * Math.sin(clock * 5 + i)), SHAPE.spark);
      else if (kind === 'dust') quads.board(p, 0.05, 0.035, '#ffd9a0', a * 0.4, SHAPE.flake);
      else if (kind === 'petals') quads.board(p, 0.07, 0.045 + 0.03 * Math.sin(clock * 4 + i), '#ffc0bf', a * 0.9, SHAPE.flake, 0, clock * 2 + i);
      else quads.board(p, 0.045 + own * 0.04, 0.045 + own * 0.04, '#ffffff', a * 0.92, SHAPE.flake);
    }
  }

  const view: View = {
    draw(race, place, clock, width, height, ratio) {
      if (lost || gone || !engine || gl.isContextLost() || width < 2 || height < 2) return;
      const now = performance.now();
      measure(now);
      // Two real pixels to one is as fine as anyone can see at this speed.
      const sharp = Math.min(ratio || 1, 2, Math.sqrt(6.6e6 / (width * height))), w = Math.round(width * sharp), h = Math.round(height * sharp);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const real = clamp(clock - last, 0, 0.1);
      last = clock;
      const next = world(place), look = next.look ?? LOOKS[place], ready = next.advance(race ? Infinity : 7);
      if (shown !== next) {
        shown = next;
        fade = race ? 1 : 0;
      }
      if (ready) fade = Math.min(1, fade + real * 2.2);
      const grade = GRADES[pace.grade], aspect = width / height;
      if (!ready) {
        engine.render(undefined, look, { eye: [0, 4, 0], to: [0, 4, -10], up: [0, 1, 0], fov: 1, clock, rush: 0, lines: 0, fade: 0, finish: 0 }, w, h, grade);
        return;
      }
      const { land } = next, { quads, under } = engine;

      if (race !== race0) {
        race0 = race;
        chase.reset();
        puffs.list = [];
        seen = [];
        marks = [];
        tails = [];
        drift = [];
        taken = race?.taken.length ?? 0;
        boost = 0;
        time = vt = race?.time ?? 0;
        still = 0;
        if (race) fade = 1;
      }
      let pose: Pose, cars: Car[] = [], head: Shot['head'], flare: Shot['flare'], dt = real;
      if (race) {
        // The simulation ticks at 60; screens do not. Carry the cars on a hair between its ticks.
        const ticked = race.time - time;
        still = ticked ? 0 : still + real;
        dt = clamp(ticked, 0, 0.1);
        time = race.time;
        if (still < 0.05) vt += real;
        vt = clamp(ease(vt, race.time, 6, real), race.time - 1 / 60, race.time + 1 / 60);
        const step = race.time < 0 ? 0 : vt - race.time, me = race.racers[0];
        const s = me.s + me.speed * step, x = me.x + me.vx * step, high = lift(land, s, x, me.air && me.y > 0);
        pose = chase.follow(land, race, { s, x, y: Math.max(0, me.y) + high.y, speed: me.speed, yaw: me.yaw }, still ? 0 : real, clock, aspect);
        aim(quads, pose);
        ({ cars, head, flare } = stage(race, land, look, dt, step, clock));
        veil(cars, pose.eye, smooth(-0.9, -0.2, race.time));
        if (race.time < 5) lamps(quads, land, race.time);
        if (race.taken.length > taken) burst(land, race, me);
        taken = race.taken.length;
        boost = ease(boost, me.boost > 0 && !me.wrecked ? 1 : 0, me.boost > 0 ? 7 : 3.5, dt);
      } else {
        pose = flyover(land, look.from, clock, aspect);
        aim(quads, pose);
        cars = ambient(land, clock, look.from);
        boost = 0;
      }
      puffs.step(dt);
      marks = marks.filter((m) => (m.age += dt) < 7).slice(-320);
      for (const m of marks) under.quad(m.a, m.b, m.c, m.d, look.snow ? '#7f93a8' : '#14191a', 0.55 * (1 - m.age / 7), SHAPE.skid);
      puffs.paint(quads, pose.eye);
      const here = race ? race.racers[0].s : 0, inside = race && land.in(land.tunnels, here, -8);
      weather(look.air, quads, pose, clock, inside ? 0 : 1);
      const bottles = land.track.bottles.flatMap((b, i) => {
        if (race?.taken.includes(i)) return [];
        const p = land.place(b.s, b.x, 0.45 + Math.sin(clock * 2.6 + i) * 0.13);
        if (Math.hypot(p[0] - pose.eye[0], p[2] - pose.eye[2]) < 260) quads.board([p[0], p[1] + 0.7, p[2]], 1.5, 1.5, '#39e0c4', 0.42, SHAPE.halo);
        return [{ p, yaw: clock * 2.2 + i, size: 1.15 }];
      });
      next.stir(clock, bottles);
      engine.fleet.load(cars);
      const speed = race ? clamp((race.racers[0].speed - 44) / 34) : 0;
      engine.render(next, look, { ...pose, clock, rush: boost * 0.15 + speed * 0.03, lines: boost, fade: smooth(0, 1, fade), head, flare, finish: land.track.length }, w, h, grade);
    },
    destroy() {
      if (gone) return;
      gone = true;
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      if (!lost) {
        for (const w of worlds) w.drop();
        engine?.drop();
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
      worlds.length = 0;
      engine = undefined;
    },
  };

  function aim(quads: Quads, pose: Pose) {
    const f: V3 = [pose.to[0] - pose.eye[0], pose.to[1] - pose.eye[1], pose.to[2] - pose.eye[2]], l = Math.hypot(...f) || 1, h = Math.hypot(f[0], f[2]) || 1;
    quads.right = [-f[2] / h, 0, f[0] / h];
    const [x, y, z] = f.map((v) => v / l), r = quads.right;
    quads.up = [r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x];
    if (quads.up[1] < 0) quads.up = quads.up.map((v) => -v) as V3;
  }
  /** The four lamps on the start gantry: lit one by one, then all green. */
  function lamps(quads: Quads, land: Land, t: number) {
    const wide = land.spot(5).width / 16;
    for (let i = 0; i < 4; i++) {
      const p = land.place(4.66, (i - 1.5) * wide, 5.7), go = t >= 0, lit = t > -2.9 + i * 0.8;
      quads.board(p, 0.27 * wide, 0.27, go ? '#35b868' : lit ? '#e8351c' : '#4a2a26', 1, SHAPE.flake);
      if (go || lit) quads.board(p, 0.95, 0.95, go ? '#2fae5e' : '#ff3a1c', 0.4, SHAPE.halo);
    }
  }
  function burst(land: Land, race: Race, me: Racer) {
    const b = land.track.bottles[race.taken[race.taken.length - 1]];
    if (!b) return;
    const p = land.place(me.s + 1, b.x, 0.9), at = land.spot(me.s);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.28;
      puffs.add(p, [Math.sin(at.heading) * me.speed * 0.95 + Math.cos(a) * 5, 2 + Math.sin(a * 3) * 3, -Math.cos(at.heading) * me.speed * 0.95 + Math.sin(a) * 5], { shape: SHAPE.spark, color: i % 3 ? '#1fd6b6' : '#ffc45e', alpha: 0.9, size: 0.055, long: 0.35, grow: 0, life: 0.55, fall: 5, drag: 0.6 });
    }
  }
  /** A few cars out for a drive while nobody is racing. */
  function ambient(land: Land, clock: number, from: number): Car[] {
    const out = [STARTER, 'sparrow', 'badger', 'kestrel', 'lynx'] as const, span = land.track.length - 160;
    engine!.fleet.need(out.map((id) => shapeOf(CARS[id])));
    return out.map((id, i) => {
      const def = CARS[id], shape = shapeOf(def);
      const run = 40 + ((((from - 40 + clock * 13 + 34 + i * 27 + Math.sin(clock * 0.13 + i * 2) * 14) % span) + span) % span), x = [-3.4, 3.2, -1, 3.8, -3.6][i] + Math.sin(clock * 0.3 + i) * 0.6;
      const p = land.spot(run), body = engine!.fleet.bodies[shape], frame = carFrame(land.place(run, x), p.heading, Math.atan(p.grade), 0);
      const at = (a: number, b: number): V3 => {
        const q = local(frame, [a * 1.32, 0, b * 2.6]);
        return [q[0], q[1] + 0.03, q[2]];
      };
      engine!.under.quad(at(-1, 1), at(1, 1), at(1, -1), at(-1, -1), '#000000', 0.72, SHAPE.shadow);
      return { shape, frame, paint: def.paint, trim: def.trim, lights: 1, day: land.in(land.tunnels, run, 0) ? 0 : 1, spin: run / body.wheel, steer: p.curve * 5 };
    });
  }
  return view;
};
