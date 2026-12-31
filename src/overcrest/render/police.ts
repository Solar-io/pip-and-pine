// The police car: a black and white saloon of our own, with a red and blue bar on the roof.
import type { Cop } from '../contract';
import { POLICE } from '../sim';
import { PART, trafficBody, type Body } from './bodies';
import { carFrame, local, type Car } from './fleet';
import { Puffs, SHAPE, type Quads } from './fx';
import type { Land } from './land';
import { clamp, type V3 } from './math';

const RED = '#ff2a20', BLUE = '#2f6bff';

/** The traffic saloon, with white doors and roof (the trim colour) and the lamps. */
export function policeBody(): Body {
  const body = trafficBody('sedan'), m = body.mesh;
  for (const side of [-1, 1]) m.ink('#ffffff', { mat: PART.trim }).box(side * 0.925, 0.36, 0.05, 0.03, 0.56, 1.5, { ao: 1 });
  m.ink('#ffffff', { mat: PART.trim }).box(0, 1.5, 0.15, 1.16, 0.05, 0.9, { ao: 1 });
  // White across the boot and the back bumper: from behind is how it is mostly seen.
  m.ink('#ffffff', { mat: PART.trim }).box(0, 1.06, 1.66, 1.3, 0.04, 0.56, { ao: 1 }).box(0, 0.4, 2.17, 1.52, 0.14, 0.03, { ao: 1 });
  m.ink('#1d2527', { mat: PART.black }).box(0, 1.54, 0.1, 1.1, 0.06, 0.3, { ao: 1 });
  m.ink(RED, { mat: PART.tail }).box(-0.34, 1.6, 0.1, 0.4, 0.14, 0.24, { ao: 1 });
  m.ink(BLUE, { mat: PART.lamp }).box(0.34, 1.6, 0.1, 0.4, 0.14, 0.24, { ao: 1 });
  return body;
}

export function drawPolice(land: Land, c: Cop, s: number, x: number, ramp: { y: number; pitch: number }, wheel: number, day: number, clock: number, quads: Quads, puffs: Puffs, dt: number) {
  const p = land.spot(s), q = land.place(s, x), wrecked = c.phase === 'wrecked';
  // Over and over once it has had its crash.
  const t = wrecked ? c.t : 0, tumbled = wrecked ? POLICE.wreck - t : 0;
  const hop = wrecked ? Math.abs(Math.sin(t * 4.2)) * clamp(t * 0.7) : 0;
  const frame = carFrame([q[0], q[1] + ramp.y + hop, q[2]], p.heading + tumbled * 2.4, Math.atan(p.grade) + ramp.pitch, tumbled * 7, wrecked ? 0.62 : 0);
  const car: Car = { shape: 'police', frame, paint: '#14181d', trim: '#f4f2ea', lights: 1, day, spin: s / wheel, steer: 0 };
  if (!wrecked) {
    // Turn and turn about, under three flashes a second.
    const red = Math.floor(clock * 5) % 2 === 0;
    quads.board(local(frame, [red ? -0.34 : 0.34, 1.72, 0.1]), 1.5, 1.5, red ? RED : BLUE, 0.85, SHAPE.halo);
  } else if (dt > 0) {
    const at = local(frame, [0, 0.7, 0]), fly = (k: number): V3 => [(Math.random() - 0.5) * k, 1 + Math.random() * k * 0.6, (Math.random() - 0.5) * k];
    puffs.add(at, fly(3), { life: 0.9, size: 0.45, grow: 2, color: '#8a817a', alpha: 0.42, drag: 1.6, floor: q[1] });
    if (tumbled < 0.7) for (let n = 0; n < 3; n++) puffs.add(at, fly(14), { shape: SHAPE.spark, color: n % 2 ? RED : BLUE, alpha: 0.9, size: 0.05, grow: 0, long: 0.6, life: 0.5, fall: 15, drag: 0.5, floor: q[1] + 0.04 });
  }
  return { car, ground: q[1] };
}
