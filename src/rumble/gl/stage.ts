// Everything you see of a race: takes the core's trucks and events, runs the springs, dust,
// flattened cars and the camera, and hands one view a frame to the renderer.
import { pointAt, surfaceAt, wrapAngle, type Race, type RaceEvent } from '../../trucks';
import type { Havoc } from '../havoc';
import { fireAt, hazardAt, type Course } from '../tracks';
import { ME, paints, lineup, towns, type Event, type Look } from '../career';
import type { Arena } from './arena';
import { createCamera, type Shot } from './camera';
import { createFx } from './fx';
import { identity, move, rgb, scale, turn, type V3 } from './math';
import { between, createRig, footing, parked, pose, poseOf, type At, type Rig } from './pose';
import { createScene, type Scene, type View } from './scene';
import { WHEEL } from './truck';

export interface Paint {
  aspect: number;
  width: number;
  height: number;
  dt: number; // real seconds since the last picture, 0 when frozen
  blend: number; // how far between the last two ticks we are
  mode: 'chase' | 'show' | 'win';
  free: [width: number, height: number]; // share of the screen left clear of panels
  lights: number; // 0 none, 1-4 red lamps, 5 go
  live: boolean;
  star?: number; // the truck a slow shot circles, alone in the arena
  havoc?: Havoc; // who is in trouble, and which barrels have gone
}

