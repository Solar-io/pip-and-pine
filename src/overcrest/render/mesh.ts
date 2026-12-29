// A pen that draws solid shapes. Colours are screen values; the shader turns them into light.
import { cross, hash, norm, rgb, sub, type V3 } from './math';

// Surfaces the world shader knows how to texture.
export const MAT = {
  plain: 0, leaf: 1, facade: 2, rock: 3, wood: 4, glass: 5, sign: 6, lava: 7, cloth: 8, ground: 9, tiles: 10, metal: 11, ice: 12, kerb: 13, stone: 14,
} as const;
// Facade patterns, passed as the third material number.
export const WALL = { harbor: 0, tower: 1, shop: 2, chalet: 3, temple: 4, adobe: 5 } as const;

export interface Ink { mat?: number; tint?: number; glow?: number; sway?: number; look?: number; shut?: number }
type Place = [ax: number, bx: number, cx: number, dx: number, ay: number, by: number, cy: number, dy: number, az: number, bz: number, cz: number, dz: number];

export class Mesh {
  pos: number[] = [];
  nrm: number[] = []; // xyz and sway
  col: number[] = []; // rgb and glow
  uv: number[] = [];
  mat: number[] = []; // surface, tint share, look, share of daylight shut out
  idx: number[] = [];
  private color: V3 = [1, 1, 1];
  private pen: Required<Ink> = { mat: 0, tint: 0, glow: 0, sway: 0, look: 0, shut: 0 };
  private m: Place = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

