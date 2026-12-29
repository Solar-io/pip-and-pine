import { type Brush, grain, line, poly } from './ink';
import type { Obstacle } from './model';
import type { Camera, Plane } from './road';

export interface Hole {
  near: number;
  back: number;
  lane: number;
  kind: Obstacle;
}

const inks = {
  gap: { lip: '#c98f5c', wall: '#6b3b2e', deep: '#150a10', glow: '#8a2f1a' },
  crack: { lip: '#fff3d6', wall: '#8a8174', deep: '#232a3d', glow: '#3c4d66' },
};

/** A hole in one lane. Its far wall and depth show, so it never passes for a patch of paint. */
export function hole(c: Brush, cam: Camera, h: Hole, from: number) {
  const near = Math.max(from, h.near);
  if (h.back <= near) return;
  const a = cam.along(near),
    b = cam.along(h.back);
  if (h.kind === 'fallen') return fallen(c, cam, h, near);
  const ink = inks[h.kind as 'gap' | 'crack'] ?? inks.gap;
  const at = (p: Plane, u: number) => p.x + (h.lane + u) * p.lane;
  const rough = h.kind === 'crack';
  const tall = a.y - b.y;
  if (!rough) {
    poly(c, ink.deep, at(b, -0.47), b.y, at(b, 0.47), b.y, at(a, 0.47), a.y, at(a, -0.47), a.y);
    if (tall < 3) return;
    poly(c, ink.glow, at(b, -0.3), b.y + tall * 0.62, at(b, 0.3), b.y + tall * 0.62, at(a, 0.36), a.y, at(a, -0.36), a.y);
    poly(c, ink.wall, at(b, -0.47), b.y, at(b, 0.47), b.y, at(b, 0.44), b.y + tall * 0.34, at(b, 0.2), b.y + tall * 0.26,
      at(b, -0.1), b.y + tall * 0.38, at(b, -0.44), b.y + tall * 0.28);
    poly(c, ink.lip, at(b, -0.47), b.y - b.k, at(b, 0.47), b.y - b.k, at(b, 0.47), b.y + tall * 0.07, at(b, -0.47), b.y + tall * 0.07);
    // The rails end in the air.
    for (const u of [-0.27, 0.27]) {
      const lean = u < 0 ? -1 : 1;
      line(c, '#221c28', 8 * a.k, at(a, u), a.y + 3 * a.k, at(a, u * 1.02), a.y - tall * 0.2, at(a, u) + lean * 9 * a.k, a.y - tall * 0.34 - 7 * a.k);
      line(c, '#c9d4d2', 4 * a.k, at(a, u), a.y + 3 * a.k, at(a, u * 1.02), a.y - tall * 0.2, at(a, u) + lean * 9 * a.k, a.y - tall * 0.34 - 7 * a.k);
      line(c, '#c9d4d2', 4 * b.k, at(b, u), b.y - b.k, at(b, u), b.y + tall * 0.1, at(b, u) - lean * 5 * b.k, b.y + tall * 0.2);
    }
    // Splintered sleepers along both sides.
    for (const side of [-1, 1]) {
      for (const f of [0.24, 0.62]) {
        const x = at(a, side * 0.47) + (at(b, side * 0.47) - at(a, side * 0.47)) * f,
          y = a.y - tall * f,
          w = -side * a.lane * (0.16 - f * 0.08);
        poly(c, '#8d5a3c', x, y - tall * 0.09, x + w, y - tall * 0.05, x + w * 0.7, y, x + w * 1.15, y + tall * 0.03, x, y + tall * 0.06);
      }
    }
    return;
  }
  // A crack zigzags right across the lane.
  const pts: number[] = [],
    back: number[] = [],
    n = 7;
  for (let i = 0; i <= n; i++) {
    const u = -0.5 + i / n;
    const bend = (i % 2 ? 0.2 : -0.04) + 0.14 * grain(i + h.lane * 5);
    pts.push(at(a, u), a.y - tall * bend);
    back.push(at(b, u), b.y + tall * ((i % 2 ? 0.02 : 0.2) + 0.12 * grain(i * 3 + h.lane)));
  }
  const face: number[] = [];
  for (let i = 0; i <= n; i++) face.push(back[i * 2]!, back[i * 2 + 1]!);
  for (let i = n; i >= 0; i--) face.push(back[i * 2]!, back[i * 2 + 1]! + tall * (0.26 + 0.1 * grain(i)));
  const rim: number[] = [];
  for (let i = 0; i <= n; i++) rim.push(pts[i * 2]!, pts[i * 2 + 1]! + tall * 0.05);
  const outline = [...back];
  for (let i = n; i >= 0; i--) outline.push(pts[i * 2]!, pts[i * 2 + 1]!);
  poly(c, ink.deep, ...outline);
  if (tall < 3) return;
  c.save();
  poly(c, ink.wall, ...face);
  c.restore();
  line(c, ink.lip, Math.max(1, 3.4 * b.k), ...back);
  line(c, '#5c564f', Math.max(1, 4 * a.k), ...rim);
  // Hairlines run out into the lane.
  for (const u of [-0.31, 0.16, 0.36]) {
    line(c, '#6d665c', 2.4 * a.k, at(a, u), a.y + tall * 0.02, at(a, u + 0.05), a.y + 10 * a.k, at(a, u - 0.02), a.y + 21 * a.k);
  }
}

