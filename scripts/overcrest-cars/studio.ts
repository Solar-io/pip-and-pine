// A photo studio for cars: the garage's light, a real shadow, and any camera.
import type { Body } from '../../src/overcrest/render/bodies';
import { ART, carFrame, Fleet } from '../../src/overcrest/render/fleet';
import { noiseTexture, program, type GL } from '../../src/overcrest/render/gl';
import { box, lin, look, norm, perspective, times, type V3 } from '../../src/overcrest/render/math';
import { CAR_F, CAR_SHADOW_V, CAR_V, SHADOW_F } from '../../src/overcrest/render/shaders';

export interface Sitter { shape: string; paint: string; trim: string }
export interface Camera { from: V3 } // where to stand; the lens finds the car by itself
const FRONT = norm([0.5, 0.9, -0.55]), BEHIND = norm([0.35, 0.9, 0.62]), MAP = 2048; // the sun over the photographer's shoulder

/** Point and zoom so the car fills `fill` of the picture and sits in its middle. */
function aim(body: Body, from: V3, aspect: number, fill: number) {
  const pts: V3[] = [];
  for (let i = 0; i < body.mesh.pos.length; i += 3) pts.push([body.mesh.pos[i], body.mesh.pos[i + 1], body.mesh.pos[i + 2]]);
  for (const w of body.wheels ?? body.axles.map((z) => ({ x: body.track, z, r: body.wheel }))) for (const s of [-1, 1]) for (const [dz, y] of [[-w.r, w.r], [w.r, w.r], [0, 0]]) pts.push([s * (w.x + 0.12), y, w.z + dz]);
  let to: V3 = [0, 0.6, 0], fov = 0.3;
  for (let round = 0; round < 4; round++) {
    const m = look(from, to, [0, 1, 0]), box = [9, -9, 9, -9];
    for (const p of pts) {
      const [x, y, z] = [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
      box[0] = Math.min(box[0], x / -z);
      box[1] = Math.max(box[1], x / -z);
      box[2] = Math.min(box[2], y / -z);
      box[3] = Math.max(box[3], y / -z);
    }
    const far = Math.hypot(...from.map((v, i) => v - to[i])), dx = ((box[0] + box[1]) / 2) * far, dy = ((box[2] + box[3]) / 2) * far;
    to = to.map((v, i) => v + m[i * 4] * dx + m[i * 4 + 1] * dy) as V3;
    fov = 2 * Math.atan(Math.max((box[1] - box[0]) / aspect, box[3] - box[2]) / 2 / fill);
  }
  return { eye: from, to, fov };
}

export class Studio {
  canvas = document.createElement('canvas');
  fleet: Fleet;
  private gl: GL;
  private car; private flat; private depth;
  private frame: WebGLFramebuffer;
  private map: WebGLTexture;
  constructor(bodies: Record<string, Body>) {
    const gl = (this.gl = this.canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }) as GL);
    if (!gl) throw Error('This browser has no WebGL2');
    this.car = program(gl, CAR_V, CAR_F);
    this.flat = program(gl, CAR_SHADOW_V, 'precision highp float; out vec4 c; void main() { c = vec4(0., 0., 0., 1.); }');
    this.depth = program(gl, CAR_SHADOW_V, SHADOW_F);
    this.fleet = new Fleet(gl, bodies);
    gl.activeTexture(gl.TEXTURE0);
    noiseTexture(gl);
    gl.activeTexture(gl.TEXTURE1);
    this.map = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.map);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    this.frame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.map, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
  }
  /** Draw one car onto `ctx` in the box given, shadow and all. */
  shoot(ctx: CanvasRenderingContext2D, who: Sitter, cam0: Camera, x: number, y: number, width: number, height: number, o: { lights?: number; steer?: number; expo?: number; fill?: number; back?: boolean; abeam?: boolean /* the shadow falls straight across, so a side view keeps it in the picture */ } = {}) {
    const SUN = o.back ? BEHIND : FRONT;
    const body = this.fleet.bodies[who.shape], cam = aim(body, cam0.from, width / height, o.fill ?? 0.84);
    const { gl, fleet, canvas } = this, w = Math.round(width * 2), h = Math.round(height * 2);
    canvas.width = w;
    canvas.height = h;
    fleet.load([{ shape: who.shape, frame: carFrame([0, 0, 0], 0, 0, 0), paint: who.paint, trim: who.trim, lights: o.lights ?? 1, day: 1, spin: 0.35, steer: o.steer ?? 0 }]);
    gl.enable(gl.DEPTH_TEST);
    // What the sun sees.
    const sun = times(box(3.6, 1, 21), look(SUN.map((v) => v * 11) as V3, [0, 0, 0], [0, 1, 0]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.viewport(0, 0, MAP, MAP);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.6, 3);
    gl.useProgram(this.depth.id);
    gl.uniformMatrix4fv(this.depth.at.uView, false, sun);
    fleet.draw();
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    const view = times(perspective(cam.fov, w / h, 0.5, 60), look(cam.eye, cam.to, [0, 1, 0]));
    // The car pressed flat on the paper, along the sun and straight down.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    for (const [dx, dz, blur, alpha] of [[SUN[0] / SUN[1], o.abeam ? 0 : SUN[2] / SUN[1], 7, 0.3], [0, 0, 5, 0.55]]) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.flat.id);
      gl.uniformMatrix4fv(this.flat.at.uView, false, times(view, new Float32Array([1, 0, 0, 0, -dx, 0, -dz, 0, 0, 0, 1, 0, 0, 0, 0, 1])));
      fleet.draw();
      ctx.filter = `blur(${(blur * width) / 960}px)`;
      ctx.globalAlpha = alpha;
      ctx.drawImage(canvas, x, y, width, height);
    }
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const p = this.car, u = p.at;
    gl.useProgram(p.id);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform3fv(u.uEye, cam.eye);
    gl.uniform3fv(u.uSun, SUN);
    for (const [name, v] of [['uSunCol', lin('#fff2d8', 2.7)], ['uUp', lin('#dfe9e4', 1.05)], ['uDown', lin('#c9a678', 0.5)], ['uHor', lin('#fff1d2', 1.15)], ['uMid', lin('#cfe6e2', 0.95)], ['uZen', lin('#5f9aa8', 0.8)], ['uHaze', lin('#ffe0a8', 0.4)], ['uLamp', [0, 0, 0]], ['uHeadDir', [0, 0, 1]], ['uFlareCol', [0, 0, 0]]] as [string, V3][]) gl.uniform3fv(u[name] ?? null, v);
    gl.uniform4f(u.uFog, 0, 0, 0, 0);
    gl.uniform4f(u.uHead ?? null, 0, 0, 0, 0);
    gl.uniform4f(u.uFlare ?? null, 0, 0, 0, 0);
    gl.uniform1f(u.uExpo, o.expo ?? 0.82);
    gl.uniform1f(u.uSolid, 1);
    gl.uniform1i(u.uNoise ?? null, 0);
    gl.uniform1i(u.uShadow ?? null, 1);
    gl.uniform1i(u.uArt ?? null, fleet.art ? ART : 0);
    gl.uniformMatrix4fv(u.uShadowM ?? null, false, times(new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]), sun));
    fleet.draw();
    ctx.drawImage(canvas, x, y, width, height);
    ctx.restore();
  }
}