  get size() {
    return this.pos.length / 3;
  }
  ink(color: string | V3, ink: Ink = {}) {
    this.color = typeof color === 'string' ? rgb(color) : color;
    this.pen = { mat: 0, tint: 0, glow: 0, sway: 0, look: 0, shut: 0, ...ink };
    return this;
  }
  /** Draw inside a moved, turned (y, then x, then z) and scaled frame. */
  at(x: number, y: number, z: number, draw: () => void, ry = 0, scale: number | V3 = 1, rx = 0, rz = 0) {
    const keep = this.m;
    const [sx, sy, sz] = typeof scale === 'number' ? [scale, scale, scale] : scale;
    const cy = Math.cos(ry), s1 = Math.sin(ry), cx = Math.cos(rx), s2 = Math.sin(rx), cz = Math.cos(rz), s3 = Math.sin(rz);
    // Ry · Rx · Rz
    const r = [
      cy * cz + s1 * s2 * s3, -cy * s3 + s1 * s2 * cz, s1 * cx,
      cx * s3, cx * cz, -s2,
      -s1 * cz + cy * s2 * s3, s1 * s3 + cy * s2 * cz, cy * cx,
    ];
    const l = [r[0] * sx, r[1] * sy, r[2] * sz, x, r[3] * sx, r[4] * sy, r[5] * sz, y, r[6] * sx, r[7] * sy, r[8] * sz, z];
    const k = keep, out = [] as number[];
    for (let row = 0; row < 3; row++)
      for (let c = 0; c < 4; c++)
        out.push(k[row * 4] * l[c] + k[row * 4 + 1] * l[4 + c] + k[row * 4 + 2] * l[8 + c] + (c === 3 ? k[row * 4 + 3] : 0));
    this.m = out as unknown as Place;
    draw();
    this.m = keep;
    return this;
  }
  move(p: V3): V3 {
    const m = this.m;
    return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
  }
  private turn(n: V3): V3 {
    // Good for rotations and gentle stretches, which is all the props use.
    const m = this.m;
    return norm([m[0] * n[0] + m[1] * n[1] + m[2] * n[2], m[4] * n[0] + m[5] * n[1] + m[6] * n[2], m[8] * n[0] + m[9] * n[1] + m[10] * n[2]]);
  }
  /** A vertex in local space. */
  v(p: V3, n: V3, u = 0, w = 0, shade = 1, sway = this.pen.sway) {
    const q = this.move(p), r = this.turn(n);
    this.pos.push(q[0], q[1], q[2]);
    this.nrm.push(r[0], r[1], r[2], sway);
    this.col.push(this.color[0] * shade, this.color[1] * shade, this.color[2] * shade, this.pen.glow);
    this.uv.push(u, w);
    this.mat.push(this.pen.mat, this.pen.tint, this.pen.look, this.pen.shut);
    return this.size - 1;
  }
  tri(a: number, b: number, c: number) {
    this.idx.push(a, b, c);
  }
  /** Flat quad, corners anticlockwise seen from the front. `uv` runs in metres unless given. */
  quad(a: V3, b: V3, c: V3, d: V3, uv?: [number, number, number, number], low = 1, high = 1) {
    let n = norm(cross(sub(b, a), sub(d, a)));
    if (!Number.isFinite(n[0]) || (n[0] === 0 && n[1] === 0 && n[2] === 0)) n = norm(cross(sub(c, b), sub(d, b)));
    const [u0, v0, u1, v1] = uv ?? [0, 0, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2])];
    const i = this.v(a, n, u0, v0, low);
    this.v(b, n, u1, v0, low);
    this.v(c, n, u1, v1, high);
    this.v(d, n, u0, v1, high);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  }
  face(a: V3, b: V3, c: V3, low = 1, high = 1) {
    const n = norm(cross(sub(b, a), sub(c, a)));
    const i = this.v(a, n, 0, 0, low);
    this.v(b, n, 1, 0, low);
    this.v(c, n, 0.5, 1, high);
    this.idx.push(i, i + 1, i + 2);
    return this;
  }
  /** A box standing on `y`, its foot a little darker than its top. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, o: { ao?: number; top?: boolean; under?: boolean; taper?: number } = {}) {
    const { ao = 0.82, top = true, under = false, taper = 1 } = o;
    const a = w / 2, b = d / 2, p = a * taper, q = b * taper, t = y + h;
    this.quad([x - a, y, z + b], [x + a, y, z + b], [x + p, t, z + q], [x - p, t, z + q], undefined, ao);
    this.quad([x + a, y, z - b], [x - a, y, z - b], [x - p, t, z - q], [x + p, t, z - q], undefined, ao);
    this.quad([x + a, y, z + b], [x + a, y, z - b], [x + p, t, z - q], [x + p, t, z + q], undefined, ao);
    this.quad([x - a, y, z - b], [x - a, y, z + b], [x - p, t, z + q], [x - p, t, z - q], undefined, ao);
    if (top) this.quad([x - p, t, z + q], [x + p, t, z + q], [x + p, t, z - q], [x - p, t, z - q]);
    if (under) this.quad([x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], undefined, ao, ao);
    return this;
  }
  /** Turned on a lathe: `profile` lists [radius, height] from the bottom up. */
  lathe(profile: [number, number][], n = 10, o: { flat?: boolean; ao?: number; x?: number; z?: number; from?: number; to?: number } = {}) {
    const { flat = false, ao = 0.85, x = 0, z = 0, from = 0, to = Math.PI * 2 } = o;
    const y0 = profile[0][1], span = profile[profile.length - 1][1] - y0 || 1;
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, h0] = profile[k], [r1, h1] = profile[k + 1];
      const slope = norm([h1 - h0, r0 - r1, 0]);
      const s0 = ao + (1 - ao) * ((h0 - y0) / span), s1 = ao + (1 - ao) * ((h1 - y0) / span);
      let last: [number, number] | undefined;
      for (let i = 0; i <= n; i++) {
        const t = from + ((to - from) * i) / n, c = Math.cos(t), s = Math.sin(t);
        if (flat) {
          if (i === n) break;
          const e = from + ((to - from) * (i + 1)) / n, c2 = Math.cos(e), s2 = Math.sin(e);
          this.quad([x + c2 * r0, h0, z + s2 * r0], [x + c * r0, h0, z + s * r0], [x + c * r1, h1, z + s * r1], [x + c2 * r1, h1, z + s2 * r1], undefined, s0, s1);
          continue;
        }
        const normal: V3 = [c * slope[0], slope[1], s * slope[0]];
        const a = this.v([x + c * r0, h0, z + s * r0], normal, (i / n) * 6.28 * Math.max(r0, r1), h0, s0);
        const b = this.v([x + c * r1, h1, z + s * r1], normal, (i / n) * 6.28 * Math.max(r0, r1), h1, s1);
        if (last) this.idx.push(a, last[0], last[1], a, last[1], b);
        last = [a, b];
      }
    }
    return this;
  }
  tube(x: number, y: number, z: number, r: number, h: number, n = 8, top = r) {
    return this.at(x, y, z, () => this.lathe([[r, 0], [top, h], [0, h]], n));
  }
  /** A straight round bar between two points. */
  bar(a: V3, b: V3, r: number, n = 5, end = r) {
    const d = sub(b, a), len = Math.hypot(d[0], d[1], d[2]);
    const f = norm(d), side = Math.abs(f[1]) > 0.95 ? norm(cross(f, [1, 0, 0])) : norm(cross(f, [0, 1, 0])), up = cross(side, f);
    let last: [number, number] | undefined;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const q: V3 = [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s];
      const p = this.v([a[0] + q[0] * r, a[1] + q[1] * r, a[2] + q[2] * r], q, i / n, 0);
      const e = this.v([b[0] + q[0] * end, b[1] + q[1] * end, b[2] + q[2] * end], q, i / n, len);
      if (last) this.idx.push(last[0], e, p, last[0], last[1], e);
      last = [p, e];
    }
    return this;
  }
  /** A lumpy ball: treetops, boulders, snow. `lump` 0..1, `flat` facets it. */
  ball(x: number, y: number, z: number, rx: number, ry = rx, rz = rx, o: { lump?: number; flat?: boolean; seed?: number; ao?: number; fine?: boolean } = {}) {
    const { lump = 0, flat = false, seed = 1, ao = 0.6, fine = true } = o;
    const { points, faces } = fine ? ico1 : ico0;
    const out = points.map((p, i): V3 => {
      const k = 1 + (hash(i * 7 + seed * 131, seed) - 0.5) * 2 * lump;
      return [x + p[0] * rx * k, y + p[1] * ry * k, z + p[2] * rz * k];
    });
    const shade = (p: V3) => ao + (1 - ao) * Math.max(0, Math.min(1, (p[1] - y) / (2 * ry) + 0.55));
    if (flat) {
      for (const [a, b, c] of faces) {
        const n = norm(cross(sub(out[b], out[a]), sub(out[c], out[a])));
        const j = 0.93 + hash(a * 31 + b, c + seed) * 0.14;
        const i = this.v(out[a], n, out[a][0] + out[a][2], out[a][1], shade(out[a]) * j);
        this.v(out[b], n, out[b][0] + out[b][2], out[b][1], shade(out[b]) * j);
        this.v(out[c], n, out[c][0] + out[c][2], out[c][1], shade(out[c]) * j);
        this.idx.push(i, i + 1, i + 2);
      }
      return this;
    }
    const base = this.size;
    points.forEach((p, i) => this.v(out[i], norm([p[0] / rx, p[1] / ry, p[2] / rz]), out[i][0] + out[i][2], out[i][1], shade(out[i])));
    for (const [a, b, c] of faces) this.idx.push(base + a, base + b, base + c);
    return this;
  }
  /** A flat outline (anticlockwise, x right and y up) given thickness from z0 back to z1. */
  slab(outline: [number, number][], z0: number, z1: number, o: { back?: boolean; uv?: number } = {}) {
    const k = o.uv ?? 1;
    for (const [a, b, c] of ears(outline)) {
      const i = this.size;
      for (const j of [a, b, c]) this.v([outline[j][0], outline[j][1], z0], [0, 0, 1], outline[j][0] * k, outline[j][1] * k);
      this.idx.push(i, i + 1, i + 2);
      if (o.back === false) continue;
      const e = this.size;
      for (const j of [a, c, b]) this.v([outline[j][0], outline[j][1], z1], [0, 0, -1], outline[j][0] * k, outline[j][1] * k);
      this.idx.push(e, e + 1, e + 2);
    }
    if (z0 !== z1)
      outline.forEach((p, i) => {
        const q = outline[(i + 1) % outline.length];
        this.quad([p[0], p[1], z0], [p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], undefined, 0.8, 0.8);
      });
    return this;
  }
  /** Ridge roof along x, eaves hanging over a w × d plan. */
  gable(x: number, y: number, z: number, w: number, d: number, h: number, over = 0.4) {
    const a = w / 2 + over, b = d / 2 + over, drop = (h * over) / (d / 2);
    this.quad([x - a, y - drop, z + b], [x + a, y - drop, z + b], [x + a, y + h, z], [x - a, y + h, z]);
    this.quad([x + a, y - drop, z - b], [x - a, y - drop, z - b], [x - a, y + h, z], [x + a, y + h, z]);
    return this;
  }
  /** Four-sided roof coming to a short ridge. */
  hip(x: number, y: number, z: number, w: number, d: number, h: number, over = 0.4, ridge = 0.25) {
    const a = w / 2 + over, b = d / 2 + over, r = (w / 2) * ridge;
    this.quad([x - a, y, z + b], [x + a, y, z + b], [x + r, y + h, z], [x - r, y + h, z]);
    this.quad([x + a, y, z - b], [x - a, y, z - b], [x - r, y + h, z], [x + r, y + h, z]);
    this.quad([x + a, y, z + b], [x + a, y, z - b], [x + r, y + h, z], [x + r, y + h, z]);
    this.quad([x - a, y, z - b], [x - a, y, z + b], [x - r, y + h, z], [x - r, y + h, z]);
    return this;
  }
  copy(from: Mesh) {
    const base = this.size;
    from.pos.forEach((v) => this.pos.push(v));
    from.nrm.forEach((v) => this.nrm.push(v));
    from.col.forEach((v) => this.col.push(v));
    from.uv.forEach((v) => this.uv.push(v));
    from.mat.forEach((v) => this.mat.push(v));
    from.idx.forEach((v) => this.idx.push(v + base));
    return this;
  }
}

