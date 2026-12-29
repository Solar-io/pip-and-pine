// One picture of the race: still ground, ruts, trucks, whatever is flying about, and the weather.
import { type Race, type RaceEvent, type Track, STEP, clamp, pointAt, rampHeight, surfaceAt, wrapAngle } from '../trucks';
import { type Ground, survey } from './ground';
import { type Brush, LIFT, TAU, disc, key, mix, oval, smudge } from './ink';
import type { View } from './layout';
import { DOWN, type Spill } from './perils';
import { Ruts, Spray } from './spray';
import { type Theme, themes } from './themes';
import type { Hazard, Place } from './tracks';
import { type Pose, drawShadow, drawTruck, kits, rig } from './truck';

interface Look {
  x: number;
  y: number;
  z: number;
  heading: number;
  was: { x: number; y: number; z: number; heading: number };
  speed: number;
  steer: number;
  pitch: number;
  roll: number;
  droop: number;
  phase: number;
  grime: number;
  wet: number; // 1 just out of the water
  caked: number; // 1 just out of the mud
  wheels: { x: number; y: number }[] | null; // where each last pressed the ground
  nitro: number;
}
const fresh = (t: { x: number; y: number; z: number; heading: number }): Look => ({
  x: t.x, y: t.y, z: t.z, heading: t.heading, was: { x: t.x, y: t.y, z: t.z, heading: t.heading },
  speed: 0, steer: 0, pitch: 0, roll: 0, droop: 0, phase: 0, grime: 0, wet: 0, caked: 0, wheels: null, nitro: 0,
});
const corners = [[1.55, -1.3], [1.55, 1.3], [-1.6, -1.3], [-1.6, 1.3]];
const wetPaint = ['#e9fbff', '#9fdcea', '#5fb4cf'];
const confetti = ['#f36533', '#ffc21a', '#2f8f83', '#fff6dc', '#2f73b8'];

