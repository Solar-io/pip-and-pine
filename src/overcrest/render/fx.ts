// Smoke, sparks, flame, skids and weather: loose quads rebuilt every frame.
import { buffer, type GL } from './gl';
import { clamp, rgb, type V3 } from './math';

export const SHAPE = { smoke: 0, spark: 1, flame: 2, skid: 3, trail: 4, flake: 5, halo: 6, shadow: 7, chip: 8 } as const;
const MOST = 1500;

export class Quads {
  private bytes = new ArrayBuffer(MOST * 4 * 32);
  private f = new Float32Array(this.bytes);
  private u = new Uint8Array(this.bytes);
  private vao: WebGLVertexArrayObject;
  private points: WebGLBuffer;
  private index: WebGLBuffer;
  count = 0;
  right: V3 = [1, 0, 0];
  up: V3 = [0, 1, 0];
  constructor(private gl: GL) {
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    this.points = buffer(gl, MOST * 4 * 32, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    const index = new Uint16Array(MOST * 6);
    for (let i = 0; i < MOST; i++) [0, 1, 2, 0, 2, 3].forEach((k, j) => (index[i * 6 + j] = i * 4 + k));
    this.index = buffer(gl, index, gl.ELEMENT_ARRAY_BUFFER);
    for (const [i, size, type, norm, at] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.UNSIGNED_BYTE, true, 12], [2, 4, gl.FLOAT, false, 16]] as const) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, type, norm, 32, at);
    }
    gl.bindVertexArray(null);
  }
  quad(a: V3, b: V3, c: V3, d: V3, color: string | V3, alpha: number | [number, number], shape: number, own = 0, uv: [number, number, number, number] = [-1, -1, 1, 1]) {
    if (this.count >= MOST) return;
    const [r, g, bl] = typeof color === 'string' ? rgb(color) : color, [low, high] = typeof alpha === 'number' ? [alpha, alpha] : alpha;
    const corners = [a, b, c, d], us = [uv[0], uv[2], uv[2], uv[0]], vs = [uv[1], uv[1], uv[3], uv[3]];
    for (let i = 0; i < 4; i++) {
      const o = (this.count * 4 + i) * 8, k = o * 4 + 12;
      this.f[o] = corners[i][0];
      this.f[o + 1] = corners[i][1];
      this.f[o + 2] = corners[i][2];
      this.u[k] = Math.min(255, r * 255);
      this.u[k + 1] = Math.min(255, g * 255);
      this.u[k + 2] = Math.min(255, bl * 255);
      this.u[k + 3] = Math.max(0, Math.min(255, (i < 2 ? low : high) * 255));
      this.f[o + 4] = us[i];
      this.f[o + 5] = vs[i];
      this.f[o + 6] = shape;
      this.f[o + 7] = own;
    }
    this.count++;
  }
  /** Faces the camera. */
  board(p: V3, w: number, h: number, color: string | V3, alpha: number, shape: number, own = 0, turn = 0) {
    const c = Math.cos(turn), s = Math.sin(turn), { right: r, up: u } = this;
    const at = (x: number, y: number): V3 => {
      const a = (x * c - y * s) * w, b = (x * s + y * c) * h;
      return [p[0] + r[0] * a + u[0] * b, p[1] + r[1] * a + u[1] * b, p[2] + r[2] * a + u[2] * b];
    };
    this.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), color, alpha, shape, own);
  }
  draw() {
    const { gl } = this;
    if (!this.count) return;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.u, 0, this.count * 128);
    gl.drawElements(gl.TRIANGLES, this.count * 6, gl.UNSIGNED_SHORT, 0);
    this.count = 0;
  }
  drop() {
    this.gl.deleteVertexArray(this.vao);
    this.gl.deleteBuffer(this.points);
    this.gl.deleteBuffer(this.index);
  }
}

interface Puff {
  p: V3; v: V3; age: number; life: number; size: number; grow: number; color: string; alpha: number; shape: number; own: number;
  fall: number; drag: number; floor: number; long: number;
}
export class Puffs {
  list: Puff[] = [];
  add(p: V3, v: V3, o: Partial<Puff>) {
    if (this.list.length > 520) this.list.shift();
    this.list.push({ p: [...p], v: [...v], age: 0, life: 0.6, size: 0.3, grow: 1, color: '#ffffff', alpha: 0.5, shape: SHAPE.smoke, own: Math.random(), fall: 0, drag: 1.5, floor: -1e9, long: 0, ...o });
  }
  step(dt: number) {
    for (const q of this.list) {
      q.age += dt;
      const k = Math.exp(-q.drag * dt);
      q.v[0] *= k;
      q.v[1] = q.v[1] * k - q.fall * dt;
      q.v[2] *= k;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
      if (q.p[1] < q.floor) {
        q.p[1] = q.floor;
        q.v[1] = Math.abs(q.v[1]) * 0.42;
      }
      q.size += q.grow * dt;
      // Smoke rolls along the ground, not through it.
      if (q.shape === SHAPE.smoke) q.p[1] = Math.max(q.p[1], q.floor + q.size * 0.72);
    }
    this.list = this.list.filter((q) => q.age < q.life);
  }
  paint(quads: Quads, eye: V3) {
    // Far to near, so smoke lies over smoke in the right order.
    const order = this.list.map((q) => ({ q, d: (q.p[0] - eye[0]) ** 2 + (q.p[1] - eye[1]) ** 2 + (q.p[2] - eye[2]) ** 2 })).sort((a, b) => b.d - a.d);
    for (const { q, d } of order) {
      if (d < 1) continue;
      const t = q.age / q.life, fade = q.shape === SHAPE.smoke ? Math.min(1, t * 9) * (1 - t) ** 1.3 : 1 - t * t, alpha = q.alpha * fade * clamp((Math.sqrt(d) - 1.8) / 4.5);
      if (alpha < 0.01) continue; // thinner close up, so nothing you drive through fills the screen
      if (!q.long) {
        quads.board(q.p, q.size, q.size, q.color, alpha, q.shape, q.own, q.own * 6 + q.age * (q.own - 0.5) * (q.shape === SHAPE.chip ? 24 : 1));
        continue;
      }
      // Sparks stretch along their flight.
      const l = Math.hypot(q.v[0], q.v[1], q.v[2]) || 1, k = q.long, a = q.p, w = q.size;
      const b: V3 = [a[0] - (q.v[0] / l) * k, a[1] - (q.v[1] / l) * k, a[2] - (q.v[2] / l) * k];
      const { up: u, right: r } = quads, side = Math.abs(q.v[0] * r[0] + q.v[2] * r[2]) > Math.abs(q.v[1]) ? u : r;
      const o = (p: V3, s: number): V3 => [p[0] + side[0] * w * s, p[1] + side[1] * w * s, p[2] + side[2] * w * s];
      quads.quad(o(a, -1), o(a, 1), o(b, 1), o(b, -1), q.color, alpha, q.shape, q.own, [-0.9, -0.2, 0.9, 0.9]);
    }
  }
}
