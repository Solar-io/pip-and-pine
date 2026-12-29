// Small vector and matrix kit. Matrices are column-major, as WebGL takes them.
export type V3 = [number, number, number];
export type M4 = Float32Array;

export const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Move `v` towards `to` by a share that does not depend on the frame rate. */
export const ease = (v: number, to: number, rate: number, dt: number) => to + (v - to) * Math.exp(-rate * dt);
export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const blend = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const parsed = new Map<string, V3>();
/** '#rrggbb' as three 0..1 numbers, still in screen (sRGB) values. */
export function rgb(hex: string): V3 {
  let out = parsed.get(hex);
  if (!out) {
    const n = parseInt(hex.slice(1), 16) || 0;
    out = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    parsed.set(hex, out);
  }
  return out;
}
/** Screen colour to light. Squaring is close enough and matches the shaders. */
export const lin = (hex: string, k = 1): V3 => rgb(hex).map((v) => v * v * k) as V3;

export function seeded(seed: number) {
  let a = seed | 0;
  return () => {
    let t = (a = (a + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y);
  const u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
export const fbm = (x: number, y: number) => noise(x, y) * 0.5 + noise(x * 2.1 + 7, y * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 3) * 0.21;

export function perspective(fov: number, aspect: number, near: number, far: number): M4 {
  const f = 1 / Math.tan(fov / 2), m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}
export function look(eye: V3, to: V3, up: V3): M4 {
  const z = norm(sub(eye, to)), x = norm(cross(up, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
export function box(half: number, near: number, far: number): M4 {
  const m = new Float32Array(16);
  m[0] = m[5] = 1 / half;
  m[10] = 2 / (near - far);
  m[14] = (far + near) / (near - far);
  m[15] = 1;
  return m;
}
export function times(a: M4, b: M4): M4 {
  const m = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) m[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return m;
}
export function inverse(m: M4): M4 {
  const o = new Float32Array(16);
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m;
  const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g;
  const G = i * p - j * n, H = i * q - k * n, I = i * r - l * n, J = j * q - k * p, K = j * r - l * p, L = k * r - l * q;
  const t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G || 1);
  o.set([
    (f * L - g * K + h * J) * t, (c * K - b * L - d * J) * t, (p * F - q * E + r * D) * t, (k * E - j * F - l * D) * t,
    (g * I - e * L - h * H) * t, (a * L - c * I + d * H) * t, (q * C - n * F - r * B) * t, (i * F - k * C + l * B) * t,
    (e * K - f * I + h * G) * t, (b * I - a * K - d * G) * t, (n * E - p * C + r * A) * t, (j * C - i * E - l * A) * t,
    (f * H - e * J - g * G) * t, (a * J - b * H + c * G) * t, (p * B - n * D - q * A) * t, (i * D - j * B + k * A) * t,
  ]);
  return o;
}
/** Six planes (a, b, c, d) of a view-projection matrix, pointing inward. */
export function planes(m: M4): Float32Array {
  const out = new Float32Array(24);
  for (let i = 0; i < 6; i++) {
    const row = i >> 1, sign = i & 1 ? -1 : 1;
    const p = [0, 1, 2, 3].map((c) => m[c * 4 + 3] + sign * m[c * 4 + row]);
    const l = Math.hypot(p[0], p[1], p[2]);
    for (let c = 0; c < 4; c++) out[i * 4 + c] = p[c] / l;
  }
  return out;
}
export function seen(p: Float32Array, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 24; i += 4) if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < -r) return false;
  return true;
}