function solid(fine: boolean) {
  const t = (1 + Math.sqrt(5)) / 2;
  const points: V3[] = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map(norm);
  let faces: V3[] = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  if (fine) {
    const seen = new Map<string, number>();
    const mid = (a: number, b: number) => {
      const key = a < b ? a + '.' + b : b + '.' + a;
      let i = seen.get(key);
      if (i === undefined) {
        const p = points[a], q = points[b];
        i = points.push(norm([p[0] + q[0], p[1] + q[1], p[2] + q[2]])) - 1;
        seen.set(key, i);
      }
      return i;
    };
    faces = faces.flatMap(([a, b, c]): V3[] => {
      const p = mid(a, b), q = mid(b, c), r = mid(c, a);
      return [[a, p, r], [b, q, p], [c, r, q], [p, q, r]];
    });
  }
  return { points, faces };
}
const ico0 = solid(false), ico1 = solid(true);

/** Cut a simple anticlockwise outline into triangles. */
export function ears(p: [number, number][]): [number, number, number][] {
  const left = p.map((_, i) => i), out: [number, number, number][] = [];
  const area = (a: number, b: number, c: number) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]);
  let guard = 400;
  while (left.length > 2 && guard--) {
    let cut = false;
    for (let i = 0; i < left.length; i++) {
      const a = left[(i + left.length - 1) % left.length], b = left[i], c = left[(i + 1) % left.length];
      if (area(a, b, c) <= 0) continue;
      if (left.some((q) => q !== a && q !== b && q !== c && area(a, b, q) >= 0 && area(b, c, q) >= 0 && area(c, a, q) >= 0)) continue;
      out.push([a, b, c]);
      left.splice(i, 1);
      cut = true;
      break;
    }
    if (!cut) break;
  }
  return out;
}

