// Column-major 4x4 matrices, only what the arena needs. World: x right, y up, z towards the viewer.
export type Mat = Float32Array<ArrayBuffer>;
export type V3 = [number, number, number];

export const identity = (out = new Float32Array(16)): Mat => {
  out.fill(0);
  out[0] = out[5] = out[10] = out[15] = 1;
  return out;
};
export function mul(a: Mat, b: Mat, out = new Float32Array(16)): Mat {
  for (let c = 0; c < 4; c++) {
    const x = b[c * 4],
      y = b[c * 4 + 1],
      z = b[c * 4 + 2],
      w = b[c * 4 + 3];
    for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * x + a[4 + r] * y + a[8 + r] * z + a[12 + r] * w;
  }
  return out;
}
const scratch = new Float32Array(16);
const apply = (m: Mat, step: Mat) => {
  mul(m, step, scratch);
  m.set(scratch);
  return m;
};
const part = new Float32Array(16);
/** These all change `m` in place, the way a transform is written: outermost first. */
export function move(m: Mat, x: number, y: number, z: number) {
  identity(part);
  part[12] = x;
  part[13] = y;
  part[14] = z;
  return apply(m, part);
}
export function scale(m: Mat, x: number, y: number, z: number) {
  identity(part);
  part[0] = x;
  part[5] = y;
  part[10] = z;
  return apply(m, part);
}
export function turn(m: Mat, axis: 'x' | 'y' | 'z', angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  identity(part);
  const [i, j] = axis === 'x' ? [1, 2] : axis === 'y' ? [2, 0] : [0, 1];
  part[i * 4 + i] = part[j * 4 + j] = c;
  part[i * 4 + j] = s;
  part[j * 4 + i] = -s;
  return apply(m, part);
}
export const point = (m: Mat, [x, y, z]: V3): V3 => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => {
  const d = Math.hypot(...a) || 1;
  return [a[0] / d, a[1] / d, a[2] / d];
};
export function perspective(fov: number, aspect: number, near: number, far: number): Mat {
  const f = 1 / Math.tan(fov / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}
export function ortho(half: number, near: number, far: number): Mat {
  const m = identity();
  m[0] = m[5] = 1 / half;
  m[10] = 2 / (near - far);
  m[14] = (far + near) / (near - far);
  return m;
}
export function look(eye: V3, at: V3, up: V3 = [0, 1, 0]): Mat {
  const z = unit(sub(eye, at)),
    x = unit(cross(up, z)),
    y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
/** '#rrggbb' to 0..1. */
export function rgb(hex: string): V3 {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export const blend = (a: string, b: string, t: number): string => {
  const x = rgb(a),
    y = rgb(b);
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(mix(v, y[i], t) * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
/** A small repeatable generator, so an arena is dressed the same way every time. */
export function dice(seed: number) {
  let n = seed % 2147483647 || 1;
  return () => (n = (n * 48271) % 2147483647) / 2147483647;
}
