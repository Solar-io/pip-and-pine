// Flat-shaded solids. Every face owns its corners, so an edge is always a crisp edge.
import { cross, dot, identity, move, point, rgb, scale, sub, turn, unit, type Mat, type V3 } from './math';

export const STRIDE = 28; // position 3f, normal 3b, colour 4ub, uv 2us, (bone, ink, glow, sheet) 4ub
export interface Paint {
  color?: string;
  ink?: 0 | 1 | 2 | 3; // 1 paint, 2 trim, 3 accent: filled in per truck, `color` then only shades it
  glow?: number; // 0 lit by the sun, 1 lights itself
  sheet?: 0 | 1 | 2; // 1 reads the picture sheet, 2 the same but at the truck's own number
}
type UV = [number, number];
export type Cell = readonly [u: number, v: number, w: number, h: number];

export class Mesh {
  private data = new ArrayBuffer(STRIDE * 1024);
  private floats = new Float32Array(this.data);
  private bytes = new Uint8Array(this.data);
  private signed = new Int8Array(this.data);
  private shorts = new Uint16Array(this.data);
  count = 0;
  bone = 0;
  at: Mat = identity();

  /** Draw something in its own place; nests. */
  place(put: (m: Mat) => void, draw: () => void) {
    const was = this.at;
    this.at = was.slice();
    put(this.at);
    draw();
    this.at = was;
  }
  private grow() {
    const bigger = new ArrayBuffer(this.data.byteLength * 2);
    const bytes = new Uint8Array(bigger);
    bytes.set(this.bytes);
    this.data = bigger;
    this.bytes = bytes;
    this.floats = new Float32Array(bigger);
    this.signed = new Int8Array(bigger);
    this.shorts = new Uint16Array(bigger);
  }
  private vertex(p: V3, n: V3, c: V3, uv: UV, paint: Paint, bone: number) {
    if ((this.count + 1) * STRIDE > this.data.byteLength) this.grow();
    const o = this.count++ * STRIDE;
    for (let i = 0; i < 3; i++) {
      this.floats[o / 4 + i] = p[i];
      this.signed[o + 12 + i] = Math.round(n[i] * 127);
      this.bytes[o + 16 + i] = Math.round(c[i] * 255);
    }
    this.bytes[o + 19] = 255;
    for (let i = 0; i < 2; i++) this.shorts[o / 2 + 10 + i] = Math.round(Math.min(1, Math.max(0, uv[i])) * 65535);
    this.bytes[o + 24] = bone;
    this.bytes[o + 25] = paint.ink ?? 0;
    this.bytes[o + 26] = Math.round((paint.glow ?? 0) * 255);
    this.bytes[o + 27] = paint.sheet ?? 0;
  }
  /** A flat polygon, anticlockwise from outside. `bones` lets a part stretch between two of them. */
  face(corners: V3[], paint: Paint, uvs?: UV[], bones?: number[]) {
    const p = corners.map((c) => point(this.at, c));
    const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
    const c = rgb(paint.color ?? '#ffffff');
    for (let i = 1; i < p.length - 1; i++)
      for (const k of [0, i, i + 1]) this.vertex(p[k], n, c, uvs?.[k] ?? [0, 0], paint, bones?.[k] ?? this.bone);
  }
  /** A convex solid between two outlines with the same number of corners. Faces turn outwards by themselves. */
  loft(a: V3[], b: V3[], paint: Paint, caps: [boolean, boolean] = [true, true], bones?: [number, number]) {
    const n = a.length;
    const all = [...a, ...b];
    const mid: V3 = [0, 0, 0];
    for (const v of all) for (let i = 0; i < 3; i++) mid[i] += v[i] / all.length;
    const out = (corners: V3[], bone?: number[]) => {
      // Newell's normal copes with outlines that pinch to a point.
      const m: V3 = [0, 0, 0];
      corners.forEach((c, i) => {
        const d = corners[(i + 1) % corners.length];
        const x = cross(sub(c, mid), sub(d, mid));
        for (let k = 0; k < 3; k++) m[k] += x[k];
      });
      const turned = dot(m, sub(corners[0], mid)) < 0;
      this.face(turned ? [...corners].reverse() : corners, paint, undefined, bone && (turned ? [...bone].reverse() : bone));
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      out([a[i], a[j], b[j], b[i]], bones && [bones[0], bones[0], bones[1], bones[1]]);
    }
    if (caps[0])
      out(
        a,
        bones && a.map(() => bones[0]),
      );
    if (caps[1])
      out(
        b,
        bones && b.map(() => bones[1]),
      );
  }
  /** A box from corner to corner; `top` narrows its upper face in x and z. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, paint: Paint, top: { x0?: number; x1?: number; z?: number } = {}) {
    const z = top.z ?? 0;
    this.loft(
      [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
      [
        [top.x0 ?? x0, y1, z0 + z],
        [top.x1 ?? x1, y1, z0 + z],
        [top.x1 ?? x1, y1, z1 - z],
        [top.x0 ?? x0, y1, z1 - z],
      ],
      paint,
    );
  }
  /** A round bar between two points. */
  bar(from: V3, to: V3, r: number, paint: Paint, sides = 6, r2 = r, caps: [boolean, boolean] = [true, true], bones?: [number, number]) {
    const way = unit(sub(to, from));
    const side = unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const up = cross(side, way);
    const ring = (c: V3, k: number): V3[] =>
      Array.from({ length: sides }, (_, i) => {
        const a = ((i + 0.5) / sides) * Math.PI * 2;
        const u = Math.cos(a) * k,
          v = Math.sin(a) * k;
        return [c[0] + side[0] * u + up[0] * v, c[1] + side[1] * u + up[1] * v, c[2] + side[2] * u + up[2] * v];
      });
    this.loft(ring(from, r), ring(to, Math.max(r2, 0.001)), paint, caps, bones);
  }
  /** A picture on a flat sign, seen from the front only. Corners run anticlockwise from bottom left. */
  sign(corners: [V3, V3, V3, V3], cell: Cell, paint: Paint = {}) {
    const [u, v, w, h] = cell;
    this.face(corners, { sheet: 1, ...paint }, [
      [u, v + h],
      [u + w, v + h],
      [u + w, v],
      [u, v],
    ]);
  }
  buffer() {
    return this.bytes.subarray(0, this.count * STRIDE);
  }
}
export { identity, move, scale, turn };
