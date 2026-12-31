// Every car on the road, drawn in a handful of calls: one per body shape and one for all the wheels.
import type { CarDef, Vehicle } from '../contract';
import { carBody, trafficBody, wheelMesh, type Body } from './bodies';
import { buffer, type GL } from './gl';
import { policeBody } from './police';
import { rgb, type V3 } from './math';
import { meshBuffer } from './world';

export type Frame = number[]; // three rows of four: axes and place
export type Shape = CarDef['body'] | Vehicle['type'] | 'police';
const RACING = ['coupe', 'muscle', 'wedge', 'rally', 'hyper'] as const, TRAFFIC = ['sedan', 'van', 'truck'] as const;
const FLOATS = 24, MOST = 400;

export interface Car {
  shape: Shape;
  frame: Frame;
  paint: string;
  trim: string;
  lights: number; // 0 off, 1 on, 2 braking
  day: number;
  spin: number;
  steer: number;
  dirt?: number;
  bob?: number; // wheels drop this far as the body lifts
  veil?: number; // see-through, 0 to 1: a car that has come between the camera and yours
}
/** Place a car: `p` on the ground, then heading, pitch (nose up) and roll (left side down). */
export function carFrame(p: V3, heading: number, pitch: number, roll: number, about = 0): Frame {
  const sh = Math.sin(heading), ch = Math.cos(heading), sp = Math.sin(pitch), cp = Math.cos(pitch), sr = Math.sin(roll), cr = Math.cos(roll);
  const f: V3 = [sh * cp, sp, -ch * cp], u0: V3 = [-sh * sp, cp, ch * sp], r0: V3 = [ch, 0, sh];
  const r = r0.map((v, i) => v * cr + u0[i] * sr), u = u0.map((v, i) => v * cr - r0[i] * sr);
  const at = p.map((v, i) => v + (i === 1 ? about : 0) - u[i] * about);
  return [r[0], u[0], -f[0], at[0], r[1], u[1], -f[1], at[1], r[2], u[2], -f[2], at[2]];
}
const inside = (a: Frame, b: Frame): Frame => {
  const o: Frame = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0));
  return o;
};
export const local = (f: Frame, p: V3): V3 => [f[0] * p[0] + f[1] * p[1] + f[2] * p[2] + f[3], f[4] * p[0] + f[5] * p[1] + f[6] * p[2] + f[7], f[8] * p[0] + f[9] * p[1] + f[10] * p[2] + f[11]];

export class Fleet {
  bodies = {} as Record<Shape, Body>;
  private mesh: ReturnType<typeof meshBuffer>;
  private live: WebGLBuffer;
  private data = new Float32Array(MOST * FLOATS);
  private lots: { span: number; from: number; count: number; veil: number }[] = [];
  private order: Shape[] = [...RACING, ...TRAFFIC, 'police'];
  constructor(private gl: GL) {
    for (const k of RACING) this.bodies[k] = carBody(k);
    for (const k of TRAFFIC) this.bodies[k] = trafficBody(k);
    this.bodies.police = policeBody();
    this.mesh = meshBuffer(gl, [...this.order.map((k) => this.bodies[k].mesh), wheelMesh()]);
    this.live = buffer(gl, this.data.byteLength, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  }
  load(cars: Car[]) {
    const { data, gl } = this;
    let k = 0;
    const push = (f: Frame, c: Car, livery: number, trim: V3) => {
      if (k >= MOST) return;
      const o = k * FLOATS, paint = rgb(c.paint);
      for (let i = 0; i < 12; i++) data[o + i] = f[i];
      for (let i = 0; i < 3; i++) {
        data[o + 12 + i] = paint[i];
        data[o + 16 + i] = trim[i];
      }
      data[o + 15] = livery;
      data[o + 19] = c.lights;
      data[o + 20] = c.day;
      data[o + 21] = 0;
      data[o + 22] = c.dirt ?? 0;
      k++;
    };
    this.lots = [];
    const solid = cars.filter((c) => !c.veil);
    this.order.forEach((shape, span) => {
      const from = k;
      for (const c of solid) if (c.shape === shape) push(c.frame, c, this.bodies[shape].livery, rgb(c.trim));
      if (k > from) this.lots.push({ span, from, count: k - from, veil: 0 });
    });
    const wheels = (c: Car) => {
      const b = this.bodies[c.shape], racing = b.livery > 0, rim: V3 = racing ? rgb(c.trim) : [0.72, 0.72, 0.7];
      const cs = Math.cos(c.spin), sn = Math.sin(c.spin), r = b.wheel;
      for (const side of [1, -1])
        b.axles.forEach((z, front) => {
          const t = (front ? c.steer : 0) + (side < 0 ? Math.PI : 0), ct = Math.cos(t), st = Math.sin(t), d = side;
          // Turned to face out, then rolled about its own axle.
          const turn: Frame = [ct, 0, -st, side * (b.track - 0.02), 0, 1, 0, r - (c.bob ?? 0), st, 0, ct, z];
          const roll: Frame = [r, 0, 0, 0, 0, r * cs, r * sn * d, 0, 0, -r * sn * d, r * cs, 0];
          push(inside(c.frame, inside(turn, roll)), c, 0, rim);
        });
    };
    const from = k;
    solid.forEach(wheels);
    this.lots.push({ span: this.order.length, from, count: k - from, veil: 0 });
    for (const c of cars) {
      if (!c.veil) continue;
      const at = k;
      push(c.frame, c, this.bodies[c.shape].livery, rgb(c.trim));
      wheels(c);
      this.lots.push({ span: this.order.indexOf(c.shape), from: at, count: Math.min(1, k - at), veil: c.veil }, { span: this.order.length, from: at + 1, count: Math.max(0, k - at - 1), veil: c.veil });
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.live);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, k * FLOATS);
  }
  /** The cars you can see through go last, over everything: their depth first, so no insides show. */
  drawVeiled() {
    const { gl } = this;
    if (!this.lots.some((l) => l.veil)) return;
    gl.colorMask(false, false, false, false);
    this.draw('veiled');
    gl.colorMask(true, true, true, true);
    gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    this.draw('veiled');
  }
  draw(which: 'all' | 'solid' | 'veiled' = 'all') {
    const { gl } = this;
    gl.bindVertexArray(this.mesh.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.live);
    for (const lot of this.lots) {
      if (!lot.count || (which === 'solid' && lot.veil) || (which === 'veiled' && !lot.veil)) continue;
      if (lot.veil) gl.blendColor(0, 0, 0, 1 - lot.veil);
      for (let i = 0; i < 6; i++) {
        gl.enableVertexAttribArray(5 + i);
        gl.vertexAttribDivisor(5 + i, 1);
        gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, FLOATS * 4, (lot.from * FLOATS + i * 4) * 4);
      }
      const span = this.mesh.spans[lot.span];
      gl.drawElementsInstanced(gl.TRIANGLES, span.count, gl.UNSIGNED_INT, span.first * 4, lot.count);
    }
  }
  drop() {
    this.mesh.drop();
    this.gl.deleteBuffer(this.live);
  }
}