export const STRIDE = 32;
/** Pack meshes one after another into the byte layout the shaders read. */
export function pack(meshes: Mesh[]) {
  let points = 0, corners = 0;
  for (const m of meshes) (points += m.size), (corners += m.idx.length);
  const bytes = new ArrayBuffer(points * STRIDE), f = new Float32Array(bytes), i8 = new Int8Array(bytes), u8 = new Uint8Array(bytes), index = new Uint32Array(corners);
  const spans: { first: number; count: number; base: number }[] = [];
  let v = 0, k = 0;
  for (const m of meshes) {
    const base = v;
    spans.push({ first: k, count: m.idx.length, base });
    for (let i = 0; i < m.size; i++, v++) {
      const o = v * 8, b = v * STRIDE;
      f[o] = m.pos[i * 3];
      f[o + 1] = m.pos[i * 3 + 1];
      f[o + 2] = m.pos[i * 3 + 2];
      for (let c = 0; c < 4; c++) {
        i8[b + 12 + c] = Math.round(Math.max(-1, Math.min(1, m.nrm[i * 4 + c])) * 127);
        u8[b + 16 + c] = Math.round(Math.max(0, Math.min(1, m.col[i * 4 + c])) * 255);
        u8[b + 28 + c] = c & 1 ? Math.round(m.mat[i * 4 + c] * 255) : m.mat[i * 4 + c];
      }
      f[o + 5] = m.uv[i * 2];
      f[o + 6] = m.uv[i * 2 + 1];
    }
    for (const i of m.idx) index[k++] = i + base;
  }
  return { bytes, index, spans };
}
