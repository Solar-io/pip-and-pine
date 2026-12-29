// One camera for both views: low behind the wagon, or high and far back for the whole road.
import { type Brush, clamp, mix } from './ink';

export interface View {
  x: number;
  z: number; // what it looks at
  pitch: number;
  far: number;
  unit: number; // pixels per space at the wagon
  foot: number; // the wagon's height on screen, 0 to 1
  air: number; // how much haze the distance has
  map: number; // 1 for the whole road
  mid: number; // where the wagon sits across the screen, 0 to 1: half way, unless cards cover one side
  after?: number; // leave out everything nearer than this
  plain?: boolean; // no signs
}
export type Lens = ReturnType<typeof lens>;
export function lens(view: View, W: number, H: number) {
  const { x, z, pitch, far, unit, foot, mid } = view;
  const cos = Math.cos(pitch),
    sin = Math.sin(pitch),
    F = unit * far,
    cy = H * foot,
    cz = z - far * cos,
    ch = far * sin;
  const P = (px: number, pz: number, h = 0) => {
    const dz = pz - cz,
      dy = h - ch,
      d = dz * cos - dy * sin,
      k = F / Math.max(0.05, d);
    return { x: W * mid + k * (px - x), y: cy - k * (dy * cos + dz * sin), k, d };
  };
  return {
    P,
    W,
    H,
    cos,
    sin,
    F,
    near: Math.min(1.1, far * 0.24),
    horizon: cy - F * Math.tan(pitch),
    view,
    unit,
    haze: (d: number) => view.air * clamp((d - far - 3.5) / 21) ** 0.8 * 0.82,
  };
}
/** Clip a ground polygon to what is in front of the lens, then project it. */
export function flat(V: Lens, pts: number[][], h = 0) {
  const out: number[] = [],
    q = pts.map((p) => ({ p, v: V.P(p[0], p[1], h) }));
  for (let i = 0; i < q.length; i++) {
    const a = q[i],
      b = q[(i + 1) % q.length],
      ain = a.v.d > V.near,
      bin = b.v.d > V.near;
    if (ain) out.push(a.v.x, a.v.y);
    if (ain !== bin) {
      const t = (V.near - a.v.d) / (b.v.d - a.v.d),
        c = V.P(mix(a.p[0], b.p[0], t), mix(a.p[1], b.p[1], t), h);
      out.push(c.x, c.y);
    }
  }
  return out;
}
/** Lie something flat on the ground, reading straight on: 100 drawing units = 1 space. */
export function lay(c: Brush, V: Lens, x: number, z: number, scale = 1, h = 0.05) {
  const o = V.P(x, z, h),
    r = V.P(x + 0.1, z, h),
    u = V.P(x, z + 0.1, h),
    m = scale / 10;
  c.transform((r.x - o.x) * m, (r.y - o.y) * m, -(u.x - o.x) * m, -(u.y - o.y) * m, o.x, o.y);
  return o;
}
/** Behind the wagon. `left`: it is rolling left, so look a little that way. `wide`: back off to show a fork. */
export const follow = (p: { x: number; z: number }, W: number, H: number, look = 0, wide = 1): View => {
  const small = W < 600,
    unit = Math.min(H * (small ? 0.136 : 0.126), W / 6.3) / wide;
  return {
    x: clamp(p.x + look * 0.5, -7.2, 7.2),
    z: p.z,
    pitch: 0.665,
    far: 4.3,
    unit,
    foot: small ? 0.68 : 0.605,
    air: 1,
    map: 0,
    mid: 0.5,
  };
};
/** The whole road, from the first gate to the lodge. */
export const whole = (W: number, H: number): View => ({
  x: 0,
  z: 15,
  pitch: 1.02,
  far: 72,
  unit: Math.min(W / 16.6, H / (W < 600 ? 32.8 : 33.8)),
  foot: 0.525,
  air: 0,
  map: 1,
  mid: 0.5,
});