export function createStage(gl: WebGL2RenderingContext, calm: boolean) {
  let scene: Scene = createScene(gl);
  const camera = createCamera(calm);
  const fx = createFx();
  let track: Course, event: Event, race: Race, looks: Look[];
  let arena: Arena;
  let rigs: Rig[] = [];
  let was: At[] = [];
  let flat = new Float32Array(0),
    flatV = new Float32Array(0);
  let cars = new Float32Array(0),
    pickups = new Float32Array(0),
    hazards = new Float32Array(0),
    shown = new Float32Array(0);
  let marks: (V3 | undefined)[][] = [];
  let faint: number[][] = [];
  let clock = 0,
    cheer = 0,
    angle = 2.5;
  let thrift = 1; // less dust on a slow phone
  let dirt: V3 = [1, 1, 1],
    rut: V3 = [1, 1, 1],
    straw: V3 = [1, 1, 1];

  function load(e: Event, on: Course, r: Race, me: Look) {
    const same = event === e && arena && scene.arena() === arena;
    event = e;
    track = on;
    looks = lineup(e, me);
    if (same) scene.dress(looks);
    else arena = scene.load(track, towns[e.town], 100 + e.town * 13 + e.id.length * 3 + Number(e.id.at(-1)) * 7, looks);
    const { theme } = towns[e.town];
    dirt = rgb(theme.dirt);
    rut = rgb(theme.rut);
    straw = [Math.min(1, dirt[0] * 1.15), Math.min(1, dirt[1] * 1.15), Math.min(1, dirt[2] * 1.15)];
    enter(r);
  }
  /** A new race, or the same one brought back from a save, on the arena already built. */
  function enter(r: Race) {
    race = r;
    rigs = race.trucks.map((t) => Object.assign(createRig(), { heading: t.heading, speed: Math.hypot(t.vx, t.vy) }));
    was = race.trucks.map(poseOf);
    flat = Float32Array.from(race.crushed, Number);
    flatV = new Float32Array(flat.length);
    cars = new Float32Array(flat.length * 32);
    pickups = new Float32Array(track.pickups.length * 16);
    hazards = new Float32Array(track.hazards.length * 16);
    shown = new Float32Array(track.pickups.length).fill(1);
    marks = race.trucks.map(() => [undefined, undefined]);
    faint = race.trucks.map(() => [0, 0]);
    fx.clear();
    camera.cut();
    cheer = 0;
  }
  const at = (i: number, up = 0): V3 => [race.trucks[i].x, race.trucks[i].z + up, race.trucks[i].y];

  /** Call before each tick, so a picture can fall between two of them. */
  const before = () => void (was = race.trucks.map(poseOf));
  function heard(events: RaceEvent[]) {
    for (const e of events) {
      const t = race.trucks[e.truck],
        rig = rigs[e.truck];
      const mine = e.truck === ME;
      const near = Math.hypot(t.x - race.trucks[ME].x, t.y - race.trucks[ME].y) < 45;
      if (!near) continue;
      if (e.kind === 'land' && e.value > 3) {
        const power = Math.min(1, e.value / 16);
        fx.burst(at(e.truck), straw, power);
        if (power > 0.4) fx.clods(at(e.truck), rut, t.vx * 0.3, t.vy * 0.3, Math.round(8 * power), 6);
        if (mine) camera.jolt(power * 0.75);
      } else if (e.kind === 'jump' && e.value > 4) {
        fx.clods(at(e.truck), rut, -t.vx * 0.1, -t.vy * 0.1, 6, 6);
        if (mine) cheer = Math.max(cheer, 0.6);
      } else if (e.kind === 'trick') {
        cheer = 1;
        fx.sparks(at(e.truck, 1), 10);
      } else if (e.kind === 'wipe') {
        rig.tumble = 1;
        rig.way = e.truck % 2 ? 1 : -1;
        rig.rolls = Math.hypot(t.vx, t.vy) > 9 ? 2 : 1;
        rig.flash = 0.5;
        fx.burst(at(e.truck), straw, 1);
        fx.burst(at(e.truck, 1), [0.25, 0.2, 0.18], 0.7);
        fx.scraps(at(e.truck, 1), looks[e.truck].paint);
        fx.parts(at(e.truck), looks[e.truck].paint, t.vx, t.vy);
        fx.sparks(at(e.truck, 1), 22);
        if (mine) camera.jolt(1);
        if (mine) cheer = 1;
      } else if (e.kind === 'bump') {
        const other = race.trucks.reduce((best, o, i) => (i !== e.truck && Math.hypot(o.x - t.x, o.y - t.y) < Math.hypot(race.trucks[best].x - t.x, race.trucks[best].y - t.y) ? i : best), e.truck ? 0 : 1);
        const o = race.trucks[other];
        fx.sparks([(t.x + o.x) / 2, t.z + 1.4, (t.y + o.y) / 2], Math.min(14, Math.round(e.value * 1.6)));
        if (e.value > 6) {
          rig.flash = rigs[other].flash = 0.35;
          fx.scraps([(t.x + o.x) / 2, t.z + 1.2, (t.y + o.y) / 2], looks[other].paint);
        }
        if (mine || other === ME) camera.jolt(Math.min(0.8, e.value / 14));
      } else if (e.kind === 'wall') {
        fx.sparks(at(e.truck, 0.8), 6);
        fx.dust(at(e.truck), straw, 0, 0, 1.4);
        if (mine) camera.jolt(Math.min(0.6, e.value / 22));
      } else if (e.kind === 'crush') {
        const o = track.obstacles[e.value];
        flatV[e.value] = 6;
        fx.scraps([o.x, 1, o.y], ['#7f9db0', '#c9b458', '#b06a52', '#8fa06c', '#cfc8b8', '#a0708a'][e.value % 6]);
        fx.burst([o.x, 0, o.y], straw, 0.4);
        if (mine) {
          camera.jolt(0.55);
          cheer = Math.max(cheer, 0.8);
        }
      } else if (e.kind === 'pickup') {
        const p = track.pickups[e.value];
        fx.sparks([p.x, 1.2, p.y], 8);
      } else if (e.kind === 'finish' && e.value <= 3) {
        cheer = 1;
        fx.confetti(at(e.truck), mine ? 90 : 26);
      }
    }
  }

  // Dust, flame and tyre marks that go with how a truck is being driven right now.
  function trail(i: number, p: At, dt: number) {
    const t = race.trucks[i],
      rig = rigs[i];
    const c = Math.cos(p.heading),
      s = Math.sin(p.heading);
    const speed = Math.hypot(t.vx, t.vy);
    const place = (fore: number, side: number, up = 0.04): V3 => [p.x + c * fore - s * side, p.z + up, p.y + s * fore + c * side];
    const on = surfaceAt(track, t);
    const rate = (n: number) => Math.random() < n * dt * thrift;
    if (!t.air && rig.tumble <= 0) {
      for (const side of [-1, 1]) {
        const k = side < 0 ? 0 : 1;
        const spot = place(-WHEEL.x, side * WHEEL.z);
        spot[1] = footing(track, spot[0], spot[2], flat);
        if (t.drifting && speed > 9) {
          if (rate(34)) fx.dust(spot, straw, -t.vx * 0.12 + t.vy * 0.05, -t.vy * 0.12 - t.vx * 0.05, 1.15, 0.42);
          if (rate(26)) fx.clods(spot, rut, -t.vx * 0.35, -t.vy * 0.35, 1);
        } else if (speed > 6 && rate(on === 'dirt' ? 9 + (t.boost > 0 ? 16 : 0) : 0)) fx.dust(spot, straw, -t.vx * 0.06, -t.vy * 0.06, 0.62, 0.24);
        if (on === 'water' && speed > 5 && rate(30)) fx.splash(spot, 2);
        if (on === 'mud' && speed > 5 && rate(30)) fx.clods(spot, [rut[0] * 0.5, rut[1] * 0.5, rut[2] * 0.5], -t.vx * 0.3, -t.vy * 0.3, 2, 6);
        const last = marks[i][k];
        const digging = on === 'dirt' && speed > 7 && (t.drifting || t.boost > 0);
        if (digging && last && Math.hypot(last[0] - spot[0], last[2] - spot[2]) > 0.9) {
          const dark = faint[i][k] + ((t.drifting ? 0.5 : 0.24) - faint[i][k]) * 0.4;
          if (Math.abs(last[1] - spot[1]) < 0.7) fx.mark(last, spot, 0.3, dark, faint[i][k]);
          faint[i][k] = dark;
          marks[i][k] = spot;
        } else if (!digging) {
          marks[i][k] = undefined;
          faint[i][k] = 0;
        }
        else if (!last) marks[i][k] = spot;
      }
    } else marks[i][0] = marks[i][1] = undefined;
    // A wreck smokes until it is back on its wheels.
    if (t.crash > 0.05 && rate(16)) fx.smoke(place(0.6, 0), 0.22);
    // Flames only when something is burning.
    const nitro = burning[i];
    if (nitro || t.boost > 0) for (const side of [-0.72, 0.72]) if (Math.random() < 55 * dt) fx.flame(place(-1.15, side, nitro ? 2.95 : 2.8), t.vx * 0.72, nitro ? 3.4 : 2, t.vy * 0.72, !nitro);
  }
  let burning: boolean[] = [];
  let tank: number[] = [];

  function paint(o: Paint) {
    const { dt } = o;
    clock += dt;
    const poses = race.trucks.map((t, i) => (o.live ? between(was[i], poseOf(t), o.blend) : poseOf(t)));
    // Nitro use shows in the tank, for the player and rivals alike.
    burning = race.trucks.map((t, i) => o.live && tank[i] !== undefined && t.nitro < tank[i] - 1e-6);
    tank = race.trucks.map((t) => t.nitro);
    race.trucks.forEach((t, i) => {
      pose(rigs[i], t, poses[i], track, flat, dt);
      if (o.live && dt) trail(i, poses[i], dt);
    });

    for (let i = 0; i < flat.length; i++) {
      // Down hard, one bounce, and there it stays.
      const goal = race.crushed[i] ? 1 : 0;
      flatV[i] += ((goal - flat[i]) * 320 - flatV[i] * 17) * dt;
      flat[i] = Math.min(1.12, Math.max(0, flat[i] + flatV[i] * dt));
      const p = track.obstacles[i];
      for (const [k, low, wide] of [
        [0, 0.62, 0.1],
        [1, 0.2, 0.16],
      ]) {
        const m = identity(cars.subarray(i * 32 + k * 16, i * 32 + k * 16 + 16));
        move(m, p.x, 0, p.y);
        turn(m, 'y', -parked(track, i));
        if (k) move(m, 0, -0.36 * flat[i], 0);
        if (k) turn(m, 'z', 0.05 * flat[i]);
        else turn(m, 'x', 0.03 * flat[i]);
        scale(m, 1 + wide * flat[i], 1 - low * flat[i], 1 + wide * 1.6 * flat[i]);
        if (k) move(m, 0, 0.36 * flat[i], 0);
      }
    }
    track.pickups.forEach((p, i) => {
      const goal = race.pickups[i] > 0 ? 0 : 1;
      shown[i] += (goal - shown[i]) * (1 - Math.exp(-(goal ? 7 : 30) * dt));
      const m = identity(pickups.subarray(i * 16, i * 16 + 16));
      move(m, p.x, 1.35 + Math.sin(clock * 2.4 + i) * 0.16, p.y);
      turn(m, 'y', clock * 1.7 + i);
      const k = Math.max(0.001, shown[i]) * 1.25;
      scale(m, k, k, k);
    });

    track.hazards.forEach((h, i) => {
      const m = identity(hazards.subarray(i * 16, i * 16 + 16));
      const now = hazardAt(h, race.time);
      if (h.kind === 'barrel') {
        move(m, h.x, 0, h.y);
        if ((o.havoc?.down[i] ?? 0) > 0) scale(m, 0.001, 0.001, 0.001);
      } else if (h.kind === 'ball') {
        // Swinging from the middle of the beam, 11 metres up.
        const lean = Math.asin(Math.max(-0.9, Math.min(0.9, now.side / 9.4)));
        move(m, h.x, 11.4, h.y);
        turn(m, 'y', -h.angle);
        move(m, 0, -9.4 * Math.cos(lean), now.side);
        turn(m, 'x', -lean);
      } else if (h.kind === 'roller') {
        move(m, now.x, 1.75, now.y);
        turn(m, 'y', -(h.angle + Math.PI / 2));
        turn(m, 'z', -now.side / 1.75);
      } else scale(m, 0.001, 0.001, 0.001);
      if (h.kind === 'fire' && o.live && dt) {
        const lit = fireAt(h, race.time);
        if (lit >= 1)
          for (let k = 0; k < 3; k++) {
            if (Math.random() > 40 * dt * thrift) continue;
            const a = Math.random() * 6.3,
              d = Math.random() * h.r * 0.8;
            fx.flame([h.x + Math.cos(a) * d, 0.3 + Math.random(), h.y + Math.sin(a) * d], 0, 5 + Math.random() * 4, 0, k === 0);
          }
        else if (lit > 0 && Math.random() < 14 * dt) fx.sparks([h.x, 0.3, h.y], 2); // about to go
      }
    });
    // Hoops burn all the time.
    if (o.live && dt)
      for (const ring of track.rings) {
        if (Math.random() > 26 * dt * thrift) continue;
        const a = Math.random() * 6.3,
          across = Math.cos(a) * 4.4;
        fx.flame([ring.x - Math.sin(ring.angle) * across, ring.z + 1.6 + Math.sin(a) * 4.4, ring.y + Math.cos(ring.angle) * across], 0, 1.5, 0, true);
      }

    const lead = o.star ?? ME;
    const me = poses[lead],
      mine = race.trucks[lead];
    let shot: Shot;
    if (o.mode === 'chase') shot = { ...camera.chase(mine, me, track, o.aspect, dt), shift: [o.free[0] - 1, (1 - o.free[1]) * 0.7] };
    else {
      if (o.mode === 'win') {
        // From the infield, where no stand or board can get in the way.
        const want = Math.atan2(-me.y, -me.x) - me.heading + (calm ? 0 : Math.sin(clock * 0.3) * 0.6);
        angle += wrapAngle(want - angle) * (dt ? 1 - Math.exp(-3 * dt) : 0);
      } else {
        // Three-quarter view from whichever side the sun is on, swaying a little.
        const [sx, , sz] = towns[event.town].theme.light;
        const side = Math.sin(Math.atan2(sz, sx) - me.heading) >= 0 ? 1 : -1;
        angle = side * (0.72 + (calm ? 0 : Math.sin(clock * 0.35) * 0.3));
      }
      shot = camera.around(me, angle, o.mode === 'win' ? 12 : 10.5, o.mode === 'win' ? me.z + 3.4 : 3.1, o.aspect, o.free);
    }
    cheer = Math.max(0, cheer - dt * 0.45);
    const show = o.mode === 'win' ? 1 : Math.min(1, cheer + (o.lights ? 0.35 : 0.08));
    if (show > 0.5 && Math.random() < dt * 14 * show) {
      const p = arena.rim[Math.floor(Math.random() * arena.rim.length)];
      fx.flashbulb([p.x, 3 + Math.random() * 7, p.y]);
    }
    const { lamps } = towns[event.town].theme;
    const glows = arena.lamps.map((l) => ({ at: l, size: 9 + lamps * 9, color: [1, 0.9, 0.68] as V3, alpha: 0.1 + lamps * 0.5 }));
    arena.start.lights.forEach((l, i) => {
      const on = o.lights >= 5 || i < o.lights;
      if (o.lights) glows.push({ at: l, size: on ? 1.5 : 0.5, color: o.lights >= 5 ? [0.35, 0.95, 0.4] : [1, 0.22, 0.14], alpha: on ? 1 : 0.25 });
    });
    const p = pointAt(track, mine.s + (o.mode === 'chase' ? 15 : 0));
    const view: View = {
      time: clock,
      ...shot,
      focus: o.mode === 'chase' ? [(p.x + me.x) / 2, 0, (p.y + me.y) / 2] : [me.x, 0, me.y],
      trucks: rigs,
      clear: [[me.x, me.z + 1.4, me.y], o.mode === 'chase' ? 9 : 4.5, o.mode === 'chase' ? 3.9 : 0.1],
      only: o.star ?? null,
      cars,
      pickups,
      hazards,
      specks: fx.pack(dt, glows),
      skids: fx.skids,
      cheer: show,
    };
    scene.frame(view, o.width, o.height);
  }
  return {
    load,
    enter,
    before,
    heard,
    paint,
    warm: () => scene.warm(),
    dress(me: Look) {
      looks = lineup(event, me);
      scene.dress(looks);
    },
    thrift(k: number) {
      thrift = k;
      fx.limit(k < 1 ? 220 : 400);
    },
    cut: () => camera.cut(),
    /** After the browser gives the picture back, every buffer and texture is gone. */
    rebuild() {
      scene = createScene(gl);
      arena = scene.load(track, towns[event.town], 100 + event.town * 13 + event.id.length * 3 + Number(event.id.at(-1)) * 7, looks);
      fx.skids.dirty = true;
    },
    destroy: () => scene.destroy(),
  };
}
export type Stage = ReturnType<typeof createStage>;
export { paints };