// The deck itself has a lane missing here (see Slice.bare): add the broken ends.
function fallen(c: Brush, cam: Camera, h: Hole, near: number) {
  const inner = h.lane < 0 ? -0.5 : 0.5,
    outer = h.lane * 1.6,
    out = h.lane;
  const b = cam.along(h.back),
    a = cam.along(near);
  const at = (p: Plane, off: number) => p.x + off * p.lane;
  // The far end stands over the drop.
  const w = 30 * b.k;
  poly(c, '#6e6a68', at(b, inner), b.y, at(b, outer), b.y, at(b, outer * 0.96), b.y + w * 1.5, at(b, inner + out * 0.7), b.y + w * 0.9,
    at(b, inner + out * 0.4), b.y + w * 2, at(b, inner + out * 0.1), b.y + w);
  poly(c, '#fff3d6', at(b, inner), b.y - 2 * b.k, at(b, outer), b.y - 2 * b.k, at(b, outer), b.y + 3 * b.k, at(b, inner), b.y + 3 * b.k);
  // Bitten edge along the lane that is left, with its own thickness beneath.
  for (let m = Math.ceil(near / 1.4) * 1.4, i = 0; m < h.back; m += 1.4, i++) {
    const p = cam.along(m),
      q = cam.along(Math.min(h.back, m + 1.4));
    const g = grain(Math.round(i * 7 + h.lane)),
      bite = 0.05 + 0.11 * g;
    poly(c, '#5b5a60', at(p, inner), p.y, at(p, inner + out * bite), p.y + 5 * p.k, at(q, inner + out * bite * 0.5), q.y + 9 * q.k, at(q, inner), q.y);
    poly(c, '#d8ccb2', at(p, inner), p.y, at(p, inner + out * bite), p.y - 1 * p.k, at(q, inner + out * bite * 0.4), q.y, at(q, inner), q.y);
  }
  // The near end, cracked through.
  if (near > h.near - 0.01) {
    poly(c, '#d8ccb2', at(a, inner), a.y + a.k, at(a, inner + out * 0.2), a.y - 13 * a.k, at(a, inner + out * 0.42), a.y - 2 * a.k,
      at(a, inner + out * 0.7), a.y - 17 * a.k, at(a, outer), a.y + a.k);
    line(c, '#fff3d6', 2.5 * a.k, at(a, inner), a.y - a.k, at(a, inner + out * 0.2), a.y - 14 * a.k, at(a, inner + out * 0.42), a.y - 3 * a.k,
      at(a, inner + out * 0.7), a.y - 18 * a.k, at(a, outer), a.y);
  }
  // Pieces still dropping away.
  for (let i = 0; i < 4; i++) {
    const z = near + ((h.back - near) * (i + 0.6)) / 4.4,
      p = cam.along(z),
      fall = (cam.project(0).k * 0 + ((i * 0.37 + z * 0.13) % 1)) * 60;
    const x = at(p, inner + out * (0.35 + 0.5 * grain(i + 4))),
      s = (9 + 11 * grain(i)) * p.k;
    poly(c, '#7a7672', x - s, p.y + fall * p.k, x - s * 0.2, p.y + (fall - 9) * p.k, x + s, p.y + (fall - 3) * p.k, x + s * 0.6, p.y + (fall + 11) * p.k);
    poly(c, '#d8ccb2', x - s, p.y + fall * p.k, x - s * 0.2, p.y + (fall - 9) * p.k, x + s, p.y + (fall - 3) * p.k, x, p.y + (fall + 2) * p.k);
  }
}