export interface Overlay {
  aim: number | null; // world heading of the thumb
  nitro: boolean; // yours, burning
  still: boolean; // paused or counting down
  names: boolean;
  spills?: Spill[];
}
export function mountPaint(place: Place, track: Track & { hazards?: Hazard[] }, calm: boolean) {
  const theme: Theme = themes[place];
  const spray = new Spray(calm);
  const damp = mix(theme.rut, theme.mud[0], 0.5);
  let ground: Ground | null = null,
    ruts: Ruts | null = null,
    view: View | null = null,
    ratio = 1,
    looks: Look[] = [],
    cheer = 0,
    marker = 1;

  /** Phones count canvas memory strictly and collect it late, so hand it back at once. */
  function free() {
    if (ground) for (const sheet of [ground.base, ground.over, ...ground.crowds.flatMap((s) => s.frames)]) sheet.width = sheet.height = 0;
    ground = null;
  }
  function resize(next: View, r: number) {
    free();
    view = next;
    ratio = r;
    ground = survey(place, track, next, theme, r);
    const old = ruts;
    ruts = new Ruts(next, r, old ?? undefined);
    old?.free();
    for (const l of looks) l.wheels = null;
  }

  /** After every tick of the race. */
  function note(race: Race) {
    if (looks.length !== race.trucks.length) looks = race.trucks.map(fresh);
    race.trucks.forEach((t, i) => {
      const l = looks[i];
      l.was = { x: l.x, y: l.y, z: l.z, heading: l.heading };
      const jumped = Math.hypot(t.x - l.x, t.y - l.y) > 4; // put back on the road by the marshals
      if (jumped) l.was = { x: t.x, y: t.y, z: t.z, heading: t.heading };
      const swing = wrapAngle(t.heading - l.heading) / STEP;
      const speed = Math.hypot(t.vx, t.vy);
      const push = (speed - l.speed) / STEP;
      Object.assign(l, { x: t.x, y: t.y, z: t.z, heading: t.heading, speed });
      const toward = (now: number, goal: number, rate: number) => now + (goal - now) * Math.min(1, rate * STEP);
      const slope = Math.atan2(t.vz, Math.max(6, speed));
      l.pitch = toward(l.pitch, t.air ? slope * 0.7 : t.z > 0.02 ? slope : clamp(push * 0.006, -0.1, 0.09), t.z > 0.02 ? 16 : 7);
      l.roll = toward(l.roll, clamp(speed * swing * 0.0042, -0.2, 0.2), 8);
      const lead = t.drifting ? -wrapAngle(Math.atan2(t.vy, t.vx) - t.heading) * -1.6 : swing * 0.4;
      l.steer = toward(l.steer, clamp(lead, -1, 1), 12);
      l.droop = toward(l.droop, t.air ? 0.34 : 0, t.air ? 14 : 30);
      l.phase += speed * STEP;
      l.wet = Math.max(0, l.wet - STEP / 1.6);
      l.caked = Math.max(0, l.caked - STEP / 1.4);
      if (jumped || t.air) l.wheels = null;
      if (!t.air) roll(t.drifting, t.vx, t.vy, l, race.time);
    });
    for (const e of race.events) happen(race, e);
    spray.step(STEP);
    cheer = Math.max(0, cheer - STEP);
  }

  /** Wheels on the ground: ruts, dust, mud and water. */
  function roll(drifting: boolean, vx: number, vy: number, l: Look, time: number) {
    const cos = Math.cos(l.heading),
      sin = Math.sin(l.heading);
    const under = surfaceAt(track, l);
    if (under === 'water') {
      l.wet = 1;
      l.grime = Math.max(0, l.grime - STEP * 0.9);
    }
    if (under === 'mud') {
      l.caked = 1;
      l.grime = Math.min(1, l.grime + STEP * 1.1);
    } else if (l.grime < 0.5) l.grime += STEP * 0.006;
    const spots = corners.map(([f, r]) => ({ x: l.x + cos * f - sin * r, y: l.y + sin * f + cos * r }));
    if (!l.wheels || Math.hypot(spots[0].x - l.wheels[0].x, spots[0].y - l.wheels[0].y) > 0.55) {
      const from = l.wheels;
      l.wheels = spots;
      if (from && ruts && !track.patches.some((p) => p.kind === 'water' && Math.hypot(l.x - p.x, l.y - p.y) < p.r + 2.4))
        spots.forEach((to, i) => {
          const slide = drifting && i > 1;
          if (under === 'mud') ruts!.press(from[i], to, theme.mud[0], theme.mud[1], 0.8, 0.3);
          else if (l.caked > 0.05) ruts!.press(from[i], to, theme.mud[0], theme.crown, 0.72, 0.16 + l.caked * 0.5);
          else if (l.wet > 0.05) ruts!.press(from[i], to, damp, theme.crown, 0.7, 0.12 + l.wet * 0.3);
          else ruts!.press(from[i], to, theme.rut, theme.crown, slide ? 0.95 : 0.66, slide ? 0.3 : 0.15);
        });
    }
    const speed = l.speed;
    if (speed < 5) return;
    const chance = Math.random();
    const tail = spots[2 + (chance * 97 < 48.5 ? 0 : 1)];
    if (under === 'water') {
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        spray.add('drop', l.x + cos * 1.4 - sin * side * 1.5, l.y + sin * 1.4 + cos * side * 1.5, wetPaint[Math.floor(Math.random() * 3)], 0.2 + Math.random() * 0.24, 0.8, {
          z: 0.4, vx: vx * 0.45 - sin * side * (4 + Math.random() * 6), vy: vy * 0.45 + cos * side * (4 + Math.random() * 6), vz: 5 + Math.random() * 6,
        });
      }
      if (chance < 0.16) spray.add('ring', l.x, l.y, '#dff6f7', 2.6, 0.7);
      return;
    }
    const mud = under === 'mud' || l.caked > 0.4;
    if (mud ? chance < 0.75 : chance < (drifting ? 0.5 : 0.1))
      spray.add('clod', tail.x, tail.y, mud ? (chance < 0.4 ? theme.mud[0] : theme.mud[1]) : chance < 0.25 ? theme.rut : theme.crown, 0.13 + Math.random() * (mud ? 0.26 : 0.16), 0.9, {
        z: 0.3, vx: -cos * (2 + Math.random() * 7) + (Math.random() - 0.5) * 7 + vx * 0.2, vy: -sin * (2 + Math.random() * 7) + (Math.random() - 0.5) * 7 + vy * 0.2, vz: 4 + Math.random() * 6,
      });
    if (under === 'mud') {
      if (chance < 0.3) ruts?.spot({ x: tail.x + (Math.random() - 0.5) * 5, y: tail.y + (Math.random() - 0.5) * 5 }, 0.2 + Math.random() * 0.3, theme.mud[0], 0.5);
      return;
    }
    if (l.wet < 0.4 && Math.random() < (drifting ? 0.85 : 0.07 + speed * 0.009))
      spray.add('puff', tail.x - cos * 0.6, tail.y - sin * 0.6, theme.dust, drifting ? 1.5 : 1, drifting ? 0.8 : 0.6, { z: 0.3, vx: vx * 0.16, vy: vy * 0.16, vz: 1.2 });
    if (drifting && Math.floor(time * 60) % 2 === 0) {
      const ready = l.nitro >= 0.4;
      for (const at of [spots[2], spots[3]])
        spray.add('spark', at.x, at.y, ready ? '#ffd84a' : '#fff1cf', ready ? 0.2 : 0.12, 0.3, { z: 0.3, vx: -cos * 9 + (Math.random() - 0.5) * 8, vy: -sin * 9 + (Math.random() - 0.5) * 8, vz: 2 + Math.random() * 4 });
    }
  }

  function happen(race: Race, e: RaceEvent) {
    const t = race.trucks[e.truck];
    if (e.kind === 'land') {
      if (e.value < 3) return;
      spray.burst('puff', { x: t.x, y: t.y }, [theme.dust], Math.min(12, 3 + e.value * 0.7), 5 + e.value * 0.4, 1.2, 0.7);
      spray.burst('clod', { x: t.x, y: t.y }, [theme.rut, theme.crown], 6, 8, 0.2, 0.7);
    } else if (e.kind === 'botch') {
      spray.burst('plank', { x: t.x, y: t.y, z: 1 }, [theme.rut, theme.crown, '#fff1cf'], 12, 13, 0.5, 0.9);
      spray.burst('puff', { x: t.x, y: t.y }, [theme.dust], 9, 8, 1.4, 0.8);
      spray.burst('glint', { x: t.x, y: t.y, z: 2 }, ['#ffd84a', '#fff6dc'], 8, 9, 0.8, 0.7);
    } else if (e.kind === 'boost') {
      spray.burst('glint', { x: t.x, y: t.y, z: 1 }, ['#ffd84a', '#fff6dc'], 6, 10, 0.8, 0.45);
    } else if (e.kind === 'wall') {
      const inks = theme.fence === 'snow' ? ['#ffffff', '#cfe6f2'] : [...theme.paint, theme.crown];
      spray.burst(theme.fence === 'snow' ? 'drop' : 'plank', { x: t.x, y: t.y, z: 0.8 }, inks, Math.min(10, 2 + e.value * 0.5), 9, theme.fence === 'snow' ? 0.36 : 0.42, 0.7);
    } else if (e.kind === 'bump') {
      spray.burst('spark', { x: t.x, y: t.y, z: 1.2 }, ['#fff1cf', '#ffc45e'], 7, 12, 0.2, 0.3);
      spray.burst('puff', { x: t.x, y: t.y }, [theme.dust], 3, 5, 1, 0.5);
    } else if (e.kind === 'crush') {
      const o = track.obstacles[e.value];
      spray.burst('plank', { x: o.x, y: o.y, z: 0.6 }, ['#c98a4b', '#8b5a33', '#e2b57a'], 13, 13, 0.7, 0.9);
      spray.burst('puff', { x: o.x, y: o.y }, [theme.dust], 4, 5, 1.1, 0.6);
    } else if (e.kind === 'pickup') {
      const p = track.pickups[e.value];
      const cash = p.kind === 'cash';
      spray.burst('glint', { x: p.x, y: p.y, z: 1.4 }, cash ? ['#ffe08a', '#ffc21a'] : ['#bff3ea', '#46c3b4'], 7, 8, 0.62, 0.5);
    } else if (e.kind === 'finish') {
      cheer = 6;
      if (!e.truck && e.value < 4) for (const side of [-1, 1]) {
        const p = pointAt(track, 0),
          d = side * (track.width / 2 + 1.5);
        spray.burst('paper', { x: p.x - Math.sin(p.angle) * d, y: p.y + Math.cos(p.angle) * d, z: 4 }, confetti, 46, 17, 0.62, 2.6);
      }
    } else if (e.kind === 'jump' && !e.truck) cheer = Math.max(cheer, 1.6);
  }

  const calmly = (t: number, rate: number) => (calm ? 0 : t * rate);

  function pickup(c: Brush, x: number, y: number, kind: 'nitro' | 'cash', t: number, seed: number) {
    const k = view!.k;
    const u = Math.max(k, 5); // never too small to recognise
    oval(c, x + u * 0.35, y + u * 0.3, u * 1.05, u * 0.55, 'rgba(33,14,20,.36)');
    const bob = y - u * (0.95 + 0.2 * Math.sin(calmly(t, 3) + seed));
    if (kind === 'cash') {
      const face = 0.35 + 0.65 * Math.abs(Math.cos(calmly(t, 2.4) + seed));
      oval(c, x, bob, u * (1.05 * face + 0.22), u * 1.27, key);
      oval(c, x, bob, u * 1.02 * face, u * 1.05, '#e29a1c');
      oval(c, x - u * 0.06, bob - u * 0.06, u * 0.82 * face, u * 0.84, '#ffdc6b');
      oval(c, x, bob, u * 0.4 * face, u * 0.44, '#e29a1c');
      return;
    }
    c.save();
    c.translate(x, bob);
    c.rotate(0.35);
    const round = (w: number, h: number, r: number, ink: string, dy = 0) => {
      c.fillStyle = ink;
      c.beginPath();
      c.roundRect((-w / 2) * u, (-h / 2 + dy) * u, w * u, h * u, r * u);
      c.fill();
    };
    round(1.95, 2.9, 0.7, key);
    round(0.9, 0.9, 0.2, key, -1.6);
    round(1.45, 2.4, 0.55, '#1f9e93');
    round(0.5, 0.6, 0.1, '#fff1cf', -1.6);
    round(1.45, 0.86, 0, '#fff6dc', 0.1);
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.fillRect(-0.5 * u, -1 * u, 0.26 * u, 0.62 * u);
    c.fillStyle = '#e2502f';
    c.beginPath();
    for (const [px, py] of [[0.16, -0.32], [-0.34, 0.2], [-0.02, 0.2], [-0.16, 0.56], [0.36, 0], [0.04, 0]]) c.lineTo(px * u, (py - 0.02) * u);
    c.fill();
    c.restore();
  }
  function crate(c: Brush, x: number, y: number, r: number, gone: boolean, seed: number) {
    const k = view!.k,
      s = r * k * 1.15;
    if (gone) {
      c.save();
      c.translate(x, y);
      for (let i = 0; i < 5; i++) {
        c.rotate(seed + i * 1.3);
        c.fillStyle = i % 2 ? '#8b5a33' : '#b67c45';
        c.fillRect(-s * 0.8, s * (i * 0.16 - 0.3), s * 1.3, s * 0.2);
      }
      c.restore();
      return;
    }
    const up = s * 1.1;
    oval(c, x + s * 0.55, y + s * 0.5, s * 1.35, s * 0.95, 'rgba(33,14,20,.34)');
    c.fillStyle = key;
    c.fillRect(x - s - 1, y - s - up - 1, s * 2 + 2, s * 2 + up + 2);
    c.fillStyle = '#a5683a';
    c.fillRect(x - s, y + s - up, s * 2, up);
    c.fillStyle = '#e0a765';
    c.fillRect(x - s, y - s - up + 0.5, s * 2, s * 2);
    c.strokeStyle = '#a96f3e';
    c.lineWidth = Math.max(1, s * 0.16);
    c.beginPath();
    c.moveTo(x - s, y - s - up);
    c.lineTo(x + s, y + s - up);
    c.moveTo(x + s, y - s - up);
    c.lineTo(x - s, y + s - up);
    c.rect(x - s + 0.5, y - s - up + 0.5, s * 2 - 1, s * 2 - 1);
    c.stroke();
  }

  /** A boulder or a fallen log, big enough to read at a glance. */
  function hazard(c: Brush, h: Hazard) {
    const k = view!.k,
      x = view!.x(h),
      y = view!.y(h),
      r = Math.max(h.r * k * 1.25, 7);
    oval(c, x + r * 0.45, y + r * 0.45, r * 1.35, r * 0.85, 'rgba(33,14,20,.38)');
    if (h.kind === 'rock') {
      oval(c, x, y - r * 0.3, r * 1.2, r * 1.05, key);
      oval(c, x, y - r * 0.34, r, r * 0.88, '#8d8780');
      oval(c, x - r * 0.25, y - r * 0.6, r * 0.55, r * 0.4, '#c4beb2');
      oval(c, x + r * 0.35, y - r * 0.05, r * 0.38, r * 0.26, '#6a645f');
      return;
    }
    // A log lies across the lane, with its rings showing at the ends.
    const a = view!.shown(h.angle) + Math.PI / 2,
      dx = Math.cos(a) * r * 1.15,
      dy = Math.sin(a) * r * 1.15;
    c.lineCap = 'round';
    for (const [wide, ink, lift] of [[1.3, key, 0.3], [1.05, '#8b5a33', 0.32], [0.4, '#c08a55', 0.55]] as const) {
      c.lineWidth = r * wide;
      c.strokeStyle = ink;
      c.beginPath();
      c.moveTo(x - dx, y - dy - r * lift);
      c.lineTo(x + dx, y + dy - r * lift);
      c.stroke();
    }
    for (const end of [-1, 1]) {
      disc(c, x + dx * end, y + dy * end - r * 0.32, r * 0.42, '#eacb94');
      disc(c, x + dx * end, y + dy * end - r * 0.32, r * 0.18, '#a7763f');
    }
  }

  /** Flames out of the back, in screen space. */
  function flame(c: Brush, p: Pose, long: number, hot: string, core: string, t: number) {
    const k = view!.k;
    const cos = Math.cos(p.angle),
      sin = Math.sin(p.angle);
    const lift = (p.up + 1.1) * LIFT * k;
    for (const side of [-0.55, 0.55]) {
      const flick = 0.8 + 0.3 * Math.sin(t * 61 + side * 9) + 0.14 * Math.sin(t * 97);
      const x = p.x - cos * 2.9 * k - sin * side * k,
        y = p.y - sin * 2.9 * k + cos * side * k - lift;
      for (const [ink, size] of [[hot, 1], [core, 0.55]] as const) {
        const l = long * flick * size * k,
          w = 0.62 * size * k;
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(x - sin * w, y + cos * w);
        c.quadraticCurveTo(x - cos * l * 0.5 - sin * w * 1.1, y - sin * l * 0.5 + cos * w * 1.1, x - cos * l, y - sin * l);
        c.quadraticCurveTo(x - cos * l * 0.5 + sin * w * 1.1, y - sin * l * 0.5 - cos * w * 1.1, x + sin * w, y - cos * w);
        c.fill();
      }
    }
  }

  function draw(c: Brush, race: Race, t: number, part: number, extra: Overlay) {
    if (!view || !ground || !ruts) return;
    if (looks.length !== race.trucks.length) looks = race.trucks.map(fresh);
    const v = view,
      { w, h, k } = v;
    looks.forEach((l, i) => (l.nitro = race.trucks[i].charge));
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.drawImage(ground.base, 0, 0, w, h);
    ruts.draw(c);
    ground.crowds.forEach((s, i) => {
      const lively = calm ? 0 : cheer > 0 ? 7 : 1.4;
      c.drawImage(s.frames[Math.floor(t * lively + i * 0.5) % 2], s.x, s.y, s.w, s.h);
    });
    track.obstacles.forEach((o, i) => race.crushed[i] && crate(c, v.x(o), v.y(o), o.r, true, i));
    spray.draw(c, v, true);

    // Things that stand up are drawn from the back of the field to the front.
    const things: { y: number; draw: () => void }[] = [];
    track.pickups.forEach((p, i) => race.pickups[i] <= 0 && things.push({ y: v.y(p), draw: () => pickup(c, v.x(p), v.y(p), p.kind, t, i * 1.7) }));
    track.obstacles.forEach((o, i) => !race.crushed[i] && things.push({ y: v.y(o), draw: () => crate(c, v.x(o), v.y(o), o.r, false, i) }));
    for (const h of track.hazards ?? []) if (h.kind === 'rock' || h.kind === 'log') things.push({ y: v.y(h), draw: () => hazard(c, h) });
    const flying: (() => void)[] = [];
    let mark: Pose | null = null;
    race.trucks.forEach((truck, i) => {
      const l = looks[i];
      const near = (a: number, b: number) => a + (b - a) * part;
      const at = { x: near(l.was.x, l.x), y: near(l.was.y, l.y) };
      const z = near(l.was.z, l.z);
      const floor = truck.air ? Math.min(z, rampHeight(track, at, truck.vx, truck.vy)) : z;
      // Tumbling: a whole turn on its side and into the air, or right round on its wheels.
      const spill = extra.spills?.[i];
      const down = spill && spill.left > 0 ? 1 - spill.left / DOWN[spill.kind] : 0;
      const whirl = Math.min(1, down * 1.5),
        turn = down ? (spill!.turn * TAU * (1 - (1 - whirl) ** 2)) : 0;
      const hop = down && spill!.kind === 'flip' ? Math.sin(Math.PI * whirl) * 2.8 : 0;
      const shake = extra.still || calm ? 0 : Math.sin(t * 47 + i * 2) * 0.03 * Math.min(1, 0.3 + l.speed / 20);
      const pose: Pose = {
        x: v.x(at), y: v.y(at) - floor * LIFT * k, up: z - floor + hop, angle: v.shown(l.was.heading + wrapAngle(l.heading - l.was.heading) * part) + (spill?.kind === 'spin' ? turn : 0),
        steer: l.steer, pitch: l.pitch, roll: l.roll + (spill?.kind === 'flip' ? turn : 0), sag: clamp(truck.squash * 0.46, -0.3, 0.42) + shake, droop: l.droop, phase: l.phase, grime: l.grime,
      };
      const r = rig(kits[i], k * ratio * (ratio < 2 ? 1.6 : 1.2));
      drawShadow(c, r, pose, k, ratio);
      if (!i) {
        mark = pose;
        ring(c, pose, truck.charge, truck.drifting);
      }
      const body = () => {
        if (truck.boost > 0) flame(c, pose, 2.6, '#ffb52e', '#fff6dc', t + i);
        if (i ? !!truck.ai && truck.nitro > 0 && l.speed > 31 : extra.nitro && truck.nitro > 0) flame(c, pose, 3.8, '#ff6a35', '#ffe08a', t + i);
        drawTruck(c, r, pose, k, ratio);
      };
      if (pose.up > 1.1) flying.push(body);
      // In a scrum your own truck is the one on top.
      else things.push({ y: v.y(at) + (i ? 0 : 2.6 * k), draw: body });
    });
    for (const thing of things.sort((a, b) => a.y - b.y)) thing.draw();
    spray.draw(c, v, false, mark);
    c.drawImage(ground.over, 0, 0, w, h);
    for (const body of flying) body();
    weather(c, t);
    if (theme.dark > 0.2) beams(c, race);
    if (mark) pointer(c, mark, t, extra);
  }

  /** A pale ring under your own truck; in a slide it fills, and turns gold when letting go will pay. */
  function ring(c: Brush, p: Pose, charge: number, sliding: boolean) {
    const k = view!.k,
      r = Math.max(3.5 * k, 14);
    c.lineWidth = Math.max(1.6, k * 0.3);
    c.strokeStyle = 'rgba(255,246,220,.75)';
    c.beginPath();
    c.ellipse(p.x, p.y, r, r * 0.86, 0, 0, TAU);
    c.stroke();
    if (!sliding) return;
    const ready = charge >= 0.4;
    c.lineWidth *= ready ? 2.2 : 1.7;
    c.strokeStyle = ready ? '#ffd02e' : '#fff6dc';
    c.beginPath();
    c.ellipse(p.x, p.y, r, r * 0.86, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (ready ? 1 : charge / 0.4));
    c.stroke();
  }
  /** The marker over your truck, and which way the thumb is asking it to go. */
  function pointer(c: Brush, p: Pose, t: number, extra: Overlay) {
    const k = view!.k,
      s = Math.max(5.5, k * 0.95);
    marker += ((extra.names ? 1.5 : 1) - marker) * 0.1;
    const x = p.x,
      y = p.y - p.up * LIFT * k - Math.max(4.3 * k, 16) - s * 0.7 - (calm ? 0 : Math.abs(Math.sin(t * 3.4)) * s * 0.5);
    const arrow = (grow: number, ink: string) => {
      const r = s * marker * grow;
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(x - r, y - r * 0.62);
      c.lineTo(x + r, y - r * 0.62);
      c.lineTo(x, y + r * 0.86);
      c.fill();
    };
    c.lineJoin = 'round';
    arrow(1.62, key);
    arrow(1, '#ffc21a');
    if (extra.names) {
      c.font = `800 ${Math.round(s * 2.1)}px ui-rounded, system-ui, sans-serif`;
      c.textAlign = 'center';
      c.lineWidth = s * 0.7;
      c.strokeStyle = key;
      c.strokeText('You', x, y - s * 2.1);
      c.fillStyle = '#fff6dc';
      c.fillText('You', x, y - s * 2.1);
    }
    if (extra.aim === null) return;
    const a = view!.shown(extra.aim),
      cos = Math.cos(a),
      sin = Math.sin(a);
    for (const [d, size, alpha] of [[6.4, 0.9, 0.95], [5, 0.6, 0.6]]) {
      const r = Math.max(4, k * 0.95) * size,
        far = Math.max(d * k, d * 4.4);
      const ax = p.x + cos * far,
        ay = p.y + sin * far;
      c.globalAlpha = alpha;
      for (const [grow, ink] of [[1.5, key], [1, '#fff6dc']] as const) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(ax + cos * r * 1.1 * grow, ay + sin * r * 1.1 * grow);
        c.lineTo(ax - cos * r * 0.7 * grow - sin * r * grow, ay - sin * r * 0.7 * grow + cos * r * grow);
        c.lineTo(ax - cos * r * 0.7 * grow + sin * r * grow, ay - sin * r * 0.7 * grow - cos * r * grow);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }

  /** Headlights, once it is dark. */
  function beams(c: Brush, race: Race) {
    const k = view!.k;
    c.globalCompositeOperation = 'lighter';
    race.trucks.forEach((_, i) => {
      const l = looks[i],
        a = view!.shown(l.heading);
      const x = view!.x(l) + Math.cos(a) * 2.6 * k,
        y = view!.y(l) + Math.sin(a) * 2.6 * k - (l.z + 1.4) * LIFT * k;
      const reach = 13 * k;
      const g = c.createRadialGradient(x, y, 0, x, y, reach);
      g.addColorStop(0, 'rgba(255,232,170,.42)');
      g.addColorStop(0.3, 'rgba(255,214,140,.17)');
      g.addColorStop(1, 'rgba(255,200,120,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, reach, a - 0.42, a + 0.42);
      c.fill();
    });
    c.globalCompositeOperation = 'source-over';
  }

  /** The air over the field: cloud shadows by day, and whatever each place has blowing about. */
  function weather(c: Brush, t: number) {
    const { w, h, k } = view!;
    const size = Math.max(w, h);
    if (theme.dark < 0.2) {
      c.globalAlpha = theme.sky === 'mist' ? 0.1 : 0.15;
      for (let i = 0; i < 2; i++) {
        const wide = size * (0.6 + i * 0.2);
        const x = ((calmly(t, 9 + i * 4) + i * size * 0.8) % (w + wide * 2)) - wide;
        c.drawImage(smudge('#2a1a3a'), x, h * (0.02 + i * 0.4), wide, wide * 0.7);
      }
      c.globalAlpha = 1;
    }
    if (theme.sky === 'smoke' || theme.sky === 'leaves')
      for (const { x, y } of ground!.chimneys)
        for (let i = 0; i < 5; i++) {
          const f = (calmly(t, 0.22) + i / 5) % 1,
            r = (1.4 + f * 4.5) * k;
          c.globalAlpha = 0.55 * (1 - f) * Math.min(1, f * 6);
          c.drawImage(smudge('#e9dccb'), x + f * 7 * k + Math.sin(f * 7 + i) * k - r, y - f * 9 * k - r, r * 2, r * 2);
        }
    if (theme.sky === 'mist')
      for (let i = 0; i < 4; i++) {
        const wide = size * 0.6;
        const x = ((calmly(t, 6 + i * 3) + i * size * 0.43) % (w + wide * 2)) - wide;
        c.globalAlpha = 0.2;
        c.drawImage(smudge('#d6e2cf'), x, h * (0.02 + i * 0.25), wide, wide * 0.24);
      }
    if (theme.sky === 'snow') {
      c.fillStyle = '#ffffff';
      const flakes = Math.round((w * h) / 9000);
      for (let i = 0; i < flakes; i++) {
        const f = calmly(t, 1);
        const x = (((i * 137.5 + Math.sin(f * 0.6 + i) * 16 + f * 9) % (w + 20)) + w + 20) % (w + 20) - 10,
          y = ((i * 91.7 + f * (22 + (i % 7) * 5)) % (h + 20)) - 10;
        c.globalAlpha = 0.5 + (i % 5) * 0.09;
        disc(c, x, y, 1 + (i % 3) * 0.55);
      }
    }
    if (theme.sky === 'leaves')
      for (let i = 0; i < 12; i++) {
        const f = calmly(t, 1);
        const x = ((i * 231.7 + f * (18 + (i % 4) * 7)) % (w + 40)) - 20,
          y = ((i * 97.3 + f * (13 + (i % 3) * 6) + Math.sin(f * 1.4 + i) * 9) % (h + 40)) - 20;
        c.globalAlpha = 0.85;
        oval(c, x, y, Math.max(1.6, k * 0.32), Math.max(1, k * 0.18), ['#f0a63c', '#d8482c', '#c9d66a'][i % 3], f * 2 + i);
      }
    if (theme.sky === 'lanterns')
      for (let i = 0; i < 26; i++) {
        const f = calmly(t, 1);
        const x = (i * 173.3 + Math.sin(f * 0.5 + i * 2) * 22 + w) % w,
          y = (i * 113.9 + Math.cos(f * 0.4 + i) * 18 + h) % h;
        c.globalAlpha = 0.25 + 0.65 * Math.max(0, Math.sin(f * 1.6 + i * 1.9));
        disc(c, x, y, 3.2, 'rgba(255,214,120,.22)');
        disc(c, x, y, 1.2, '#ffe9a6');
      }
    c.globalAlpha = 1;
  }
  return {
    resize, note, draw,
    free() {
      free();
      ruts?.free();
      ruts = null;
    },
  };
}
export type Paint = ReturnType<typeof mountPaint>;
